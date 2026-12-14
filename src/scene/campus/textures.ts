import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/**
 * Tekstur prosedural (digambar di canvas, tanpa unduhan) supaya permukaan
 * terlihat lebih nyata: granit, marmer, keramik, kayu, plafon, dan karpet.
 * Warna diambil dari foto referensi. Setiap jenis dibuat sekali lalu
 * di-clone per permukaan agar ulangannya (repeat) bisa berbeda.
 */

type Kind =
  | "granite"
  | "marble"
  | "tile"
  | "wood"
  | "ceiling"
  | "carpet"
  | "paving"
  | "grass"
  | "facade"
  | "tower"
  | "graniteLight"
  | "plaster"
  | "marbleWhite"
  | "steel"
  | "foliage"
  | "gravel";

const SIZE = 512;
const cache = new Map<string, CanvasTexture>();

/** Ketajaman tekstur per kualitas: kelipatan resolusi canvas dan anisotropi. */
let scale = 1;
let aniso = 4;
export function setTextureQuality(resolutionScale: number, anisotropy: number) {
  scale = resolutionScale;
  aniso = anisotropy;
}

let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function draw(kind: Kind): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  seed = kind.length * 7919;

  const speckle = (count: number, colors: string[], min: number, max: number) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = colors[Math.floor(rnd() * colors.length)] ?? "#000";
      const r = min + rnd() * (max - min);
      g.beginPath();
      g.arc(rnd() * SIZE, rnd() * SIZE, r, 0, Math.PI * 2);
      g.fill();
    }
  };

  switch (kind) {
    case "facade": {
      // Fasad gedung (foto 37, b8): dinding putih, pita jendela gelap per lantai.
      // Satu tekstur = satu lantai (3,6 m) x 3,6 m.
      g.fillStyle = "#ecebe6";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(1500, ["#e2e1dc", "#f4f3ef"], 0.5, 1.5);
      const top = SIZE * 0.22;
      const h = SIZE * 0.5;
      const grad = g.createLinearGradient(0, top, 0, top + h);
      grad.addColorStop(0, "#5f7a8f");
      grad.addColorStop(1, "#2c3a47");
      g.fillStyle = grad;
      g.fillRect(0, top, SIZE, h);
      // Pantulan langit di kaca
      g.fillStyle = "rgba(220,235,248,0.18)";
      g.fillRect(0, top, SIZE, h * 0.25);
      g.fillStyle = "#cfd3d6";
      for (let x = 0; x < SIZE; x += SIZE / 4) g.fillRect(x, top, 6, h);
      g.fillStyle = "#d6d5d0";
      g.fillRect(0, SIZE - 10, SIZE, 10);
      break;
    }
    case "tower": {
      // Menara kaca bergrid (foto hero): kisi jendela rapat dengan sirip putih.
      g.fillStyle = "#e9eaea";
      g.fillRect(0, 0, SIZE, SIZE);
      for (let y = 0; y < SIZE; y += SIZE / 2) {
        for (let x = 0; x < SIZE; x += SIZE / 4) {
          const shade = 60 + Math.floor(rnd() * 30);
          g.fillStyle = `rgb(${shade},${shade + 18},${shade + 34})`;
          g.fillRect(x + 10, y + 26, SIZE / 4 - 20, SIZE / 2 - 52);
        }
      }
      break;
    }
    case "granite": {
      // Granit abu gelap berbintik (foto 18, 21, 42)
      g.fillStyle = "#4a4e55";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(9000, ["#3a3d42", "#5b6068", "#2c2f33", "#6d727a"], 0.6, 1.8);
      speckle(500, ["#8a9099", "#a3a8b0"], 0.5, 1.2);
      // Nat ubin 60 cm (1 ubin = setengah tekstur)
      g.strokeStyle = "rgba(20,22,25,0.6)";
      g.lineWidth = 2;
      for (const p of [0, SIZE / 2]) {
        g.strokeRect(p, 0, 0, SIZE);
        g.beginPath();
        g.moveTo(0, p);
        g.lineTo(SIZE, p);
        g.moveTo(p, 0);
        g.lineTo(p, SIZE);
        g.stroke();
      }
      break;
    }
    case "marble": {
      // Marmer krem dengan urat (foto 16)
      g.fillStyle = "#cfc7ba";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(3000, ["#c4bcae", "#d8d1c5"], 1, 4);
      for (let v = 0; v < 14; v++) {
        g.strokeStyle = `rgba(120,110,95,${0.15 + rnd() * 0.25})`;
        g.lineWidth = 0.6 + rnd() * 1.6;
        g.beginPath();
        let x = rnd() * SIZE;
        let y = 0;
        g.moveTo(x, y);
        while (y < SIZE) {
          x += (rnd() - 0.5) * 40;
          y += 10 + rnd() * 30;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      break;
    }
    case "tile": {
      // Keramik krem 60 cm (foto 15, 20, 24)
      g.fillStyle = "#e7e1d6";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(2500, ["#dfd8cc", "#ece7de"], 0.6, 2);
      g.strokeStyle = "rgba(150,140,125,0.55)";
      g.lineWidth = 3;
      for (const p of [0, SIZE / 2]) {
        g.beginPath();
        g.moveTo(0, p);
        g.lineTo(SIZE, p);
        g.moveTo(p, 0);
        g.lineTo(p, SIZE);
        g.stroke();
      }
      break;
    }
    case "wood": {
      // Serat kayu terang (meja, loker)
      g.fillStyle = "#b98a55";
      g.fillRect(0, 0, SIZE, SIZE);
      for (let y = 0; y < SIZE; y += 2) {
        g.fillStyle = `rgba(90,55,25,${0.04 + rnd() * 0.1})`;
        g.fillRect(0, y + Math.sin(y * 0.05) * 3, SIZE, 1 + rnd() * 2);
      }
      break;
    }
    case "ceiling": {
      // Plafon akustik 60 cm dengan rangka
      g.fillStyle = "#f4f3ef";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(4000, ["#e6e4de", "#ecebe6"], 0.6, 1.4);
      g.strokeStyle = "#d4d2cc";
      g.lineWidth = 6;
      for (const p of [0, SIZE / 2]) {
        g.beginPath();
        g.moveTo(0, p);
        g.lineTo(SIZE, p);
        g.moveTo(p, 0);
        g.lineTo(p, SIZE);
        g.stroke();
      }
      break;
    }
    case "carpet": {
      g.fillStyle = "#7d7468";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(14000, ["#6a6157", "#958c7f", "#736a5f"], 0.5, 1.2);
      break;
    }
    case "paving": {
      // Paving abu bata (drop-off, parkir)
      g.fillStyle = "#8d8a84";
      g.fillRect(0, 0, SIZE, SIZE);
      const bw = SIZE / 4;
      const bh = SIZE / 8;
      for (let row = 0; row < 8; row++)
        for (let col = -1; col < 5; col++) {
          const x = col * bw + (row % 2 ? bw / 2 : 0);
          const shade = 120 + Math.floor(rnd() * 30);
          g.fillStyle = `rgb(${shade},${shade - 4},${shade - 10})`;
          g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4);
        }
      break;
    }
    case "graniteLight": {
      // Granit abu terang (petak di lantai lobi, foto 18, 21)
      g.fillStyle = "#b4b9c0";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(8000, ["#a3a8b0", "#c6cad0", "#8f949b", "#d8dbdf"], 0.6, 1.8);
      break;
    }
    case "plaster": {
      // Cat dinding: hampir rata
      g.fillStyle = "#ededea";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(3000, ["#e6e6e2", "#f3f3f0"], 1, 3);
      break;
    }
    case "marbleWhite": {
      // Marmer putih dengan urat abu miring (dinding lift lobby, foto 16)
      g.fillStyle = "#e9e9e7";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(2500, ["#e2e2df", "#f1f1ef"], 1, 4);
      for (let v = 0; v < 22; v++) {
        g.strokeStyle = `rgba(110,112,118,${0.12 + rnd() * 0.3})`;
        g.lineWidth = 0.5 + rnd() * 2.5;
        g.beginPath();
        let x = rnd() * SIZE * 1.6 - SIZE * 0.6;
        let y = SIZE;
        g.moveTo(x, y);
        while (y > 0) {
          x += 12 + rnd() * 22;
          y -= 10 + rnd() * 16;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      break;
    }
    case "steel": {
      // Baja tahan karat bergaris sikat vertikal (pintu lift, foto 16)
      g.fillStyle = "#a9adb2";
      g.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 900; i++) {
        const v = 150 + Math.floor(rnd() * 50);
        g.fillStyle = `rgba(${v},${v + 3},${v + 7},0.35)`;
        g.fillRect(rnd() * SIZE, 0, 0.6 + rnd() * 1.2, SIZE);
      }
      break;
    }
    case "grass": {
      g.fillStyle = "#4f8f3c";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(16000, ["#467f35", "#5da046", "#3d7230", "#68aa4f"], 0.6, 1.6);
      break;
    }
    case "foliage": {
      // Daun semak (foto 33): ribuan daun lonjong abu-abu terang di atas sela
      // gelap. Abu-abu supaya warna semak dari material tetap terlihat.
      g.fillStyle = "#3a3a3a";
      g.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 2600; i++) {
        const x = rnd() * SIZE;
        const y = rnd() * SIZE;
        const len = 9 + rnd() * 9;
        const a = rnd() * Math.PI;
        const v = 150 + Math.floor(rnd() * 100);
        g.fillStyle = `rgb(${v},${v},${v})`;
        for (const ox of [-SIZE, 0, SIZE]) {
          for (const oy of [-SIZE, 0, SIZE]) {
            if (x + ox < -20 || x + ox > SIZE + 20 || y + oy < -20 || y + oy > SIZE + 20) continue;
            g.beginPath();
            g.ellipse(x + ox, y + oy, len, len * 0.42, a, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      break;
    }
    case "gravel": {
      // Kerikil krem di tepi bedeng taman (foto 33).
      g.fillStyle = "#a99c86";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(9000, ["#cbbfa8", "#bfb29a", "#d8cfbd", "#9a8d78", "#e2dccf"], 1.2, 3.2);
      speckle(2500, ["#7d705e", "#8c7f6b"], 0.6, 1.4);
      break;
    }
  }
  return c;
}

/** Tekstur jenis `kind` yang diulang setiap `tile` meter pada permukaan w x d meter. */
export function surface(kind: Kind, w: number, d: number, tile: number): Texture {
  const key = `${kind}:${scale}:${aniso}`;
  let base = cache.get(key);
  if (!base) {
    let src = canvasCache.get(key);
    if (!src) {
      src = draw(kind);
      canvasCache.set(key, src);
    }
    base = new CanvasTexture(src);
    base.colorSpace = SRGBColorSpace;
    base.anisotropy = aniso;
    cache.set(key, base);
  }
  const t = base.clone();
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(w / tile, d / tile);
  t.userData = { surf: kind };
  t.needsUpdate = true;
  return t;
}

/** Kekuatan relief per jenis permukaan (0 = rata). */
const BUMP: Partial<Record<Kind, number>> = {
  granite: 2.2,
  marble: 1.6,
  tile: 2.6,
  ceiling: 1.8,
  carpet: 3,
  paving: 4,
  grass: 3,
  wood: 1.5,
  facade: 1.2,
  marbleWhite: 1.2,
  foliage: 3,
  gravel: 3,
};

const canvasCache = new Map<string, HTMLCanvasElement>();
const normalCache = new Map<string, CanvasTexture>();

/** Normal map dari kecerahan tekstur warna (Sobel): nat jadi cekung, bintik timbul. */
function normalFrom(src: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const data = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    lum[i] = (data[i * 4]! * 0.299 + data[i * 4 + 1]! * 0.587 + data[i * 4 + 2]! * 0.114) / 255;
  }
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const g = out.getContext("2d")!;
  const img = g.createImageData(w, h);
  const at = (x: number, y: number) => lum[((y + h) % h) * w + ((x + w) % w)]!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * w + x) * 4;
      img.data[o] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[o + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[o + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return out;
}

/** Normal map yang cocok dengan surface() untuk ukuran dan ulangan yang sama. */
export function surfaceNormal(kind: Kind, w: number, d: number, tile: number): Texture | null {
  const strength = BUMP[kind];
  if (!strength) return null;
  const key = `${kind}:${scale}:${aniso}`;
  let base = normalCache.get(key);
  if (!base) {
    let src = canvasCache.get(key);
    if (!src) {
      src = draw(kind);
      canvasCache.set(key, src);
    }
    base = new CanvasTexture(normalFrom(src, strength));
    base.colorSpace = NoColorSpace;
    base.anisotropy = aniso;
    normalCache.set(key, base);
  }
  const t = base.clone();
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(w / tile, d / tile);
  t.needsUpdate = true;
  return t;
}

/** Tekstur warna + normal map sekaligus, untuk di-spread ke material. */
export function surfaceMaps(kind: Kind, w: number, d: number, tile: number) {
  return {
    map: surface(kind, w, d, tile),
    normalMap: surfaceNormal(kind, w, d, tile) ?? undefined,
  };
}

const signCache = new Map<string, CanvasTexture>();

/** Papan nama dengan teks (misalnya "KNOWLEDGE CENTER"), digambar di canvas. */
export function signTexture(text: string, fg = "#3d4148", bg = "rgba(0,0,0,0)"): Texture {
  const key = `${text}:${fg}:${bg}:${scale}`;
  let t = signCache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = 1024 * scale;
    c.height = 128 * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = fg;
    g.font = "600 64px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.letterSpacing = "10px";
    g.fillText(text, 512, 66);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    t.userData = { sign: { text, fg, bg } };
    signCache.set(key, t);
  }
  return t;
}

const boldCache = new Map<string, CanvasTexture>();

/**
 * Huruf besar tebal berlatar transparan, rapat (tulisan FASHION di kaca
 * studio, foto 59). Kanvas 4:1, jadi pasang di bidang berukuran 4:1.
 */
export function boldSignTexture(text: string, fg: string): Texture {
  const key = `${text}:${fg}:${scale}`;
  let t = boldCache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = 1024 * scale;
    c.height = 256 * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    g.fillStyle = fg;
    g.font = "800 188px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.letterSpacing = "-4px";
    g.fillText(text, 512, 136, 1000);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    t.userData = { sign: { text, fg, bg: "rgba(0,0,0,0)", kind: "bold" } };
    boldCache.set(key, t);
  }
  return t;
}

const posterCache = new Map<string, CanvasTexture>();

const muralCache = new Map<string, CanvasTexture>();

/**
 * Grafis dinding lebar (foto 20, "Bergabunglah dengan Komunitas Berkelas
 * Dunia"): latar biru bergradasi, judul besar di kiri, deret foto mahasiswa
 * (siluet) di kanan, pita oranye.
 */
export function muralTexture(text: string, fg = "#ffffff", bg = "#0b4f9c"): Texture {
  const key = `${text}:${fg}:${bg}:${scale}`;
  let t = muralCache.get(key);
  if (!t) {
    const W = 1536;
    const H = 512;
    const c = document.createElement("canvas");
    c.width = W * scale;
    c.height = H * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, "#1f8fd6");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,0.08)";
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(W * 0.45 + k * 120, H * 1.1, 260 + k * 40, Math.PI, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#f7941d";
    g.fillRect(60, 70, 140, 12);
    g.fillStyle = fg;
    g.font = "800 66px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textBaseline = "top";
    const words = text.split(" ");
    let line = "";
    let y = 104;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > W * 0.42 && line) {
        g.fillText(line, 60, y);
        y += 76;
        line = w;
      } else line = test;
    }
    g.fillText(line, 60, y);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.font = "600 26px 'Plus Jakarta Sans', Arial, sans-serif";
    g.fillText("BINUS UNIVERSITY  |  Alam Sutera", 60, H - 70);
    // Foto mahasiswa: kartu membulat dengan siluet
    const cols = ["#ffd166", "#ef8354", "#7bdff2", "#b8f2e6"];
    for (let k = 0; k < 4; k++) {
      const x = W * 0.5 + k * 230;
      const top = 90 + (k % 2) * 40;
      g.fillStyle = cols[k]!;
      g.beginPath();
      g.roundRect(x, top, 200, H - top - 60, 24);
      g.fill();
      g.fillStyle = "rgba(20,40,70,0.55)";
      g.beginPath();
      g.arc(x + 100, top + 120, 46, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.roundRect(x + 30, top + 180, 140, H - top - 240, 40);
      g.fill();
    }
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    t.userData = { sign: { text, fg, bg, kind: "mural" } };
    muralCache.set(key, t);
  }
  return t;
}

/**
 * Poster cetak di koridor (foto 20): latar warna, bidang aksen miring, judul
 * besar, baris teks, kotak foto, dan identitas di bawah. Judul unik per poster
 * supaya material poster tidak tergabung saat bake.
 */
export function posterTexture(text: string, fg = "#ffffff", bg = "#0b4f9c"): Texture {
  const key = `${text}:${fg}:${bg}:${scale}`;
  let t = posterCache.get(key);
  if (!t) {
    const W = 384;
    const H = 512;
    const c = document.createElement("canvas");
    c.width = W * scale;
    c.height = H * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    seed = text.length * 131 + text.charCodeAt(0);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Bidang aksen miring
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.beginPath();
    g.moveTo(0, H * 0.62);
    g.lineTo(W, H * 0.42);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.fillStyle = "#f7941d";
    g.fillRect(28, 40, 70, 8);
    // Judul besar
    g.fillStyle = fg;
    g.font = "800 44px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textBaseline = "top";
    const words = text.split(" ");
    let line = "";
    let y = 62;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > W - 56 && line) {
        g.fillText(line, 28, y);
        y += 50;
        line = w;
      } else line = test;
    }
    g.fillText(line, 28, y);
    y += 66;
    // Baris teks kecil
    g.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 4; i++) g.fillRect(28, y + i * 16, (W - 56) * (0.55 + rnd() * 0.45), 7);
    // Kotak foto (gradasi)
    const py = y + 84;
    const grad = g.createLinearGradient(0, py, 0, H - 70);
    grad.addColorStop(0, "#9fc3e6");
    grad.addColorStop(1, "#4a6f93");
    g.fillStyle = grad;
    g.fillRect(28, py, W - 56, H - 70 - py);
    g.save();
    g.beginPath();
    g.rect(28, py, W - 56, H - 70 - py);
    g.clip();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath();
    g.arc(W * 0.5, py + (H - 70 - py) * 0.42, 34, 0, Math.PI * 2);
    g.fill();
    g.fillRect(W * 0.5 - 60, py + (H - 70 - py) * 0.42 + 40, 120, H - 70 - py);
    g.restore();
    // Identitas bawah
    g.fillStyle = "#ffffff";
    g.fillRect(0, H - 56, W, 56);
    g.fillStyle = "#0b4f9c";
    g.font = "700 20px 'Plus Jakarta Sans', Arial, sans-serif";
    g.fillText("BINUS UNIVERSITY", 28, H - 40);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    t.userData = { sign: { text, fg, bg, kind: "poster" } };
    posterCache.set(key, t);
  }
  return t;
}

const screenCache = new Map<string, CanvasTexture>();

/**
 * Layar info digital (TV di lift lobby dan lobi, foto 16 dan b20): latar biru
 * bergradasi, bilah atas, judul, dan tiga kartu info. Dipakai sebagai map dan
 * emissiveMap sehingga layar tampak menyala.
 */
export function screenTexture(text: string, fg = "#ffffff", bg = "#1565c0"): Texture {
  const key = `${text}:${fg}:${bg}:${scale}`;
  let t = screenCache.get(key);
  if (!t) {
    const W = 512;
    const H = 288;
    const c = document.createElement("canvas");
    c.width = W * scale;
    c.height = H * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#5fb4f5");
    grad.addColorStop(1, bg);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.fillRect(0, 0, W, 30);
    g.fillStyle = "#0b4f9c";
    g.font = "700 15px 'Plus Jakarta Sans', Arial, sans-serif";
    g.textBaseline = "middle";
    g.fillText("BINUS UNIVERSITY", 18, 16);
    g.fillStyle = fg;
    g.font = "800 28px 'Plus Jakarta Sans', Arial, sans-serif";
    g.fillText(text, 24, 66);
    const accents = ["#f7941d", "#2fae4a", "#e5397a"];
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 160;
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.fillRect(x, 96, 144, 150);
      g.fillStyle = accents[i]!;
      g.fillRect(x + 14, 110, 44, 44);
      g.fillStyle = "#9aa7b5";
      for (let k = 0; k < 4; k++) g.fillRect(x + 14, 170 + k * 16, 110 - k * 18, 7);
    }
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    t.userData = { sign: { text, fg, bg, kind: "screen" } };
    screenCache.set(key, t);
  }
  return t;
}

const perfCache = new Map<string, CanvasTexture>();

/**
 * Pelat besi hitam berlubang (panel depan meja cincin lab MUN di video ari,
 * 2026-12-14): satu ubin 8 x 8 lubang, diulang lewat UV geometri. Dibawa ke
 * hasil bake sebagai sign kind "perf" supaya runtime menggambarnya lagi.
 */
export function perforatedTexture(fg = "#5b5f66", bg = "#141518"): Texture {
  const key = `${fg}:${bg}:${scale}`;
  let t = perfCache.get(key);
  if (!t) {
    const S = 128;
    const c = document.createElement("canvas");
    c.width = c.height = S * scale;
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);
    const pitch = S / 8;
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const x = pitch * (i + 0.5);
        const y = pitch * (j + 0.5);
        g.fillStyle = fg;
        g.beginPath();
        g.arc(x, y, pitch * 0.27, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(0,0,0,0.55)";
        g.beginPath();
        g.arc(x + pitch * 0.05, y + pitch * 0.06, pitch * 0.17, 0, Math.PI * 2);
        g.fill();
      }
    }
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = aniso;
    t.userData = { sign: { text: "perf", fg, bg, kind: "perf" } };
    perfCache.set(key, t);
  }
  return t;
}

let concreteTex: CanvasTexture | null = null;
let concreteScale = 0;

/**
 * Beton plaza kaki gedung tertinggi (foto 67, 68): abu muda belang bekas air,
 * garis nat pengecoran, dan retak halus. Satu ubin = CONCRETE_TILE m, diulang
 * lewat UV geometri. Gambar berkisar di sekitar putih: warna dasar beton ada di
 * warna material supaya pantulan saat bake tetap abu. Dibawa ke hasil bake
 * sebagai sign kind "concrete".
 */
export const CONCRETE_TILE = 7.2;
export function concreteTexture(): Texture {
  if (concreteTex && concreteScale === scale) return concreteTex;
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  seed = 4242;
  g.fillStyle = "#f2f2f0";
  g.fillRect(0, 0, S, S);
  // Belang besar: noda air gelap dan bagian kering lebih terang, digambar
  // berulang di 9 posisi supaya ubin menyambung tanpa garis.
  const blot = (x: number, y: number, r: number, color: string) => {
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, color);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
  };
  for (let i = 0; i < 26; i++)
    blot(rnd() * S, rnd() * S, 40 + rnd() * 120, `rgba(70,68,62,${0.06 + rnd() * 0.1})`);
  for (let i = 0; i < 14; i++)
    blot(rnd() * S, rnd() * S, 30 + rnd() * 90, `rgba(255,255,252,${0.08 + rnd() * 0.12})`);
  // Pasir halus
  for (let i = 0; i < 16000; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${0.04 + rnd() * 0.06})`;
    g.fillRect(rnd() * S, rnd() * S, 1, 1);
  }
  // Nat pengecoran di tepi ubin (satu sisi saja, ubin sebelah melanjutkan)
  g.strokeStyle = "rgba(60,58,54,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 1);
  g.lineTo(S, 1);
  g.moveTo(1, 0);
  g.lineTo(1, S);
  g.stroke();
  // Retak halus: jalan acak, juga digambar berulang supaya menyambung
  const cracks: [number, number][][] = [];
  for (let k = 0; k < 5; k++) {
    let x = rnd() * S;
    let y = rnd() * S;
    let a = rnd() * Math.PI * 2;
    const pts: [number, number][] = [[x, y]];
    const n = 8 + Math.floor(rnd() * 14);
    for (let i = 0; i < n; i++) {
      a += (rnd() - 0.5) * 0.9;
      const step = 6 + rnd() * 12;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      pts.push([x, y]);
    }
    cracks.push(pts);
  }
  for (const pts of cracks)
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        g.strokeStyle = "rgba(45,43,40,0.3)";
        g.lineWidth = 0.8;
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy)));
        g.stroke();
      }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = aniso;
  t.userData = { sign: { text: "concrete", fg: "#000000", bg: "#ffffff", kind: "concrete" } };
  concreteTex = t;
  concreteScale = scale;
  return t;
}
