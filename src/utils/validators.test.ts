import { describe, it, expect } from 'vitest';
import {
  isValidEmail,
  isValidPhone,
  isValidStudentId,
  isValidPercentage,
  isValidRollNumber,
  isValidAcademicYear,
  sanitizeInput,
  formatValidationErrors,
} from './validators';

describe('validators — shared utilities', () => {
  it('isValidEmail accepts well-formed emails and rejects malformed ones', () => {
    expect(isValidEmail('admin@example.com')).toBe(true);
    expect(isValidEmail('name.surname@sub.domain.co')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('missing@tld')).toBe(false);
  });

  it('isValidPhone enforces the expected local format', () => {
    expect(isValidPhone('0300-1234567')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('03001234567')).toBe(false); // missing dash
  });

  it('isValidStudentId requires a prefixed id of sufficient length', () => {
    expect(isValidStudentId('student_1234567890')).toBe(true);
    expect(isValidStudentId('student_1')).toBe(false);
    expect(isValidStudentId('1234567890')).toBe(false);
  });

  it('isValidPercentage enforces the 0–100 bound inclusively', () => {
    expect(isValidPercentage(0)).toBe(true);
    expect(isValidPercentage(100)).toBe(true);
    expect(isValidPercentage(50)).toBe(true);
    expect(isValidPercentage(-1)).toBe(false);
    expect(isValidPercentage(101)).toBe(false);
  });

  it('isValidRollNumber allows an optional letter followed by 3–6 digits', () => {
    expect(isValidRollNumber('12345')).toBe(true);
    expect(isValidRollNumber('A12345')).toBe(true);
    expect(isValidRollNumber('A1')).toBe(false);
  });

  it('isValidAcademicYear requires consecutive years', () => {
    expect(isValidAcademicYear('2024-2025')).toBe(true);
    expect(isValidAcademicYear('2024-2026')).toBe(false);
    expect(isValidAcademicYear('2024')).toBe(false);
  });

  it('sanitizeInput escapes HTML-sensitive characters', () => {
    expect(sanitizeInput('<script>')).toBe('&lt;script&gt;');
    expect(sanitizeInput('"x"')).toContain('&quot;');
    expect(sanitizeInput("a'b")).toContain('&#x27;');
    expect(sanitizeInput('a/b')).toContain('&#x2F;');
  });

  it('formatValidationErrors joins messages with newlines', () => {
    expect(formatValidationErrors(['first', 'second'])).toBe('first\nsecond');
  });
});
