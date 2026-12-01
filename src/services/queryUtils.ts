import type { Student, Teacher, AttendanceRecord, AttendanceStatus } from '../types';

// ---------------------------------------------------------------------------
// Pure, framework-free query helpers shared across pages (single source of
// truth for filtering/sorting/pagination/summarising demo data). Kept pure so
// they are unit-testable and reused instead of duplicated per page.
// ---------------------------------------------------------------------------

export interface StudentQuery {
  query?: string;
  classId?: string;
  risk?: string;
  status?: string;
  sort?: keyof Pick<Student, 'name' | 'rollNumber' | 'class' | 'attendanceRate'>;
  dir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export function filterStudents(students: Student[], q: StudentQuery): Student[] {
  const term = (q.query ?? '').trim().toLowerCase();
  return students.filter((s) => {
    if (term && !(`${s.name} ${s.rollNumber} ${s.email}`.toLowerCase().includes(term))) return false;
    if (q.classId && q.classId !== 'all' && s.classId !== q.classId) return false;
    if (q.risk && q.risk !== 'all' && s.riskLevel !== q.risk) return false;
    if (q.status && q.status !== 'all' && s.status !== q.status) return false;
    return true;
  });
}

export function sortStudents(students: Student[], sort?: StudentQuery['sort'], dir: 'asc' | 'desc' = 'asc'): Student[] {
  if (!sort) return students;
  const sorted = [...students].sort((a, b) => {
    const av = a[sort];
    const bv = b[sort];
    if (typeof av === 'number' && typeof bv === 'number') return av - bv;
    return String(av).localeCompare(String(bv));
  });
  return dir === 'desc' ? sorted.reverse() : sorted;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function paginate<T>(items: T[], page = 1, pageSize = 8): Page<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: safePage, pageSize, total, totalPages };
}

export interface HeaderPage<T> extends Omit<Page<T[]>, 'items'> {
  header: T[];
  items: T[][];
}

export function paginateWithHeader<T>(rows: T[][], page = 1, pageSize = 10): HeaderPage<T> {
  const [header = [], ...data] = rows;
  return { ...paginate(data, page, pageSize), header };
}

export interface TeacherQuery {
  query?: string;
  subject?: string;
}

export function filterTeachers(teachers: Teacher[], q: TeacherQuery): Teacher[] {
  const term = (q.query ?? '').trim().toLowerCase();
  return teachers.filter((t) => {
    if (term && !(`${t.name} ${t.email} ${t.subject} ${t.department}`.toLowerCase().includes(term))) return false;
    if (q.subject && q.subject !== 'all' && t.subject !== q.subject) return false;
    return true;
  });
}

export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  marked: number;
  rate: number;
}

export function summarizeAttendance(records: Pick<AttendanceRecord, 'status'>[]): AttendanceSummary {
  let present = 0, absent = 0, late = 0, excused = 0;
  for (const r of records) {
    const s = String(r.status).toLowerCase() as AttendanceStatus;
    if (s === 'present') present++;
    else if (s === 'absent') absent++;
    else if (s === 'late') late++;
    else if (s === 'excused') excused++;
  }
  // Documented attendance-rate rule (single source of truth):
  //   - `marked` = every recorded status for the selection.
  //   - rate = (present + late) / (present + absent + late) * 100.
  //   - Excused absences are EXCLUDED from the denominator (an excused day is not
  //     penalized), though they still count in `marked` and are reported separately.
  //   - If nobody is applicable (no present/absent/late, e.g. all excused or empty), rate = 0.
  const marked = present + absent + late + excused;
  const applicable = present + absent + late;
  const rate = applicable === 0 ? 0 : Math.round(((present + late) / applicable) * 100);
  return { present, absent, late, excused, marked, rate };
}

// RFC 4180 CSV builder: quotes fields containing comma/quote/newline and escapes inner quotes.
export function buildCsv(rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

// Group attendance records by classId and summarize each group.
export function summarizeByClass(
  records: Array<Pick<AttendanceRecord, 'classId' | 'status'>>,
): Record<string, AttendanceSummary> {
  const groups: Record<string, Array<Pick<AttendanceRecord, 'status'>>> = {};
  for (const r of records) {
    if (!groups[r.classId]) groups[r.classId] = [];
    groups[r.classId].push({ status: r.status });
  }
  const out: Record<string, AttendanceSummary> = {};
  for (const [cid, list] of Object.entries(groups)) out[cid] = summarizeAttendance(list);
  return out;
}

// Inclusive date-range filter; works on ISO (YYYY-MM-DD) strings (lexicographic == chronological).
export function filterByDateRange<T extends { date: string }>(records: T[], startISO: string, endISO: string): T[] {
  return records.filter((r) => r.date >= startISO && r.date <= endISO);
}
