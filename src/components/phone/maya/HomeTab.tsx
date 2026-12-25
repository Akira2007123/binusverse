"use client";

import { COURSES, MAILS, MAYA, PHONE, STUDENT } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import { NewReplies } from "../NewReplies";
import { AppGlyph, ClipboardIcon, ClockIcon, InfoIcon, PhoneCallIcon, PinIcon } from "../icons";
import { tryAttendance } from "./attendance";
import {
  attendanceStatus,
  currentOrNextClass,
  duration,
  gmt,
  hhmm,
  placeOf,
  shortDate,
  upcomingAssessments,
} from "./data";
import { Card, PrimaryButton } from "./ui";

function greeting(hour: number) {
  if (hour < 11) return MAYA.greeting.morning;
  if (hour < 18) return MAYA.greeting.afternoon;
  return MAYA.greeting.evening;
}

function ClassCard({ now }: { now: Date }) {
  const attended = usePhoneStore((s) => s.attended);
  const openClassroom = usePhoneStore((s) => s.openClassroom);
  const found = currentOrNextClass(now);
  if (!found) return null;
  const { meeting: m, ongoing } = found;
  const done = attended[m.key];
  const kind =
    m.item.kind === "onsite" ? "ONSITE" : m.item.kind === "online" ? "ONLINE" : "VIRTUAL";
  const left = ongoing ? m.end.getTime() - now.getTime() : m.start.getTime() - now.getTime();
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 bg-slate-500 px-3 py-2 text-[10px] font-bold text-white uppercase">
        <span className="min-w-0 leading-tight">
          {ongoing ? MAYA.ongoing : MAYA.upcoming} {kind} CLASS: {m.course.classCode} -{" "}
          {m.course.component}
        </span>
        <span className="shrink-0 font-semibold normal-case">{duration(left)}</span>
      </div>
      <div className="px-3.5 pt-2.5 pb-3.5">
        <button
          type="button"
          onClick={() => openClassroom(m.item.code)}
          className="block text-left text-[15px] leading-snug text-slate-900"
        >
          {m.course.name}
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-700">
          <p className="flex gap-1.5">
            <ClockIcon className="mt-px h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {shortDate(m.start)}, {hhmm(m.start)} - {hhmm(m.end)} {gmt(m.start)}
            </span>
          </p>
          <p className="flex gap-1.5">
            <PinIcon className="mt-px h-4 w-4 shrink-0 text-slate-400" />
            <span>{placeOf(m).location}</span>
          </p>
        </div>
        <div className="mt-3">
          <PrimaryButton tone={done ? "green" : "orange"} onClick={() => tryAttendance(m)}>
            <ClipboardIcon className="h-4 w-4" />
            {done ? MAYA.attended : MAYA.takeAttendance}
          </PrimaryButton>
        </div>
      </div>
    </Card>
  );
}

function Row({ dot, n, label }: { dot: string; n: number; label: string }) {
  return (
    <p className="flex items-center gap-2 text-[13px]">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <span className="w-3 font-bold text-slate-900">{n}</span>
      <span className="text-slate-500">{label}</span>
    </p>
  );
}

function AttendanceSummary() {
  const statuses = COURSES.map((c) => attendanceStatus(c.attendance));
  const good = statuses.filter((s) => s === "good").length;
  const attention = statuses.filter((s) => s === "attention").length;
  const exceeded = statuses.filter((s) => s === "exceeded").length;
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2">
        <h3 className="text-[11px] font-bold tracking-wide text-slate-800 uppercase">
          {MAYA.attendanceSummary}
        </h3>
        <span className="text-[10px] text-slate-600">{STUDENT.semester}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 px-3.5 py-3">
        <div className="flex flex-col gap-1">
          <p className="mb-0.5 text-[13px] text-slate-800">{MAYA.attendanceStatus}</p>
          <Row dot="bg-green-600" n={good} label={MAYA.good} />
          <Row dot="bg-amber-600" n={attention} label={MAYA.attention} />
          <Row dot="bg-red-600" n={exceeded} label={MAYA.exceeded} />
        </div>
        <div className="flex flex-col gap-1">
          <p className="mb-0.5 text-[13px] text-slate-800">{MAYA.examEligibility}</p>
          <Row dot="bg-green-600" n={COURSES.length - exceeded} label={MAYA.eligible} />
          <Row dot="bg-red-600" n={exceeded} label={MAYA.notEligible} />
        </div>
      </div>
    </Card>
  );
}

/** Tab Home: sapaan, menu aplikasi, kelas berlangsung, tugas, bantuan, email, kehadiran. */
export function HomeTab({ now }: { now: Date }) {
  const showToast = usePhoneStore((s) => s.showToast);
  const openSheet = usePhoneStore((s) => s.openSheet);
  const openSupport = usePhoneStore((s) => s.openSupport);
  const assessments = upcomingAssessments(now);

  const onApp = (id: string) => {
    if (id === "lms") openSheet({ kind: "lms" });
    else if (id === "library") openSheet({ kind: "library" });
    else if (id === "support") openSupport(true);
    else showToast(MAYA.notInSim);
  };

  return (
    <div className="relative flex flex-col gap-3 px-3 pb-20 short:pb-6">
      <div className="px-1 pt-1 text-white">
        <p className="text-[15px]">{greeting(now.getHours())}</p>
        <p className="mt-1 text-[22px] leading-tight font-extrabold uppercase">{STUDENT.name}</p>
      </div>

      <Card className="grid grid-cols-4 gap-x-1 gap-y-3 px-2 py-3.5">
        {MAYA.apps.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onApp(a.id)}
            className="relative flex flex-col items-center gap-1 text-center"
          >
            <AppGlyph id={a.id} className="h-11 w-11" />
            {"isNew" in a && a.isNew && (
              <span className="absolute -top-1 left-1/2 rounded-full bg-red-600 px-1 text-[7px] font-bold text-white">
                NEW
              </span>
            )}
            <span className="text-[10px] leading-tight text-slate-800">{a.label}</span>
            {a.id === "support" && <NewReplies className="top-0 left-[calc(50%+1.05rem)]" />}
          </button>
        ))}
      </Card>

      <ClassCard now={now} />

      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col px-3 py-3">
          <h3 className="text-[11px] font-bold tracking-wide text-slate-800 uppercase">
            {MAYA.assessment}
          </h3>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900">{assessments.length}</span>
            <span className="text-xs text-slate-500">{MAYA.upcomingCount}</span>
          </p>
          <ul className="mt-2 overflow-hidden rounded-lg bg-sky-50">
            {assessments.slice(0, 2).map((a) => (
              <li
                key={a.code + a.title}
                className="border-b border-white px-2 py-1.5 last:border-0"
              >
                <button
                  type="button"
                  onClick={() => openSheet({ kind: "assessment", code: a.code })}
                  className="block w-full text-left"
                >
                  <span className="block truncate text-[10px] font-bold text-slate-900">
                    {a.course.classCode} - {a.course.component} - {a.kind} - {a.title}
                  </span>
                  <span className="block truncate text-[10px] text-slate-700">
                    Starts: {shortDate(a.due)}, 23:59 {gmt(a.due)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => openSheet({ kind: "assessment" })}
            className="mt-2 text-center text-[11px] text-slate-700"
          >
            {MAYA.moreAssessments(assessments.length - 2)}
          </button>
        </Card>

        <Card className="flex flex-col">
          <div className="flex items-center gap-2 bg-sky-300 px-3 py-2.5 text-white">
            <span className="text-[13px] leading-none font-extrabold italic">Support</span>
            <span className="h-6 w-px bg-white/70" />
            <span className="text-[10px] leading-tight font-bold">{MAYA.support.title}</span>
          </div>
          <p className="flex-1 px-3 py-2.5 text-[12px] text-slate-800">{MAYA.support.body}</p>
          <div className="px-3 pb-3">
            <button
              type="button"
              onClick={() => openSupport(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-400 py-1.5 text-[12px] font-semibold text-white"
            >
              <PhoneCallIcon className="h-3.5 w-3.5" />
              {MAYA.support.button}
            </button>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2">
          <h3 className="text-[11px] font-bold tracking-wide text-slate-800 uppercase">
            {MAYA.outlook}
          </h3>
          <span className="text-[11px] text-slate-600">{MAILS.length}</span>
        </div>
        <ul className="flex flex-col gap-2.5 px-3.5 py-3">
          {MAILS.map((m) => (
            <li key={m.subject} className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate text-[13px] text-slate-900">{m.from}</span>
                <span className="block truncate text-[11px] text-slate-600">{m.subject}</span>
              </span>
              <span className="shrink-0 text-right text-[11px] whitespace-pre text-slate-700">
                {m.when.replace(" ", "\n")}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <AttendanceSummary />

      <p className="flex gap-2 rounded-2xl bg-white/90 p-3 text-[10px] leading-snug text-slate-700">
        <InfoIcon className="h-4 w-4 shrink-0 text-amber-600" />
        {PHONE.app.disclaimer}
      </p>
    </div>
  );
}
