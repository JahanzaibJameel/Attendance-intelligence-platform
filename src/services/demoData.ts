import type { Student, Teacher, Class, AttendanceRecord, AttendanceStatus, Notification, Holiday, UserRole } from '../types';
import { filterStudents, sortStudents, paginate, type StudentQuery, type Page } from './queryUtils';
import { validateTerm, findTermConflict, isValidISODate, findScheduleConflict, isValidTimeOrder } from './validation';

// ---------------------------------------------------------------------------
// Frontend demo data-service.
// Deterministic in-memory data behind an async (fetch-like) API so pages wire
// real loading/empty/error states and shared business logic — WITHOUT a backend
// or any claim of persistence/authentication. Resets on reload.
// ---------------------------------------------------------------------------

const FIRST = ['Ali', 'Ahmed', 'Fatima', 'Ayesha', 'Hassan', 'Zainab', 'Maryam', 'Omar', 'Usman', 'Sara', 'Bilal', 'Hina'];
const LAST = ['Khan', 'Ahmed', 'Raza', 'Shah', 'Malik', 'Baig', 'Sheikh', 'Mirza', 'Qureshi'];

const CLASS_SPECS = [
  { grade: '10', section: 'A', room: 'Room 101', subject: 'Mathematics' },
  { grade: '10', section: 'B', room: 'Room 102', subject: 'Physics' },
  { grade: '11', section: 'A', room: 'Room 201', subject: 'Chemistry' },
  { grade: '11', section: 'B', room: 'Room 202', subject: 'Biology' },
  { grade: '12', section: 'A', room: 'Room 301', subject: 'Computer Science' },
  { grade: '12', section: 'B', room: 'Room 302', subject: 'English' },
];

const DEPARTMENTS = ['Science', 'Mathematics', 'Humanities'];

const classes: Class[] = CLASS_SPECS.map((spec, i) => {
  const id = `class_${spec.grade}${spec.section.toLowerCase()}`;
  return {
    id,
    name: `${spec.grade}`,
    grade: spec.grade,
    section: spec.section,
    teacherId: `teacher_${i + 1}`,
    totalStudents: 4,
    academicYear: '2024-2025',
    capacity: 25,
    currentEnrollment: 4,
    schedule: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => ({
      day,
      startTime: `0${8 + i}:00`,
      endTime: `0${9 + i}:00`,
      room: spec.room,
    })),
    status: 'active',
    createdAt: '2024-01-15T00:00:00.000Z',
    updatedAt: '2024-01-15T00:00:00.000Z',
  };
});

const teachers: Teacher[] = CLASS_SPECS.map((spec, i) => ({
  id: `teacher_${i + 1}`,
  name: `${i === 0 ? 'Mrs. Sarah' : i === 1 ? 'Mr. Michael' : i === 2 ? 'Mrs. Emily' : i === 3 ? 'Mr. James' : i === 4 ? 'Ms. Aisha' : 'Mr. David'} ${
    ['Johnson', 'Brown', 'Davis', 'Wilson', 'Kamal', 'Lee'][i]
  }`,
  email: `teacher${i + 1}@school.edu`,
  phone: `0300-123450${i}`,
  subject: spec.subject,
  department: DEPARTMENTS[i % DEPARTMENTS.length],
  status: 'active',
  classesCount: 1,
  joinedDate: '2020-08-01',
}));

const RISKS: Array<Student['riskLevel']> = ['low', 'low', 'medium', 'low', 'high', 'critical'];

const students: Student[] = (() => {
  const out: Student[] = [];
  let seq = 0;
  CLASS_SPECS.forEach((spec, ci) => {
    const classId = `class_${spec.grade}${spec.section.toLowerCase()}`;
    for (let s = 0; s < 4; s++) {
      seq += 1;
      const attendanceRate = [92, 74, 58, 96][s];
      out.push({
        id: `student_${seq}`,
        name: `${FIRST[(seq - 1) % FIRST.length]} ${LAST[(seq - 1) % LAST.length]}`,
        email: `student${seq}@school.edu`,
        phone: `0300-1234${String(100 + seq).slice(0, 3)}`,
        rollNumber: `R${String(seq).padStart(3, '0')}`,
        classId,
        class: spec.grade,
        section: spec.section,
        enrollmentDate: '2024-01-15',
        status: 'active',
        attendanceRate,
        attendance: `${attendanceRate}%`,
        riskLevel: RISKS[(ci + s) % RISKS.length],
        lastSeen: `${(seq % 5) + 1} days ago`,
        academicPerformance: 70 + ((seq * 3) % 30),
        createdAt: '2024-01-15T00:00:00.000Z',
        updatedAt: '2024-01-15T00:00:00.000Z',
      });
    }
  });
  return out;
})();

const notifications: Notification[] = [
  { id: 'n1', type: 'alert', title: 'Low attendance alert', message: 'Grade 11B attendance dropped below 70% this week.', timestamp: '10 min ago', read: false, link: '/alerts' },
  { id: 'n2', type: 'attendance', title: 'Attendance pending', message: 'Register for Grade 10A is not marked for today.', timestamp: '1 hour ago', read: false, link: '/attendance?class=class_10a' },
  { id: 'n3', type: 'report', title: 'Weekly report ready', message: 'The weekly attendance report is available to download.', timestamp: '3 hours ago', read: false, link: '/reports' },
  { id: 'n4', type: 'system', title: 'New student enrolled', message: 'Ayesha Khan was enrolled into Grade 12A.', timestamp: 'Yesterday', read: true, link: '/students' },
  { id: 'n5', type: 'system', title: 'Holiday ahead', message: 'Pakistan Day (23 Mar) will skip attendance.', timestamp: '2 days ago', read: true, link: '/settings' },
];

// --- Additional demo entities (subjects, terms, holidays, users, alerts) ---
export interface Subject { id: string; name: string; code: string; classId: string; teacherId: string; }
export interface Term { id: string; name: string; startDate: string; endDate: string; status: 'active' | 'upcoming' | 'completed'; }
export interface UserRow { id: string; name: string; email: string; role: UserRole; status: 'active' | 'inactive'; lastActive: string; }
export interface DerivedAlert { id: string; title: string; message: string; severity: 'high' | 'medium' | 'low'; classId: string; studentId?: string; status: AlertStatus; evidence: AlertEvidence; }
export type AlertStatus = 'active' | 'acknowledged' | 'dismissed';
export interface AlertEvidence { attendanceRate: number; attendance: string; className: string; riskLevel: Student['riskLevel']; lastSeen: string; }

const SUBJECT_CODE: Record<string, string> = {
  Mathematics: 'MATH', Physics: 'PHY', Chemistry: 'CHEM', Biology: 'BIO', 'Computer Science': 'CS', English: 'ENG',
};

let subjects: Subject[] = CLASS_SPECS.map((spec, i) => ({
  id: `subject_${i + 1}`,
  name: spec.subject,
  code: SUBJECT_CODE[spec.subject] ?? spec.subject.slice(0, 4).toUpperCase(),
  classId: `class_${spec.grade}${spec.section.toLowerCase()}`,
  teacherId: `teacher_${i + 1}`,
}));

let terms: Term[] = [
  { id: 'term_1', name: 'Term 1 (Jan – Apr)', startDate: '2024-01-15', endDate: '2024-04-30', status: 'active' },
  { id: 'term_2', name: 'Term 2 (May – Aug)', startDate: '2024-05-01', endDate: '2024-08-31', status: 'upcoming' },
  { id: 'term_3', name: 'Term 3 (Sep – Dec)', startDate: '2024-09-01', endDate: '2024-12-20', status: 'completed' },
];

const DEFAULT_HOLIDAYS: Holiday[] = [
  { id: 'h1', date: '2024-03-23', name: 'Pakistan Day', type: 'national', recurring: true, description: 'National holiday' },
  { id: 'h2', date: '2024-04-10', name: 'Eid-ul-Fitr', type: 'national', recurring: false },
  { id: 'h3', date: '2024-08-14', name: 'Independence Day', type: 'national', recurring: true },
];

let holidays: Holiday[] = DEFAULT_HOLIDAYS.map((h) => ({ ...h }));

const DEFAULT_USERS: UserRow[] = [
  ...[0, 1, 2, 3, 4, 5].map((i) => ({
    id: `teacher_${i + 1}`,
    name: teachers[i].name,
    email: teachers[i].email,
    role: 'teacher' as UserRole,
    status: 'active' as const,
    lastActive: `${i + 1}h ago`,
  })),
  { id: 'user_admin', name: 'Admin User', email: 'admin@example.com', role: 'admin' as UserRole, status: 'active' as const, lastActive: 'Just now' },
  { id: 'user_student_1', name: 'Student User', email: 'student@example.com', role: 'student' as UserRole, status: 'active' as const, lastActive: '10m ago' },
];

const users: UserRow[] = DEFAULT_USERS.map((u) => ({ ...u }));

export interface AttendanceCorrection {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  previousStatus: AttendanceStatus;
  newStatus: AttendanceStatus;
  reason: string;
  correctedAt: string;
}

let corrections: AttendanceCorrection[] = [];

// Timetable entries — the single canonical source for class/teacher schedules.
export interface TimetableEntry {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  day: string;
  start: string;
  end: string;
  room: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const classLabelOf = (id: string): string => {
  const c = classes.find((x) => x.id === id);
  return c ? `Grade ${c.grade}-${c.section}` : id;
};

let timetable: TimetableEntry[] = classes.flatMap((c) => {
  const subject = subjects.find((s) => s.classId === c.id) ?? subjects[0];
  return c.schedule.map((s, si) => ({
    id: `tte_${c.id}_${si}`,
    classId: c.id,
    subjectId: subject ? subject.id : '',
    teacherId: c.teacherId ?? '',
    day: s.day,
    start: s.startTime,
    end: s.endTime,
    room: s.room,
  }));
});

const deriveAlerts = (): DerivedAlert[] => {
  const out: DerivedAlert[] = [];
  for (const s of students) {
    if (s.riskLevel === 'high') out.push({ id: `al_${s.id}_high`, title: `${s.name} — high risk`, message: `Attendance ${s.attendance} in Class ${s.class}-${s.section}.`, severity: 'medium', classId: s.classId, studentId: s.id, status: alertStatus.get(`al_${s.id}_high`) ?? 'active', evidence: { attendanceRate: s.attendanceRate, attendance: s.attendance, className: `${s.class}-${s.section}`, riskLevel: s.riskLevel, lastSeen: s.lastSeen } });
    else if (s.riskLevel === 'critical') out.push({ id: `al_${s.id}_crit`, title: `${s.name} — critical risk`, message: `Attendance ${s.attendance} in Class ${s.class}-${s.section}. Needs intervention.`, severity: 'high', classId: s.classId, studentId: s.id, status: alertStatus.get(`al_${s.id}_crit`) ?? 'active', evidence: { attendanceRate: s.attendanceRate, attendance: s.attendance, className: `${s.class}-${s.section}`, riskLevel: s.riskLevel, lastSeen: s.lastSeen } });
  }
  return out;
};

// In-session mutable store for demo interactions (NOT persisted).
const marks = new Map<string, Record<string, AttendanceStatus>>();
const alertStatus = new Map<string, AlertStatus>();
let notifs: Notification[] = notifications.map((n) => ({ ...n }));

const delay = (ms = 140) => new Promise((res) => setTimeout(res, ms));

function hashDate(date: string): number {
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function defaultStatus(seqInClass: number, date: string): AttendanceStatus {
  const n = (seqInClass * 7 + hashDate(date)) % 10;
  if (n === 0) return 'absent';
  if (n === 1) return 'late';
  if (n === 2) return 'excused';
  return 'present';
}

export const demoData = {
  async listStudents(query: StudentQuery = {}): Promise<Page<Student>> {
    await delay();
    const filtered = filterStudents(students, query);
    const sorted = sortStudents(filtered, query.sort, query.dir);
    return paginate(sorted, query.page, query.pageSize);
  },
  async listClasses(): Promise<Class[]> {
    await delay();
    return classes;
  },
  async getClass(id: string): Promise<Class | undefined> {
    await delay();
    return classes.find((c) => c.id === id);
  },
  async getStudent(id: string): Promise<Student | undefined> {
    await delay();
    return students.find((s) => s.id === id);
  },
  async listStudentsByClass(classId: string): Promise<Student[]> {
    await delay();
    return students.filter((s) => s.classId === classId);
  },
  async listTeachers(): Promise<Teacher[]> {
    await delay();
    return teachers;
  },
  async getTeacher(id: string): Promise<Teacher | undefined> {
    await delay();
    return teachers.find((t) => t.id === id);
  },
  async teacherClasses(teacherId: string): Promise<Class[]> {
    await delay();
    return classes.filter((c) => c.teacherId === teacherId);
  },

  async getRegister(classId: string, date: string): Promise<Array<{ student: Student; status: AttendanceStatus }>> {
    await delay();
    const key = `${classId}|${date}`;
    const store = marks.get(key) ?? {};
    return students
      .filter((s) => s.classId === classId)
      .map((student, idx) => ({ student, status: store[student.id] ?? defaultStatus(idx, date) }));
  },
  async saveRegister(classId: string, date: string, entries: Array<{ studentId: string; status: AttendanceStatus }>): Promise<AttendanceRecord[]> {
    await delay(120);
    const key = `${classId}|${date}`;
    const now = new Date().toISOString();
    const saved: AttendanceRecord[] = entries.map((e) => ({
      id: `att_${e.studentId}_${date}`,
      studentId: e.studentId,
      classId,
      date,
      status: e.status,
      markedBy: 'teacher_1',
      timestamp: now,
      createdAt: now,
      updatedAt: now,
    }));
    marks.set(key, { ...marks.get(key), ...Object.fromEntries(entries.map((e) => [e.studentId, e.status])) });
    return saved;
  },

  async listNotifications(): Promise<Notification[]> {
    await delay();
    return notifs;
  },
  async setNotificationRead(id: string, read = true): Promise<void> {
    notifs = notifs.map((n) => (n.id === id ? { ...n, read } : n));
  },
  async setAllNotificationsRead(): Promise<void> {
    notifs = notifs.map((n) => ({ ...n, read: true }));
  },
  async clearNotifications(): Promise<void> {
    notifs = [];
  },

  async listSubjects(): Promise<Subject[]> { await delay(); return subjects; },
  async getSubject(id: string): Promise<Subject | undefined> { await delay(); return subjects.find((s) => s.id === id); },
  async listTerms(): Promise<Term[]> { await delay(); return terms; },
  async listHolidays(): Promise<Holiday[]> { await delay(); return holidays; },
  async listUsers(): Promise<UserRow[]> { await delay(); return users; },
  async listAlerts(): Promise<DerivedAlert[]> { await delay(); return deriveAlerts(); },
  async setAlertStatus(id: string, status: AlertStatus): Promise<void> { alertStatus.set(id, status); },
  async setAllAlertsStatus(status: AlertStatus): Promise<void> { for (const a of deriveAlerts()) alertStatus.set(a.id, status); },
  async listTimetable(classId?: string): Promise<TimetableEntry[]> { await delay(); return classId ? timetable.filter((t) => t.classId === classId) : timetable; },
  async timetable(classId: string): Promise<TimetableEntry[]> { await delay(); return timetable.filter((t) => t.classId === classId); },
  async teacherTimetable(teacherId: string): Promise<Array<{ className: string; entries: TimetableEntry[] }>> {
    await delay();
    const byClass = new Map<string, TimetableEntry[]>();
    for (const t of timetable.filter((x) => x.teacherId === teacherId)) {
      if (!byClass.has(t.classId)) byClass.set(t.classId, []);
      byClass.get(t.classId)!.push(t);
    }
    return Array.from(byClass.entries()).map(([classId, entries]) => ({ className: classLabelOf(classId), entries }));
  },
  async addTimetableEntry(input: TimetableEntry): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    if (!classes.some((c) => c.id === input.classId)) return { ok: false, error: 'Select a valid class' };
    if (!subjects.some((s) => s.id === input.subjectId)) return { ok: false, error: 'Select a valid subject' };
    if (!teachers.some((t) => t.id === input.teacherId)) return { ok: false, error: 'Select a valid teacher' };
    if (!DAYS.includes(input.day)) return { ok: false, error: 'Select a valid day' };
    if (!isValidTimeOrder(input.start, input.end)) return { ok: false, error: 'End time must be after start time' };
    if (findScheduleConflict(timetable, input)) return { ok: false, error: 'Conflicts with another lesson for this teacher/class' };
    timetable = [...timetable, input];
    return { ok: true };
  },
  async updateTimetableEntry(id: string, patch: TimetableEntry): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const merged = { ...patch, id };
    if (!DAYS.includes(merged.day)) return { ok: false, error: 'Select a valid day' };
    if (!isValidTimeOrder(merged.start, merged.end)) return { ok: false, error: 'End time must be after start time' };
    if (findScheduleConflict(timetable, merged)) return { ok: false, error: 'Conflicts with another lesson for this teacher/class' };
    timetable = timetable.map((t) => (t.id === id ? merged : t));
    return { ok: true };
  },
  async deleteTimetableEntry(id: string): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    timetable = timetable.filter((t) => t.id !== id);
    return { ok: true };
  },
  async addSubject(input: Subject): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const name = input.name.trim();
    const code = input.code.trim();
    if (!name || !code) return { ok: false, error: 'Name and code are required' };
    if (!classes.some((c) => c.id === input.classId)) return { ok: false, error: 'Select a valid class' };
    if (!teachers.some((t) => t.id === input.teacherId)) return { ok: false, error: 'Select a valid teacher' };
    if (subjects.some((s) => s.name.toLowerCase() === name.toLowerCase() || s.code.toLowerCase() === code.toLowerCase())) return { ok: false, error: 'Duplicate subject name or code' };
    subjects = [...subjects, { ...input, name, code }];
    return { ok: true };
  },
  async updateSubject(id: string, patch: Subject): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const merged = { ...patch, id };
    const name = merged.name.trim();
    const code = merged.code.trim();
    if (!name || !code) return { ok: false, error: 'Name and code are required' };
    if (subjects.some((s) => s.id !== id && (s.name.toLowerCase() === name.toLowerCase() || s.code.toLowerCase() === code.toLowerCase()))) return { ok: false, error: 'Duplicate subject name or code' };
    subjects = subjects.map((s) => (s.id === id ? { ...merged, name, code } : s));
    return { ok: true };
  },
  async deleteSubject(id: string): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    if (timetable.some((t) => t.subjectId === id)) return { ok: false, error: 'Referenced by timetable entries — remove those lessons first' };
    subjects = subjects.filter((s) => s.id !== id);
    return { ok: true };
  },

  async reportDaily(classId: string, date: string): Promise<{ date: string; rows: Array<Array<string | number>> }> {
    await delay();
    const reg = await this.getRegister(classId, date);
    const rows: Array<Array<string | number>> = [['Student', 'Roll', 'Class', 'Date', 'Status']];
    for (const r of reg) rows.push([r.student.name, r.student.rollNumber, `${r.student.class}-${r.student.section}`, date, r.status]);
    return { date, rows };
  },
  async reportClassSummary(): Promise<Array<Array<string | number>>> {
    await delay();
    const rows: Array<Array<string | number>> = [['Class', 'Students', 'Avg attendance', 'At risk']];
    for (const c of classes) {
      const list = students.filter((s) => s.classId === c.id);
      const avg = list.length ? Math.round(list.reduce((a, s) => a + s.attendanceRate, 0) / list.length) : 0;
      const atRisk = list.filter((s) => s.riskLevel === 'high' || s.riskLevel === 'critical').length;
      rows.push([`${c.grade}-${c.section}`, list.length, `${avg}%`, atRisk]);
    }
    return rows;
  },
  async reportStudentHistory(studentId: string, days = 14): Promise<{ student: Student; rows: Array<Array<string | number>> } | null> {
    await delay();
    const student = students.find((s) => s.id === studentId);
    if (!student) return null;
    const dates: string[] = [];
    const today = new Date();
    for (let d = 0; d < days; d++) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - d);
      dates.push(dt.toISOString().split('T')[0]);
    }
    const byDate: Record<string, AttendanceStatus> = {};
    await Promise.all(dates.map(async (date) => {
      const reg = await this.getRegister(student.classId, date);
      const mine = reg.find((r) => r.student.id === studentId);
      byDate[date] = mine ? mine.status : 'present';
    }));
    const rows: Array<Array<string | number>> = [['Date', 'Student', 'Roll', 'Status']];
    for (const date of dates.slice().reverse()) rows.push([date, student.name, student.rollNumber, byDate[date]]);
    return { student, rows };
  },

  // --- Users (demo session) ---
  async updateUser(id: string, patch: Partial<Pick<UserRow, 'name' | 'email' | 'role' | 'status'>>): Promise<UserRow | null> {
    await delay(120);
    const u = users.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, patch);
    return { ...u };
  },

  // --- Academic terms (demo session) ---
  async addTerm(input: Term): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const errors = validateTerm(input);
    if (Object.keys(errors).length) return { ok: false, error: errors[Object.keys(errors)[0]] };
    const { overlap, duplicate } = findTermConflict(terms, input);
    if (duplicate) return { ok: false, error: 'A term with this name already exists' };
    if (overlap) return { ok: false, error: `Overlaps "${overlap.name}"` };
    terms = [...terms, input];
    return { ok: true };
  },
  async updateTerm(id: string, patch: Term): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const merged = { ...patch, id };
    const errors = validateTerm(merged);
    if (Object.keys(errors).length) return { ok: false, error: errors[Object.keys(errors)[0]] };
    const { overlap, duplicate } = findTermConflict(terms, merged);
    if (duplicate) return { ok: false, error: 'A term with this name already exists' };
    if (overlap) return { ok: false, error: `Overlaps "${overlap.name}"` };
    terms = terms.map((t) => (t.id === id ? merged : t));
    return { ok: true };
  },
  async deleteTerm(id: string): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const referenced = classes.some((c) => c.academicYear === terms.find((t) => t.id === id)?.name);
    if (referenced) return { ok: false, error: 'Referenced by a class — reassign it first' };
    terms = terms.filter((t) => t.id !== id);
    return { ok: true };
  },

  // --- Holidays (demo session) ---
  async addHoliday(input: Holiday): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    if (!input.name.trim()) return { ok: false, error: 'Name is required' };
    if (!isValidISODate(input.date)) return { ok: false, error: 'Valid date required' };
    if (holidays.some((h) => h.date === input.date || h.name.trim().toLowerCase() === input.name.trim().toLowerCase())) {
      return { ok: false, error: 'A holiday with this date or name already exists' };
    }
    holidays = [...holidays, input];
    return { ok: true };
  },
  async updateHoliday(id: string, patch: Holiday): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    const merged = { ...patch, id };
    if (!merged.name.trim()) return { ok: false, error: 'Name is required' };
    if (!isValidISODate(merged.date)) return { ok: false, error: 'Valid date required' };
    if (holidays.some((h) => h.id !== id && (h.date === merged.date || h.name.trim().toLowerCase() === merged.name.trim().toLowerCase()))) {
      return { ok: false, error: 'A holiday with this date or name already exists' };
    }
    holidays = holidays.map((h) => (h.id === id ? merged : h));
    return { ok: true };
  },
  async deleteHoliday(id: string): Promise<{ ok: boolean; error?: string }> {
    await delay(120);
    holidays = holidays.filter((h) => h.id !== id);
    return { ok: true };
  },

  // --- Attendance corrections (demo session) ---
  async correctAttendance(classId: string, date: string, studentId: string, newStatus: AttendanceStatus, reason: string): Promise<{ ok: boolean; error?: string; reason?: string }> {
    await delay(120);
    const student = students.find((s) => s.id === studentId && s.classId === classId);
    if (!student) return { ok: false, error: 'Student not found in this class' };
    if (!isValidISODate(date)) return { ok: false, error: 'Valid date required' };
    if (!['present', 'absent', 'late', 'excused'].includes(newStatus)) return { ok: false, error: 'Invalid status' };
    const key = `${classId}|${date}`;
    const store = marks.get(key) ?? {};
    const previousStatus: AttendanceStatus = store[studentId] ?? 'present';
    marks.set(key, { ...store, [studentId]: newStatus });
    corrections = [
      { id: `corr_${studentId}_${date}_${Date.now()}`, studentId, classId, date, previousStatus, newStatus, reason, correctedAt: new Date().toISOString() },
      ...corrections,
    ];
    return { ok: true, reason: previousStatus };
  },
  async listCorrections(): Promise<AttendanceCorrection[]> {
    await delay();
    return corrections;
  },
};

export type DemoData = typeof demoData;
export { students as allStudents, teachers as allTeachers, classes as allClasses, subjects as allSubjects };
