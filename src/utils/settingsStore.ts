// Demo-only local persistence for app preferences and the editable demo profile.
// Values live in localStorage (app.preferences.v1 / app.profile.v1) and reset when cleared.
// This is NOT a backend: no server account, no multi-user sync, no production security.

export interface Preferences {
  emailNotifications: boolean;
  attendanceAlerts: boolean;
  weeklyReports: boolean;
  language: 'en';
  dateFormat: 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
}

export const DEFAULT_PREFERENCES: Preferences = {
  emailNotifications: true,
  attendanceAlerts: true,
  weeklyReports: false,
  language: 'en',
  dateFormat: 'MM/DD/YYYY',
};

export interface Profile {
  name: string;
  email: string;
  phone: string;
  department: string;
}

export const DEFAULT_PROFILE: Profile = {
  name: 'Admin User',
  email: 'admin@example.com',
  phone: '',
  department: 'Computer Science',
};

const PREFS_KEY = 'app.preferences.v1';
const PROFILE_KEY = 'app.profile.v1';

function safeRead<T>(key: string, fallback: T, isValid: (v: unknown) => boolean): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export const isPreferences = (v: unknown): v is Preferences => {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.emailNotifications === 'boolean' &&
    typeof o.attendanceAlerts === 'boolean' &&
    typeof o.weeklyReports === 'boolean' &&
    o.language === 'en' &&
    (o.dateFormat === 'MM/DD/YYYY' || o.dateFormat === 'DD/MM/YYYY' || o.dateFormat === 'YYYY-MM-DD')
  );
};

export const loadPreferences = (): Preferences => safeRead(PREFS_KEY, DEFAULT_PREFERENCES, isPreferences);
export const savePreferences = (p: Preferences): void => localStorage.setItem(PREFS_KEY, JSON.stringify(p));
export const resetPreferences = (): void => localStorage.removeItem(PREFS_KEY);

export const isProfile = (v: unknown): v is Profile => {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.name === 'string' && typeof o.email === 'string' && typeof o.phone === 'string' && typeof o.department === 'string';
};

// Field-level validation for the editable profile.
export const validateProfile = (p: Profile): Partial<Record<keyof Profile, string>> => {
  const errors: Partial<Record<keyof Profile, string>> = {};
  if (!p.name.trim()) errors.name = 'Name is required';
  const email = p.email.trim();
  if (!email) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email';
  if (p.phone && !/^[0-9+\-\s()]{7,}$/.test(p.phone.trim())) errors.phone = 'Enter a valid phone number';
  return errors;
};

export const loadProfile = (): Profile => safeRead(PROFILE_KEY, DEFAULT_PROFILE, isProfile);
export const saveProfile = (p: Profile): void => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
export const resetProfile = (): void => localStorage.removeItem(PROFILE_KEY);

export const formatStoredDate = (value: string | Date): string => {
  const date = value instanceof Date ? value : new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  const preferences = loadPreferences();
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  if (preferences.dateFormat === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (preferences.dateFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  return `${month}/${day}/${year}`;
};
