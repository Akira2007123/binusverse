"use client";

import { useState } from "react";
import { MAYA } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import {
  ChevronDownIcon,
  ClockIcon,
  FilterIcon,
  FlameIcon,
  GridIcon,
  InfoIcon,
  ListIcon,
  PinIcon,
} from "../icons";
import {
  classesOn,
  gmt,
  hhmm,
  longDate,
  monthYear,
  placeOf,
  sameDay,
  upcomingAssessments,
  weekdayShort,
  type ClassMeeting,
} from "./data";
import { InfoRow, KindChip } from "./ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function useVisibleClasses(now: Date) {
  const shown = usePhoneStore((s) => s.shownTypes);
  return (d: Date) => classesOn(d, now).filter((m) => shown[m.item.kind]);
}

function Entry({ m }: { m: ClassMeeting }) {
  const openClassroom = usePhoneStore((s) => s.openClassroom);
  return (
    <button
      type="button"
      onClick={() => openClassroom(m.item.code)}
      className="flex w-full flex-col gap-1.5 py-3 text-left"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-bold text-slate-900">
          {m.course.classCode} - {m.course.component}
        </span>
        <KindChip kind={m.item.kind} />
      </span>
      <span className="text-[13px] leading-snug text-slate-900">{m.course.name}</span>
      <InfoRow icon={<InfoIcon className="h-3 w-3" />}>
        {m.item.kind === "onsite" ? "F2F" : "VC"}
      </InfoRow>
      <InfoRow icon={<FlameIcon className="h-3 w-3" />}>
        {MAYA.session} {m.session}
      </InfoRow>
      <InfoRow icon={<ClockIcon className="h-3 w-3" />}>
        {hhmm(m.start)} - {hhmm(m.end)} {gmt(m.start)}
      </InfoRow>
      <InfoRow icon={<PinIcon className="h-3 w-3" />}>{placeOf(m).location}</InfoRow>
    </button>
  );
}

function monthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days: Date[] = [];
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  // Buang baris terakhir bila seluruhnya bulan berikutnya.
  return days[35]!.getMonth() !== month.getMonth() ? days.slice(0, 35) : days;
}

function ListView({ now, month }: { now: Date; month: Date }) {
  const visible = useVisibleClasses(now);
  const thisMonth = month.getMonth() === now.getMonth();
  const days: { date: Date; list: ClassMeeting[] }[] = [];
  const d = new Date(month.getFullYear(), month.getMonth(), thisMonth ? now.getDate() : 1);
  while (d.getMonth() === month.getMonth()) {
    const list = visible(d);
    if (list.length) days.push({ date: new Date(d), list });
    d.setDate(d.getDate() + 1);
  }
  if (!days.length)
    return (
      <p className="rounded-2xl bg-white p-4 text-center text-xs text-slate-500">{MAYA.noClass}</p>
    );
  return (
    <div className="overflow-hidden rounded-2xl bg-white">
      {days.map(({ date, list }) => (
        <div
          key={date.toDateString()}
          className="flex gap-3 border-b border-slate-200 px-3 last:border-0"
        >
          <div className="w-10 shrink-0 border-r border-slate-200 py-3 pr-2 text-center">
            <p className="text-[12px] text-slate-700">{weekdayShort(date)}</p>
            <p className="text-2xl leading-tight text-slate-900">{date.getDate()}</p>
          </div>
          <div className="min-w-0 flex-1 divide-y divide-slate-200">
            {list.map((m) => (
              <Entry key={m.key} m={m} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CalendarView({ now, month }: { now: Date; month: Date }) {
  const visible = useVisibleClasses(now);
  const sameMonth = month.getMonth() === now.getMonth();
  const [picked, setPicked] = useState<Date>(sameMonth ? now : new Date(month));
  const selected = picked.getMonth() === month.getMonth() ? picked : new Date(month);
  const dues = upcomingAssessments(now).map((a) => a.due.toDateString());
  const list = visible(selected);
  return (
    <div className="overflow-hidden rounded-2xl bg-white">
      <div className="grid grid-cols-7 px-2 pt-3 pb-2 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pb-2 text-[11px] font-bold text-slate-900">
            {w}
          </span>
        ))}
        {monthDays(month).map((d) => {
          const inMonth = d.getMonth() === month.getMonth();
          const has = inMonth && visible(d).length > 0;
          const isToday = sameDay(d, now);
          const isSel = sameDay(d, selected);
          const due = inMonth && dues.includes(d.toDateString());
          return (
            <button
              key={d.toDateString()}
              type="button"
              disabled={!inMonth}
              onClick={() => setPicked(new Date(d))}
              className="flex flex-col items-center gap-0.5 py-1"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] ${
                  !inMonth
                    ? "text-slate-300"
                    : isToday
                      ? "bg-sky-500 font-semibold text-white"
                      : isSel
                        ? "bg-slate-200 text-slate-900"
                        : "text-slate-900"
                }`}
              >
                {d.getDate()}
              </span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  due
                    ? "bg-red-500"
                    : has
                      ? isToday
                        ? "bg-teal-400"
                        : "bg-slate-500"
                      : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>
      <div className="border-t border-slate-300 px-4 py-3">
        <p className="text-[13px] font-bold text-slate-900">
          {sameDay(selected, now) ? `${MAYA.today}, ` : `${weekdayShort(selected)}, `}
          {longDate(selected)}
        </p>
        {list.length ? (
          <div className="divide-y divide-slate-200">
            {list.map((m) => (
              <div key={m.key} className="flex gap-2">
                <span className="mt-4 h-2 w-2 shrink-0 rounded-full bg-slate-500" />
                <div className="min-w-0 flex-1">
                  <Entry m={m} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-3 text-xs text-slate-500">{MAYA.noClass}</p>
        )}
      </div>
    </div>
  );
}

/** Bulan yang bisa dipilih, dihitung dari bulan ini. */
const MONTH_OFFSETS = [-1, 0, 1, 2];

/** Tab Schedule: daftar per tanggal atau kalender bulan, dengan filter jenis kelas. */
export function ScheduleTab({ now }: { now: Date }) {
  const openSheet = usePhoneStore((s) => s.openSheet);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [offset, setOffset] = useState(0);
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);

  return (
    <div className="flex flex-col gap-3 px-3 pb-6">
      <h2 className="flex items-center gap-1.5 px-1 text-[22px] font-extrabold text-white">
        {MAYA.schedule}
        <InfoIcon className="h-5 w-5" />
      </h2>
      <div className="flex items-center gap-2">
        <label className="relative flex min-w-0 flex-1 items-center rounded-lg bg-white px-3 py-2 text-[13px] text-slate-700">
          <span className="sr-only">Bulan</span>
          <select
            value={offset}
            onChange={(e) => {
              const o = Number(e.target.value);
              if (MONTH_OFFSETS.includes(o)) setOffset(o);
            }}
            className="w-full appearance-none bg-transparent outline-none"
          >
            {MONTH_OFFSETS.map((o) => (
              <option key={o} value={o}>
                {monthYear(new Date(now.getFullYear(), now.getMonth() + o, 1))}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none h-4 w-4 shrink-0 text-slate-500" />
        </label>
        <button
          type="button"
          aria-label={view === "list" ? "Tampilan kalender" : "Tampilan daftar"}
          onClick={() => setView(view === "list" ? "calendar" : "list")}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500"
        >
          {view === "list" ? <GridIcon className="h-4 w-4" /> : <ListIcon className="h-4 w-4" />}
        </button>
        <button
          type="button"
          aria-label={MAYA.filter.title}
          onClick={() => openSheet({ kind: "filter" })}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500"
        >
          <FilterIcon className="h-4 w-4" />
        </button>
      </div>
      {view === "list" ? (
        <ListView now={now} month={month} />
      ) : (
        <CalendarView now={now} month={month} />
      )}
    </div>
  );
}
