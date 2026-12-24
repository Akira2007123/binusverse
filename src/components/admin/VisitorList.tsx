"use client";

import { useEffect, useState } from "react";
import { hint, textLink } from "@/components/account/styles";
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
type Page = { total: number; pageSize: number; visitors: Visitor[] };

const pageCount = ({ total, pageSize }: Page) => Math.max(1, Math.ceil(total / pageSize));

/** Daftar pengunjung untuk admin. Izinnya diperiksa lagi oleh layanan Python di tiap permintaan. */
export function VisitorList() {
  const t = ADMIN.visitors;
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  /** Ditambah setelah menghapus, supaya daftarnya diambil ulang. */
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    void callAuth<Page>(`admin/visitors?page=${page}`, "GET").then((result) => {
      if (ignore) return;
      setProblem(result.problem ?? null);
      if (!result.data) return;
      // Yang terakhir di halaman terakhir baru dihapus: mundur ke halaman yang masih ada isinya.
      const last = pageCount(result.data);
      if (page > last) setPage(last);
      else setData(result.data);
    });
    return () => {
      ignore = true;
    };
  }, [page, version]);

  async function remove(id: string) {
    setConfirming(null);
    const result = await callAuth("admin/visitors", "DELETE", { id });
    if (result.problem) setProblem(result.problem);
    else setVersion((v) => v + 1);
  }

  const pages = data ? pageCount(data) : 1;
  return (
    <section data-wide className="mt-8 border-t border-white/10 pt-6">
      <h2 className="font-heading text-xl font-semibold">{t.title}</h2>
      <p role="alert" className="mt-2 text-sm text-amber-200 empty:hidden">
        {problem?.message}
      </p>
      {!problem || data ? (
        <p className={`mt-1 ${hint}`}>
          {data ? (data.total ? t.total(data.total) : t.none) : t.loading}
        </p>
      ) : null}
      {data && data.total > 0 && (
        // relative: tanpa ini teks sr-only di tabel lolos dari overflow dan melebarkan halaman di HP.
        <div
          className="relative mt-4 overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label={t.title}
        >
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead>
              <tr className="border-b border-white/20">
                {t.columns.map((column) => (
                  <th key={column} scope="col" className="py-2 pr-4 font-semibold">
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
                <tr key={visitor.id} className="border-b border-white/10 align-top">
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
            onClick={() => setPage((p) => p - 1)}
            className={`${textLink} disabled:opacity-40`}
          >
            {t.previous}
          </button>
          <span>{t.page(page, pages)}</span>
          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
            className={`${textLink} disabled:opacity-40`}
          >
            {t.next}
          </button>
        </div>
      )}
    </section>
  );
}
