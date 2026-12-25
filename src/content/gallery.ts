import type { Translated } from "@/lib/locale";

/** Teks galeri Student Life untuk pembaca layar. */
export const GALLERY = {
  photos: (place: string) => `Foto ${place}`,
  stage: (place: string) => `Foto ${place}, geser atau tekan panah kiri/kanan untuk foto lain`,
  position: (n: number, count: number, caption: string) => `${n} dari ${count}: ${caption}`,
  previous: (place: string) => `Foto ${place} sebelumnya`,
  next: (place: string) => `Foto ${place} berikutnya`,
  open: (n: number, caption: string) => `Lihat foto ${n}: ${caption}`,
} as const;

export const GALLERY_EN: Translated<typeof GALLERY> = {
  photos: (place) => `Photos of ${place}`,
  stage: (place) => `Photos of ${place}, swipe or press the left/right arrow for other photos`,
  position: (n, count, caption) => `${n} of ${count}: ${caption}`,
  previous: (place) => `Previous photo of ${place}`,
  next: (place) => `Next photo of ${place}`,
  open: (n, caption) => `See photo ${n}: ${caption}`,
};
