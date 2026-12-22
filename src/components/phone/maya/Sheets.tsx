"use client";

import { useState } from "react";
import { COURSES, FORUM_POSTS, MAYA, PLACES, STUDENT } from "@/content/phone";
import { usePhoneStore, type ClassType, type MayaSheet } from "@/stores/phoneStore";
import {
  BuildingIcon,
  CheckIcon,
  ClipboardIcon,
  CloseIcon,
  DocIcon,
  FlameIcon,
  PersonIcon,
  VideoIcon,
  WifiIcon,
} from "../icons";
import { teleportTo } from "./attendance";
import { courseOf, gmt, hhmm, latestMeeting, shortDate, upcomingAssessments } from "./data";
import { PrimaryButton, Sheet } from "./ui";

function AttendanceSheet({ s }: { s: Extract<MayaSheet, { kind: "attendance" }> }) {
  const openSheet = usePhoneStore((st) => st.openSheet);
  const place = PLACES[s.place];
  const t = MAYA.attendanceSheet;
  if (s.ok) {
    return (
      <Sheet>
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckIcon className="h-8 w-8" />
          </span>
          <p className="text-base font-bold">{s.early ? t.earlyTitle : t.successTitle}</p>
          <p className="text-[12px] font-semibold text-slate-700">{s.course}</p>
          <p className="text-[12px] leading-snug text-slate-600">
            {s.early
              ? t.earlyBody(`${shortDate(new Date(s.early))}, ${hhmm(new Date(s.early))}`)
              : s.place === "online"
                ? t.online
                : t.successBody(place.room, hhmm(new Date(s.at)))}
          </p>
          <div className="mt-2 w-full">
            <PrimaryButton onClick={() => openSheet(null)}>{t.ok}</PrimaryButton>
          </div>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet>
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-500">
          <WifiIcon className="h-8 w-8" />
          <span className="absolute h-0.5 w-10 rotate-45 rounded bg-red-500" />
        </span>
        <p className="text-base font-bold">{t.failTitle}</p>
        <p className="text-[12px] font-semibold text-slate-700">{s.course}</p>
        <p className="text-[12px] leading-snug text-slate-600">
          {t.failBody(place.where ?? place.room)}
        </p>
        <div className="mt-2 flex w-full flex-col gap-2">
          {place.spot && (
            <PrimaryButton onClick={() => teleportTo(s.place)}>
              {t.teleport(place.room)}
            </PrimaryButton>
          )}
          <PrimaryButton tone="slate" onClick={() => openSheet(null)}>
            {t.ok}
          </PrimaryButton>
        </div>
      </div>
    </Sheet>
  );
}

/** Pola kotak mirip kode QR, dibuat dari ID contoh (bukan kode sungguhan). */
function FakeQr() {
  const n = 21;
  let seed = 7;
  for (const ch of STUDENT.studentId) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    cells.push(seed % 3 === 0);
  }
  /** Tiga kotak penanda di sudut seperti kode QR; null = bukan area penanda. */
  const finder = (x: number, y: number): boolean | null => {
    for (const [fx, fy] of [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ] as const) {
      const dx = x - fx;
      const dy = y - fy;
      if (dx >= 0 && dy >= 0 && dx <= 6 && dy <= 6)
        return (
          dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
        );
    }
    return null;
  };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-32 w-32" shapeRendering="crispEdges" aria-hidden>
      <rect width={n} height={n} fill="#fff" />
      {cells.map((on, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        const fill = finder(x, y) ?? on;
        return fill ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0f172a" /> : null;
      })}
    </svg>
  );
}

function Toggle({
  on,
  set,
  label,
  desc,
}: {
  on: boolean;
  set: (v: boolean) => void;
  label: string;
  desc: string;
}) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between">
        <p className="text-[13px]">{label}</p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={label}
          onClick={() => set(!on)}
          className={`relative h-5 w-9 rounded-full transition ${on ? "bg-green-400" : "bg-slate-200"}`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${on ? "left-[18px] bg-green-700" : "left-0.5 bg-red-400"}`}
          />
        </button>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-400">{desc}</p>
    </div>
  );
}

function Box({ on }: { on: boolean }) {
  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${on ? "bg-orange-400 text-white" : "ring-2 ring-slate-300"}`}
    >
      {on && <CheckIcon className="h-3.5 w-3.5" />}
    </span>
  );
}

function FilterSheet() {
  const shown = usePhoneStore((s) => s.shownTypes);
  const setShownTypes = usePhoneStore((s) => s.setShownTypes);
  const openSheet = usePhoneStore((s) => s.openSheet);
  const [types, setTypes] = useState(shown);
  const [multi, setMulti] = useState(false);
  const [sync, setSync] = useState(true);
  const [others, setOthers] = useState<Record<string, boolean>>({});
  const chips: {
    id: string;
    label: string;
    tone: string;
    Icon: typeof WifiIcon;
    type?: ClassType;
  }[] = [
    { id: "onsiteExam", label: "Onsite Exam", tone: "ring-red-600", Icon: BuildingIcon },
    { id: "onlineExam", label: "Online Exam", tone: "ring-red-600", Icon: WifiIcon },
    { id: "quiz", label: "Quiz", tone: "ring-red-600", Icon: FlameIcon },
    { id: "assignment", label: "Assignment", tone: "ring-red-600", Icon: ClipboardIcon },
    { id: "project", label: "Project", tone: "ring-red-600", Icon: DocIcon },
    {
      id: "virtual",
      label: "Virtual Class",
      tone: "ring-purple-700",
      Icon: VideoIcon,
      type: "virtual",
    },
    {
      id: "onsite",
      label: "Onsite Class",
      tone: "ring-slate-600",
      Icon: BuildingIcon,
      type: "onsite",
    },
    { id: "online", label: "Online Class", tone: "ring-sky-500", Icon: WifiIcon, type: "online" },
    { id: "event", label: "Event", tone: "ring-slate-900", Icon: PersonIcon },
  ];
  return (
    <Sheet title={MAYA.filter.title}>
      <Toggle
        on={multi}
        set={setMulti}
        label="Show Multi-date events"
        desc="Tampilkan kegiatan beberapa hari di kalender, atau hanya jam mulai dan selesai."
      />
      <Toggle
        on={sync}
        set={setSync}
        label="Sync to Outlook"
        desc="Sinkronkan kegiatan ke kalender Outlook (simulasi)."
      />
      <p className="mt-3 mb-2 text-[13px]">{MAYA.filter.learning}</p>
      <p className="flex items-center gap-2 text-[12px]">
        <Box on /> {MAYA.filter.program}
      </p>
      <p className="mt-4 mb-2 text-[13px]">{MAYA.filter.lms}</p>
      <ul className="flex flex-col gap-2">
        {chips.map(({ id, label, tone, Icon, type }) => {
          const on = type ? types[type] : others[id] !== false;
          return (
            <li key={id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() =>
                  type ? setTypes({ ...types, [type]: !on }) : setOthers({ ...others, [id]: !on })
                }
                className="flex items-center gap-3"
              >
                <Box on={on} />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] ring-2 ${tone}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              </button>
            </li>
          );
        })}
        <li className="flex items-center gap-3">
          <Box on />
          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[12px] text-white">
            <CloseIcon className="h-3 w-3" /> Cancelled
          </span>
        </li>
      </ul>
      <div className="mt-4">
        <PrimaryButton
          onClick={() => {
            setShownTypes(types);
            openSheet(null);
          }}
        >
          {MAYA.filter.apply}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}

/** Semua lembar bawah aplikasi; yang tampil ditentukan oleh store. */
export function Sheets({ now }: { now: Date }) {
  const sheet = usePhoneStore((s) => s.sheet);
  const openSheet = usePhoneStore((s) => s.openSheet);
  const openClassroom = usePhoneStore((s) => s.openClassroom);
  const showToast = usePhoneStore((s) => s.showToast);
  if (!sheet) return null;

  switch (sheet.kind) {
    case "attendance":
      return <AttendanceSheet s={sheet} />;
    case "filter":
      return <FilterSheet />;
    case "examPass":
      return (
        <Sheet title={MAYA.examPass}>
          <div className="flex flex-col items-center gap-2 text-center">
            <FakeQr />
            <p className="text-sm font-bold uppercase">{STUDENT.name}</p>
            <p className="text-[11px] text-slate-500">{STUDENT.studentId}</p>
            <p className="text-[11px] leading-snug text-slate-600">{MAYA.examPassBody}</p>
            <ul className="mt-1 w-full divide-y divide-slate-100 rounded-xl text-left ring-1 ring-slate-200">
              {COURSES.map((c) => (
                <li
                  key={c.code}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
                >
                  <span className="min-w-0 truncate">{c.name}</span>
                  <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-700">
                    {MAYA.eligible}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[10px] font-bold tracking-wide text-orange-600">
              {MAYA.examPassNote}
            </p>
          </div>
        </Sheet>
      );
    case "support":
      return (
        <Sheet title={MAYA.support.title}>
          <p className="text-[12px] leading-snug text-slate-600">{MAYA.supportBody}</p>
          <div className="mt-3">
            <PrimaryButton onClick={() => showToast(MAYA.notInSim)}>
              {MAYA.support.button}
            </PrimaryButton>
          </div>
        </Sheet>
      );
    case "library":
      return (
        <Sheet title="Library">
          <p className="text-[12px] leading-snug text-slate-600">{MAYA.libraryBody}</p>
          {PLACES.library.spot && (
            <div className="mt-3">
              <PrimaryButton onClick={() => teleportTo("library")}>
                {MAYA.attendanceSheet.teleport("Library")}
              </PrimaryButton>
            </div>
          )}
        </Sheet>
      );
    case "lms":
      return (
        <Sheet title={MAYA.lmsTitle}>
          <ul className="flex flex-col gap-2">
            {COURSES.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => openClassroom(c.code)}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left ring-1 ring-slate-200"
                >
                  <span className="h-9 w-1.5 rounded-full" style={{ background: c.color }} />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold text-slate-500">
                      {c.classCode} - {c.component} · {c.code}
                    </span>
                    <span className="block text-[13px]">{c.name}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      );
    case "classMore":
      return (
        <Sheet>
          <div className="grid grid-cols-3 gap-2 pb-2">
            {MAYA.classMore.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => showToast(MAYA.notInSim)}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-white">
                  {label === "People" ? (
                    <PersonIcon className="h-6 w-6" />
                  ) : label === "Gradebook" ? (
                    <ClipboardIcon className="h-6 w-6" />
                  ) : (
                    <DocIcon className="h-6 w-6" />
                  )}
                </span>
                <span className="text-[12px]">{label}</span>
              </button>
            ))}
          </div>
        </Sheet>
      );
    case "forum": {
      const c = courseOf(sheet.code);
      return (
        <Sheet title={`${MAYA.classActions.forum} · ${c.name}`}>
          <ul className="flex flex-col gap-2">
            {(FORUM_POSTS[sheet.code] ?? []).map((p) => (
              <li key={p.title} className="rounded-xl p-3 text-[12px] ring-1 ring-slate-200">
                <p className="font-semibold">{p.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {c.lecturers[0]} (contoh) · {p.when}
                </p>
              </li>
            ))}
          </ul>
        </Sheet>
      );
    }
    case "courseAttendance": {
      const c = courseOf(sheet.code);
      const last = latestMeeting(sheet.code, now);
      return (
        <Sheet title={`${MAYA.classActions.attendance} · ${c.name}`}>
          <p className="text-3xl font-bold text-slate-900">{c.attendance}%</p>
          <p className="text-[12px] text-slate-600">
            {last ? `${MAYA.session} ${last.session} · ` : ""}
            {c.attendance >= 90 ? MAYA.good : c.attendance >= 75 ? MAYA.attention : MAYA.exceeded}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full ${c.attendance >= 90 ? "bg-green-500" : "bg-amber-500"}`}
              style={{ width: `${c.attendance}%` }}
            />
          </div>
        </Sheet>
      );
    }
    case "assessment": {
      const list = upcomingAssessments(now).filter((a) => !sheet.code || a.code === sheet.code);
      return (
        <Sheet title={MAYA.assessment}>
          <ul className="flex flex-col gap-2">
            {list.map((a) => (
              <li key={a.code + a.title} className="rounded-xl bg-sky-50 p-3 text-[12px]">
                <p className="font-bold">
                  {a.course.classCode} - {a.course.component} - {a.kind} - {a.title}
                </p>
                <p className="text-[11px] text-slate-600">{a.course.name}</p>
                <p className="mt-0.5 text-[11px] text-slate-700">
                  Starts: {shortDate(a.due)}, 23:59 {gmt(a.due)}
                </p>
              </li>
            ))}
            {!list.length && <p className="text-[12px] text-slate-500">-</p>}
          </ul>
          <div className="mt-3">
            <PrimaryButton tone="slate" onClick={() => openSheet(null)}>
              {MAYA.attendanceSheet.ok}
            </PrimaryButton>
          </div>
        </Sheet>
      );
    }
  }
}
