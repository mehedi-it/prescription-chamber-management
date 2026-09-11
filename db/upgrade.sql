-- Upgrade columns for Doctor Serial Rx D1 database

ALTER TABLE patients ADD COLUMN trx_id TEXT;
ALTER TABLE patients ADD COLUMN birth_year TEXT;
ALTER TABLE patients ADD COLUMN payment_method TEXT DEFAULT 'Cash';
ALTER TABLE patients ADD COLUMN chamber_name TEXT DEFAULT 'Central Hospital Chamber (Room 304)';
ALTER TABLE patients ADD COLUMN complaints TEXT;
ALTER TABLE patients ADD COLUMN bp TEXT;
ALTER TABLE patients ADD COLUMN pulse TEXT;
ALTER TABLE patients ADD COLUMN temp TEXT;
ALTER TABLE patients ADD COLUMN weight TEXT;
ALTER TABLE patients ADD COLUMN spo2 TEXT;
ALTER TABLE patients ADD COLUMN blood_glucose TEXT;

