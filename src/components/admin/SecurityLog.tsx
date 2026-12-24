"use client";

import { useEffect, useState } from "react";
import { hint } from "@/components/account/styles";
import { ADMIN } from "@/content/admin";
import { callAuth } from "@/lib/authApi";
import { formatTime } from "@/lib/formatTime";

type Event = { id: string; text: string; createdAt: string };

/** Catatan keamanan dari auth_service/events.py. Kalimatnya juga dibuat di sana. */
export function SecurityLog() {
  const t = ADMIN.log;
  const [events, setEvents] = useState<Event[]>();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let ignore = false;
    void callAuth<{ events: Event[] }>("admin/session", "GET").then((result) => {
      if (ignore) return;
      setEvents(result.data?.events);
      setProblem(result.problem?.message);
    });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section aria-labelledby="catatan-keamanan" className="mt-12">
      <h2 id="catatan-keamanan" className="font-heading text-xl font-semibold">
        {t.title}
      </h2>
      <p className={`mt-1 ${hint}`}>{t.note}</p>
      <p role="alert" className="mt-4 text-sm text-amber-200 empty:hidden">
        {problem}
      </p>
      {events?.length ? (
        <ul className="lp-surface mt-3 max-h-96 overflow-y-auto rounded-xl bg-[var(--lp-card)] px-4 text-sm ring-1 ring-white/10">
          {events.map(({ id, text, createdAt }) => (
            <li
              key={id}
              className="border-b border-white/10 py-3 last:border-0 lp-sm:flex lp-sm:gap-6"
            >
              <span className="block shrink-0 text-slate-300 tabular-nums lp-sm:w-52">
                {formatTime(createdAt)}
              </span>
              <span className="break-words">{text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className={`mt-4 empty:hidden ${hint}`}>
          {problem ? null : events ? t.none : t.loading}
        </p>
      )}
    </section>
  );
}
