"use client";

import { hint, inputBox } from "@/components/account/styles";
import {
  FilterForm,
  Labeled,
  ListStatus,
  Paging,
  RemoveButton,
  selectBox,
} from "@/components/admin/ListParts";
import { useAdminList } from "@/components/admin/useAdminList";
import { ADMIN } from "@/content/admin";
import { formatTime } from "@/lib/formatTime";

/** Nama isian dan pilihannya sama dengan FIELDS dan _OUTCOMES di auth_service/questions.py. */
const NO_FILTERS = { search: "", outcome: "" };
const OUTCOMES = ["ai", "menu", "none"] as const;
type Outcome = (typeof OUTCOMES)[number];

type Question = {
  id: string;
  question: string;
  outcome: Outcome;
  sources: string[];
  createdAt: string;
};
type Page = {
  total: number;
  pageSize: number;
  counts: Record<Outcome, number>;
  questions: Question[];
};

/** Pertanyaan yang diketik ke Ariya. `titles`: judul jawaban menu dari ID-nya. */
export function QuestionList({ titles }: { titles: Record<string, string> }) {
  const t = ADMIN.questions;
  const list = useAdminList<Page, typeof NO_FILTERS>("admin/visitors?view=questions", NO_FILTERS);
  const { data, problem, filters } = list;

  function summary() {
    if (!data) return problem ? null : t.loading;
    if (!data.total) return data.filtered ? t.noMatch : t.none;
    return t.total(data.total, data.counts, data.filtered);
  }
  return (
    <section aria-label={t.title}>
      <p className={`mt-6 max-w-3xl ${hint}`}>{t.note}</p>
      <FilterForm
        filtered={list.filtered}
        onClear={() => list.setFilters(NO_FILTERS)}
        columns="lp-desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        <Labeled label={ADMIN.filters.search}>
          {(id) => (
            <input
              id={id}
              type="search"
              value={filters.search}
              onChange={(event) => list.setFilters({ ...filters, search: event.target.value })}
              className={inputBox}
              placeholder={t.searchHint}
              autoComplete="off"
              maxLength={150}
            />
          )}
        </Labeled>
        <Labeled label={t.outcome}>
          {(id) => (
            <select
              id={id}
              value={filters.outcome}
              onChange={(event) => list.setFilters({ ...filters, outcome: event.target.value })}
              className={selectBox}
            >
              <option value="">{t.anyOutcome}</option>
              {OUTCOMES.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {t.outcomes[outcome]}
                </option>
              ))}
            </select>
          )}
        </Labeled>
      </FilterForm>
      <ListStatus problem={problem?.message} summary={summary()} />
      {data && data.total > 0 && (
        <ul className="lp-surface mt-3 divide-y divide-white/10 rounded-xl bg-[var(--lp-card)] px-4 ring-1 ring-white/10">
          {data.questions.map(({ id, question, outcome, sources, createdAt }) => (
            <li key={id} className="flex flex-wrap items-start justify-between gap-x-6 py-3">
              <div className="min-w-0 flex-1 basis-36">
                <p className="font-semibold wrap-anywhere whitespace-pre-wrap">{question}</p>
                <p className={`mt-1 ${hint}`}>
                  {formatTime(createdAt)} ·{" "}
                  <span className={outcome === "none" ? "font-semibold text-amber-200" : ""}>
                    {t.outcomes[outcome]}
                  </span>
                  {sources.length > 0 && `: ${sources.map((s) => titles[s] ?? s).join(", ")}`}
                </p>
              </div>
              <div className="ml-auto whitespace-nowrap">
                <RemoveButton label={t.removeLabel(question)} {...list.removal(id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Paging page={list.page} pages={list.pages} onPage={list.setPage} />
    </section>
  );
}
