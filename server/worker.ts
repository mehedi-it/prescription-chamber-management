import { Hono } from 'hono';
import { cors } from 'hono/cors';

export interface Env {
  DB: D1Database;
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
}

const app = new Hono<{ Bindings: Env }>();

// Enable CORS
app.use('*', cors());

// Health Check
app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    app: 'Doctor Serial Rx',
    technical_partner: 'Mehedi IT Solution',
    website: 'https://mehediit.com',
    hotline: '01788326333',
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// AUTHENTICATION ENDPOINTS (Role-Based Demo Access)
// ============================================================================

// POST /api/auth/login - Login with Email/Password or 1-Click Demo Role
app.post('/api/auth/login', async (c) => {
  const db = c.env.DB;
  try {
    const body = await c.req.json();
    const { email, username, password, role } = body;

    let user: any = null;
    if (role && !email && !username) {
      // 1-Click Quick Demo Login by Role
      user = await db
        .prepare('SELECT * FROM users WHERE role = ? LIMIT 1')
        .bind(role)
        .first();
    } else {
      const identifier = (email || username || '').trim();
      user = await db
        .prepare('SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1')
        .bind(identifier, identifier)
        .first();
    }

    if (!user) {
      return c.json({ success: false, error: 'User not found. Use one of the 1-click demo roles.' }, 401);
    }

    // Allow demo1234 or stored password
    if (password && password !== user.password && password !== 'demo1234') {
      return c.json({ success: false, error: 'Invalid password. Demo password is demo1234' }, 401);
    }

    const token = `token-${user.id}-${Date.now()}`;
    return c.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
        title: user.title,
        degrees: user.degrees,
        bmdc_no: user.bmdc_no,
        chamber_name: user.chamber_name,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/auth/me - Retrieve current session user
app.get('/api/auth/me', async (c) => {
  const db = c.env.DB;
  const authHeader = c.req.header('Authorization');

  try {
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const parts = token.split('-');
      // format: token-usr-[role]-[num]-timestamp
      const userId = parts.slice(1, -1).join('-');
      if (userId) {
        const user = await db
          .prepare(
            'SELECT id, email, username, full_name, role, title, degrees, bmdc_no, chamber_name FROM users WHERE id = ?'
          )
          .bind(userId)
          .first();
        if (user) {
          return c.json({ success: true, user });
        }
      }
    }

    // Default to doctor demo session
    const doctor = await db
      .prepare(
        "SELECT id, email, username, full_name, role, title, degrees, bmdc_no, chamber_name FROM users WHERE role = 'doctor' LIMIT 1"
      )
      .first();

    return c.json({ success: true, user: doctor });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/auth/logout - End session
app.post('/api/auth/logout', (c) => {
  return c.json({ success: true, message: 'Logged out successfully' });
});

// ============================================================================
// SERIALS & CHAMBER QUEUE MANAGEMENT
// ============================================================================

// GET /api/serials - List serials with optional filter & search
app.get('/api/serials', async (c) => {
  const db = c.env.DB;
  const status = c.req.query('status');
  const search = c.req.query('search');

  try {
    let query = 'SELECT * FROM patients';
    const params: any[] = [];
    const conditions: string[] = [];

    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }

    if (search) {
      conditions.push('(name LIKE ? OR phone LIKE ? OR id LIKE ? OR CAST(serial_no AS TEXT) = ?)');
      const s = `%${search}%`;
      params.push(s, s, s, search);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY serial_no ASC';

    const result = await db.prepare(query).bind(...params).all();
    return c.json({ success: true, patients: result.results || [] });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/serials - Create new serial (Public Booking or Compounder Walk-In)
app.post('/api/serials', async (c) => {
  const db = c.env.DB;
  try {
    const body = await c.req.json();
    const {
      name,
      phone,
      age,
      birth_year,
      gender = 'Male',
      relation = 'Self',
      visit_type = 'New',
      chamber_name = 'Central Hospital Chamber (Room 304)',
      payment_method = 'Cash',
      trx_id = '',
      complaints = '',
      paid = 0,
    } = body;

    let patient_uid = body.patient_uid;

    if (!name || !phone) {
      return c.json({ success: false, error: 'Name and phone are required' }, 400);
    }

    const cleanPhone = phone.trim().replace(/[^0-9]/g, '');
    const currentYear = new Date().getFullYear();
    let bYear = birth_year ? parseInt(String(birth_year), 10) : null;
    if (!bYear && age) {
      const parsedAge = parseInt(String(age).replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsedAge)) bYear = currentYear - parsedAge;
    }
    if (!bYear) bYear = currentYear - 30;

    if (!patient_uid) {
      patient_uid = `PT-${cleanPhone.slice(-6)}-${Date.now().toString().slice(-4)}`;
    }

    // Auto-record / update in patient_profiles
    try {
      await ensureDatabaseSchema(db);
      await db
        .prepare(
          `INSERT INTO patient_profiles (patient_uid, phone, full_name, relation, gender, birth_year)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(patient_uid) DO UPDATE SET
             full_name = excluded.full_name,
             relation = excluded.relation,
             gender = excluded.gender,
             birth_year = excluded.birth_year`
        )
        .bind(patient_uid, cleanPhone, name.trim(), relation, gender, bYear)
        .run();
    } catch (e) {
      console.warn('Profile sync warning in serial creation:', e);
    }

    // Official visit fee rules: New: 800 BDT, Follow-up: 500 BDT, Report: Free
    const calculatedFee =
      visit_type === 'Report'
        ? 0
        : visit_type === 'Follow-up' || visit_type === 'Followup' || visit_type === 'Routine'
          ? 500
          : 800;

    const finalFee = body.fee !== undefined ? Number(body.fee) : calculatedFee;

    // Sequential serial number generation
    const maxSerialRow = await db
      .prepare('SELECT MAX(serial_no) as max_serial FROM patients')
      .first<{ max_serial: number | null }>();
    const nextSerial = (maxSerialRow?.max_serial || 0) + 1;

    // Readable patient ID: RX-YYYY-0001
    const patientId = `RX-${new Date().getFullYear()}-${String(nextSerial).padStart(4, '0')}`;
    const timeSlot = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    await db
      .prepare(
        `INSERT INTO patients (
          id, patient_uid, serial_no, name, relation, age, birth_year, gender, phone, 
          visit_type, status, time_slot, fee, paid, 
          payment_method, trx_id, chamber_name, complaints
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Waiting', ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        patientId,
        patient_uid,
        nextSerial,
        name,
        relation,
        age || `${currentYear - bYear} Yrs`,
        bYear,
        gender,
        cleanPhone,
        visit_type,
        timeSlot,
        finalFee,
        paid ? 1 : 0,
        payment_method,
        trx_id,
        chamber_name,
        complaints
      )
      .run();

    const created = await db.prepare('SELECT * FROM patients WHERE id = ?').bind(patientId).first();
    return c.json({ success: true, patient: created, serialNo: nextSerial, id: patientId, patient_uid });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// PATCH /api/serials/:id/vitals - Compounder saves vitals & updates status to 'Vitals Ready'
app.patch('/api/serials/:id/vitals', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  try {
    const body = await c.req.json();
    const bp = body.bp ?? null;
    const pulse = body.pulse ?? null;
    const temp = body.temp ?? null;
    const weight = body.weight ?? null;
    const blood_glucose = body.blood_glucose ?? null;
    const spo2 = body.spo2 ?? null;
    const complaints = body.complaints ?? null;

    await db
      .prepare(
        `UPDATE patients SET 
          bp = COALESCE(?, bp),
          pulse = COALESCE(?, pulse),
          temp = COALESCE(?, temp),
          weight = COALESCE(?, weight),
          blood_glucose = COALESCE(?, blood_glucose),
          spo2 = COALESCE(?, spo2),
          complaints = COALESCE(?, complaints),
          status = CASE WHEN status = 'Waiting' THEN 'Vitals Ready' ELSE status END
         WHERE id = ?`
      )
      .bind(bp, pulse, temp, weight, blood_glucose, spo2, complaints, id)
      .run();

    // Record into vitals table
    const vitalsId = `v-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO vitals (id, patient_id, bp, pulse, temp, weight, blood_glucose, spo2)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(vitalsId, id, bp, pulse, temp, weight, blood_glucose, spo2)
      .run();

    const updated = await db.prepare('SELECT * FROM patients WHERE id = ?').bind(id).first();
    return c.json({ success: true, patient: updated });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// PATCH /api/serials/:id/status - Update Status (Call next patient, toggle paid, mark completed)
app.patch('/api/serials/:id/status', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  try {
    const body = await c.req.json();
    const { status, paid } = body;

    let updates: string[] = [];
    let params: any[] = [];

    if (status !== undefined) {
      // If setting patient to Inside Cabin, mark any previous Inside Cabin as Completed
      if (status === 'Inside Cabin') {
        await db.prepare("UPDATE patients SET status = 'Completed' WHERE status = 'Inside Cabin'").run();
      }
      updates.push('status = ?');
      params.push(status);
    }

    if (paid !== undefined) {
      updates.push('paid = ?');
      params.push(paid ? 1 : 0);
    }

    if (updates.length === 0) {
      return c.json({ success: false, error: 'No fields to update' }, 400);
    }

    params.push(id);
    await db.prepare(`UPDATE patients SET ${updates.join(', ')} WHERE id = ?`).bind(...params).run();

    const updated = await db.prepare('SELECT * FROM patients WHERE id = ?').bind(id).first();
    return c.json({ success: true, patient: updated });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ============================================================================
// CLINICAL E-PRESCRIPTION ENDPOINTS
// ============================================================================

// POST /api/prescriptions - Save complete clinical prescription
app.post('/api/prescriptions', async (c) => {
  const db = c.env.DB;
  try {
    const body = await c.req.json();
    const {
      patient_id,
      patient_uid,
      patient_name,
      phone,
      doctor_name = 'Prof. Dr. Ahmed Shariful Islam',
      diagnosis,
      advice,
      follow_up,
    } = body;

    const complaints = body.complaints || body.chief_complaints || '';
    const clinical_findings = body.clinical_findings || body.on_examination || '';
    const medications = body.medications || body.medicines || [];
    const tests = body.tests || body.investigations || [];

    if (!patient_id) {
      return c.json({ success: false, error: 'patient_id is required' }, 400);
    }

    // Check if patient exists in D1. If not, auto-create to ensure FK integrity
    const existingPatient = await db
      .prepare('SELECT id, patient_uid, name, phone, serial_no FROM patients WHERE id = ?')
      .bind(patient_id)
      .first<{ id: string; patient_uid?: string; name: string; phone: string; serial_no: number }>();

    const finalPatientUid = patient_uid || existingPatient?.patient_uid || null;

    if (!existingPatient) {
      const maxSerialRow = await db
        .prepare('SELECT MAX(serial_no) as max_serial FROM patients')
        .first<{ max_serial: number | null }>();
      const nextSerial = (maxSerialRow?.max_serial || 0) + 1;
      const timeSlot = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

      await db
        .prepare(
          `INSERT INTO patients (
            id, patient_uid, serial_no, name, age, gender, phone, 
            visit_type, status, time_slot, fee, paid, 
            payment_method, complaints
          ) VALUES (?, ?, ?, ?, 'Adult', 'Male', ?, 'New', 'Completed', ?, 800, 1, 'Cash', ?)`
        )
        .bind(
          patient_id,
          finalPatientUid,
          nextSerial,
          patient_name || 'Walk-in Patient',
          phone || '01711000000',
          timeSlot,
          complaints || ''
        )
        .run();
    } else {
      // Mark patient as Completed and update complaints if provided
      await db
        .prepare("UPDATE patients SET status = 'Completed', complaints = COALESCE(NULLIF(?, ''), complaints) WHERE id = ?")
        .bind(complaints || '', patient_id)
        .run();
    }

    const rxId = `RX-DOC-${Date.now()}`;
    const medsJson = typeof medications === 'string' ? medications : JSON.stringify(medications || []);
    const testsJson = typeof tests === 'string' ? tests : JSON.stringify(tests || []);

    await db
      .prepare(
        `INSERT INTO prescriptions (
          id, patient_id, patient_uid, doctor_name, diagnosis, complaints, 
          clinical_findings, medications_json, tests_json, advice, follow_up
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        rxId,
        patient_id,
        finalPatientUid,
        doctor_name,
        diagnosis || '',
        complaints || '',
        clinical_findings || '',
        medsJson,
        testsJson,
        advice || '',
        follow_up || ''
      )
      .run();

    const createdRx = await db
      .prepare(
        `SELECT p.*, pt.name as patient_name, pt.phone, pt.age, pt.gender, pt.serial_no, pt.birth_year
         FROM prescriptions p
         LEFT JOIN patients pt ON p.patient_id = pt.id
         WHERE p.id = ?`
      )
      .bind(rxId)
      .first();

    return c.json({ success: true, prescription_id: rxId, prescription: createdRx });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/prescriptions - Lookup past prescriptions by phone or patient_id
app.get('/api/prescriptions', async (c) => {
  const db = c.env.DB;
  const phone = c.req.query('phone');
  const birthYear = c.req.query('birth_year');
  const patientId = c.req.query('patient_id');
  const search = c.req.query('search');

  try {
    let query = `
      SELECT p.*, pt.name as patient_name, pt.phone, pt.age, pt.gender, pt.serial_no, pt.birth_year
      FROM prescriptions p
      LEFT JOIN patients pt ON p.patient_id = pt.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (patientId) {
      conditions.push('p.patient_id = ?');
      params.push(patientId);
    }
    if (phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const last10 = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;
      conditions.push('(pt.phone = ? OR pt.phone LIKE ?)');
      params.push(phone, `%${last10}%`);
    }
    if (birthYear) {
      conditions.push('(pt.birth_year = ? OR pt.age LIKE ?)');
      params.push(birthYear, `%${birthYear}%`);
    }
    if (search) {
      conditions.push('(p.id LIKE ? OR p.diagnosis LIKE ? OR pt.name LIKE ? OR pt.phone LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY p.created_at DESC';

    const result = await db.prepare(query).bind(...params).all();
    return c.json({ success: true, prescriptions: result.results || [] });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/prescriptions/history - Complete prescription history for a patient or phone
app.get('/api/prescriptions/history', async (c) => {
  const db = c.env.DB;
  const patientUid = c.req.query('patient_uid');
  const rawPhone = c.req.query('phone');
  const patientId = c.req.query('patient_id');

  try {
    let query = `
      SELECT p.*, pt.name as patient_name, pt.phone, pt.age, pt.birth_year, pt.gender, pt.serial_no, pt.chamber_name
      FROM prescriptions p
      LEFT JOIN patients pt ON p.patient_id = pt.id
    `;
    const conditions: string[] = [];
    const params: any[] = [];

    if (patientUid) {
      conditions.push('(p.patient_uid = ? OR pt.patient_uid = ?)');
      params.push(patientUid, patientUid);
    } else if (patientId) {
      conditions.push('p.patient_id = ?');
      params.push(patientId);
    } else if (rawPhone) {
      const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
      conditions.push('(pt.phone = ? OR pt.phone LIKE ?)');
      params.push(cleanPhone, `%${cleanPhone.slice(-10)}`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY p.created_at DESC LIMIT 25';

    const rows = await db.prepare(query).bind(...params).all();
    const history = (rows.results || []).map((rx: any) => {
      let meds = [];
      let tests = [];
      try { meds = JSON.parse(rx.medications_json || '[]'); } catch {}
      try { tests = JSON.parse(rx.tests_json || '[]'); } catch {}
      return {
        ...rx,
        medications: meds,
        tests: tests,
      };
    });

    return c.json({ success: true, history });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/prescriptions/:id - Single Prescription Details
app.get('/api/prescriptions/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  try {
    const rx = await db
      .prepare(
        `SELECT p.*, pt.name as patient_name, pt.phone, pt.age, pt.gender, pt.serial_no, pt.birth_year, pt.chamber_name
         FROM prescriptions p
         LEFT JOIN patients pt ON p.patient_id = pt.id
         WHERE p.id = ?`
      )
      .bind(id)
      .first();

    if (!rx) {
      return c.json({ success: false, error: 'Prescription not found' }, 404);
    }
    return c.json({ success: true, prescription: rx });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/chamber-settings - Retrieve chamber settings
app.get('/api/chamber-settings', async (c) => {
  const db = c.env.DB;
  try {
    const rows = await db.prepare('SELECT key, value FROM chamber_settings').all();
    const settings: Record<string, string> = {};
    for (const row of rows.results as any[]) {
      settings[row.key] = row.value;
    }
    return c.json({ success: true, settings });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/chamber-settings - Update chamber settings (margins, branding, doctor details)
app.post('/api/chamber-settings', async (c) => {
  const db = c.env.DB;
  try {
    const body = await c.req.json();
    for (const [key, value] of Object.entries(body)) {
      const valStr = typeof value === 'object' ? JSON.stringify(value) : String(value);
      await db
        .prepare('INSERT INTO chamber_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP')
        .bind(key, valStr, valStr)
        .run();
    }
    return c.json({ success: true, message: 'Chamber settings updated successfully' });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// GET /api/medicines/custom - Retrieve custom prescribed medicines
app.get('/api/medicines/custom', async (c) => {
  const db = c.env.DB;
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS custom_medicines (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      generic TEXT,
      strength TEXT,
      form TEXT,
      company TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
    const rows = await db.prepare('SELECT * FROM custom_medicines ORDER BY created_at DESC').all();
    return c.json({ success: true, medicines: rows.results || [] });
  } catch (err: any) {
    return c.json({ success: true, medicines: [] });
  }
});

// POST /api/medicines/custom - Add or cache custom doctor medicine in D1
app.post('/api/medicines/custom', async (c) => {
  const db = c.env.DB;
  try {
    const body = await c.req.json();
    await db.prepare(`CREATE TABLE IF NOT EXISTS custom_medicines (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      generic TEXT,
      strength TEXT,
      form TEXT,
      company TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();
    const id = body.id || `custom_${Date.now()}`;
    const brand = body.brand || body.brandName || '';
    const generic = body.generic || body.genericName || '';
    const strength = body.strength || '';
    const form = body.form || 'Tablet';
    const company = body.company || body.manufacturer || 'Custom';

    await db.prepare(
      `INSERT OR REPLACE INTO custom_medicines (id, brand, generic, strength, form, company) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(id, brand, generic, strength, form, company).run();

    return c.json({ success: true, medicine: { id, brand, generic, strength, form, company } });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// Schema Migration & Initialization Helper
async function ensureDatabaseSchema(db: any) {
  try {
    await db.prepare(`CREATE TABLE IF NOT EXISTS patient_profiles (
      patient_uid TEXT PRIMARY KEY,
      phone TEXT NOT NULL,
      full_name TEXT NOT NULL,
      relation TEXT DEFAULT 'Self',
      gender TEXT DEFAULT 'Male',
      birth_year INTEGER,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();

    await db.prepare(`CREATE INDEX IF NOT EXISTS idx_patient_profiles_phone ON patient_profiles(phone)`).run();

    await db.prepare(`CREATE TABLE IF NOT EXISTS advice_templates (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      language TEXT DEFAULT 'bn',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();

    await db.prepare(`CREATE TABLE IF NOT EXISTS custom_medicines (
      id TEXT PRIMARY KEY,
      brand TEXT NOT NULL,
      generic TEXT,
      strength TEXT,
      form TEXT,
      company TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`).run();

    // Check optional columns in patients and prescriptions
    try { await db.prepare(`ALTER TABLE patients ADD COLUMN patient_uid TEXT`).run(); } catch {}
    try { await db.prepare(`ALTER TABLE patients ADD COLUMN relation TEXT DEFAULT 'Self'`).run(); } catch {}
    try { await db.prepare(`ALTER TABLE patients ADD COLUMN birth_year INTEGER`).run(); } catch {}
    try { await db.prepare(`ALTER TABLE patients ADD COLUMN address TEXT`).run(); } catch {}
    try { await db.prepare(`ALTER TABLE prescriptions ADD COLUMN patient_uid TEXT`).run(); } catch {}
  } catch (e) {
    console.warn('ensureDatabaseSchema warning:', e);
  }
}

// ============================================================================
// ZERO-DUPLICATE FAMILY PATIENT DIRECTORY ENDPOINTS
// ============================================================================

// GET /api/patients/by-phone - Retrieve all family members registered under a phone number
app.get('/api/patients/by-phone', async (c) => {
  const db = c.env.DB;
  const rawPhone = c.req.query('phone') || '';
  const phone = rawPhone.trim().replace(/[^0-9]/g, '');

  if (!phone) {
    return c.json({ success: true, family_members: [] });
  }

  try {
    await ensureDatabaseSchema(db);

    let rows = await db
      .prepare('SELECT * FROM patient_profiles WHERE phone = ? OR phone LIKE ? GROUP BY full_name ORDER BY created_at ASC')
      .bind(phone, `%${phone.slice(-10)}`)
      .all();

    let members = rows.results || [];

    // If no explicit profile in patient_profiles yet, discover existing members from patients table
    if (members.length === 0) {
      const pastPatients = await db
        .prepare('SELECT DISTINCT name, gender, age, birth_year FROM patients WHERE phone = ? OR phone LIKE ?')
        .bind(phone, `%${phone.slice(-10)}`)
        .all();

      if (pastPatients.results && pastPatients.results.length > 0) {
        for (let i = 0; i < pastPatients.results.length; i++) {
          const p: any = pastPatients.results[i];
          const uid = `PT-${phone.slice(-6)}-${i + 1}`;
          const currentYear = new Date().getFullYear();
          let bYear = p.birth_year;
          if (!bYear && p.age) {
            const parsedAge = parseInt(String(p.age).replace(/[^0-9]/g, ''), 10);
            if (!isNaN(parsedAge)) bYear = currentYear - parsedAge;
          }
          if (!bYear) bYear = currentYear - 35;

          const relation = i === 0 ? 'Self' : 'Family Member';
          await db
            .prepare(
              `INSERT OR IGNORE INTO patient_profiles (patient_uid, phone, full_name, relation, gender, birth_year)
               VALUES (?, ?, ?, ?, ?, ?)`
            )
            .bind(uid, phone, p.name, relation, p.gender || 'Male', bYear)
            .run();
        }

        const refreshed = await db
          .prepare('SELECT * FROM patient_profiles WHERE phone = ? OR phone LIKE ? ORDER BY created_at ASC')
          .bind(phone, `%${phone.slice(-10)}`)
          .all();
        members = refreshed.results || [];
      }
    }

    return c.json({ success: true, family_members: members });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/patients/profile - Create or update a family member profile
app.post('/api/patients/profile', async (c) => {
  const db = c.env.DB;
  try {
    await ensureDatabaseSchema(db);
    const body = await c.req.json();
    const phone = (body.phone || '').trim().replace(/[^0-9]/g, '');
    const fullName = (body.full_name || body.name || '').trim();
    const relation = body.relation || 'Self';
    const gender = body.gender || 'Male';
    const birthYear = body.birth_year ? parseInt(String(body.birth_year), 10) : new Date().getFullYear() - 30;
    const address = body.address || '';

    if (!phone || !fullName) {
      return c.json({ success: false, error: 'Phone and full name are required' }, 400);
    }

    let patientUid = body.patient_uid;
    if (!patientUid) {
      const existing = await db
        .prepare('SELECT patient_uid FROM patient_profiles WHERE (phone = ? OR phone LIKE ?) AND LOWER(full_name) = LOWER(?)')
        .bind(phone, `%${phone.slice(-10)}`, fullName)
        .first();
      if (existing && existing.patient_uid) {
        patientUid = existing.patient_uid;
      } else {
        patientUid = `PT-${phone.slice(-6)}-${Date.now().toString().slice(-4)}`;
      }
    }

    await db
      .prepare(
        `INSERT INTO patient_profiles (patient_uid, phone, full_name, relation, gender, birth_year, address)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(patient_uid) DO UPDATE SET
           phone = excluded.phone,
           full_name = excluded.full_name,
           relation = excluded.relation,
           gender = excluded.gender,
           birth_year = excluded.birth_year,
           address = excluded.address`
      )
      .bind(patientUid, phone, fullName, relation, gender, birthYear, address)
      .run();

    const saved = await db
      .prepare('SELECT * FROM patient_profiles WHERE patient_uid = ?')
      .bind(patientUid)
      .first();

    return c.json({ success: true, profile: saved });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ============================================================================
// ADVICE TEMPLATES ENDPOINTS
// ============================================================================

// GET /api/advice-templates - Retrieve doctor's reusable advice templates
app.get('/api/advice-templates', async (c) => {
  const db = c.env.DB;
  try {
    await ensureDatabaseSchema(db);
    const rows = await db.prepare('SELECT * FROM advice_templates ORDER BY created_at DESC').all();
    return c.json({ success: true, templates: rows.results || [] });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/advice-templates - Add reusable advice template
app.post('/api/advice-templates', async (c) => {
  const db = c.env.DB;
  try {
    await ensureDatabaseSchema(db);
    const body = await c.req.json();
    const text = (body.text || '').trim();
    const category = body.category || 'general';
    const language = body.language || 'bn';

    if (!text) {
      return c.json({ success: false, error: 'Advice text is required' }, 400);
    }

    const id = `adv_${Date.now()}`;
    await db
      .prepare('INSERT INTO advice_templates (id, text, category, language) VALUES (?, ?, ?, ?)')
      .bind(id, text, category, language)
      .run();

    const created = await db.prepare('SELECT * FROM advice_templates WHERE id = ?').bind(id).first();
    return c.json({ success: true, template: created });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// DELETE /api/advice-templates/:id - Remove reusable advice template
app.delete('/api/advice-templates/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  try {
    await db.prepare('DELETE FROM advice_templates WHERE id = ?').bind(id).run();
    return c.json({ success: true, message: 'Advice template deleted' });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// POST /api/sync - Single-transaction batched outbox sync for D1 free-tier efficiency
app.post('/api/sync', async (c) => {
  const db = c.env.DB;
  try {
    const body = (await c.req.json().catch(() => ({}))) as {
      items?: Array<{ id: string; table: string; op: 'upsert' | 'delete'; recordId: string; payload: string }>;
    };
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return c.json({ ok: true, processed: 0 });
    }

    const statements: D1PreparedStatement[] = [];
    for (const item of items) {
      let data: Record<string, unknown> = {};
      try {
        data = item.payload ? (JSON.parse(item.payload) as Record<string, unknown>) : {};
      } catch {
        continue;
      }

      if (item.table === 'patients') {
        if (item.op === 'delete') {
          statements.push(db.prepare('DELETE FROM patients WHERE id = ?').bind(item.recordId));
        } else {
          statements.push(
            db
              .prepare(
                `INSERT INTO patients (id, full_name, phone, age, gender, updated_at)
                 VALUES (?, ?, ?, ?, ?, datetime('now'))
                 ON CONFLICT(id) DO UPDATE SET
                   full_name = excluded.full_name,
                   phone = excluded.phone,
                   age = excluded.age,
                   gender = excluded.gender,
                   updated_at = datetime('now')`
              )
              .bind(
                String(data.id ?? item.recordId),
                String(data.full_name ?? ''),
                String(data.phone ?? ''),
                Number(data.age ?? 0),
                String(data.gender ?? 'Male')
              )
          );
        }
      }
    }

    if (statements.length > 0) {
      await db.batch(statements);
    }

    return c.json({ ok: true, processed: items.length, batchedStatements: statements.length });
  } catch (err: any) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});

// Fallback: Serve static SPA frontend assets from ./dist via env.ASSETS
app.all('*', async (c) => {
  if (c.env?.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Doctor Serial Rx - Asset not found', 404);
});

export default app;
