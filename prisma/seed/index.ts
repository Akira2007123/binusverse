import { adminDatabaseUrl } from "../env";
import { run, using } from "../run";
import { SEED } from "./content";
import { syncContent } from "./sync";

/**
 * Mengisi database dari src/content/.
 *
 *   npm run db:seed                   menambah yang belum ada, melaporkan yang berbeda
 *   npm run db:seed -- --perbarui     juga menimpa yang berbeda
 */
async function main() {
  if (!adminDatabaseUrl) {
    throw new Error("DATABASE_ADMIN_URL atau DATABASE_URL belum diisi. Lihat docs/database.md.");
  }
  const overwrite = process.argv.includes("--perbarui");
  const { host, pathname } = new URL(adminDatabaseUrl);
  console.log(`Database: ${host}${pathname}\n`);
  await using(adminDatabaseUrl, async (prisma) => {
    const reports = await syncContent(prisma, SEED, { overwrite });
    for (const { table, added, changed, extra, same } of reports) {
      console.log(
        `${table}: ${added.length} ditambahkan, ${same} sudah sama, ${changed.length} ${
          overwrite ? "diperbarui" : "berbeda"
        }`,
      );
      if (changed.length > 0) console.log(`  ${changed.join(", ")}`);
      if (extra.length > 0) {
        console.log(`  Tidak ada lagi di src/content/: ${extra.join(", ")}`);
      }
    }
    if (!overwrite && reports.some((r) => r.changed.length > 0 || r.extra.length > 0)) {
      console.log("\nYang berbeda dibiarkan. Untuk menyamakannya: npm run db:seed -- --perbarui");
    }
  });
}

void run(main);
