"use client";

import { useEffect, useRef, useState } from "react";
import { MAYA } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import {
  AttendanceIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ClipboardIcon,
  DocIcon,
  ForumIcon,
  GridIcon,
  InfoIcon,
  PersonIcon,
  VideoIcon,
  WifiIcon,
} from "../icons";
import { tryAttendance } from "./attendance";
import {
  courseOf,
  duration,
  gmt,
  hhmm,
  latestMeeting,
  meetingBySession,
  shortDate,
  topicOf,
  totalSessionsOf,
} from "./data";

/** Halaman Classroom satu mata kuliah: aksi kelas, pilihan sesi, dan kartu sesi. */
export function Classroom({ code, now }: { code: string; now: Date }) {
  const course = courseOf(code);
  const openClassroom = usePhoneStore((s) => s.openClassroom);
  const openSheet = usePhoneStore((s) => s.openSheet);
  const attended = usePhoneStore((s) => s.attended);
  const latest = latestMeeting(code, now);
  const total = totalSessionsOf(code);
  const [session, setSession] = useState(latest?.session ?? 1);
  const meeting = meetingBySession(code, session, now);
  const tiles = useRef<HTMLDivElement>(null);

  // Geser deretan nomor sesi (hanya ke samping) supaya sesi terpilih kelihatan.
  // scrollIntoView tidak dipakai karena ikut menggulir halaman ke bawah.
  useEffect(() => {
    const row = tiles.current;
    const tile = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!row || !tile) return;
    const r = row.getBoundingClientRect();
    const t = tile.getBoundingClientRect();
    row.scrollLeft += t.left - r.left - (r.width - t.width) / 2;
  }, [session]);

  const past = meeting ? meeting.end < now : false;
  const live = meeting ? meeting.start <= now && now < meeting.end : false;
  const done = meeting ? attended[meeting.key] : undefined;

  const actions = [
    {
      label: MAYA.classActions.forum,
      Icon: ForumIcon,
      on: () => openSheet({ kind: "forum", code }),
    },
    {
      label: MAYA.classActions.attendance,
      Icon: AttendanceIcon,
      on: () => openSheet({ kind: "courseAttendance", code }),
    },
    {
      label: MAYA.classActions.assessment,
      Icon: ClipboardIcon,
      on: () => openSheet({ kind: "assessment", code }),
    },
    { label: MAYA.classActions.more, Icon: GridIcon, on: () => openSheet({ kind: "classMore" }) },
  ];

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-[#1f9be0] via-[#3d7cc4] to-[#5b5fae]">
      <div className="px-4 pt-9 text-white short:pt-8">
        <button
          type="button"
          onClick={() => openClassroom(null)}
          className="flex items-center gap-2 text-[15px]"
        >
          <ChevronLeftIcon className="h-6 w-6" />
          {MAYA.classroom}
        </button>
        <p className="mt-4 text-[13px] font-bold">
          {course.classCode} - {course.component}
        </p>
        <p className="mt-1 text-[19px] leading-snug">{course.name}</p>
        <div className="my-3 h-px bg-white/50" />
        <p className="text-[13px] font-bold">{MAYA.facilitators}</p>
        <div className="mt-2 flex items-center gap-2 pb-3">
          {course.lecturers.map((l) => (
            <span
              key={l}
              title={l}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-400 text-slate-100"
            >
              <PersonIcon className="h-6 w-6" />
            </span>
          ))}
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700">
            <ChevronDownIcon className="h-4 w-4" />
          </span>
        </div>
      </div>
      <div className="border-t border-white/40 px-3 pt-3">
        <div className="grid grid-cols-4 rounded-lg bg-white py-2.5">
          {actions.map(({ label, Icon, on }) => (
            <button
              key={label}
              type="button"
              onClick={on}
              className="flex flex-col items-center gap-1"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-[10px] text-slate-800">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex-1 rounded-t-3xl bg-white px-3 pt-4 pb-6">
        <h3 className="px-1 text-[17px] text-slate-900">{MAYA.session}</h3>
        <div ref={tiles} className="-mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1">
          {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === session}
              onClick={() => setSession(n)}
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-xl ${
                n === session ? "bg-orange-500 text-white" : "bg-slate-200 text-slate-500"
              }`}
            >
              {n}
              {n !== session && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-orange-500" />
              )}
            </button>
          ))}
        </div>

        {meeting && (
          <div className="mt-3 rounded-lg bg-gradient-to-b from-orange-400 to-orange-500 px-3.5 py-3 text-white">
            <p className="text-[18px] leading-snug">{topicOf(course, session)}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <p className="font-bold">{MAYA.start}</p>
                <p>{shortDate(meeting.start)}</p>
                <p>
                  {hhmm(meeting.start)} {gmt(meeting.start)}
                </p>
              </div>
              <div>
                <p className="font-bold">{MAYA.end}</p>
                <p>{shortDate(meeting.end)}</p>
                <p>
                  {hhmm(meeting.end)} {gmt(meeting.end)}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] font-bold">{MAYA.deliveryMode}</p>
            <p className="text-[11px]">
              {meeting.item.kind === "onsite" ? "Onsite-F2F" : "Online-VC"}
            </p>
            <div className="my-2 h-px bg-white/50" />
            <p className="text-[12px]">{MAYA.thingsToDo}</p>
            <div className="mt-2 flex flex-col gap-2 border-t border-white/50 pt-2">
              <button
                type="button"
                onClick={() => (live || !past ? tryAttendance(meeting) : undefined)}
                className="flex items-center gap-3 text-left"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-slate-500">
                  {meeting.item.kind === "onsite" ? (
                    <WifiIcon className="h-5 w-5" />
                  ) : (
                    <VideoIcon className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px]">
                    {meeting.item.kind === "onsite" ? MAYA.wifiAttendance : MAYA.vcAttendance}
                  </span>
                  <span className="block text-[11px] opacity-90">
                    {duration(meeting.end.getTime() - meeting.start.getTime())}
                  </span>
                </span>
                {done || past ? (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-emerald-600">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <InfoIcon className="h-6 w-6" />
                )}
              </button>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-slate-500">
                  <DocIcon className="h-5 w-5" />
                </span>
                <span className="text-[13px]">{MAYA.material}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
