import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'doctor' | 'compounder' | 'admin' | 'tv';

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: UserRole;
  title?: string;
  degrees?: string;
  bmdc_no?: string;
  chamber_name?: string;
}

export const DEMO_ACCOUNTS: Record<UserRole, {
  email: string;
  pass: string;
  title: string;
  desc: string;
  icon: string;
  fallbackUser: User;
}> = {
  doctor: {
    email: 'doctor@mehediit.com',
    pass: 'demo1234',
    title: 'Doctor Portal',
    desc: 'Chief Consultant Clinical Rx Desk',
    icon: 'stethoscope',
    fallbackUser: {
      id: 'usr-doc-01',
      email: 'doctor@mehediit.com',
      username: 'doctor',
      full_name: 'Dr. A. Shariful Islam',
      role: 'doctor',
      title: 'Chief Consultant & Medicine Specialist',
      degrees: 'MBBS (Dhaka), FCPS (Medicine), MACP (USA)',
      bmdc_no: 'A-45892',
      chamber_name: 'Central Hospital Chamber (Room 304)',
    },
  },
  compounder: {
    email: 'compounder@mehediit.com',
    pass: 'demo1234',
    title: 'Compounder Desk',
    desc: 'Token Queue & Vitals Entry',
    icon: 'badge',
    fallbackUser: {
      id: 'usr-comp-01',
      email: 'compounder@mehediit.com',
      username: 'compounder',
      full_name: 'Md. Rafiqul Alam',
      role: 'compounder',
      title: 'Senior Chamber Assistant',
      chamber_name: 'Central Hospital Chamber (Room 304)',
    },
  },
  admin: {
    email: 'admin@mehediit.com',
    pass: 'demo1234',
    title: 'Super Admin',
    desc: 'Settings, Margins & Full Access',
    icon: 'admin_panel_settings',
    fallbackUser: {
      id: 'usr-admin-01',
      email: 'admin@mehediit.com',
      username: 'admin',
      full_name: 'System Administrator (Mehedi IT)',
      role: 'admin',
      title: 'Platform Administrator',
      chamber_name: 'Central Hospital Chamber (Room 304)',
    },
  },
  tv: {
    email: 'tv@mehediit.com',
    pass: 'demo1234',
    title: 'Smart TV Display',
    desc: '16:9 Waiting Room Live Queue',
    icon: 'tv',
    fallbackUser: {
      id: 'usr-tv-01',
      email: 'tv@mehediit.com',
      username: 'tv',
      full_name: 'Waiting Room TV Unit #1',
      role: 'tv',
      title: 'Waiting Area Smart Screen',
      chamber_name: 'Central Hospital Chamber (Room 304)',
    },
  },
};

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  loginAsRole: (role: UserRole) => Promise<{ success: boolean; error?: string }>;
  switchRole: (role: UserRole) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY_USER = 'doctorserialrx_auth_user';
const STORAGE_KEY_TOKEN = 'doctorserialrx_auth_token';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
      if (saved && savedToken) return JSON.parse(saved);
      return null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
      return saved && savedToken ? savedToken : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(false);

  // Sync session to localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem(STORAGE_KEY_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEY_TOKEN);
    }
  }, [token]);

  const login = async (identifier: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password: pass }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUser(data.user);
        setToken(data.token);
        return { success: true };
      }

      // Fallback for offline or local demo
      const matchedRole = Object.entries(DEMO_ACCOUNTS).find(
        ([_, v]) => v.email.toLowerCase() === identifier.toLowerCase().trim() || v.fallbackUser.username === identifier.toLowerCase().trim()
      );
      if (matchedRole && (pass === 'demo1234' || pass === 'chamber123')) {
        const u = matchedRole[1].fallbackUser;
        setUser(u);
        setToken(`token-${u.id}-${Date.now()}`);
        return { success: true };
      }

      return { success: false, error: data.error || 'Invalid credentials' };
    } catch (err: any) {
      // Offline fallback
      const matchedRole = Object.entries(DEMO_ACCOUNTS).find(
        ([_, v]) => v.email.toLowerCase() === identifier.toLowerCase().trim() || v.fallbackUser.username === identifier.toLowerCase().trim()
      );
      if (matchedRole && (pass === 'demo1234' || pass === 'chamber123')) {
        const u = matchedRole[1].fallbackUser;
        setUser(u);
        setToken(`token-${u.id}-${Date.now()}`);
        return { success: true };
      }
      return { success: false, error: err.message || 'Network error' };
    } finally {
      setIsLoading(false);
    }
  };

  const loginAsRole = async (role: UserRole): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUser(data.user);
        setToken(data.token);
        return { success: true };
      }
      // Fallback to demo account object
      const fallback = DEMO_ACCOUNTS[role].fallbackUser;
      setUser(fallback);
      setToken(`token-${fallback.id}-${Date.now()}`);
      return { success: true };
    } catch {
      const fallback = DEMO_ACCOUNTS[role].fallbackUser;
      setUser(fallback);
      setToken(`token-${fallback.id}-${Date.now()}`);
      return { success: true };
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = async (role: UserRole): Promise<boolean> => {
    const res = await loginAsRole(role);
    return res.success;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.removeItem(STORAGE_KEY_TOKEN);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        loginAsRole,
        switchRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
