import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/**
 * Tekstur prosedural (digambar di canvas, tanpa unduhan) supaya permukaan
 * terlihat lebih nyata: granit, marmer, keramik, kayu, plafon, dan karpet.
 * Warna diambil dari foto referensi. Setiap jenis dibuat sekali lalu
 * di-clone per permukaan agar ulangannya (repeat) bisa berbeda.
 */

type Kind = "granite" | "marble" | "tile" | "wood" | "ceiling" | "carpet" | "paving" | "grass";

const SIZE = 512;
const cache = new Map<Kind, CanvasTexture>();

let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function draw(kind: Kind): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d")!;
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
      g.fillStyle = "#5a6470";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(14000, ["#4c5560", "#68727e", "#56606b"], 0.5, 1.2);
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
    case "grass": {
      g.fillStyle = "#4f8f3c";
      g.fillRect(0, 0, SIZE, SIZE);
      speckle(16000, ["#467f35", "#5da046", "#3d7230", "#68aa4f"], 0.6, 1.6);
      break;
    }
  }
  return c;
}

/** Tekstur jenis `kind` yang diulang setiap `tile` meter pada permukaan w x d meter. */
export function surface(kind: Kind, w: number, d: number, tile: number): Texture {
  let base = cache.get(kind);
  if (!base) {
    base = new CanvasTexture(draw(kind));
    base.colorSpace = SRGBColorSpace;
    base.anisotropy = 4;
    cache.set(kind, base);
  }
  const t = base.clone();
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(w / tile, d / tile);
  t.needsUpdate = true;
  return t;
}
