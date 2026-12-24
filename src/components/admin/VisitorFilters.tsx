"use client";

import { useId, useRef, type ReactNode } from "react";
import { inputBox, textLink } from "@/components/account/styles";
import { ADMIN } from "@/content/admin";

/** Nama isiannya sama dengan FIELDS di auth_service/visitor_list.py. Kosong berarti semua. */
export const NO_FILTERS = { search: "", school: "", age: "", since: "", until: "" };
export type Filters = typeof NO_FILTERS;
export const isFiltered = (filters: Filters) => Object.values(filters).some(Boolean);

/** Browser menambah jaraknya sendiri di dalam <select>, jadi dikurangi supaya teksnya sejajar. */
const selectBox = `${inputBox} pl-3`;

type Props = {
  filters: Filters;
  /** Sekolah yang ada di database, untuk pilihannya. */
  schools: string[];
  onChange: (filters: Filters) => void;
};

export function VisitorFilters({ filters, schools, onChange }: Props) {
  const t = ADMIN.filters;
  const form = useRef<HTMLFormElement>(null);
  const bind = (name: keyof Filters) => ({
    name,
    value: filters[name],
    className: inputBox,
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...filters, [name]: event.target.value }),
  });
  // Pendaftar terakhir dari sekolah yang dipilih bisa baru saja dihapus.
  const listed = !filters.school || schools.includes(filters.school);
  // Lebih dari empat angka tahun tidak ada gunanya, dan ditolak server.
  const day = { type: "date", max: "9999-12-31" };
  return (
    <form
      ref={form}
      tabIndex={-1}
      role="search"
      onSubmit={(event) => event.preventDefault()}
      className="lp-surface mt-6 rounded-xl bg-[var(--lp-card)] p-4 ring-1 ring-white/10"
    >
      <div className="grid gap-4 lp-sm:grid-cols-2 lp-desk:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Labeled label={t.search} className="lp-sm:col-span-2 lp-desk:col-span-1">
          {(id) => (
            <input
              {...bind("search")}
              id={id}
              type="search"
              placeholder={t.searchHint}
              autoComplete="off"
              spellCheck={false}
              maxLength={150}
            />
          )}
        </Labeled>
        <Labeled label={t.school}>
          {(id) => (
            <select {...bind("school")} id={id} className={selectBox}>
              <option value="">{t.anySchool}</option>
              {(listed ? schools : [filters.school, ...schools]).map((school) => (
                <option key={school}>{school}</option>
              ))}
            </select>
          )}
        </Labeled>
        <Labeled label={t.age}>
          {(id) => (
            <select {...bind("age")} id={id} className={selectBox}>
              <option value="">{t.anyAge}</option>
              {Object.entries(ADMIN.visitors.ages).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Labeled>
        <Labeled label={t.since}>{(id) => <input {...bind("since")} {...day} id={id} />}</Labeled>
        <Labeled label={t.until}>{(id) => <input {...bind("until")} {...day} id={id} />}</Labeled>
      </div>
      {isFiltered(filters) && (
        <button
          type="button"
          onClick={() => {
            onChange(NO_FILTERS);
            form.current?.focus(); // tombol ini hilang, jadi fokusnya dipindah
          }}
          className={`mt-3 ${textLink}`}
        >
          {t.clear}
        </button>
      )}
    </form>
  );
}

function Labeled(props: {
  label: string;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={props.className}>
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
      </label>
      {props.children(id)}
    </div>
  );
}
