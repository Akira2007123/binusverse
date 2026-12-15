import type { ZoneId } from "@/content/zones";

/**
 * Denah kampus 3D sementara, disusun dari foto referensi di
 * docs/referensi-ruangan. Satuan meter, sumbu Y ke atas, utara = -Z.
 * Dipakai bersama oleh tampilan 3D, tabrakan, dan deteksi zona.
 *
 *            [Kelas]                     [Perpustakaan]
 *               |                              |
 *   ==========  Koridor poster  =========================
 *                       |                  (gedung hijau)
 *                  Lift lobby              . . . . . . .
 *                       |               ||  Taman      BINUS
 *   [Atrium] ==== Lobi utama ======= ||beratap . . . .
 *                       |               ||
 *            ==== Drop-off (kanopi) ================
 *                  jalan + parkir
 */

export type Rect = { x0: number; x1: number; z0: number; z1: number };

/** Area yang boleh diinjak, beserta zonanya. Persegi saling tumpang tindih di pintu. */
export const WALKABLE: { rect: Rect; zone: ZoneId }[] = [
  { rect: { x0: -10, x1: 10, z0: -4, z1: 12 }, zone: "lobby" },
  // Lift lobby: lebar sampai rangka pintu lift baja (x +-1,8), bukan dinding marmer
  { rect: { x0: -1.85, x1: 1.85, z0: -17, z1: -3 }, zone: "koridor" },
  { rect: { x0: -28, x1: 18, z0: -19, z1: -16 }, zone: "koridor" },
  // Ujung barat koridor terbuka ke taman kecil di bawah kanopi (foto 61)
  { rect: { x0: -29.8, x1: -27, z0: -19, z1: -16 }, zone: "koridor" },
  // Studio Fashion (foto 58-60) di ujung barat koridor, dengan pintunya
  { rect: { x0: -27.9, x1: -16.2, z0: -30.9, z1: -19.2 }, zone: "kelas" },
  { rect: { x0: -21, x1: -19, z0: -20.2, z1: -18 }, zone: "koridor" },
  // Pintu kelas dan perpustakaan
  { rect: { x0: -12, x1: -10, z0: -20.2, z1: -18 }, zone: "koridor" },
  { rect: { x0: 10, x1: 12, z0: -20.2, z1: -18 }, zone: "koridor" },
  { rect: { x0: -16, x1: -6, z0: -29, z1: -19.2 }, zone: "kelas" },
  // Ruang International Relations di antara kelas dan perpustakaan (foto 09)
  { rect: { x0: -1.2, x1: 0.8, z0: -20.2, z1: -18 }, zone: "koridor" },
  { rect: { x0: -5.6, x1: 5.6, z0: -30.3, z1: -19.2 }, zone: "kelas" },
  { rect: { x0: 6, x1: 18, z0: -31, z1: -19.2 }, zone: "perpustakaan" },
  // Pintu kaca lobi: selatan ke drop-off, timur ke koridor beratap, barat ke atrium
  { rect: { x0: -3, x1: 3, z0: 11, z1: 13.3 }, zone: "lobby" },
  { rect: { x0: 9, x1: 11.3, z0: 7, z1: 9 }, zone: "lobby" },
  { rect: { x0: -11.3, x1: -9, z0: 8.5, z1: 10.5 }, zone: "lobby" },
  // Luar gedung
  // Berhenti sebelum bemper mobil yang parkir. Timur x 14,5 berdiri gedung
  // selatan taman, jadi di sana hanya jalan di depan gedung.
  { rect: { x0: -10, x1: 14.5, z0: 12.3, z1: 23.8 }, zone: "outdoor" },
  { rect: { x0: 13.6, x1: 22, z0: 18.1, z1: 23.8 }, zone: "outdoor" },
  { rect: { x0: 10.3, x1: 14.5, z0: -10, z1: 13.3 }, zone: "outdoor" },
  // Selasar berpilar di kaki gedung utara taman (foto 57 kiri)
  { rect: { x0: 10.3, x1: 36.1, z0: -12.25, z1: -9.1 }, zone: "outdoor" },
  { rect: { x0: 13.6, x1: 34, z0: -9.5, z1: 12.7 }, zone: "outdoor" },
  // Atrium: selasar mengelilingi void (lantai bawah terlihat dari pagar)
  { rect: { x0: -28, x1: -10.3, z0: 10, z1: 13.7 }, zone: "lobby" },
  { rect: { x0: -28, x1: -10.3, z0: -3.7, z1: 0 }, zone: "lobby" },
  { rect: { x0: -27.7, x1: -24, z0: -3.7, z1: 13.7 }, zone: "lobby" },
  { rect: { x0: -14, x1: -10.3, z0: -3.7, z1: 13.7 }, zone: "lobby" },
  // Jalan drop-off terus ke timur sampai plaza kaki gedung tertinggi (foto 67-68)
  { rect: { x0: 21, x1: 45.4, z0: 19.7, z1: 23.8 }, zone: "outdoor" },
  { rect: { x0: 44.1, x1: 76, z0: 12.95, z1: 30 }, zone: "outdoor" },
  { rect: { x0: 46.5, x1: 56.6, z0: 10.4, z1: 14 }, zone: "outdoor" },
  { rect: { x0: 56.25, x1: 76, z0: -18, z1: 14 }, zone: "outdoor" },
  { rect: { x0: 44.1, x1: 58, z0: -18, z1: -8.65 }, zone: "outdoor" },
  // Lorong dua lantai, pintu kaca, lalu aula pajang di dalam menara (foto 69-70)
  { rect: { x0: 51.6, x1: 58, z0: 1.4, z1: 5.8 }, zone: "outdoor" },
  { rect: { x0: 50.6, x1: 52.6, z0: 2.7, z1: 4.5 }, zone: "lobby" },
  { rect: { x0: 41.8, x1: 51.4, z0: -7.7, z1: 9.7 }, zone: "lobby" },
];

/** Nama area di dalam zona, ditampilkan di HUD (zona · area). */
export const AREAS: { rect: Rect; name: string }[] = [
  { rect: { x0: -28, x1: -10.3, z0: -4, z1: 14 }, name: "Atrium" },
  { rect: { x0: 10.3, x1: 14.5, z0: -9.5, z1: 12.3 }, name: "Koridor beratap" },
  { rect: { x0: 14.5, x1: 34, z0: -9.5, z1: 12.3 }, name: "Taman BINUS" },
  { rect: { x0: -10, x1: 22, z0: 12.3, z1: 24 }, name: "Drop-off" },
  { rect: { x0: -5.8, x1: 5.8, z0: -30.5, z1: -19.2 }, name: "Ruang International Relations" },
  { rect: { x0: -28, x1: -16.15, z0: -31, z1: -19.2 }, name: "Studio Fashion" },
  { rect: { x0: 51.5, x1: 58, z0: 1.4, z1: 5.8 }, name: "Lorong gedung tertinggi" },
  { rect: { x0: 41.5, x1: 51.5, z0: -8, z1: 10 }, name: "Aula gedung tertinggi" },
  { rect: { x0: 22, x1: 80, z0: 12.3, z1: 32 }, name: "Plaza gedung tertinggi" },
  { rect: { x0: 44, x1: 80, z0: -20, z1: 12.3 }, name: "Plaza gedung tertinggi" },
];

export function areaAt(x: number, z: number): string | null {
  for (const a of AREAS) {
    const r = a.rect;
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return a.name;
  }
  return null;
}

/** Posisi awal pemain: dekat pintu masuk lobi, menghadap utara. */
export const SPAWN = { x: 0, z: 9.5 };

/**
 * Titik tujuan menu Teleport di HUD: tempat berdiri dan arah pandang
 * (derajat, 0 = utara/-z, -90 = timur) yang memperlihatkan ruangan sebanyak
 * mungkin. Nama dan keterangannya ada di src/content/teleport.ts.
 */
export const TELEPORT_SPOTS = {
  lobi: { x: 0, z: 10.5, deg: 0 },
  atrium: { x: -12, z: 12.5, deg: 50 },
  lift: { x: 0, z: -5, deg: 0 },
  koridor: { x: -14.5, z: -17.5, deg: -90 },
  kelas: { x: -15.3, z: -25.0, deg: -90 },
  ir: { x: -3, z: -29, deg: -135 },
  perpus: { x: 6.95, z: -20.05, deg: -40 },
  fashion: { x: -17.25, z: -20.75, deg: 45 },
  koridorFashion: { x: -15.0, z: -17.6, deg: 90 },
  beratap: { x: 12.9, z: 10.2, deg: 0 },
  taman: { x: 17.2, z: 1, deg: -90 },
  dropoff: { x: 0, z: 22, deg: 0 },
  plazaMenara: { x: 66, z: 22, deg: 35 },
  aulaMenara: { x: 47.4, z: 8.8, deg: 0 },
} as const satisfies Record<string, { x: number; z: number; deg: number }>;

export type TeleportSpotId = keyof typeof TELEPORT_SPOTS;

export type Box = { x: number; z: number; w: number; d: number };
export type Circle = { x: number; z: number; r: number };

/** Lobi utama (foto 18, 21, 22): pilar putih, granit bergaris, sofa hitam. */
export const LOBBY = {
  rect: { x0: -10, x1: 10, z0: -4, z1: 12 },
  height: 6,
  pillars: [
    { x: -5, z: 0 },
    { x: 5, z: 0 },
    { x: -5, z: 6 },
    { x: 5, z: 6 },
  ],
  pillarSize: 1.1,
  /**
   * Sofa kulit hitam (foto 21, 42): dua pasang saling berhadapan di tengah
   * aula dengan jalan 2,8 m di antaranya, dua menghadap dinding kaca timur.
   * Sofa oranye di sudut timur laut (foto 43, 53). rot 0 = duduk menghadap
   * utara (-z), PI = selatan, -PI/2 = timur.
   */
  sofas: [
    { x: -2.6, z: 2.0, w: 2.4, d: 0.9, rot: Math.PI, color: "#1d1f22" },
    { x: 2.6, z: 2.0, w: 2.4, d: 0.9, rot: Math.PI, color: "#1d1f22" },
    { x: -2.6, z: 4.0, w: 2.4, d: 0.9, rot: 0, color: "#1d1f22" },
    { x: 2.6, z: 4.0, w: 2.4, d: 0.9, rot: 0, color: "#1d1f22" },
    { x: 8.3, z: 2.4, w: 2.4, d: 0.9, rot: -Math.PI / 2, color: "#1d1f22" },
    { x: 8.3, z: 5.0, w: 2.4, d: 0.9, rot: -Math.PI / 2, color: "#1d1f22" },
    { x: 6.6, z: -1.9, w: 1.6, d: 0.85, rot: -Math.PI / 2, color: "#d9662a" },
    { x: 8.9, z: -1.9, w: 1.6, d: 0.85, rot: Math.PI / 2, color: "#d9662a" },
  ],
  /** Meja kopi putih di antara sofa oranye. */
  coffeeTable: { x: 7.75, z: -1.9, r: 0.38 },
  /** Meja informasi putih di sisi barat (foto 53). */
  counter: { x: -8.9, z: 3.6, w: 0.75, d: 3.2 },
  /** Kotak lampu poster di muka selatan pilar baris utara (foto 43, 53). */
  lightboxes: [
    { x: -5, z: 0.63 },
    { x: 5, z: 0.63 },
  ],
  banners: [
    { x: -3, z: -2.6 },
    { x: 3.4, z: 8.6 },
  ],
  /** Bukaan pintu kaca di dinding timur dan barat (rentang z). */
  doors: { east: [7, 9] as [number, number], west: [8.5, 10.5] as [number, number] },
  /** Pouf kulit hitam bundar (foto 21). */
  poufs: [
    { x: -6.4, z: 1.6 },
    { x: -6.4, z: 4.4 },
    { x: 6.4, z: 7.6 },
  ],
  /** Papan tulis berkaki (foto 21). */
  easels: [
    { x: -4.3, z: -2.3, rot: 0.2 },
    { x: -8.4, z: -1.6, rot: 0.6 },
  ],
  /** Papan pengumuman jaring berangka merah (foto 21). */
  noticeBoards: [{ x: 4.3, z: -2.4, rot: -0.15 }],
  /** Totem layar digital di depan dinding gelap (foto b20). */
  totems: [{ x: -8.5, z: -3.4 }],
  /** Rak brosur jaring putih berkaki merah di samping pilar (foto 18, 21). */
  racks: [{ x: -4.3, z: 7.3, rot: 0.35 }],
  /** Tempat sampah baja bundar di sudut pilar. */
  bins: [
    { x: -5.8, z: -0.8 },
    { x: 5.8, z: 6.8 },
  ],
} as const;

/** Drop-off (foto 40, 36): kanopi miring bertanaman gantung, jalan, parkir paving. */
export const DROPOFF = {
  canopy: { x0: -10, x1: 10, z0: 12, z1: 18, low: 4.4, high: 5.4 },
  canopyPosts: [-8, -3, 3, 8].map((x) => ({ x, z: 17.4 })),
  road: { z0: 18.5, z1: 23.5 },
  /**
   * Parkir paving (foto 36): petak bergaris kuning selebar 2,6 m, mobil masuk
   * maju sampai stopper beton. rot 0 = moncong ke selatan (+z).
   */
  stalls: { x0: -14, pitch: 2.6, count: 14, z0: 23.9, z1: 28.6 },
  cars: [
    { k: 0, color: "#f2f2f0", suv: true },
    { k: 1, color: "#1c1e22" },
    { k: 2, color: "#b9bdc2", suv: true },
    { k: 4, color: "#f2f2f0" },
    { k: 5, color: "#6d7178", suv: true },
    { k: 6, color: "#8c1d24" },
    { k: 8, color: "#f2f2f0", suv: true },
    { k: 9, color: "#1c1e22", rev: true },
    { k: 10, color: "#b9bdc2" },
    { k: 12, color: "#1f3f73", suv: true },
    { k: 13, color: "#f2f2f0" },
  ],
  /** Mobil putih sedang menurunkan penumpang di jalur drop-off, menghadap timur. */
  dropCar: { x: -6.2, z: 19.9 },
  /** Pohon rindang, palem, dan cemara di jalur hijau belakang parkir dan sisi timur. */
  trees: [
    { x: -12.5, z: 30.4 },
    { x: -1.5, z: 30.6 },
    { x: 9.5, z: 30.4 },
    { x: 20.5, z: 30.6 },
  ],
  palms: [
    { x: -7, z: 30.2 },
    { x: 4, z: 30.2 },
    { x: 15, z: 30.2 },
    { x: 23.6, z: 21 },
  ],
  conifers: [-14.6, -10.2, -9.2, -4.6, -3.6, 1.0, 2.0, 6.6, 7.6, 12.2, 13.2, 17.8, 18.8, 22.4],
  /**
   * Gedung abu panjang di seberang parkir (foto 36 kiri): fasad abu terang
   * dengan garis-garis putih mendatar putus-putus, lantai dasar kaca gelap.
   */
  backdrop: { x0: -40, x1: 16, z0: 38, z1: 50, h: 8.6 },
  /** Lampu jalan di tepi trotoar dan di jalur hijau parkir. */
  lamps: [
    { x: -9.2, z: 18.35 },
    { x: 9.2, z: 18.35 },
    { x: 19.5, z: 18.35 },
    { x: -14.2, z: 29.2 },
    { x: 0.5, z: 29.2 },
    { x: 14.2, z: 29.2 },
  ],
  /** Bolar baja di tepi trotoar, kecuali di zebra cross depan pintu lobi. */
  bollards: [-7.8, -6.2, -4.6, -3, 3, 4.6, 6.2, 7.8].map((x) => ({ x, z: 18.3 })),
  crossing: { x: 0, w: 3.2 },
  /** Kolom miring abu di sudut pintu masuk (foto b17). */
  slant: { x: 11, z: 14.8, h: 6.2, tilt: 0.42 },
  cones: [
    { x: -12, z: 18.6 },
    { x: 14, z: 18.6 },
    { x: 18, z: 18.6 },
  ],
} as const;

/** Koridor beratap (foto 35, 37, 38): atap datar gelap, pilar ramping, granit bergaris. */
export const WALKWAY = {
  rect: { x0: 10, x1: 14.5, z0: -10, z1: 18 },
  roofY: 3.6,
  posts: [-4, 0, 4, 8, 12, 16].map((z) => ({ x: 14.2, z })),
  pots: [-3, 2, 5.5, 11].map((z) => ({ x: 10.7, z })),
  /** Mesin minuman merah-biru di depan kaca (foto 38). */
  vending: { x: 10.55, z: -7.4 },
  /** Bangku logam menghadap taman (foto 35). */
  benches: [-5.6, 8.4].map((z) => ({ x: 13.7, z })),
  /** Tempat sampah baja bertutup (foto 34). */
  bins: [
    { x: 13.95, z: -1.1 },
    { x: 13.95, z: 12.2 },
  ],
  /** Meja jaga kecil dengan dua kursi di dekat ujung selatan (foto 35). */
  desk: { x: 11.05, z: 15.4 },
  /** Dua kursi kerja di sisi timur meja (relatif ke meja). */
  deskChairs: [
    { dx: 0.62, dz: -0.3 },
    { dx: 0.62, dz: 0.35 },
  ],
  /** Kerucut oranye dan papan "Lantai Basah" kuning (foto 34, 35). */
  cone: { x: 14.25, z: 6.1 },
  wetSign: { x: 12.4, z: -8.6 },
  /** Papan berkaki tiga "No Smoking No Vaping" (foto 17, 35). */
  signs: [
    { x: 11.1, z: 4.3 },
    { x: -4.4, z: 13.2 },
  ],
} as const;

/**
 * Bedeng semak taman (foto 33, b8, c6): pita bergelombang di kedua sisi jalur
 * batu dan di tepi taman. Tiap bedeng = tanah gelap di bawah semak, lalu jalur
 * kerikil krem di sisi yang menghadap rumput (`gravel`: +1 ke arah z positif).
 */
export type GardenBed = {
  x0: number;
  x1: number;
  /** Garis tengah: z = a + amp * sin(f * x + ph). */
  a: number;
  amp: number;
  f: number;
  ph: number;
  rows: number[];
  step: number;
  size: number;
  /** Setengah lebar tanah bedeng. */
  half: number;
  gravel: 1 | -1;
};

export const bedZ = (b: GardenBed, x: number) => b.a + b.amp * Math.sin(b.f * x + b.ph);

const BEDS: GardenBed[] = [
  // Dua sisi jalur batu
  {
    x0: 16.6,
    x1: 29,
    a: -2.3,
    amp: 0.6,
    f: 0.7,
    ph: 0,
    rows: [-0.45, 0.45],
    step: 0.85,
    size: 0.55,
    half: 0.9,
    gravel: 1,
  },
  {
    x0: 16.6,
    x1: 29,
    a: 4.3,
    amp: 0.6,
    f: 0.6,
    ph: 1,
    rows: [-0.45, 0.45],
    step: 0.85,
    size: 0.55,
    half: 0.9,
    gravel: -1,
  },
  // Tepi utara dan selatan taman
  {
    x0: 15.6,
    x1: 35,
    a: -8.9,
    amp: 0.4,
    f: 0.5,
    ph: 0,
    rows: [0],
    step: 0.9,
    size: 0.7,
    half: 0.75,
    gravel: 1,
  },
  {
    x0: 15.6,
    x1: 35,
    a: 11.5,
    amp: 0.35,
    f: 0.55,
    ph: 2,
    rows: [0],
    step: 0.9,
    size: 0.65,
    half: 0.7,
    gravel: -1,
  },
];

/** Pulau semak bundar (pusat x, z). */
const ISLANDS: [number, number][] = [
  [22.5, -6.2],
  [27.2, 8.4],
];

/**
 * Warna daun dari foto 33: merah marun dan ungu tua paling banyak, hijau tua,
 * hijau muda kekuningan, dan daun belang krem. Warna ini dikali
 * tekstur daun abu-abu (rata-rata ~0.36 linear), jadi sengaja terang.
 */
const LEAF = {
  maroon: "#a0384b",
  plum: "#7a3050",
  dark: "#4f8a3c",
  green: "#6aa548",
  lime: "#aae150",
  cream: "#c8c878",
};
export const LEAF_GREEN = LEAF.dark;

function gardenClumps() {
  let seed = 9177;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const palette = [
    LEAF.maroon,
    LEAF.dark,
    LEAF.lime,
    LEAF.plum,
    LEAF.dark,
    LEAF.cream,
    LEAF.maroon,
    LEAF.green,
    LEAF.cream,
  ];
  const out: { x: number; z: number; r: number; c: string }[] = [];
  for (const b of BEDS) {
    let color = palette[Math.floor(r() * palette.length)]!;
    let run = 0;
    for (let x = b.x0; x <= b.x1; x += b.step) {
      if (run <= 0) {
        color = palette[Math.floor(r() * palette.length)]!;
        run = 2 + Math.floor(r() * 3);
      }
      run--;
      for (const dz of b.rows) {
        out.push({
          x: x + (r() - 0.5) * 0.25,
          z: bedZ(b, x) + dz + (r() - 0.5) * 0.2,
          r: b.size * (0.85 + r() * 0.3),
          c: color,
        });
      }
    }
  }
  for (const [cx, cz] of ISLANDS) {
    const color = palette[Math.floor(r() * palette.length)]!;
    out.push({ x: cx, z: cz, r: 0.7, c: color });
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2;
      out.push({ x: cx + Math.cos(ang) * 0.8, z: cz + Math.sin(ang) * 0.8, r: 0.5, c: LEAF.dark });
    }
  }
  return out;
}

/** Taman (foto 31-34, 41, 49): huruf BINUS, batu pijakan, semak bunga, dinding hijau. */
export const GARDEN = {
  rect: { x0: 14.5, x1: 36, z0: -10, z1: 12.6 },
  letters: { x: 31.5, z: 1, h: 1.6 },
  /** Lampu taman pendek di kedua sisi jalur batu pijakan (foto 31). */
  lights: [17.4, 20.6, 23.8, 27].flatMap((x) => [
    { x, z: 1 - 0.95 },
    { x, z: 1 + 0.95 },
  ]),
  /**
   * Pohon rindang di sudut barat taman (foto 41, 49). Sudut timur dibiarkan
   * terbuka supaya menara di belakang huruf BINUS terlihat (foto 57).
   */
  trees: [{ x: 16.2, z: -8.8 }],
  bushes: gardenClumps(),
  beds: BEDS,
  islands: ISLANDS,
};

/**
 * Ujung timur taman (foto 57): di belakang huruf BINUS ada gedung penghubung
 * satu lantai berkaca, lalu menara tertinggi kampus dengan inti beton bertaman
 * gantung tiap lantai. Sisi kiri (utara) selasar berpilar, sisi kanan (selatan)
 * gedung bertirai tanaman rambat lebat.
 */
export const COURTYARD = {
  link: { x0: 36.2, x1: 41.5, z0: -10.2, z1: 18, h: 4.4 },
  /** Menara 21 lantai (ari 2026-12-15). */
  tower: { x0: 41.5, x1: 56, z0: -8, z1: 10, floors: 21 },
  /** Inti beton di muka barat menara, menonjol ke arah taman. */
  core: { z0: -1.2, z1: 3.2, out: 0.9 },
  /** Gedung selatan taman: muka utara menghadap taman, muka selatan ke jalan drop-off. */
  south: { x0: 14.5, x1: 44, z0: 12.8, z1: 18 },
  /** Selasar berpilar di kaki gedung utara (kiri di foto 57). */
  colonnade: { z: -10.45, x0: 12.2, x1: 35.6, pitch: 3.9, roofY: 3.9 },
} as const;

/**
 * Kaki gedung tertinggi (foto 67-70, ari 2026-12-14): plaza beton retak di
 * utara, timur, dan selatan menara, bolar kubus beton, planter tinggi berisi
 * hanjuang merah dan semak. Muka timur: dinding kaca dua lantai bertirai gulung
 * krem, lorong setinggi dua lantai yang berujung pintu kaca bermezanin (foto 70)
 * ke aula pajang (foto 69), lalu kaca gelap satu lantai. Di bawah blok balkon
 * selatan: pintu kayu dan kaca bertirai abu (foto 68).
 */
export const TOWER_BASE = {
  /** Tinggi kaki menara (dua lantai): di atasnya fasad menara biasa. */
  podium: 7.2,
  /** Plaza beton [x0, x1, z0, z1]; tepi selatan jalan ikut dibeton. */
  plaza: [
    [44, 76, 10, 30],
    [41.5, 44, 10, 12.8],
    [56, 76, -18, 10],
    [44, 56, -18, -8],
    [26, 44, 18, 18.5],
    [26, 44, 23.5, 24.1],
  ] as const,
  /** Lanjutan jalan drop-off ke timur sampai plaza. */
  road: { x0: 26, x1: 44 },
  /** Lorong dua lantai menembus muka timur menara. */
  passage: { x0: 51.5, x1: 56, z0: 1.4, z1: 5.8, h: 7.2 },
  /** Pintu kaca aula di ujung lorong (foto 70): dua daun di tengah. */
  doors: { z0: 2.7, z1: 4.5, h: 2.6, top: 3.4 },
  /** Mezanin berpagar kaca di atas pintu kaca. */
  mezz: { x0: 49.6, floor: 4.4, rail: 5.5 },
  /** Dinding kaca dua lantai bertirai gulung krem (foto 67 kanan). */
  blinds: { z0: -8, z1: 1.4 },
  /** Kaca gelap satu lantai di selatan lorong. */
  lowGlass: { z0: 5.8, z1: 10, h: 3.9 },
  /** Muka selatan di bawah blok balkon (foto 68). */
  south: { door: { x0: 46.6, x1: 47.7 }, glass: { x0: 48.2, x1: 55.8 }, h: 3.3 },
  /** Aula pajang (foto 69): lantai keramik putih mengilap, dinding abu muda. */
  hall: { rect: { x0: 41.7, x1: 51.5, z0: -7.8, z1: 9.8 }, height: 3.6 },
  /** Lemari pajang kayu muda berkaca menghadap timur, di dinding barat aula. */
  cabinets: [-5.6, -2.8, 0, 2.8, 5.6].map((z) => ({ x: 42.25, z })),
  /** Rak kisi hitam di atas karpet merah, di dinding timur aula. */
  racks: [-6.3, -4.1, -1.9, 0.3, 7.4].map((z) => ({ x: 50.7, z })),
  /** Kolom abu di tengah aula dan sudut TV di ujung utara. */
  column: { x: 46.6, z: -1.2, size: 0.6 },
  tv: { x: 46.6, z: -7.2 },
  table: { x: 49, z: -6.9 },
  /** Bolar kubus beton (foto 67, 68). */
  bollards: [
    ...[19.2, 20.6, 22.0, 23.4].map((z) => ({ x: 44.7, z })),
    ...[47.2, 51.0, 54.8].map((x) => ({ x, z: 15.4 })),
    ...[-9.6, -5.6, -1.6, 12.6].map((z) => ({ x: 61.4, z })),
  ],
  /** Planter beton tinggi berisi semak dan hanjuang merah. */
  planters: [
    { x0: 61, x1: 67, z0: 14, z1: 17 },
    { x0: 63, x1: 66, z0: -13, z1: -5 },
    { x0: 48, x1: 54, z0: 24, z1: 26.4 },
    { x0: 66, x1: 72, z0: 2.5, z1: 5.5 },
    { x0: 58.4, x1: 60.4, z0: 6.6, z1: 11.4 },
  ],
  /** Pohon rindang di tepi plaza. */
  trees: [
    ...[-14, -4, 6, 16, 26].map((z) => ({ x: 74.4, z })),
    ...[48, 58, 66].map((x) => ({ x, z: 28.6 })),
    { x: 50, z: -15 },
  ],
} as const;

/** Atrium (foto 56): selasar dengan pagar bilah putih, void bertanaman gantung. */
export const ATRIUM = {
  rect: { x0: -28, x1: -10, z0: -4, z1: 14 },
  void: { x0: -24, x1: -14, z0: 0, z1: 10 },
  height: 3.6,
  lowerY: -4.5,
  floors: 3,
  benches: [
    { x: -19, z: 13 },
    { x: -26.8, z: 6 },
    { x: -19, z: -3 },
  ],
  /** Banner tegak bergambar yang digantung dari lantai teratas ke void (foto 40). */
  banners: [-22.2, -19, -15.8],
  /** Pot tanaman di sudut selasar. */
  pots: [
    { x: -27.2, z: -3.2 },
    { x: -27.2, z: 13.2 },
    { x: -10.8, z: -3.2 },
  ],
  pillars: [
    { x: -24.5, z: -0.5 },
    { x: -13.5, z: -0.5 },
    { x: -24.5, z: 10.5 },
    { x: -13.5, z: 10.5 },
  ],
  /**
   * Lantai bawah void (foto 40): kursi acara menghadap layar berdiri, kipas,
   * gerobak kios, kolom miring abu ke plat lantai 2, banner bergambar.
   */
  court: {
    chairRows: [5.3, 6.1, 6.9],
    chairCols: [-21.4, -20.8, -20.2, -19.6, -19.0, -18.4],
    screen: { x: -19.9, z: 4.3 },
    fans: [
      { x: -22.4, z: 4.4, rot: 0.6 },
      { x: -17.4, z: 4.7, rot: -0.5 },
    ],
    cart: { x: -17.6, z: 9.1 },
    strut: { x0: -22.8, x1: -15.4, y1: 3.9, z: 0.5, w: 0.8, d: 0.9 },
    bannerRows: [
      { z: 3.4, drop: 2.6, xs: [-22.6, -21.2, -19.8, -18.4, -17.0, -15.6] },
      { z: 6.6, drop: 4.4, xs: [-22.0, -20.4, -18.8, -17.2] },
    ],
  },
} as const;

/**
 * Perabot tambahan ruang dalam (permintaan ari 2026-12-13 "detail dalam
 * ruangan"): atrium paling kosong, lalu perpustakaan dan koridor.
 */
export const INTERIOR = {
  atrium: {
    /** Meja belajar bar menempel dinding barat, kursi bar menghadap dinding. */
    counter: { x0: -27.9, x1: -27.3, z0: 8.2, z1: 12.2 },
    stools: [8.7, 9.7, 10.7, 11.7].map((z) => ({ x: -26.95, z })),
    /** Dua mesin minuman di dinding barat, muka menghadap timur. */
    vending: [
      { z: -1.45, body: "#b71c1c", label: "Kopi & Teh" },
      { z: -0.5, body: "#1565c0", label: "Minuman Dingin" },
    ],
    dispenser: { x: -16.3, z: -3.62 },
    recycle: { x: -14.9, z: -3.66 },
    beanbags: [
      { x: -23.7, z: 13.1, c: "#f07a1a" },
      { x: -22.45, z: 13.3, c: "#2f8fd8" },
      { x: -21.25, z: 13.05, c: "#7cc242" },
    ],
    lowTable: { x: -22.5, z: 12.3 },
    /** Sofa dua dudukan menempel dinding timur, menghadap ke void. */
    sofa: { x: -10.72, z: 5.6, len: 1.7 },
    plant: { x: -10.8, z: 4.25 },
  },
  library: {
    /** Kios katalog daring (OPAC) di dekat pintu, layar menghadap pintu. */
    opac: [
      { x: 7.1, z: -20.7 },
      { x: 8.5, z: -20.7 },
    ],
    /** Rak majalah dan koran rendah di depan kaca depan. */
    magazines: { x: 14.6, z: -19.55, w: 1.6 },
  },
  corridor: {
    dispenser: { x: -2.6, z: -18.72 },
    recycle: { x: 8.2, z: -18.7 },
    plants: [
      { x: -15.5, z: -16.45 },
      { x: 17.5, z: -16.45 },
    ],
  },
} as const;

/** Lift lobby (foto 16, 24): dinding marmer, pintu lift baja, layar info. */
export const LIFT = {
  rect: { x0: -2, x1: 2, z0: -16, z1: -4 },
  height: 3.4,
  doorsZ: [-7, -10, -13],
} as const;

/** Koridor poster (foto 20, 19, 15): dinding putih, poster, lantai keramik krem. */
export const CORRIDOR = {
  rect: { x0: -28, x1: 18, z0: -19, z1: -16 },
  height: 3.2,
  lockers: [-5, -3.8, 2.6, 3.8],
  /** Bangku kayu berkaki baja di dinding utara (foto 15). */
  benches: [-7.8, -14.2],
  /** Kios info layar miring di dekat lift lobby (foto 19). */
  kiosk: { x: -3.2, z: -16.45 },
  /** Daun pintu ganda kelas, terbuka 90 derajat ke dalam kelas (x tiap daun). */
  classDoorLeaves: [-11.93, -10.07],
} as const;

/**
 * Studio Fashion (foto 58-60): ruang dua lantai berdinding kaca penuh di sisi
 * utara dan barat menghadap pepohonan, tulisan FASHION merah muda di kaca
 * depan (koridor), deretan meja mesin jahit industri bersarung, meja potong
 * berkaca, lemari laci kecil, dan manekin jahit.
 */
export const FASHION = {
  rect: { x0: -28, x1: -16.15, z0: -31, z1: -19.15 },
  height: 6.6,
  door: { from: -21, to: -19 },
  /** Meja mesin jahit: baris menghadap utara (ke kaca), kursi di selatan meja. */
  machines: [-29.9, -27.9, -25.9].flatMap((z) =>
    [-26.6, -24.8, -23.0, -21.2, -19.4, -17.6].map((x) => ({ x, z })),
  ),
  /** Meja potong berdaun kaca di dekat pintu (foto 58 depan). */
  cutting: [
    { x: -25.4, z: -22.4, w: 3.2, d: 1.5 },
    { x: -21.6, z: -22.4, w: 3.2, d: 1.5 },
  ],
  /** Lemari laci kecil menempel dinding timur. */
  drawers: { x: -16.45, z: -22.2, len: 2.4 },
  /** Manekin jahit di dekat kaca barat dan depan. */
  forms: [
    { x: -27.35, z: -29.4, dark: false },
    { x: -27.35, z: -28.3, dark: false },
    { x: -27.35, z: -24.2, dark: false },
    { x: -17.1, z: -20.1, dark: false },
    { x: -18.2, z: -20.0, dark: true },
  ],
  /** Kolom putih di depan kaca utara (foto 58). */
  column: { x: -22.1, z: -30.5 },
  /** Pohon rindang rapat di luar kaca (foto 58, 60): tinggi berselang. */
  trees: [
    ...[-30, -27.4, -24.8, -22.2, -19.6].map((z, i) => ({
      x: -32.6 - (i % 2) * 1.1,
      z,
      h: i % 2 ? 7.6 : 5.6,
    })),
    ...[-26.8, -24.2, -21.6, -19, -16.6].map((x, i) => ({
      x,
      // pohon tinggi lebih jauh supaya tajuknya tidak menembus kaca studio
      z: -36.4 + (i % 2) * 1.2,
      h: i % 2 ? 5.4 : 7.8,
    })),
    { x: -33.4, z: -35.2, h: 8.4 },
  ],
} as const;

/**
 * Koridor menuju Studio Fashion (foto 61): bagian barat koridor utama di
 * depan kaca studio. Dinding selatan abu gelap dengan grafis garis putih
 * bertangga, lantai granit abu berpetak hitam dan abu terang, kisi AC besar
 * di plafon putih, dan ujung barat terbuka ke taman kecil di bawah kanopi:
 * pagar semak, dua hidran pilar merah, pepohonan.
 */
export const FASHION_HALL = {
  x0: -28,
  x1: -16,
  /** Kanopi dan lantai menjorok keluar gedung sampai x ini. */
  canopyX0: -29.8,
  grilles: [-18.4, -22.2, -26.0],
  hydrants: [
    { x: -30.3, z: -18.55 },
    { x: -30.3, z: -16.55 },
  ],
  /** Pagar semak melintang di depan ujung koridor. */
  hedge: { x: -31.1, z0: -20.0, z1: -15.0 },
  wetSign: { x: -23.4, z: -16.75 },
  trees: [
    { x: -33.8, z: -17.6, h: 6.0 },
    { x: -33.8, z: -13.4, h: 7.2 },
  ],
} as const;

/**
 * Ruang kelas biasa R. 0512 (foto 63-66, ari 2026-12-14): dinding abu terang,
 * jendela persegi bertingkat di dinding luar (utara), dinding depan di timur
 * berpanel kayu terang dengan dua papan tulis mengapit layar proyektor dan jam
 * di atasnya, pintu cokelat di ujung kanan, plafon terbuka dengan saluran AC
 * putih, lantai keramik putih mengilap, dan kursi kuliah cangkang kayu berkaki
 * krom dengan meja lipat di lengan kanan, berbaris menghadap depan.
 */
export const CLASSROOM = {
  rect: { x0: -16, x1: -6, z0: -29, z1: -19 },
  height: 3.5,
  door: { from: -12, to: -10 },
  /** Baris kursi (x) dan posisi kursi di tiap baris (z), menghadap timur (+x). */
  seats: {
    rows: [-9.7, -10.9, -12.1, -13.3, -14.5],
    cols: [-28.0, -27.25, -26.5, -25.75, -24.25, -23.5, -22.75, -22.0],
  },
  /** Panel kayu dinding depan (timur): rentang z dan tinggi. */
  front: { z0: -28.3, z1: -20.9, y0: 0.75, y1: 3.05 },
  /** Pintu cokelat tertutup di ujung kanan dinding depan (foto 66). */
  sideDoor: { z0: -20.45, z1: -19.55 },
  /** Meja dosen di depan, menghadap kelas (barat), kursinya di belakang meja. */
  teacher: { x: -7.0, z: -27.0, chair: { x: -6.45, z: -27.0 } },
  /** Jendela di dinding luar (utara), foto 63-64: pusat x, y, lebar, tinggi. */
  windows: [
    { x: -15.0, y: 2.95, w: 1.7, h: 0.36 },
    { x: -14.55, y: 2.32, w: 1.25, h: 0.42 },
    { x: -15.35, y: 2.18, w: 0.95, h: 0.3 },
    { x: -14.95, y: 1.42, w: 1.0, h: 0.38 },
    { x: -14.25, y: 1.16, w: 0.85, h: 0.36 },
    { x: -12.35, y: 2.62, w: 1.15, h: 0.44 },
    { x: -12.05, y: 1.85, w: 0.75, h: 0.32 },
    { x: -12.65, y: 1.2, w: 0.95, h: 0.36 },
    { x: -9.85, y: 2.3, w: 0.7, h: 0.3 },
    { x: -10.25, y: 1.45, w: 1.25, h: 0.5 },
    { x: -9.45, y: 1.05, w: 0.6, h: 0.3 },
    { x: -7.3, y: 2.72, w: 1.3, h: 0.4 },
    { x: -7.05, y: 1.95, w: 0.62, h: 0.3 },
    { x: -7.6, y: 1.22, w: 1.05, h: 0.4 },
  ],
  /** Sambungan panel beton dinding jendela (garis tegak). */
  seams: [-13.55, -11.05, -8.55],
} as const;

/**
 * Ruang International Relations = lab MUN di video ari (2026-12-14) dan foto
 * 09: meja cincin abu gelap berpanel besi berlubang dengan celah di sisi layar,
 * kursi kantor hitam di dalam dan luar cincin, plafon drum hitam dua tingkat,
 * tribun kursi teater berbentuk U, dinding abu-cokelat berpanel lampu putih,
 * dinding layar di utara.
 */
export const IR_ROOM = {
  rect: { x0: -5.8, x1: 5.8, z0: -30.5, z1: -19 },
  height: 4.2,
  door: { from: -1.2, to: 0.8 },
  /** Meja cincin: pusat, jari-jari dalam/luar, lebar celah (radian, menghadap utara). */
  ring: { x: 0, z: -24.9, rIn: 1.65, rOut: 2.4, gap: 0.8 },
  /**
   * Tribun kursi teater hitam dua undakan berbentuk U (video lab MUN, pilihan
   * ari 2026-12-14; menggantikan meja delegasi U). inner = tepi depan sisi
   * barat/timur dari sumbu x ruang, front = tepi depan sisi selatan, end =
   * ujung utara sisi barat/timur, row = kedalaman undakan, rise = tinggi
   * tiap undakan, aisle = lorong tengah dari pintu.
   */
  tiers: {
    inner: 3.85,
    front: -21.0,
    end: -28.0,
    row: 0.94,
    rise: 0.22,
    aisle: { from: -1.4, to: 1.0 },
  },
  /** Bendera berdiri di dinding barat dan timur, di sisi dinding layar. */
  flags: { inset: 0.5, z: [-28.4, -29.4] },
  /** Mimbar kayu di sudut layar. */
  lectern: { x: -4.4, z: -29.5 },
} as const;

/**
 * Perpustakaan / Knowledge Center (foto 25, 26, 44, 08, 45, 47, 13): rak tinggi
 * berangka gelap di sisi barat, bilik belajar berpanel oranye menghadap kaca
 * utara, meja belajar besar dengan kursi kantor hitam, meja sirkulasi di dekat
 * pintu, bilik kayu di dinding timur.
 */
export const LIBRARY = {
  rect: { x0: 6, x1: 18, z0: -31, z1: -19 },
  height: 3.4,
  door: { from: 10, to: 12 },
  shelves: [
    { x: 7.4, z: -25.4, len: 5.6 },
    { x: 9.4, z: -25.4, len: 5.6 },
    { x: 11.4, z: -25.4, len: 5.6 },
  ],
  /** Deret bilik belajar menghadap kaca utara (foto 44). */
  desks: [{ x: 10.8, z: -30.3, w: 8.4, d: 0.7 }],
  booths: { x: 17.2, z0: -30, count: 5, pitch: 1.2 },
  /** Meja belajar besar 2,4 x 1,2 m, enam kursi (foto 25, 26). */
  tables: [
    { x: 14.6, z: -27.2 },
    { x: 14.6, z: -23.8 },
  ],
  /** Tiga kursi di tiap sisi panjang meja besar. */
  tableChairs: { dx: [-0.8, 0, 0.8], dz: 0.85 },
  /** Meja sirkulasi: daun meja hitam, muka kayu abu (foto 45, 47). */
  circulation: { x: 16.95, z: -21.2, w: 0.75, d: 2.8 },
  /** Bangku batu biru bertumpuk (foto 47). */
  pebbles: [{ x: 13.5, z: -20.5 }],
  /** Troli buku hijau merapat ke dinding barat (foto 08). */
  trolley: { x: 6.4, z: -22.3 },
  /** Kotak pengembalian buku di samping pintu. */
  bookDrop: { x: 12.9, z: -19.5 },
  /** Tanaman pot di dekat pintu dan meja sirkulasi (foto 47). */
  plants: [
    { x: 8.0, z: -19.55 },
    { x: 17.45, z: -23.25 },
  ],
} as const;

const shelfDepth = 0.5;

/** Kotak tabrakan dari batas x0..x1, z0..z1. */
const span = (x0: number, x1: number, z0: number, z1: number): Box => ({
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  w: x1 - x0,
  d: z1 - z0,
});

/**
 * Benda yang menempel di dinding dan menonjol ke area jalan (hasil audit
 * irisan model setinggi lutut dan dada terhadap area jalan, 2026-12-13).
 */
const WALL_PROPS: Box[] = [
  // Tiang portal kayu lift lobby di dinding utara lobi
  span(-2.32, -1.98, -4.05, -3.62),
  span(1.98, 2.32, -4.05, -3.62),
  // Totem "Open House" di depan dinding utara lobi
  span(-8.85, -8.15, -3.95, -3.3),
  // Kotak hidran dan APAR: lobi barat, koridor, atrium barat
  span(-10, -9.68, 5.85, 7.0),
  span(4.75, 5.95, -19.05, -18.72),
  span(-28, -27.68, 2.6, 3.4),
  // Papan berdiri "Beasiswa Prestasi" di sudut koridor
  span(2.36, 2.84, -16.5, -16.1),
  // Asbak/tempat sampah baja di antara pintu lift
  span(1.5, 1.9, -8.7, -8.3),
  span(-1.9, -1.5, -8.7, -8.3),
  // Tiang gerbang keamanan perpustakaan (pintu 10..12)
  span(LIBRARY.door.from + 0.05, LIBRARY.door.from + 0.25, -20.03, -19.21),
  span(LIBRARY.door.to - 0.25, LIBRARY.door.to - 0.05, -20.03, -19.21),
  // Kaki kolom miring di pintu drop-off (condong, potongan bawahnya)
  span(10.6, 11.4, 12.95, 14.75),
];

/** Rintangan kotak (dihitung dari data ruangan di atas). */
export const BOXES: Box[] = [
  // Tempat sampah baja tinggi di lift lobby (foto 16)
  { x: -1.7, z: -8.5, w: 0.36, d: 0.36 },
  { x: 1.7, z: -8.5, w: 0.36, d: 0.36 },
  ...LOBBY.pillars.map((p) => ({ x: p.x, z: p.z, w: LOBBY.pillarSize, d: LOBBY.pillarSize })),
  ...LOBBY.sofas.map((s) =>
    Math.abs(Math.sin(s.rot)) > 0.5
      ? { x: s.x, z: s.z, w: s.d, d: s.w }
      : { x: s.x, z: s.z, w: s.w, d: s.d },
  ),
  ...LOBBY.banners.map((b) => ({ x: b.x, z: b.z, w: 0.7, d: 0.4 })),
  ...LOBBY.easels.map((b) => ({ x: b.x, z: b.z, w: 0.9, d: 0.8 })),
  ...LOBBY.noticeBoards.map((b) => ({ x: b.x, z: b.z, w: 1.0, d: 0.6 })),
  ...LOBBY.totems.map((b) => ({ x: b.x, z: b.z, w: 0.75, d: 0.45 })),
  ...LOBBY.lightboxes.map((b) => ({ x: b.x, z: b.z, w: 1.0, d: 0.2 })),
  { x: LOBBY.counter.x, z: LOBBY.counter.z, w: LOBBY.counter.w, d: LOBBY.counter.d },
  ...LOBBY.racks.map((b) => ({ x: b.x, z: b.z, w: 0.95, d: 0.55 })),
  ...CORRIDOR.classDoorLeaves.map((x) => ({ x, z: -19.55, w: 0.1, d: 0.95 })),
  ...[IR_ROOM.door.from + 0.07, IR_ROOM.door.to - 0.07].map((x) => ({
    x,
    z: -19.55,
    w: 0.1,
    d: 0.95,
  })),
  ...irDeskColliders(),
  {
    x: DROPOFF.dropCar.x,
    z: DROPOFF.dropCar.z,
    w: 4.6,
    d: 2.0,
  },
  { x: WALKWAY.desk.x, z: WALKWAY.desk.z, w: 0.75, d: 1.5 },
  { x: IR_ROOM.lectern.x, z: IR_ROOM.lectern.z, w: 0.7, d: 0.6 },
  { x: LIBRARY.bookDrop.x, z: LIBRARY.bookDrop.z, w: 0.55, d: 0.45 },
  ...CORRIDOR.lockers.map((x) => ({ x, z: CORRIDOR.rect.z0 + 0.3, w: 1.1, d: 0.45 })),
  ...CORRIDOR.benches.map((x) => ({ x, z: CORRIDOR.rect.z0 + 0.28, w: 1.7, d: 0.5 })),
  { x: CORRIDOR.kiosk.x, z: CORRIDOR.kiosk.z, w: 0.6, d: 0.6 },
  { x: WALKWAY.vending.x, z: WALKWAY.vending.z, w: 0.85, d: 0.95 },
  ...WALKWAY.benches.map((b) => ({ x: b.x, z: b.z, w: 0.55, d: 1.7 })),
  // Blok kursi kuliah: tiap baris dua blok (dipisah lorong tengah)
  ...CLASSROOM.seats.rows.flatMap((x) =>
    (
      [
        [0, 3],
        [4, 7],
      ] as const
    ).map(([i, j]) => {
      const a = CLASSROOM.seats.cols[i];
      const b = CLASSROOM.seats.cols[j];
      return { x, z: (a + b) / 2 + 0.05, w: 0.56, d: b - a + 0.62 };
    }),
  ),
  ...LIBRARY.shelves.map((s) => ({ x: s.x, z: s.z, w: shelfDepth, d: s.len })),
  ...LIBRARY.desks.map((d) => ({ x: d.x, z: d.z, w: d.w, d: d.d + 0.9 })),
  ...LIBRARY.tables.map((t) => ({ x: t.x, z: t.z, w: 2.5, d: 1.3 })),
  { x: LIBRARY.trolley.x, z: LIBRARY.trolley.z, w: 0.5, d: 0.95 },
  {
    x: LIBRARY.circulation.x,
    z: LIBRARY.circulation.z,
    w: LIBRARY.circulation.w,
    d: LIBRARY.circulation.d,
  },
  {
    x: LIBRARY.booths.x,
    z: LIBRARY.booths.z0 + ((LIBRARY.booths.count - 1) * LIBRARY.booths.pitch) / 2,
    w: 1.2,
    d: LIBRARY.booths.count * LIBRARY.booths.pitch,
  },
  ...DROPOFF.canopyPosts.map((p) => ({ x: p.x, z: p.z, w: 0.3, d: 0.3 })),
  { x: DROPOFF.slant.x, z: DROPOFF.slant.z + 1.2, w: 0.8, d: 1.6 },
  { x: GARDEN.letters.x, z: GARDEN.letters.z, w: 1.2, d: 6.4 },
  ...ATRIUM.benches.map((b) =>
    b.x < -26 ? { x: b.x, z: b.z, w: 1.6, d: 2 } : { x: b.x, z: b.z, w: 2, d: 1.6 },
  ),
  ...ATRIUM.pillars.map((p) => ({ x: p.x, z: p.z, w: 0.8, d: 0.8 })),
  ...WALL_PROPS,
  // Studio Fashion: meja jahit + kursinya, meja potong, lemari laci, kolom
  ...FASHION.machines.map((m) => ({ x: m.x, z: m.z + 0.25, w: 1.15, d: 1.15 })),
  ...FASHION.cutting.map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d })),
  { x: FASHION.drawers.x, z: FASHION.drawers.z, w: 0.5, d: FASHION.drawers.len },
  { x: FASHION.column.x, z: FASHION.column.z, w: 0.55, d: 0.55 },
  // Perabot tambahan ruang dalam
  span(
    INTERIOR.atrium.counter.x0,
    INTERIOR.atrium.counter.x1,
    INTERIOR.atrium.counter.z0,
    INTERIOR.atrium.counter.z1,
  ),
  span(-27.9, -27.1, -1.95, -0.02),
  span(INTERIOR.atrium.recycle.x - 0.58, INTERIOR.atrium.recycle.x + 0.58, -3.9, -3.42),
  {
    x: INTERIOR.atrium.sofa.x,
    z: INTERIOR.atrium.sofa.z,
    w: 0.85,
    d: INTERIOR.atrium.sofa.len,
  },
  {
    x: INTERIOR.library.magazines.x,
    z: INTERIOR.library.magazines.z,
    w: INTERIOR.library.magazines.w,
    d: 0.5,
  },
  span(INTERIOR.corridor.recycle.x - 0.58, INTERIOR.corridor.recycle.x + 0.58, -18.95, -18.45),
  // Meja dosen beserta kursinya sampai dinding depan
  span(
    CLASSROOM.teacher.x - 0.4,
    CLASSROOM.rect.x1,
    CLASSROOM.teacher.z - 0.85,
    CLASSROOM.teacher.z + 0.85,
  ),
  // Kaki gedung tertinggi: bolar kubus, planter, kolom blok balkon (foto 67-68)
  ...TOWER_BASE.bollards.map((b) => ({ x: b.x, z: b.z, w: 0.5, d: 0.5 })),
  ...TOWER_BASE.planters.map((p) => span(p.x0, p.x1, p.z0, p.z1)),
  ...[51.05, 55.85].map((x) => ({ x, z: 12.3, w: 0.45, d: 0.45 })),
  // Aula pajang (foto 69): lemari kayu, rak kisi hitam, kolom, sudut TV
  ...TOWER_BASE.cabinets.map((c) =>
    span(TOWER_BASE.hall.rect.x0, c.x + 0.33, c.z - 0.65, c.z + 0.65),
  ),
  ...TOWER_BASE.racks.map((r) => span(r.x - 0.3, TOWER_BASE.hall.rect.x1, r.z - 0.8, r.z + 0.8)),
  {
    x: TOWER_BASE.column.x,
    z: TOWER_BASE.column.z,
    w: TOWER_BASE.column.size,
    d: TOWER_BASE.column.size,
  },
  span(
    TOWER_BASE.tv.x - 0.7,
    TOWER_BASE.tv.x + 0.7,
    TOWER_BASE.hall.rect.z0,
    TOWER_BASE.tv.z + 0.4,
  ),
  // Daun pintu kaca aula yang terbuka ke dalam
  ...[TOWER_BASE.doors.z0 + 0.05, TOWER_BASE.doors.z1 - 0.05].map((z) =>
    span(TOWER_BASE.passage.x0 - 0.9, TOWER_BASE.passage.x0, z - 0.03, z + 0.03),
  ),
  // Tumpukan kardus putih dan tempat sampah di sudut utara aula
  span(44.2, 45.85, TOWER_BASE.hall.rect.z0, -7.05),
  span(
    TOWER_BASE.table.x - 0.9,
    TOWER_BASE.table.x + 0.9,
    TOWER_BASE.hall.rect.z0,
    TOWER_BASE.table.z + 0.9,
  ),
];

/** Meja cincin (dengan kursinya) didekati lingkaran-lingkaran sepanjang cincin; celah tetap terbuka. */
function ringColliders(): Circle[] {
  const g = IR_ROOM.ring;
  const mid = (g.rIn + g.rOut) / 2;
  const out: Circle[] = [];
  const n = 18;
  for (let k = 0; k < n; k++) {
    const a = Math.PI / 2 + g.gap / 2 + 0.25 + ((2 * Math.PI - g.gap - 0.5) * k) / (n - 1);
    out.push({ x: g.x + Math.cos(a) * mid, z: g.z - Math.sin(a) * mid, r: 1.0 });
  }
  // Bagian dalam cincin terisi kursi delegasi
  out.push({ x: g.x, z: g.z, r: g.rIn });
  return out;
}

/** Tribun ruang IR (undakan dan kursi) sampai ke dinding. */
function irDeskColliders(): Box[] {
  const R = IR_ROOM.rect;
  const u = IR_ROOM.tiers;
  const box = (x0: number, x1: number, z0: number, z1: number): Box => ({
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    w: x1 - x0,
    d: z1 - z0,
  });
  return [
    box(R.x0, -u.inner, u.end, u.front),
    box(u.inner, R.x1, u.end, u.front),
    box(R.x0, u.aisle.from, u.front, R.z1),
    box(u.aisle.to, R.x1, u.front, R.z1),
  ];
}

export const CIRCLES: Circle[] = [
  ...LOBBY.poufs.map((p) => ({ x: p.x, z: p.z, r: 0.28 })),
  { x: LOBBY.coffeeTable.x, z: LOBBY.coffeeTable.z, r: LOBBY.coffeeTable.r + 0.05 },
  ...LIBRARY.pebbles.map((p) => ({ x: p.x, z: p.z, r: 0.45 })),
  ...LIBRARY.plants.map((p) => ({ x: p.x, z: p.z, r: 0.3 })),
  ...LOBBY.bins.map((b) => ({ x: b.x, z: b.z, r: 0.22 })),
  ...WALKWAY.signs.map((b) => ({ x: b.x, z: b.z, r: 0.3 })),
  { x: -9.4, z: -19.55, r: 0.18 },
  { x: -25.2, z: -1.3, r: 0.22 },
  { x: -12.85, z: 11.15, r: 0.22 },
  ...ringColliders(),
  ...DROPOFF.bollards.map((b) => ({ x: b.x, z: b.z, r: 0.1 })),
  ...DROPOFF.lamps.map((b) => ({ x: b.x, z: b.z, r: 0.14 })),
  ...DROPOFF.palms.map((b) => ({ x: b.x, z: b.z, r: 0.25 })),
  ...WALKWAY.bins.map((b) => ({ x: b.x, z: b.z, r: 0.24 })),
  { x: WALKWAY.cone.x, z: WALKWAY.cone.z, r: 0.2 },
  { x: WALKWAY.wetSign.x, z: WALKWAY.wetSign.z, r: 0.25 },
  ...GARDEN.lights.map((b) => ({ x: b.x, z: b.z, r: 0.1 })),
  ...GARDEN.trees.map((b) => ({ x: b.x, z: b.z, r: 0.3 })),
  ...colonnadeColumns().map((c) => ({ ...c, r: 0.22 })),
  ...ATRIUM.pots.map((b) => ({ x: b.x, z: b.z, r: 0.35 })),
  ...IR_ROOM.flags.z.flatMap((z) =>
    [-1, 1].map((side) => ({
      x: side * (IR_ROOM.rect.x1 - IR_ROOM.flags.inset),
      z,
      r: 0.2,
    })),
  ),
  ...WALKWAY.posts.map((p) => ({ x: p.x, z: p.z, r: 0.12 })),
  // Pot palem: daunnya melebar setinggi badan
  ...WALKWAY.pots.map((p) => ({ x: p.x, z: p.z, r: 0.85 })),
  ...DROPOFF.cones.map((c) => ({ x: c.x, z: c.z, r: 0.2 })),
  ...GARDEN.bushes.map((b) => ({ x: b.x, z: b.z, r: b.r * 0.9 })),
  // Kursi: meja besar dan bilik perpustakaan, meja jaga koridor beratap
  ...LIBRARY.tables.flatMap((t) =>
    LIBRARY.tableChairs.dx.flatMap((dx) =>
      [-1, 1].map((s) => ({ x: t.x + dx, z: t.z + s * LIBRARY.tableChairs.dz, r: 0.3 })),
    ),
  ),
  ...Array.from({ length: LIBRARY.booths.count }, (_, i) => ({
    x: LIBRARY.booths.x - 0.55,
    z: LIBRARY.booths.z0 + i * LIBRARY.booths.pitch,
    r: 0.3,
  })),
  { x: LIBRARY.circulation.x + 0.75, z: LIBRARY.circulation.z - 0.5, r: 0.3 },
  ...LIBRARY.desks.flatMap((d) =>
    Array.from({ length: Math.round(d.w / 1.2) }, (_, k) => ({
      x: d.x - d.w / 2 + 0.6 + k * 1.2,
      z: d.z + 0.75,
      r: 0.3,
    })),
  ),
  ...WALKWAY.deskChairs.map((c) => ({
    x: WALKWAY.desk.x + c.dx,
    z: WALKWAY.desk.z + c.dz,
    r: 0.3,
  })),
  ...INTERIOR.atrium.stools.map((p) => ({ ...p, r: 0.22 })),
  ...INTERIOR.atrium.beanbags.map((b) => ({ x: b.x, z: b.z, r: 0.42 })),
  { ...INTERIOR.atrium.lowTable, r: 0.32 },
  { ...INTERIOR.atrium.dispenser, r: 0.24 },
  { ...INTERIOR.atrium.plant, r: 0.3 },
  // Tiang putih gedung penghubung yang berdiri di ujung timur selasar
  { x: COURTYARD.link.x0 - 0.7, z: COURTYARD.link.z0 + 0.6, r: 0.2 },
  ...INTERIOR.library.opac.map((p) => ({ ...p, r: 0.3 })),
  { ...INTERIOR.corridor.dispenser, r: 0.24 },
  { ...FASHION_HALL.wetSign, r: 0.28 },
  ...INTERIOR.corridor.plants.map((p) => ({ ...p, r: 0.28 })),
  ...FASHION.forms.map((f) => ({ x: f.x, z: f.z, r: 0.3 })),
  // Batang pohon di tepi plaza gedung tertinggi
  ...TOWER_BASE.trees.map((t) => ({ x: t.x, z: t.z, r: 0.3 })),
];

/** Pilar selasar utara taman. */
export function colonnadeColumns(): { x: number; z: number }[] {
  const c = COURTYARD.colonnade;
  const n = Math.round((c.x1 - c.x0) / c.pitch);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: c.x0 + (i * (c.x1 - c.x0)) / n, z: c.z }));
}

export function zoneAt(x: number, z: number): ZoneId | null {
  // Ruangan dulu (lebih spesifik), lalu koridor dan pintu.
  for (const zone of ["kelas", "perpustakaan", "lobby", "koridor", "outdoor"] as const) {
    for (const w of WALKABLE) {
      if (w.zone !== zone) continue;
      const r = w.rect;
      if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return zone;
    }
  }
  return null;
}

/**
 * userData material untuk bake: benda panjang di plafon (duct, pipa, balok)
 * dan ubin lepas memakai cahaya per vertex, karena di lightmap hasilnya belang.
 */
export const VLIGHT = { vlight: true } as const;
/**
 * Seperti VLIGHT, tetapi sisi panjangnya tidak dibagi saat bake: untuk benda
 * tipis yang sangat banyak (tirai dan helai tanaman gantung) supaya jumlah
 * vertex dan ukuran GLB tetap kecil; cahaya cukup di ujung atas dan bawah.
 */
export const VLIGHT_FLAT = { vlight: true, flat: true } as const;
