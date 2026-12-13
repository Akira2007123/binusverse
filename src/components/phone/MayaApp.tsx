"use client";

import { useState } from "react";
import {
  ANNOUNCEMENTS,
  COURSES,
  DAYS,
  DAYS_LONG,
  MAYA_TABS,
  MAYA_TEXT,
  PHONE,
  SCHEDULE,
  STUDENT,
  type ScheduleItem,
} from "@/content/phone";
import { ZONES } from "@/content/zones";
import { useExplorerStore } from "@/stores/explorerStore";
import { usePhoneStore, type MayaTab } from "@/stores/phoneStore";
import {
  BookIcon,
  CalendarIcon,
  ChevronIcon,
  ClockIcon,
  HomeIcon,
  InfoIcon,
  MayaAppIcon,
  PinIcon,
  TaskIcon,
  UserIcon,
} from "./icons";

const TAB_ICONS: Record<MayaTab, typeof HomeIcon> = {
  beranda: HomeIcon,
  jadwal: CalendarIcon,
  kuliah: BookIcon,
  profil: UserIcon,
};

const courseOf = (code: string) => COURSES.find((c) => c.code === code);

/** "07.20" jadi menit sejak tengah malam. */
const minutes = (t: string) => {
  const [h = 0, m = 0] = t.split(".").map(Number);
  return h * 60 + m;
};

function greeting(hour: number) {
  const g = MAYA_TEXT.greeting;
  if (hour < 11) return g.pagi;
  if (hour < 15) return g.siang;
  if (hour < 18) return g.sore;
  return g.malam;
}

/** Kelas berikutnya dari sekarang: sisa hari ini, lalu hari kuliah terdekat. */
function nextClass(now: Date): { item: ScheduleItem; dayOffset: number } | null {
  const today = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let offset = 0; offset < 7; offset++) {
    const day = (today + offset) % 7;
    const items = SCHEDULE.filter((s) => s.day === day && (offset > 0 || minutes(s.end) > nowMin));
    if (items.length) return { item: items[0]!, dayOffset: offset };
  }
  return null;
}

function Chip({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "orange" | "blue" | "green";
}) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    orange: "bg-orange-100 text-orange-700",
    blue: "bg-sky-100 text-sky-800",
    green: "bg-emerald-100 text-emerald-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 px-1 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
      {children}
    </h3>
  );
}

function ClassCard({ item, compact = false }: { item: ScheduleItem; compact?: boolean }) {
  const course = courseOf(item.code);
  return (
    <div className="flex gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
      <span
        className="w-1 shrink-0 rounded-full"
        style={{ background: course?.color ?? "#94a3b8" }}
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
          <ClockIcon className="h-3.5 w-3.5" />
          {item.start} – {item.end}
        </p>
        <p className="mt-0.5 text-[13px] leading-snug font-bold text-slate-900">
          {course?.name ?? item.code}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {item.code} · {item.classCode}
          {!compact && course ? ` · ${course.lecturer}` : ""}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-700">
            <PinIcon className="h-3.5 w-3.5 text-orange-500" />
            {item.room}
          </span>
          <Chip tone={item.mode === "Online" ? "blue" : "green"}>{item.mode}</Chip>
          {!compact && <Chip>{item.kind}</Chip>}
        </div>
      </div>
    </div>
  );
}

function Beranda({ now }: { now: Date }) {
  const setTab = usePhoneStore((s) => s.setTab);
  const zone = useExplorerStore((s) => s.currentZone);
  const area = useExplorerStore((s) => s.currentArea);
  const zoneName = ZONES.find((z) => z.id === zone)?.name ?? "";
  const next = nextClass(now);
  const tasks = COURSES.filter((c) => c.task);

  return (
    <div className="flex flex-col gap-4 p-3 short:grid short:grid-cols-2 short:items-start">
      <div className="rounded-2xl bg-gradient-to-br from-[#0b6bc2] to-[#003a6b] p-4 text-white shadow-md">
        <p className="text-xs text-sky-100">{greeting(now.getHours())},</p>
        <p className="text-lg leading-tight font-extrabold">{STUDENT.name}</p>
        <p className="mt-1 text-[11px] text-sky-100/90">
          {STUDENT.major} · {STUDENT.semester.split(" · ")[0]}
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/12 px-3 py-2 ring-1 ring-white/15">
          <PinIcon className="h-4 w-4 shrink-0 text-orange-300" />
          <div className="min-w-0">
            <p className="text-[10px] text-sky-100/85">{MAYA_TEXT.location}</p>
            <p className="truncate text-xs font-semibold" aria-live="polite">
              {zoneName}
              {area ? ` · ${area}` : ""}
            </p>
          </div>
        </div>
      </div>

      <section>
        <SectionTitle>
          {MAYA_TEXT.nextClass}
          {next && next.dayOffset > 0 && (
            <span className="ml-1 font-semibold text-orange-600 normal-case">
              · {next.dayOffset === 1 ? MAYA_TEXT.tomorrow : DAYS_LONG[next.item.day]}
            </span>
          )}
        </SectionTitle>
        {next ? (
          <button type="button" onClick={() => setTab("jadwal")} className="block w-full text-left">
            <ClassCard item={next.item} compact />
          </button>
        ) : (
          <p className="rounded-2xl bg-white p-3 text-xs text-slate-500">
            {MAYA_TEXT.noClassToday}
          </p>
        )}
      </section>

      <section className="short:col-span-2">
        <SectionTitle>{MAYA_TEXT.task}</SectionTitle>
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          {tasks.map((c) => (
            <li key={c.code}>
              <button
                type="button"
                onClick={() => setTab("kuliah")}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-slate-50"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ background: c.color }}
                >
                  <TaskIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-900">
                    {c.task!.title}
                  </span>
                  <span className="block truncate text-[11px] text-slate-500">
                    {c.code} · {c.name}
                  </span>
                </span>
                <span className="shrink-0 text-[10px] font-semibold text-orange-600">
                  {c.task!.due}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="short:col-span-2">
        <SectionTitle>{MAYA_TEXT.announcements}</SectionTitle>
        <ul className="flex flex-col gap-2 short:grid short:grid-cols-3 short:items-start">
          {ANNOUNCEMENTS.map((a) => (
            <li
              key={a.title}
              className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70"
            >
              <div className="flex items-center justify-between gap-2">
                <Chip tone="orange">{a.tag}</Chip>
                <span className="text-[10px] text-slate-400">{a.when}</span>
              </div>
              <p className="mt-1.5 text-xs leading-snug font-bold text-slate-900">{a.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{a.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <Disclaimer className="short:col-span-2" />
    </div>
  );
}

function Jadwal({ now }: { now: Date }) {
  const today = now.getDay();
  // Hari Minggu libur: tampilkan Senin.
  const [day, setDay] = useState(today === 0 ? 1 : today);
  // Tanggal tiap hari di pekan ini (Senin sampai Sabtu); hari Minggu = pekan depan.
  const monday = new Date(now);
  monday.setDate(now.getDate() + (today === 0 ? 1 : 1 - today));
  const items = SCHEDULE.filter((s) => s.day === day);

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-sm font-extrabold text-slate-900">{MAYA_TEXT.scheduleTitle}</h3>
        <span className="text-[11px] text-slate-500">
          {monday.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
        </span>
      </div>
      <div role="tablist" aria-label={MAYA_TEXT.scheduleTitle} className="grid grid-cols-6 gap-1">
        {[1, 2, 3, 4, 5, 6].map((d) => {
          const date = new Date(monday);
          date.setDate(monday.getDate() + d - 1);
          const active = d === day;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDay(d)}
              className={`flex flex-col items-center rounded-xl py-1.5 transition ${
                active
                  ? "bg-[#003a6b] text-white shadow"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-[10px] font-semibold">{DAYS[d]}</span>
              <span className="text-sm font-bold">{date.getDate()}</span>
              <span
                className={`mt-0.5 h-1 w-1 rounded-full ${
                  d === today ? (active ? "bg-orange-300" : "bg-orange-500") : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>
      <p className="px-1 text-xs font-bold text-slate-700">{DAYS_LONG[day]}</p>
      {items.length ? (
        <ul className="flex flex-col gap-2 short:grid short:grid-cols-2">
          {items.map((s) => (
            <li key={`${s.day}-${s.start}`}>
              <ClassCard item={s} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-white p-4 text-center text-xs text-slate-500">
          {MAYA_TEXT.scheduleEmpty}
        </p>
      )}
    </div>
  );
}

function Kuliah() {
  const [openCode, setOpenCode] = useState<string | null>(null);
  const total = COURSES.reduce((n, c) => n + c.credits, 0);
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-sm font-extrabold text-slate-900">{MAYA_TEXT.coursesTitle}</h3>
        <span className="text-[11px] text-slate-500">
          {total} {MAYA_TEXT.credits}
        </span>
      </div>
      <ul className="flex flex-col gap-2 short:grid short:grid-cols-2 short:items-start">
        {COURSES.map((c) => {
          const open = openCode === c.code;
          const pct = Math.round((c.session / c.totalSessions) * 100);
          return (
            <li
              key={c.code}
              className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70"
            >
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenCode(open ? null : c.code)}
                className="flex w-full items-start gap-2.5 p-3 text-left"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-extrabold text-white"
                  style={{ background: c.color }}
                >
                  {c.credits}
                  <span className="sr-only"> {MAYA_TEXT.credits}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold text-slate-500">{c.code}</span>
                  <span className="block text-[13px] leading-snug font-bold text-slate-900">
                    {c.name}
                  </span>
                  <span className="mt-1.5 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${pct}%`, background: c.color }}
                      />
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                      {MAYA_TEXT.session} {c.session}/{c.totalSessions}
                    </span>
                  </span>
                </span>
                <ChevronIcon
                  className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}
                />
              </button>
              {open && (
                <dl className="grid gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 text-[11px]">
                  <div>
                    <dt className="text-slate-500">{MAYA_TEXT.lecturer}</dt>
                    <dd className="font-semibold text-slate-800">{c.lecturer}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{MAYA_TEXT.nextTopic}</dt>
                    <dd className="font-semibold text-slate-800">{c.nextTopic}</dd>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <dt className="text-slate-500">{MAYA_TEXT.attendance}</dt>
                      <dd
                        className={`font-bold ${c.attendance >= 90 ? "text-emerald-600" : "text-orange-600"}`}
                      >
                        {c.attendance}%
                      </dd>
                    </div>
                    {c.task && (
                      <div className="min-w-0">
                        <dt className="text-slate-500">{MAYA_TEXT.task}</dt>
                        <dd className="font-semibold text-slate-800">
                          {c.task.title} <span className="text-orange-600">· {c.task.due}</span>
                        </dd>
                      </div>
                    )}
                  </div>
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Profil() {
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex flex-col items-center rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/70">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-300 to-orange-500 text-xl font-extrabold text-white shadow">
          CB
        </span>
        <p className="mt-2 text-base font-extrabold text-slate-900">{STUDENT.name}</p>
        <p className="text-[11px] text-slate-500">
          {MAYA_TEXT.studentId}: {STUDENT.id}
        </p>
        <div className="mt-3 grid w-full grid-cols-3 gap-1.5">
          {STUDENT.stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-50 py-2 ring-1 ring-slate-100">
              <p className="text-sm font-extrabold text-[#003a6b]">{s.value}</p>
              <p className="text-[10px] text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
      <dl className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white text-xs shadow-sm ring-1 ring-slate-200/70">
        {[
          ["Program studi", STUDENT.major],
          ["Fakultas", STUDENT.faculty],
          ["Kampus", STUDENT.campus],
          ["Periode", STUDENT.semester],
          [MAYA_TEXT.advisor, STUDENT.advisor],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 px-3 py-2.5">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-semibold text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
      <Disclaimer title />
    </div>
  );
}

function Disclaimer({ title = false, className = "" }: { title?: boolean; className?: string }) {
  return (
    <div
      className={`${className} flex gap-2 rounded-2xl bg-amber-50 p-3 text-[11px] leading-snug text-amber-900 ring-1 ring-amber-200/70`}
    >
      <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p>
        {title && <span className="block font-bold">{MAYA_TEXT.about}</span>}
        {PHONE.app.disclaimer}
      </p>
    </div>
  );
}

/** Aplikasi portal mahasiswa tiruan di HP: Beranda, Jadwal, Kuliah, Profil. */
export function MayaApp({ now }: { now: Date }) {
  const tab = usePhoneStore((s) => s.tab);
  const setTab = usePhoneStore((s) => s.setTab);

  return (
    <div className="flex h-full flex-col bg-slate-100 text-slate-900 short:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-2 bg-[#003a6b] px-3 pt-9 pb-2.5 text-white short:pt-8 short:pb-2">
          <MayaAppIcon className="h-7 w-7 rounded-lg" />
          <p className="min-w-0 flex-1 truncate text-sm font-extrabold">
            {PHONE.app.name}
            <span className="ml-1.5 rounded-full bg-orange-500 px-1.5 py-0.5 align-middle text-[9px] font-bold tracking-wide uppercase">
              {PHONE.app.badge}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setTab("profil")}
            aria-label={MAYA_TEXT.profileTitle}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-300 to-orange-500 text-[10px] font-extrabold"
          >
            CB
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain short:pb-4" key={tab}>
          {tab === "beranda" && <Beranda now={now} />}
          {tab === "jadwal" && <Jadwal now={now} />}
          {tab === "kuliah" && <Kuliah />}
          {tab === "profil" && <Profil />}
        </div>
      </div>

      {/* Menu bawah; di HP miring jadi rel di kiri. */}
      <nav
        aria-label={PHONE.app.name}
        className="shrink-0 border-t border-slate-200 bg-white px-1 pt-1 pb-5 short:order-first short:flex short:w-[4.5rem] short:items-center short:border-t-0 short:border-r short:pt-8"
      >
        <ul className="grid grid-cols-4 short:w-full short:grid-cols-1 short:gap-1.5">
          {MAYA_TABS.map((t) => {
            const Icon = TAB_ICONS[t.id];
            const active = t.id === tab;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(t.id)}
                  className={`flex w-full flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition ${
                    active ? "text-orange-600" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {t.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
