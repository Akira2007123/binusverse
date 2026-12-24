import type { PrismaClient } from "@/generated/prisma/client";
import type { SeedContent } from "./content";

type Row = { id: string } & Record<string, unknown>;
/** Bagian yang sama dari semua tabel Prisma yang diisi seed. */
type Table = {
  findMany(): Promise<Row[]>;
  create(args: { data: Row }): Promise<unknown>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<unknown>;
};

export type SyncReport = {
  table: string;
  added: string[];
  /** Beda dari src/content/, atau nomor urutnya masih dipakai. Hanya diubah bila `overwrite`. */
  changed: string[];
  /** Ada di database, sudah tidak ada di src/content/. Diturunkan dari terbit bila `overwrite`. */
  extra: string[];
  same: number;
};

/** Kolom FLOAT membawa sisa pembulatan, jadi angka dibandingkan sampai milimeter. */
const comparable = (value: unknown) =>
  typeof value === "number" ? Math.round(value * 1000) / 1000 : value;

const differs = (existing: Row, wanted: Row) =>
  Object.keys(wanted).some((key) => comparable(existing[key]) !== comparable(wanted[key]));

/**
 * Menyalin isi src/content/ ke database, semuanya atau tidak sama sekali.
 *
 * Tanpa `overwrite` hanya baris yang belum ada yang ditambahkan; baris yang
 * berbeda dilaporkan dan dibiarkan. Tidak ada baris yang dihapus, dan tabel
 * pengunjung (sesi, kejadian tur, absen, pilihan Ariya) tidak disentuh.
 */
export function syncContent(
  prisma: PrismaClient,
  content: SeedContent,
  { overwrite }: { overwrite: boolean },
): Promise<SyncReport[]> {
  return prisma.$transaction(
    async (tx) => {
      // Induk lebih dulu, supaya foreign key selalu punya tujuan.
      const tables = [
        ["CampusZone", tx.campusZone, content.zones],
        ["Hotspot", tx.hotspot, content.hotspots],
        ["TourCheckpoint", tx.tourCheckpoint, content.checkpoints],
        ["Asset", tx.asset, content.assets],
        ["GuideCategory", tx.guideCategory, content.guideCategories],
        ["GuideOption", tx.guideOption, content.guideOptions],
      ] as unknown as [string, Table, readonly Row[]][];

      const reports: SyncReport[] = [];
      for (const [name, table, rows] of tables) {
        const existing = new Map((await table.findMany()).map((row) => [row.id, row]));
        const wanted = new Set(rows.map((row) => row.id));
        // Nomor urut checkpoint unik. Tanpa `overwrite`, nomor yang masih dipakai baris
        // lain tidak bisa direbut, jadi checkpoint barunya ikut dilaporkan, bukan ditambahkan.
        const taken = new Set([...existing.values()].map((row) => row.sequence));
        const blocked = (row: Row) => !overwrite && "sequence" in row && taken.has(row.sequence);
        const added = rows.filter((row) => !existing.has(row.id) && !blocked(row));
        const changed = rows.filter((row) => {
          const current = existing.get(row.id);
          return current ? differs(current, row) : blocked(row);
        });
        const extra = [...existing.values()].filter(
          (row) => !wanted.has(row.id) && row.isPublished !== false,
        );

        if (overwrite) {
          if (name === "TourCheckpoint" && (added.length || changed.length)) {
            // `sequence` unik: kosongkan dulu nomor 1 dan seterusnya sebelum diisi ulang.
            let free = Math.min(0, ...[...existing.values()].map((row) => Number(row.sequence)));
            for (const { id } of existing.values()) {
              free -= 1;
              await table.update({ where: { id }, data: { sequence: free } });
            }
            const keep = rows.filter((row) => existing.has(row.id));
            for (const { id, ...data } of keep) await table.update({ where: { id }, data });
          } else {
            for (const { id, ...data } of changed) await table.update({ where: { id }, data });
          }
          for (const { id, isPublished } of extra) {
            if (isPublished) await table.update({ where: { id }, data: { isPublished: false } });
          }
        }
        for (const row of added) await table.create({ data: row });

        reports.push({
          table: name,
          added: added.map((row) => row.id),
          changed: changed.map((row) => row.id),
          extra: extra.map((row) => row.id),
          same: rows.length - added.length - changed.length,
        });
      }
      return reports;
    },
    { maxWait: 10_000, timeout: 60_000 },
  );
}
