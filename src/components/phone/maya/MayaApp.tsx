"use client";

import { MAYA } from "@/content/phone";
import { usePhoneStore, type MayaTab } from "@/stores/phoneStore";
import { BellIcon, CalendarSolidIcon, ClipboardIcon, HomeSolidIcon } from "../icons";
import { Classroom } from "./Classroom";
import { HomeTab } from "./HomeTab";
import { NotificationsTab } from "./NotificationsTab";
import { ScheduleTab } from "./ScheduleTab";
import { SettingsTab } from "./SettingsTab";
import { Sheets } from "./Sheets";
import { SupportChat } from "./SupportChat";
import { Avatar, SimulationBadge, Toast, TopBar } from "./ui";

/** Latar tiap tab seperti aplikasi aslinya: biru-ungu, oranye-marun, hijau-biru. */
const TAB_BG: Record<MayaTab, string> = {
  home: "bg-gradient-to-b from-[#1c9be0] via-[#4d6fc0] to-[#7a3f98]",
  schedule: "bg-gradient-to-b from-[#f78b0c] via-[#c9551b] to-[#6d1631]",
  notifications: "bg-gradient-to-b from-[#6ab651] via-[#3fa58a] to-[#1f8ad0]",
  settings: "bg-white",
};

const TABS: { id: MayaTab; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "schedule", label: MAYA.schedule },
  { id: "notifications", label: MAYA.notifications },
  { id: "settings", label: MAYA.settings },
];

/**
 * Aplikasi BinusMaya simulasi di HP game. Tata letak mengikuti aplikasi
 * aslinya (Home, Schedule, Notifications, Settings, Classroom), semua data
 * contoh. Selama kampus 3D belum punya ruang kelas, Take Attendance berhasil di
 * mana saja (lihat PLACES). Hanya chat Support yang sungguhan.
 */
export function MayaApp({ now }: { now: Date }) {
  const tab = usePhoneStore((s) => s.tab);
  const setTab = usePhoneStore((s) => s.setTab);
  const classroom = usePhoneStore((s) => s.classroom);
  const support = usePhoneStore((s) => s.support);
  const openSheet = usePhoneStore((s) => s.openSheet);
  const covered = usePhoneStore((s) => s.sheet !== null);
  const unread = usePhoneStore((s) => !s.notificationsRead);

  if (support) return <SupportChat />;
  return (
    <div className="relative flex h-full flex-col bg-white text-slate-900 short:flex-row">
      <div inert={covered} className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" key={classroom ?? tab}>
          {classroom ? (
            <Classroom code={classroom} now={now} />
          ) : (
            <div className={`min-h-full ${TAB_BG[tab]}`}>
              {tab !== "settings" && <TopBar />}
              {tab === "home" && <HomeTab now={now} />}
              {tab === "schedule" && <ScheduleTab now={now} />}
              {tab === "notifications" && <NotificationsTab now={now} />}
              {tab === "settings" && <SettingsTab />}
            </div>
          )}
        </div>
        {classroom && <SimulationBadge className="absolute top-10 right-4 z-10" />}
        {tab === "home" && !classroom && (
          <button
            type="button"
            onClick={() => openSheet({ kind: "examPass" })}
            className="absolute right-3 bottom-3 z-10 flex items-center gap-2 rounded-xl bg-orange-400 px-3.5 py-2.5 text-[14px] font-bold text-white shadow-lg short:bottom-2 short:gap-1.5 short:px-2.5 short:py-1.5 short:text-[12px]"
          >
            <ClipboardIcon className="h-5 w-5" />
            {MAYA.examPass}
          </button>
        )}
      </div>

      {!classroom && (
        <nav
          aria-label="BinusMaya"
          inert={covered}
          className="shrink-0 border-t border-slate-200 bg-white px-2 pt-2 pb-6 short:order-first short:flex short:w-16 short:items-center short:border-t-0 short:border-r short:pt-8 short:pb-2"
        >
          <ul className="grid grid-cols-4 short:w-full short:grid-cols-1 short:gap-3">
            {TABS.map((t) => {
              const active = t.id === tab;
              return (
                <li key={t.id} className="flex justify-center">
                  <button
                    type="button"
                    aria-label={t.label}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setTab(t.id)}
                    className={`relative flex h-9 w-12 items-center justify-center rounded-xl transition ${
                      active ? "text-sky-500" : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {t.id === "home" && <HomeSolidIcon className="h-6 w-6" />}
                    {t.id === "schedule" && <CalendarSolidIcon className="h-6 w-6" />}
                    {t.id === "notifications" && (
                      <>
                        <BellIcon className="h-6 w-6" />
                        {unread && (
                          <span className="absolute top-1 right-3 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
                        )}
                      </>
                    )}
                    {t.id === "settings" && (
                      <Avatar
                        className={`h-7 w-7 text-[9px] ${active ? "ring-sky-500" : "ring-slate-200"}`}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <Sheets now={now} />
      <Toast />
    </div>
  );
}
