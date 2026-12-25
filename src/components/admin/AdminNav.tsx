"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ADMIN } from "@/content/admin";
import { useInboxStore } from "@/stores/inboxStore";

export type AdminPage = "home" | "messages" | "questions";
const PAGES = [
  ["home", "/admin"],
  ["messages", "/admin/pesan"],
  ["questions", "/admin/pertanyaan"],
] as const;

/** Menu halaman admin, dengan jumlah pesan yang belum dibaca. */
export function AdminNav({ page }: { page: AdminPage }) {
  const unread = useInboxStore(
    (s) => s.inbox?.conversations.reduce((sum, { unread }) => sum + unread, 0) ?? 0,
  );
  const load = useInboxStore((s) => s.load);
  useEffect(() => {
    // Halaman pesan memuatnya sendiri, berulang.
    if (page !== "messages") void load();
  }, [page, load]);
  return (
    <nav
      aria-label={ADMIN.badge}
      className="mt-6 flex flex-wrap gap-x-1 border-b lp-sm:gap-x-2 border-white/10"
    >
      {PAGES.map(([id, href]) => (
        <Link
          key={id}
          href={href}
          aria-current={id === page ? "page" : undefined}
          className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 px-2 text-sm font-semibold lp-sm:px-3 ${
            id === page ? "border-orange-400 text-orange-300" : "border-transparent text-slate-300"
          }`}
        >
          {ADMIN[id].nav}
          {id === "messages" && unread > 0 && <Unread count={unread} />}
        </Link>
      ))}
    </nav>
  );
}

export const Unread = ({ count }: { count: number }) => (
  <span className="keep-dark inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">
    <span aria-hidden>{count}</span>
    <span className="sr-only">{ADMIN.messages.unread(count)}</span>
  </span>
);
