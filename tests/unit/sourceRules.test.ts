import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

/** Aturan yang hanya terlihat di kodenya, jadi melanggarnya tidak membuat tes lain gagal. */

const read = (path: string) => readFileSync(path, "utf8");

test("setiap halaman yang butuh login memeriksanya di server", () => {
  const files = readdirSync("src/app/admin", { recursive: true, encoding: "utf8" })
    .map((path) => `src/app/admin/${path.replaceAll("\\", "/")}`)
    .filter((path) => path.endsWith("/page.tsx"));
  const guarded = files.filter((path) => path !== "src/app/admin/login/page.tsx");
  assert.ok(guarded.length >= 3, `hanya ${guarded.length} halaman admin yang ditemukan`);
  for (const path of guarded) assert.match(read(path), /await requireAdmin\(\)/, path);
  assert.match(read("src/app/explore/page.tsx"), /await requireVisitor\(\)/);
});

test("angka yang disalin dari layanan Python ke browser tetap sama", () => {
  /** Hasil kali seperti `7 * 24`, sesudah `NAMA = `. */
  const number = (path: string, name: string) => {
    const found = new RegExp(`^(?:const )?${name} = ([\\d_ *]+);?\\r?$`, "m").exec(read(path));
    assert.ok(found, `${name} tidak ditemukan di ${path}`);
    return found[1]!.split("*").reduce((product, n) => product * Number(n.replaceAll("_", "")), 1);
  };
  const python = (name: string) => number("auth_service/settings.py", name);
  const minute = 60 * 1000;
  assert.equal(number("src/components/account/CodeStep.tsx", "DIGITS"), python("CODE_DIGITS"));
  assert.equal(number("src/lib/pendingCode.ts", "LIFETIME"), python("CODE_MINUTES") * minute);
  assert.equal(
    number("src/lib/signedIn.ts", "LIFETIME"),
    python("VISITOR_SESSION_HOURS") * 60 * minute,
  );
});
