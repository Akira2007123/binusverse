"use client";

import { MAYA, PHONE, STUDENT } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import {
  ChevronIcon,
  ChevronLeftIcon,
  DocIcon,
  HalfCircleIcon,
  HelpIcon,
  InfoIcon,
  KeyIcon,
  LogoutIcon,
  PersonIcon,
  ShieldIcon,
} from "../icons";
import { Avatar } from "./ui";

const MENU_ICONS: Record<string, typeof KeyIcon> = {
  appearance: HalfCircleIcon,
  password: KeyIcon,
  privacy: ShieldIcon,
  terms: DocIcon,
  help: HelpIcon,
};

/** Tab Settings: profil (dianonimkan), peran, menu, keluar. */
export function SettingsTab() {
  const setTab = usePhoneStore((s) => s.setTab);
  const showToast = usePhoneStore((s) => s.showToast);
  const goHome = usePhoneStore((s) => s.goHome);
  const openSupport = usePhoneStore((s) => s.openSupport);
  return (
    <div className="flex min-h-full flex-col bg-white pb-4 text-slate-900">
      <div className="flex items-center gap-2 px-3 pt-9 pb-3 short:pt-8">
        <button type="button" aria-label="Kembali" onClick={() => setTab("home")}>
          <ChevronLeftIcon className="h-6 w-6" />
        </button>
        <h2 className="text-[16px]">{MAYA.settings}</h2>
      </div>
      <div className="maya-pattern relative flex h-24 items-center justify-center text-[14px] font-medium text-white">
        {MAYA.tagline}
      </div>
      <button
        type="button"
        onClick={() => showToast(MAYA.notInSim)}
        className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 text-left"
      >
        <Avatar className="h-14 w-14 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold uppercase">{STUDENT.name}</span>
          <span className="block text-[12px] text-slate-700">{STUDENT.binusianId}</span>
          <span className="block text-[12px] text-slate-400">{MAYA.viewProfile}</span>
        </span>
        <ChevronIcon className="h-5 w-5 text-slate-500" />
      </button>
      <div className="flex items-start gap-3 border-b border-slate-200 px-4 py-3">
        <PersonIcon className="mt-0.5 h-6 w-6 text-slate-400" />
        <div className="text-[12px] leading-snug">
          <p>{MAYA.roleLabel}</p>
          <p className="font-bold">Student ({STUDENT.studentId})</p>
          <p>Undergraduate</p>
          <p>{STUDENT.org}</p>
        </div>
      </div>
      <ul className="py-1">
        {MAYA.menu.map((m) => {
          const Icon = MENU_ICONS[m.id] ?? DocIcon;
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => (m.id === "help" ? openSupport(true) : showToast(MAYA.notInSim))}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px]"
              >
                <Icon className="h-6 w-6 text-slate-400" />
                {m.label}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mx-4 my-2 flex gap-2 rounded-xl bg-amber-50 p-3 text-[11px] leading-snug text-amber-900 ring-1 ring-amber-200">
        <InfoIcon className="h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <b className="block">{MAYA.about}</b>
          {PHONE.app.disclaimer}
        </p>
      </div>
      <button
        type="button"
        onClick={goHome}
        className="mt-1 flex items-center gap-3 border-y border-slate-300 px-4 py-3 text-left text-[14px]"
      >
        <LogoutIcon className="h-6 w-6 text-slate-500" />
        {MAYA.logout}
      </button>
    </div>
  );
}
