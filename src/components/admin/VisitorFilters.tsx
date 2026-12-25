"use client";

import { inputBox } from "@/components/account/styles";
import { FilterForm, Labeled, selectBox } from "@/components/admin/ListParts";
import { ADMIN } from "@/content/admin";

/** Nama isiannya sama dengan FIELDS di auth_service/visitor_list.py. Kosong berarti semua. */
export const NO_FILTERS = { search: "", school: "", since: "", until: "" };
export type Filters = typeof NO_FILTERS;

type Props = {
  filters: Filters;
  filtered: boolean;
  /** Sekolah yang ada di database, untuk pilihannya. */
  schools: string[];
  onChange: (filters: Filters) => void;
};

export function VisitorFilters({ filters, filtered, schools, onChange }: Props) {
  const t = ADMIN.filters;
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
    <FilterForm
      filtered={filtered}
      onClear={() => onChange(NO_FILTERS)}
      columns="lp-desk:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]"
    >
      <Labeled label={t.search}>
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
      <Labeled label={t.since}>{(id) => <input {...bind("since")} {...day} id={id} />}</Labeled>
      <Labeled label={t.until}>{(id) => <input {...bind("until")} {...day} id={id} />}</Labeled>
    </FilterForm>
  );
}
