"use client";

import { useEffect, useState } from "react";
import { hint, textLink } from "@/components/account/styles";
import { isFiltered, NO_FILTERS, VisitorFilters } from "@/components/admin/VisitorFilters";
import { ADMIN } from "@/content/admin";
import { callAuth, type Problem } from "@/lib/authApi";
import { formatTime } from "@/lib/formatTime";

type Visitor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  school: string;
  age: "adult" | "guardian";
  createdAt: string;
};
type Page = { total: number; pageSize: number; schools: string[]; visitors: Visitor[] };

/** Jeda sebelum mencari, supaya tidak mengirim permintaan di tiap huruf yang diketik. */
const TYPING_MS = 350;

const pageCount = ({ total, pageSize }: Page) => Math.max(1, Math.ceil(total / pageSize));

/** Daftar pengunjung untuk admin. Izinnya diperiksa lagi oleh layanan Python di tiap permintaan. */
export function VisitorList() {
  const t = ADMIN.visitors;
  const [query, setQuery] = useState({ filters: NO_FILTERS, page: 1, wait: 0 });
  const [data, setData] = useState<(Page & { filtered: boolean }) | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  /** Ditambah setelah menghapus, supaya daftarnya diambil ulang. */
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    const { filters, page, wait } = query;
    const timer = setTimeout(async () => {
      const body = { ...filters, page: String(page) };
      const result = await callAuth<Page>("admin/visitors", "POST", body);
      if (ignore) return;
      setProblem(result.problem ?? null);
      if (!result.data) return;
      // Yang terakhir di halaman terakhir baru dihapus: mundur ke halaman yang masih ada isinya.
      const last = pageCount(result.data);
      if (page > last) setQuery({ filters, page: last, wait: 0 });
      else setData({ ...result.data, filtered: isFiltered(filters) });
    }, wait);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query, version]);

  async function remove(id: string) {
    setConfirming(null);
    const result = await callAuth("admin/visitors", "DELETE", { id });
    if (result.problem) setProblem(result.problem);
    else setVersion((v) => v + 1);
  }

  function summary() {
    if (!data) return t.loading;
    if (!data.filtered) return data.total ? t.total(data.total) : t.none;
    return data.total ? t.matches(data.total) : t.noMatch;
  }

  const { page } = query;
  const pages = data ? pageCount(data) : 1;
  /** Konfirmasi hapus dibatalkan, supaya tidak masih terbuka saat barisnya muncul lagi. */
  function change(next: Partial<typeof query>) {
    setConfirming(null);
    setQuery({ ...query, ...next });
  }
  return (
    <section aria-label={t.title}>
      <VisitorFilters
        filters={query.filters}
        schools={data?.schools ?? []}
        onChange={(filters) => change({ filters, page: 1, wait: TYPING_MS })}
      />
      <p role="alert" className="mt-4 text-sm text-amber-200 empty:hidden">
        {problem?.message}
      </p>
      {!problem || data ? (
        <p role="status" className={`mt-4 ${hint}`}>
          {summary()}
        </p>
      ) : null}
      {data && data.total > 0 && (
        // relative: tanpa ini teks sr-only di tabel lolos dari overflow dan melebarkan halaman di HP.
        <div
          className="lp-surface relative mt-3 overflow-x-auto rounded-xl bg-[var(--lp-card)] px-4 ring-1 ring-white/10"
          tabIndex={0}
          role="region"
          aria-label={t.title}
        >
          <table className="w-full min-w-[68rem] text-left text-sm">
            <thead>
              <tr className="border-b border-white/20">
                {t.columns.map((column) => (
                  <th key={column} scope="col" className="py-3 pr-4 font-semibold">
                    {column}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">{t.remove}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.visitors.map((visitor) => (
                <tr key={visitor.id} className="border-b border-white/10 align-top last:border-0">
                  <td className="w-40 py-3 pr-4 font-mono text-xs leading-5 select-all">
                    {visitor.id}
                  </td>
                  <th scope="row" className="max-w-48 py-3 pr-4 font-semibold break-words">
                    {visitor.name}
                  </th>
                  <td className="py-3 pr-4">{visitor.email}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{visitor.phone}</td>
                  <td className="max-w-56 py-3 pr-4 break-words">{visitor.school}</td>
                  <td className="py-3 pr-4">{t.ages[visitor.age]}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{formatTime(visitor.createdAt)}</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {confirming === visitor.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void remove(visitor.id)}
                          className={`mr-4 ${textLink}`}
                        >
                          {t.confirm}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          className={textLink}
                        >
                          {t.cancel}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={t.removeLabel(visitor.name)}
                        onClick={() => setConfirming(visitor.id)}
                        className={textLink}
                      >
                        {t.remove}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="mt-4 flex items-center gap-6 text-sm">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => change({ page: page - 1, wait: 0 })}
            className={`${textLink} disabled:opacity-40`}
          >
            {t.previous}
          </button>
          <span>{t.page(page, pages)}</span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => change({ page: page + 1, wait: 0 })}
            className={`${textLink} disabled:opacity-40`}
          >
            {t.next}
          </button>
        </div>
      )}
    </section>
  );
}
