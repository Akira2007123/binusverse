import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GUIDE, STORED_DATA, type GuideAnswer } from "@/content/guide";
import { LANDING } from "@/content/landing";
import { TELEPORT } from "@/content/teleport";
import { ZONES, type ZoneId } from "@/content/zones";
import type { Prisma } from "@/generated/prisma/client";
import { guideOptionId } from "@/lib/guideOptionId";
import { TELEPORT_SPOTS, zoneAt } from "@/scene/campus/layout";
import { MODEL } from "@/scene/campus/model";
import modelManifest from "../../public/models/campus/manifest.json";

/**
 * Isi awal database, disusun dari teks yang sudah tampil di website
 * (src/content/). Untuk mengubah isinya, ubah src/content/ lalu jalankan seed,
 * jangan mengubah baris di database: seed berikutnya akan menimpanya.
 */
type Rows<T> = readonly (T & { id: string })[];
export type SeedContent = {
  zones: Rows<Prisma.CampusZoneUncheckedCreateInput>;
  hotspots: Rows<Prisma.HotspotUncheckedCreateInput>;
  checkpoints: Rows<Prisma.TourCheckpointUncheckedCreateInput>;
  assets: Rows<Prisma.AssetUncheckedCreateInput>;
  guideCategories: Rows<Prisma.GuideCategoryUncheckedCreateInput>;
  guideOptions: Rows<Prisma.GuideOptionUncheckedCreateInput>;
};

/**
 * Status tinjauan teks Ariya (GuideOption.review_status):
 * - draft: ditulis baru dan belum ditinjau. Tidak pernah terbit di database.
 * - site_text: salinan teks halaman yang sudah tampil di website.
 * - reviewed: sudah ditinjau; reviewed_at harus terisi.
 */
export type ReviewStatus = "draft" | "site_text" | "reviewed";

const fingerprint = (content: string | Buffer) =>
  createHash("sha256").update(content).digest("hex").slice(0, 10);

const stops = LANDING.tour.stops;

const zones: SeedContent["zones"] = ZONES.map((zone, i) => ({
  id: zone.id,
  slug: zone.id,
  name: zone.name,
  description: stops[zone.id].body,
  displayOrder: i + 1,
  isPublished: true,
}));

/** Tempat di menu Teleport: satu-satunya titik yang sudah punya posisi di model 3D sekarang. */
const hotspots: SeedContent["hotspots"] = TELEPORT.groups
  .flatMap((group) => group.spots)
  .map(({ id, name, desc }) => {
    const { x, z } = TELEPORT_SPOTS[id];
    const zoneId = zoneAt(x, z);
    if (!zoneId) throw new Error(`Titik ${id} berada di luar area kampus`);
    return {
      id,
      zoneId,
      title: name,
      description: desc,
      positionX: x,
      positionY: 0,
      positionZ: z,
      imageUrl: null,
      isPublished: true,
    };
  });

/**
 * Lima checkpoint = lima zona, urut seperti di requirement. Posisi dan radius
 * masih kosong karena ruangan dalam belum ada di model 3D.
 */
const checkpoints: SeedContent["checkpoints"] = ZONES.map((zone, i) => ({
  id: zone.id,
  zoneId: zone.id,
  title: zone.name,
  description: stops[zone.id].body,
  sequence: i + 1,
  positionX: null,
  positionY: null,
  positionZ: null,
  radius: null,
  isPublished: true,
}));

const photo = (zoneId: ZoneId) => {
  const { photo: assetUrl, photoAlt } = stops[zoneId];
  return {
    id: `foto-${zoneId}`,
    zoneId,
    name: photoAlt,
    assetUrl,
    assetType: "image/jpeg",
    version: fingerprint(readFileSync(join(process.cwd(), "public", assetUrl))),
  };
};
const assets: SeedContent["assets"] = [
  {
    id: "model-kampus",
    zoneId: "outdoor",
    name: "Model gedung kampus",
    assetUrl: MODEL.url,
    assetType: "model/gltf-binary",
    version: modelManifest.version,
  },
  ...ZONES.map((zone) => photo(zone.id)),
];

const guideCategories: SeedContent["guideCategories"] = GUIDE.map((category, i) => ({
  id: category.id,
  name: category.title,
  description: category.description,
  displayOrder: i + 1,
  isPublished: true,
}));

/** Paragraf dipisah baris kosong, daftar diawali "- ", tautan di baris terakhir. */
function plainText({ paragraphs, list, link }: GuideAnswer): string {
  return [
    ...paragraphs,
    ...(list?.length ? [list.map((item) => `- ${item}`).join("\n")] : []),
    ...(link ? [`${link.label}: ${link.href}`] : []),
  ].join("\n\n");
}

const guideOptions: SeedContent["guideOptions"] = GUIDE.flatMap((category) =>
  category.options.map(({ id, title, answer: shown }, i) => {
    // Teks soal data bergantung pada NEXT_PUBLIC_BACKEND. Database hanya ada bila
    // pencatatan aktif, jadi isinya selalu versi itu, di komputer mana pun seed jalan.
    // Teks soal akun mengikuti NEXT_PUBLIC_ACCOUNTS di komputer ini (docs/akun.md).
    const answer = shown === STORED_DATA.off ? STORED_DATA.on : shown;
    const responseText = plainText(answer);
    const reviewStatus: ReviewStatus = answer.draft ? "draft" : "site_text";
    return {
      id: guideOptionId(category.id, id),
      categoryId: category.id,
      parentOptionId: null,
      title,
      responseText,
      sourceName: answer.source,
      sourceUrl: answer.link && !answer.link.href.startsWith("/") ? answer.link.href : null,
      reviewStatus,
      reviewedAt: null,
      contentVersion: fingerprint(responseText),
      displayOrder: i + 1,
      isPublished: reviewStatus !== "draft",
    };
  }),
);

export const SEED: SeedContent = {
  zones,
  hotspots,
  checkpoints,
  assets,
  guideCategories,
  guideOptions,
};
