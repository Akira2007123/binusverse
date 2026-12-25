import assert from "node:assert/strict";
import { test } from "node:test";
import { MOVEMENT } from "@/config/experience";
import { desktopQualityFor, isSoftwareRenderer } from "@/lib/gpu";
import { parseNumbers, parseRecord, type Range } from "@/lib/validate";
import { BOXES, PLAZA, SPAWN, TELEPORT_SPOTS, zoneAt } from "@/scene/campus/layout";
import { resolveCollision } from "@/scene/player/collision";

/**
 * Aturan kampus 3D yang bisa dihitung tanpa browser. Penghalangnya dibuat ulang setiap kali
 * model Blender diekspor, jadi titik Teleport yang tertutup dinding ketahuan di sini.
 */

const radius = MOVEMENT.bodyRadius;
const inside = ({ x, z }: { x: number; z: number }) =>
  BOXES.some(
    (b) =>
      Math.abs(x - b.x) < b.w / 2 + radius - 1e-3 && Math.abs(z - b.z) < b.d / 2 + radius - 1e-3,
  );

test("titik awal dan semua titik Teleport bebas dari dinding", () => {
  assert.ok(BOXES.length > 100, `hanya ${BOXES.length} penghalang yang terbaca`);
  for (const [name, { x, z }] of Object.entries({ awal: SPAWN, ...TELEPORT_SPOTS })) {
    assert.deepEqual(resolveCollision(x, z, x, z, radius), { x, z }, name);
    assert.ok(!inside({ x, z }), `${name} berada di dalam dinding`);
    assert.equal(zoneAt(x, z), "outdoor", name);
  }
});

test("berjalan ke arah mana pun tidak menembus dinding dan tidak keluar dari plaza", () => {
  // Angka acak yang selalu sama, supaya kegagalannya bisa diulang.
  let seed = 7;
  const random = () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  for (const start of [SPAWN, ...Object.values(TELEPORT_SPOTS)]) {
    let at = { x: start.x, z: start.z };
    let angle = 0;
    for (let step = 0; step < 10_000; step++) {
      // Lurus agak lama, supaya sering sampai ke dinding.
      if (step % 40 === 0) angle = random() * 2 * Math.PI;
      const next = { x: at.x + Math.cos(angle) * 0.1, z: at.z + Math.sin(angle) * 0.1 };
      at = resolveCollision(at.x, at.z, next.x, next.z, radius);
      const where = `${at.x}, ${at.z}`;
      assert.ok(!inside(at), `di dalam dinding: ${where}`);
      assert.ok(at.x > PLAZA.x0 && at.x < PLAZA.x1, `di luar plaza: ${where}`);
      assert.ok(at.z > PLAZA.z0 && at.z < PLAZA.z1, `di luar plaza: ${where}`);
    }
  }
});

test("kualitas awal mengikuti kartu grafis dan RAM", () => {
  const angle = (name: string) => `ANGLE (${name} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  for (const [renderer, expected] of [
    [angle("NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU"), "high"],
    [angle("NVIDIA, NVIDIA GeForce GTX 1650"), "high"],
    [angle("AMD, AMD Radeon RX 6600"), "high"],
    ["ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", "high"],
    [angle("Intel, Intel(R) Iris(R) Xe Graphics"), "medium"],
    [angle("AMD, AMD Radeon(TM) Graphics"), "medium"],
    [angle("NVIDIA, NVIDIA GeForce MX450"), "medium"],
    ["", "medium"],
    [angle("Intel, Intel(R) HD Graphics 520"), "low"],
    [angle("Intel, Intel(R) UHD Graphics 600"), "low"],
    ["Mali-G57", "low"],
    ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)", "low"],
  ] as const) {
    assert.equal(desktopQualityFor(renderer), expected, renderer);
  }
  assert.equal(desktopQualityFor("Apple M1", 4), "medium");
  assert.equal(desktopQualityFor("Apple M1", 2), "low");
  assert.ok(isSoftwareRenderer("Google SwiftShader"));
  assert.ok(!isSoftwareRenderer("Apple M1"));
});

test("angka dari alamat halaman dan isi localStorage diperiksa dulu", () => {
  const ranges: Range[] = [
    [-10, 10],
    [0, 5],
  ];
  assert.deepEqual(parseNumbers("-10, 2.5", ranges), [-10, 2.5]);
  for (const wrong of [
    null,
    "",
    "1",
    "1,2,3",
    "1,",
    "a,1",
    "Infinity,1",
    "11,1",
    "1,-0.1",
    `${"0".repeat(120)}1,1`,
  ]) {
    assert.equal(parseNumbers(wrong, ranges), null, String(wrong));
  }
  assert.deepEqual(parseRecord('{"high":2}'), { high: 2 });
  for (const wrong of [null, "", "{", "[1]", "null", "3"]) assert.deepEqual(parseRecord(wrong), {});
});
