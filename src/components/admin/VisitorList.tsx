"use client";

import { ListStatus, Paging, RemoveButton } from "@/components/admin/ListParts";
import { useAdminList } from "@/components/admin/useAdminList";
import { NO_FILTERS, VisitorFilters } from "@/components/admin/VisitorFilters";
import { ADMIN } from "@/content/admin";
import { formatTime } from "@/lib/formatTime";

type Visitor = {
  id: number;
  name: string;
  email: string;
  phone: string;
  school: string;
  createdAt: string;
};
type Page = { total: number; pageSize: number; schools: string[]; visitors: Visitor[] };

/** Daftar pengunjung untuk admin. */
export function VisitorList() {
  const t = ADMIN.visitors;
  const list = useAdminList<Page, typeof NO_FILTERS>("admin/visitors", NO_FILTERS);
  const { data, problem } = list;

  function summary() {
    if (!data) return problem ? null : t.loading;
    if (!data.filtered) return data.total ? t.total(data.total) : t.none;
    return data.total ? t.matches(data.total) : t.noMatch;
  }
  return (
    <section aria-label={t.title}>
      <VisitorFilters
        filters={list.filters}
        filtered={list.filtered}
        schools={data?.schools ?? []}
        onChange={list.setFilters}
      />
      <ListStatus problem={problem?.message} summary={summary()} />
      {data && data.total > 0 && (
        // relative: tanpa ini teks sr-only di tabel lolos dari overflow dan melebarkan halaman di HP.
        <div
          className="lp-surface relative mt-3 overflow-x-auto rounded-xl bg-[var(--lp-card)] px-4 ring-1 ring-white/10"
          tabIndex={0}
          role="region"
          aria-label={t.title}
        >
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead>
              <tr className="border-b border-white/20">
                {t.columns.map((column) => (
                  <th key={column} scope="col" className="py-3 pr-4 font-semibold">
                    {column}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">{ADMIN.lists.remove}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.visitors.map((visitor) => (
                <tr key={visitor.id} className="border-b border-white/10 align-top last:border-0">
                  <td className="py-3 pr-4 tabular-nums">{visitor.id}</td>
                  <th scope="row" className="max-w-48 py-3 pr-4 font-semibold break-words">
                    {visitor.name}
                  </th>
                  <td className="py-3 pr-4">{visitor.email}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{visitor.phone}</td>
                  <td className="max-w-56 py-3 pr-4 break-words">{visitor.school}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{formatTime(visitor.createdAt)}</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <RemoveButton
                      label={t.removeLabel(visitor.name)}
                      {...list.removal(visitor.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paging page={list.page} pages={list.pages} onPage={list.setPage} />
    </section>
  );
}
