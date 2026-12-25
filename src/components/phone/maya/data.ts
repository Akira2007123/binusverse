import {
  ASSESSMENTS,
  COURSES,
  PLACES,
  SCHEDULE,
  SEMESTER_WEEKS,
  SEMESTER_WEEKS_BEFORE,
  type Course,
  type ScheduleItem,
} from "@/content/phone";

const DAY_MS = 86_400_000;

/** Satu pertemuan kelas pada tanggal tertentu. */
export type ClassMeeting = {
  item: ScheduleItem;
  course: Course;
  start: Date;
  end: Date;
  session: number;
  /** Kunci unik untuk menyimpan status absen. */
  key: string;
};

export const courseOf = (code: string) => COURSES.find((c) => c.code === code)!;

const at = (day: Date, hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
};

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** Senin di pekan tanggal d (00.00). */
const mondayOf = (d: Date) => {
  const x = startOfDay(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

/** Senin pertama semester: beberapa pekan sebelum pekan ini, supaya selalu tengah semester. */
function semesterStart(now: Date) {
  const m = mondayOf(now);
  m.setDate(m.getDate() - SEMESTER_WEEKS_BEFORE * 7);
  return m;
}

/** Pertemuan per pekan tiap mata kuliah, berurutan hari lalu jam. */
const weekly = (code: string) =>
  SCHEDULE.filter((s) => s.code === code).sort(
    (a, b) => a.day - b.day || a.start.localeCompare(b.start),
  );

/** Status kehadiran: 90% ke atas baik, di bawah 75% melewati batas. */
export const attendanceStatus = (percent: number) =>
  percent >= 90 ? "good" : percent >= 75 ? "attention" : "exceeded";

export const totalSessionsOf = (code: string) => weekly(code).length * (SEMESTER_WEEKS - 1);

/** Semua kelas pada tanggal tertentu (kosong di luar masa kuliah). */
export function classesOn(date: Date, now: Date): ClassMeeting[] {
  const start = semesterStart(now);
  const day = startOfDay(date);
  // Dibulatkan, karena sepekan bisa lebih pendek satu jam di negara yang memakai jam musim panas.
  const week = Math.round((mondayOf(day).getTime() - start.getTime()) / (7 * DAY_MS));
  if (week < 0 || week >= SEMESTER_WEEKS - 1) return [];
  return SCHEDULE.filter((s) => s.day === day.getDay())
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((item) => {
      const list = weekly(item.code);
      const idx = list.indexOf(item);
      return {
        item,
        course: courseOf(item.code),
        start: at(day, item.start),
        end: at(day, item.end),
        session: week * list.length + idx + 1,
        key: `${day.toDateString()}-${item.code}-${item.start}`,
      };
    });
}

/** Kelas yang sedang berlangsung, atau kelas berikutnya dalam 14 hari. */
export function currentOrNextClass(now: Date): { meeting: ClassMeeting; ongoing: boolean } | null {
  for (let i = 0; i < 14; i++) {
    const d = new Date(now.getTime() + i * DAY_MS);
    for (const m of classesOn(d, now)) {
      if (m.end > now) return { meeting: m, ongoing: m.start <= now };
    }
  }
  return null;
}

/** Pertemuan terakhir yang sudah dimulai untuk satu mata kuliah (untuk halaman Classroom). */
export function latestMeeting(code: string, now: Date): ClassMeeting | null {
  for (let i = 0; i < 21; i++) {
    const d = new Date(now.getTime() - i * DAY_MS);
    const list = classesOn(d, now)
      .filter((m) => m.item.code === code && m.start <= now)
      .reverse();
    if (list[0]) return list[0];
  }
  // Belum pernah ada: ambil yang pertama berikutnya.
  for (let i = 1; i < 14; i++) {
    const d = new Date(now.getTime() + i * DAY_MS);
    const m = classesOn(d, now).find((x) => x.item.code === code);
    if (m) return m;
  }
  return null;
}

/** Tanggal pertemuan ke-n suatu mata kuliah. */
export function meetingBySession(code: string, session: number, now: Date): ClassMeeting | null {
  const list = weekly(code);
  const week = Math.floor((session - 1) / list.length);
  const item = list[(session - 1) % list.length];
  if (!item) return null;
  const d = semesterStart(now);
  d.setDate(d.getDate() + week * 7 + ((item.day + 6) % 7));
  return classesOn(d, now).find((m) => m.item === item) ?? null;
}

export const topicOf = (course: Course, session: number) => {
  const t = course.topics[(session - 1) % course.topics.length] ?? "";
  return session > course.topics.length ? `${t} (lanjutan)` : t;
};

/** Tugas dengan tenggat sebenarnya, terdekat dulu. */
export function upcomingAssessments(now: Date) {
  return ASSESSMENTS.map((a) => {
    const due = startOfDay(now);
    due.setDate(due.getDate() + a.dueInDays);
    due.setHours(23, 59, 0, 0);
    return { ...a, due, course: courseOf(a.code) };
  });
}

export const placeOf = (m: ClassMeeting) => PLACES[m.item.place];

// ---------- Format tanggal dan jam (gaya aplikasi aslinya, bahasa Inggris) ----------

export const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export const gmt = (d: Date) => {
  const off = -d.getTimezoneOffset() / 60;
  return `GMT${off >= 0 ? "+" : ""}${Number.isInteger(off) ? off : off.toFixed(1)}`;
};

export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const longDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const monthYear = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

export const weekdayShort = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short" });

/** "1h 34m" atau "12m". */
export function duration(ms: number) {
  const min = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
