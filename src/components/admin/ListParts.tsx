import { useId, useRef, type ReactNode } from "react";
import { hint, inputBox, textLink } from "@/components/account/styles";
import { ADMIN } from "@/content/admin";

/** Bagian yang sama di daftar pengunjung dan daftar pertanyaan. Datanya dari useAdminList(). */

/** Browser menambah jaraknya sendiri di dalam <select>, jadi dikurangi supaya teksnya sejajar. */
export const selectBox = `${inputBox} pl-3`;

export function Labeled(props: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
      </label>
      {props.children(id)}
    </div>
  );
}

type FilterProps = {
  filtered: boolean;
  onClear: () => void;
  /** Kelas kolomnya di layar lebar. */
  columns: string;
  children: ReactNode;
};

export function FilterForm({ filtered, onClear, columns, children }: FilterProps) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      tabIndex={-1}
      role="search"
      onSubmit={(event) => event.preventDefault()}
      className="lp-surface mt-6 rounded-xl bg-[var(--lp-card)] p-4 ring-1 ring-white/10"
    >
      <div className={`grid gap-4 lp-sm:grid-cols-2 ${columns}`}>{children}</div>
      {filtered && (
        <button
          type="button"
          onClick={() => {
            onClear();
            form.current?.focus(); // tombol ini hilang, jadi fokusnya dipindah
          }}
          className={`mt-3 ${textLink}`}
        >
          {ADMIN.filters.clear}
        </button>
      )}
    </form>
  );
}

/** Masalahnya kalau ada, lalu ringkasan isinya. `null` kalau belum ada yang bisa diringkas. */
export const ListStatus = (props: { problem?: string; summary: string | null }) => (
  <>
    <p role="alert" className="mt-4 text-sm text-amber-200 empty:hidden">
      {props.problem}
    </p>
    {props.summary !== null && (
      <p role="status" className={`mt-4 ${hint}`}>
        {props.summary}
      </p>
    )}
  </>
);

type RemoveProps = {
  /** Nama tombolnya untuk pembaca layar. */
  label: string;
  confirming: boolean;
  removing: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

export function RemoveButton(props: RemoveProps) {
  const t = ADMIN.lists;
  if (props.removing)
    return (
      <span role="status" className="inline-block py-1 text-sm text-slate-300">
        {t.removing}
      </span>
    );
  if (props.confirming)
    return (
      <>
        <button type="button" onClick={props.onConfirm} className={`mr-4 ${textLink}`}>
          {t.confirm}
        </button>
        <button type="button" onClick={props.onCancel} className={textLink}>
          {t.cancel}
        </button>
      </>
    );
  return (
    <button type="button" aria-label={props.label} onClick={props.onAsk} className={textLink}>
      {t.remove}
    </button>
  );
}

type PagingProps = { page: number; pages: number; onPage: (page: number) => void };

export function Paging({ page, pages, onPage }: PagingProps) {
  const t = ADMIN.lists;
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center gap-6 text-sm">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
        className={`${textLink} disabled:opacity-40`}
      >
        {t.previous}
      </button>
      <span>{t.page(page, pages)}</span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        className={`${textLink} disabled:opacity-40`}
      >
        {t.next}
      </button>
    </div>
  );
}
