"use client";

import { FORUM_POSTS, MAYA } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import { EyeIcon, MayaAppIcon, PersonIcon } from "../icons";
import { classesOn, courseOf, duration, placeOf } from "./data";

type Notif = { id: string; who?: string; text: string; bold?: string; when: string };

/** Notifikasi contoh: pengingat kelas dari jadwal (dihitung dari sekarang) dan unggahan forum. */
function buildNotifications(now: Date): Notif[] {
  const list: Notif[] = [];
  const ada = courseOf("COMP6049001");
  const post = FORUM_POSTS["COMP6049001"]?.[0];
  if (post) {
    list.push({
      id: "forum-ada",
      who: `${ada.lecturers[0]!.toUpperCase()} (contoh)`,
      text: `(Primary Instructor class ${ada.classCode}, ${ada.name}) posted a forum thread `,
      bold: post.title,
      when: post.when,
    });
  }
  // Pengingat 30 menit sebelum kelas yang sudah dimulai dalam 7 hari terakhir.
  for (let i = 0; i < 7 && list.length < 6; i++) {
    const day = new Date(now.getTime() - i * 86_400_000);
    for (const m of classesOn(day, now).reverse()) {
      const sent = m.start.getTime() - 30 * 60_000;
      if (sent > now.getTime()) continue;
      list.push({
        id: m.key,
        text: `In 30 minutes your class ${m.course.classCode} ${m.course.code} - ${m.course.name} in ${
          m.item.place === "online" ? "Zoom Meeting" : `classroom ${placeOf(m).room}`
        } will start`,
        when: duration(now.getTime() - sent).split(" ")[0]!,
      });
      if (list.length >= 6) break;
    }
  }
  return list;
}

/** Tab Notifications: kartu biru muda (belum dibaca) atau putih (sudah dibaca). */
export function NotificationsTab({ now }: { now: Date }) {
  const read = usePhoneStore((s) => s.notificationsRead);
  const markAllRead = usePhoneStore((s) => s.markAllRead);
  const list = buildNotifications(now);
  return (
    <div className="flex flex-col gap-3 px-3 pb-6">
      <h2 className="px-1 text-[22px] font-extrabold text-white">{MAYA.notifications}</h2>
      <button
        type="button"
        onClick={markAllRead}
        className="flex items-center gap-1.5 self-end px-1 text-[13px] text-white"
      >
        <EyeIcon className="h-4 w-4" />
        {MAYA.markAllRead}
      </button>
      {list.map((n) => (
        <article
          key={n.id}
          className={`rounded-2xl px-3.5 py-3 transition-colors ${read ? "bg-white" : "bg-sky-200"}`}
        >
          <p className="border-b border-slate-400/40 pb-2 text-[12px] text-slate-800">
            {MAYA.notifSource}
          </p>
          <div className="flex gap-3 pt-2.5">
            {n.who ? (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-300 text-white">
                <PersonIcon className="h-7 w-7" />
              </span>
            ) : (
              <MayaAppIcon className="h-10 w-10 shrink-0 rounded-full" />
            )}
            <div className="min-w-0 text-[12px] leading-snug text-slate-900">
              <p>
                {n.who && <b>{n.who} </b>}
                {n.text}
                {n.bold && <b>{n.bold}</b>}
              </p>
              <p className="mt-1 text-slate-700">{n.when}</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

/** Ada notifikasi belum dibaca (titik merah di ikon lonceng). */
export const hasUnread = () => !usePhoneStore.getState().notificationsRead;
