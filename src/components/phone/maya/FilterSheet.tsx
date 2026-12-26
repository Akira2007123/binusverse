"use client";

import { useState } from "react";
import { MAYA, type ClassKind } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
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
import { PrimaryButton, Sheet } from "./ui";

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

/** Pilihan jenis kelas yang tampil di Schedule. Baru berlaku setelah APPLY ditekan. */
export function FilterSheet() {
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
    type?: ClassKind;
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
