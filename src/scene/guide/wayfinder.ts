import { MOVEMENT } from "@/config/experience";
import { PLAZA } from "@/scene/campus/layout";
import { isFree } from "@/scene/player/collision";

type Point = { x: number; z: number };

/**
 * Penunjuk jalan: lantai kampus dibagi petak 1 m, lalu Dijkstra dari tujuan
 * mengisi jarak dan petak berikutnya untuk SEMUA petak sekaligus. Setelah itu
 * arah dari mana pun tinggal dibaca, jadi panah tur mengikuti jalan yang bisa
 * dilewati dan tidak menunjuk menembus gedung.
 */
const CELL = 1;
/** Lebih lebar dari badan pemain, supaya rutenya tidak menggesek dinding. */
const CLEAR = MOVEMENT.bodyRadius + 0.2;
const COLS = Math.floor((PLAZA.x1 - PLAZA.x0) / CELL);
const ROWS = Math.floor((PLAZA.z1 - PLAZA.z0) / CELL);
/** Biaya bilangan bulat (lurus 10, serong 14) supaya antreannya cukup daftar per jarak. */
const STEPS = [-1, 0, 1].flatMap((dz) =>
  [-1, 0, 1].flatMap((dx) => (dx || dz ? [{ dx, dz, cost: dx && dz ? 14 : 10 }] : [])),
);

const centre = (cell: number): Point => ({
  x: PLAZA.x0 + ((cell % COLS) + 0.5) * CELL,
  z: PLAZA.z0 + (Math.floor(cell / COLS) + 0.5) * CELL,
});

let floor: Uint8Array | null = null;
/** 1 = petak bisa dilewati. Denah tidak berubah, jadi cukup dihitung sekali. */
function floorMap() {
  if (floor) return floor;
  floor = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < floor.length; i++) {
    const p = centre(i);
    floor[i] = isFree(p.x, p.z, CLEAR) ? 1 : 0;
  }
  return floor;
}

function cellAt(x: number, z: number): number {
  const c = Math.floor((x - PLAZA.x0) / CELL);
  const r = Math.floor((z - PLAZA.z0) / CELL);
  return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c;
}

/** Petak terdekat yang memenuhi syarat, sampai 3 m dari (x, z). */
function nearest(x: number, z: number, ok: (cell: number) => boolean): number {
  let best = -1;
  let bestDist = Infinity;
  for (let dz = -3; dz <= 3; dz++) {
    for (let dx = -3; dx <= 3; dx++) {
      const cell = cellAt(x + dx * CELL, z + dz * CELL);
      if (cell < 0 || !ok(cell)) continue;
      const p = centre(cell);
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = cell;
      }
    }
  }
  return best;
}

/** Garis lurus dari a ke b tidak melewati petak yang tertutup. */
function clearLine(a: Point, b: Point): boolean {
  const map = floorMap();
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL / 2));
  // Titik awal boleh menempel di dinding (petaknya tertutup), jadi mulai dari 2.
  for (let i = 2; i < n; i++) {
    const cell = cellAt(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n);
    if (cell < 0 || !map[cell]) return false;
  }
  return true;
}

export type Heading = {
  /** Titik yang ditunjuk panah: belokan berikutnya, atau tujuannya sendiri. */
  aim: Point;
  /** Sisa jarak jalan kaki, dalam meter. */
  meters: number;
};

/** Siapkan rute ke satu tujuan; hasilnya fungsi "dari sini harus ke arah mana". */
export function routeTo(target: Point): (from: Point) => Heading {
  const map = floorMap();
  const dist = new Float64Array(map.length).fill(Infinity);
  const next = new Int32Array(map.length).fill(-1);
  const goal = nearest(target.x, target.z, (c) => map[c] === 1);
  const queue: number[][] = [];
  if (goal >= 0) {
    dist[goal] = 0;
    queue[0] = [goal];
  }
  for (let d = 0; d < queue.length; d++) {
    for (const cell of queue[d] ?? []) {
      if (dist[cell] !== d) continue;
      const col = cell % COLS;
      const row = Math.floor(cell / COLS);
      for (const { dx, dz, cost } of STEPS) {
        const c = col + dx;
        const r = row + dz;
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
        const to = r * COLS + c;
        if (!map[to]) continue;
        // Serong hanya bila kedua sisinya kosong, jadi tidak memotong sudut gedung.
        if (dx && dz && !(map[row * COLS + c] && map[r * COLS + col])) continue;
        if (d + cost >= dist[to]!) continue;
        dist[to] = d + cost;
        next[to] = cell;
        (queue[d + cost] ??= []).push(to);
      }
    }
  }

  return (from) => {
    const straight = { aim: target, meters: Math.hypot(target.x - from.x, target.z - from.z) };
    if (clearLine(from, target)) return straight;
    const start = nearest(from.x, from.z, (c) => dist[c]! < Infinity);
    if (start < 0) return straight;
    // Tunjuk titik terjauh di rute yang masih bisa dituju lurus dari sini.
    let aim = centre(start);
    for (let cell = next[start]!; cell >= 0; cell = next[cell]!) {
      const p = centre(cell);
      if (!clearLine(from, p)) break;
      aim = p;
    }
    return { aim, meters: dist[start]! / 10 };
  };
}
