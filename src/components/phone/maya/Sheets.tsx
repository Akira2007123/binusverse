"use client";

import { COURSES, FORUM_POSTS, MAYA, PLACES } from "@/content/phone";
import { usePhoneStore, type MayaSheet } from "@/stores/phoneStore";
import { CheckIcon, ClipboardIcon, DocIcon, PersonIcon, WifiIcon } from "../icons";
import { teleportTo } from "./attendance";
import {
  attendanceStatus,
  courseOf,
  gmt,
  hhmm,
  latestMeeting,
  shortDate,
  upcomingAssessments,
} from "./data";
import { ExamPass } from "./ExamPass";
import { FilterSheet } from "./FilterSheet";
import { PrimaryButton, Sheet } from "./ui";

function AttendanceSheet({ s }: { s: Extract<MayaSheet, { kind: "attendance" }> }) {
  const openSheet = usePhoneStore((st) => st.openSheet);
  const place = PLACES[s.place];
  const t = MAYA.attendanceSheet;
  if (s.ok) {
    const title = s.early ? t.earlyTitle : t.successTitle;
    return (
      <Sheet label={title}>
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckIcon className="h-8 w-8" />
          </span>
          <p className="text-base font-bold">{title}</p>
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
    <Sheet label={t.failTitle}>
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
          <ExamPass />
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
        <Sheet label={MAYA.classActions.more}>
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
      const status = attendanceStatus(c.attendance);
      return (
        <Sheet title={`${MAYA.classActions.attendance} · ${c.name}`}>
          <p className="text-3xl font-bold text-slate-900">{c.attendance}%</p>
          <p className="text-[12px] text-slate-600">
            {last ? `${MAYA.session} ${last.session} · ` : ""}
            {MAYA[status]}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full ${status === "good" ? "bg-green-500" : "bg-amber-500"}`}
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
