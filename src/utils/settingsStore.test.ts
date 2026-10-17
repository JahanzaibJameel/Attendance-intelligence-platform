import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  resetPreferences,
  isPreferences,
  validateProfile,
  loadProfile,
  saveProfile,
  resetProfile,
  DEFAULT_PROFILE,
} from './settingsStore';

beforeEach(() => {
  localStorage.clear();
});

describe('preferences persistence', () => {
  it('returns defaults when nothing is stored', () => {
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('round-trips saved preferences', () => {
    const prefs = { ...DEFAULT_PREFERENCES, weeklyReports: true, language: 'es' as const };
    savePreferences(prefs);
    expect(loadPreferences()).toEqual(prefs);
    resetPreferences();
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back to defaults on malformed JSON', () => {
    localStorage.setItem('app.preferences.v1', 'not-json');
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back to defaults on invalid shape', () => {
    localStorage.setItem('app.preferences.v1', JSON.stringify({ foo: 'bar' }));
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    expect(isPreferences({ foo: 'bar' })).toBe(false);
    expect(isPreferences(DEFAULT_PREFERENCES)).toBe(true);
  });
});

describe('profile validation & persistence', () => {
  it('validates required fields', () => {
    expect(validateProfile({ name: '', email: '', phone: '', department: '' })).toEqual({ name: 'Name is required', email: 'Email is required' });
    expect(validateProfile({ name: 'A', email: 'bad', phone: '', department: '' })).toEqual({ email: 'Enter a valid email' });
    expect(validateProfile({ name: 'A', email: 'a@b.com', phone: '12', department: '' })).toEqual({ phone: 'Enter a valid phone number' });
    expect(validateProfile({ name: 'A', email: 'a@b.com', phone: '0300-1234567', department: '' })).toEqual({});
  });

  it('round-trips and resets profile, with malformed fallback', () => {
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
    saveProfile({ name: 'Sam', email: 's@e.com', phone: '0300-1234567', department: 'Science' });
    expect(loadProfile().name).toBe('Sam');
    localStorage.setItem('app.profile.v1', '{bad');
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
    resetProfile();
    expect(loadProfile()).toEqual(DEFAULT_PROFILE);
  });
});