// Pure validation / conflict helpers shared by users, academic (terms/holidays)
// and timetable flows. No React, no storage — easily unit-tested and reused.

export const isValidISODate = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());

// start <= end for ISO date strings (lexicographic works for YYYY-MM-DD).
export const isValidDateOrder = (start: string, end: string): boolean =>
  isValidISODate(start) && isValidISODate(end) && start <= end;

// "HH:MM" -> minutes; returns NaN if malformed.
const toMinutes = (t: string): number => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return NaN;
  const h = +m[1];
  const min = +m[2];
  if (h > 23 || min > 59) return NaN;
  return h * 60 + min;
};

export const isValidTime = (t: string): boolean => !Number.isNaN(toMinutes(t));

export const isValidTimeOrder = (start: string, end: string): boolean =>
  isValidTime(start) && isValidTime(end) && toMinutes(start) < toMinutes(end);

// Half-open interval overlap: [s1,e1) vs [s2,e2).
export const timeOverlap = (s1: string, e1: string, s2: string, e2: string): boolean =>
  toMinutes(s1) < toMinutes(e2) && toMinutes(s2) < toMinutes(e1);

export interface TermLike { id?: string; name: string; startDate: string; endDate: string; }

export const validateTerm = (t: TermLike): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!t.name.trim()) errors.name = 'Name is required';
  if (!isValidISODate(t.startDate)) errors.startDate = 'Valid start date required';
  if (!isValidISODate(t.endDate)) errors.endDate = 'Valid end date required';
  if (isValidISODate(t.startDate) && isValidISODate(t.endDate) && !isValidDateOrder(t.startDate, t.endDate)) {
    errors.endDate = 'End date must be after start date';
  }
  return errors;
};

// Overlap (and duplicate-name) detection against an existing list; ignores `ignoreId`.
export const findTermConflict = (
  terms: TermLike[],
  candidate: TermLike,
): { overlap?: TermLike; duplicate?: TermLike } => {
  const overlap = terms.find(
    (t) => t.id !== candidate.id && isValidDateOrder(t.startDate, t.endDate) &&
      (isValidDateOrder(candidate.startDate, candidate.endDate)) &&
      t.startDate <= candidate.endDate && candidate.startDate <= t.endDate,
  );
  const duplicate = terms.find((t) => t.id !== candidate.id && t.name.trim().toLowerCase() === candidate.name.trim().toLowerCase());
  return { overlap, duplicate };
};

export interface ScheduleEntry {
  id?: string;
  classId: string;
  teacherId: string;
  day: string;
  start: string;
  end: string;
}

// Conflict when the same day + overlapping time touches the same teacher OR the same class.
export const findScheduleConflict = (entries: ScheduleEntry[], candidate: ScheduleEntry): ScheduleEntry | null => {
  if (!isValidTimeOrder(candidate.start, candidate.end)) return null;
  return (
    entries.find(
      (e) =>
        e.id !== candidate.id &&
        e.day === candidate.day &&
        (e.teacherId === candidate.teacherId || e.classId === candidate.classId) &&
        timeOverlap(e.start, e.end, candidate.start, candidate.end),
    ) ?? null
  );
};

export const validateUserEdit = (u: { name: string; email: string }): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!u.name.trim()) errors.name = 'Name is required';
  const email = u.email.trim();
  if (!email) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email';
  return errors;
};