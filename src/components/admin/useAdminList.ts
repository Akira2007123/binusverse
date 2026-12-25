import { useEffect, useState } from "react";
import { callAuth, type AdminPath, type Problem } from "@/lib/authApi";

/** Jeda sebelum mencari, supaya tidak mengirim permintaan di tiap huruf yang diketik. */
const TYPING_MS = 350;

type Page = { total: number; pageSize: number };
type Filters = Record<string, string>;

const pageCount = ({ total, pageSize }: Page) => Math.max(1, Math.ceil(total / pageSize));
const isFiltered = (filters: Filters) => Object.values(filters).some(Boolean);

/** Isi satu halaman daftar admin. Izinnya diperiksa lagi oleh layanan Python di tiap permintaan. */
export function useAdminList<Data extends Page, F extends Filters>(path: AdminPath, noFilters: F) {
  const [query, setQuery] = useState({ filters: noFilters, page: 1, wait: 0 });
  const [data, setData] = useState<(Data & { filtered: boolean }) | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  /** Baris yang penghapusannya sedang dikonfirmasi. */
  const [confirming, setConfirming] = useState<number | string | null>(null);
  /** Ditambah setelah menghapus, supaya daftarnya diambil ulang. */
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    const { filters, page, wait } = query;
    const timer = setTimeout(async () => {
      const result = await callAuth<Data>(path, "POST", { ...filters, page: String(page) });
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
  }, [path, query, version]);

  /** Konfirmasi hapus dibatalkan, supaya tidak masih terbuka saat barisnya muncul lagi. */
  function change(next: Partial<typeof query>) {
    setConfirming(null);
    setQuery({ ...query, ...next });
  }
  async function remove(id: number | string) {
    setConfirming(null);
    const result = await callAuth(path, "DELETE", { id: String(id) });
    if (result.problem) setProblem(result.problem);
    else setVersion((v) => v + 1);
  }
  return {
    ...{ data, problem },
    /** Untuk <RemoveButton> di baris itu. */
    removal: (id: number | string) => ({
      confirming: confirming === id,
      onAsk: () => setConfirming(id),
      onCancel: () => setConfirming(null),
      onConfirm: () => void remove(id),
    }),
    filters: query.filters,
    filtered: isFiltered(query.filters),
    setFilters: (filters: F) => change({ filters, page: 1, wait: TYPING_MS }),
    page: query.page,
    pages: data ? pageCount(data) : 1,
    setPage: (page: number) => change({ page, wait: 0 }),
  };
}
