import "server-only";
import { db } from "./db";
import { ApiError } from "./errors";

/**
 * Isi kampus dan menu Ariya untuk umum. Aturan terbit ada di sini: hanya baris
 * yang terbit, dan yang induknya (zona, kategori, pilihan di atasnya) juga
 * terbit. Kolom yang dikembalikan selalu disebut satu per satu, jadi kolom baru
 * di database tidak ikut keluar dengan sendirinya.
 */

export async function listZones() {
  const zones = await db().campusZone.findMany({
    where: { isPublished: true },
    orderBy: { displayOrder: "asc" },
  });
  return zones.map((z) => ({
    id: z.id,
    slug: z.slug,
    name: z.name,
    description: z.description,
    order: z.displayOrder,
  }));
}

export async function listHotspots(zoneSlug?: string) {
  const hotspots = await db().hotspot.findMany({
    where: { isPublished: true, zone: { isPublished: true, slug: zoneSlug } },
    orderBy: [{ zone: { displayOrder: "asc" } }, { id: "asc" }],
  });
  return hotspots.map((h) => ({
    id: h.id,
    zoneId: h.zoneId,
    title: h.title,
    description: h.description,
    position: point(h.positionX, h.positionY, h.positionZ),
    imageUrl: h.imageUrl,
  }));
}

export async function listCheckpoints() {
  const checkpoints = await db().tourCheckpoint.findMany({
    where: { isPublished: true, zone: { isPublished: true } },
    orderBy: { sequence: "asc" },
  });
  return checkpoints.map((c) => ({
    id: c.id,
    zoneId: c.zoneId,
    title: c.title,
    description: c.description,
    sequence: c.sequence,
    position: point(c.positionX, c.positionY, c.positionZ),
    radius: c.radius === null ? null : round(c.radius),
  }));
}

/** Pilihan yang terbit dan bisa dicapai dari menu utama. Submenu dari induk yang belum terbit ikut tertutup. */
async function reachableOptions() {
  const options = await db().guideOption.findMany({
    where: { isPublished: true, category: { isPublished: true } },
    orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }],
  });
  const reachable = new Set<string>();
  let found: number;
  do {
    found = reachable.size;
    for (const { id, parentOptionId } of options) {
      if (parentOptionId === null || reachable.has(parentOptionId)) reachable.add(id);
    }
  } while (reachable.size > found);
  return options.filter((o) => reachable.has(o.id));
}

export async function guideMenu() {
  const [categories, options] = await Promise.all([
    db().guideCategory.findMany({
      where: { isPublished: true },
      orderBy: { displayOrder: "asc" },
    }),
    reachableOptions(),
  ]);
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    order: c.displayOrder,
    options: options
      .filter((o) => o.categoryId === c.id)
      .map((o) => ({
        id: o.id,
        parentId: o.parentOptionId,
        title: o.title,
        order: o.displayOrder,
      })),
  }));
}

/** Pilihan yang boleh dibuka pengunjung. Tidak dikenal, belum terbit, dan tertutup dijawab sama: NOT_FOUND. */
export async function openGuideOption(optionId: string) {
  const option = (await reachableOptions()).find((o) => o.id === optionId);
  if (!option) throw new ApiError("NOT_FOUND");
  return {
    id: option.id,
    title: option.title,
    responseText: option.responseText,
    source: { name: option.sourceName, url: option.sourceUrl },
  };
}

/** Kolom FLOAT membawa sisa pembulatan (-16.7 menjadi -16.700000762939453). */
const round = (value: number) => Math.round(value * 1000) / 1000;

function point(x: number | null, y: number | null, z: number | null) {
  return x === null || y === null || z === null ? null : { x: round(x), y: round(y), z: round(z) };
}
