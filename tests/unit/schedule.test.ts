import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

/**
 * Nomor sesi di HP dihitung dari jumlah pekan sejak awal semester. Di negara yang memakai jam
 * musim panas ada pekan yang satu jam lebih pendek, dan zona waktunya harus dipasang sebelum
 * prosesnya mulai, jadi hitungannya dijalankan di proses lain.
 */
const sessions = (timeZone: string) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "--input-type=module",
        "-e",
        `import { classesOn } from "./src/components/phone/maya/data.ts";
        const weeks = [];
        for (let month = 0; month < 12; month += 1) {
          const now = new Date(2026, month, 14, 12);
          const list = [];
          for (let i = -60; i <= 60; i += 1) {
            const day = new Date(2026, month, 14 + i, 12);
            for (const { item, session } of classesOn(day, now)) list.push([i, item.code, session]);
          }
          weeks.push(list);
        }
        console.log(JSON.stringify(weeks));`,
      ],
      { encoding: "utf8", env: { ...process.env, TZ: timeZone } },
    ),
  ) as [number, string, number][][];

test("nomor sesi tidak bergeser di negara yang memakai jam musim panas", () => {
  const jakarta = sessions("Asia/Jakarta");
  assert.ok(jakarta.every((list) => list.length > 20));
  for (const timeZone of ["America/New_York", "Europe/London", "Australia/Sydney"]) {
    assert.deepEqual(sessions(timeZone), jakarta, timeZone);
  }
});
