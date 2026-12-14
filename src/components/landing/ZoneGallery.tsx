"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";

export type GalleryPhoto = { src: string; alt: string; caption: string };

/**
 * Galeri foto geser di kartu Student Life: geser jari (scroll-snap) di HP,
 * tombol panah di kiri/kanan, dan penghitung "2 / 9". Keterangan foto hanya
 * dibacakan pembaca layar (ari minta labelnya tidak tampil, 2026-12-14).
 * Isi `badge` (ikon zona) tampil di pojok kiri bawah. Foto yang gagal dimuat
 * diganti kotak keterangan di atas gradasi warna kartu (bukan ikon gambar rusak).
 */
export function ZoneGallery({
  photos,
  label,
  tone,
  sizes,
  badge,
  unavailable,
}: {
  photos: readonly GalleryPhoto[];
  label: string;
  tone: string;
  sizes: string;
  badge?: ReactNode;
  /** Teks pengganti saat foto gagal dimuat. */
  unavailable: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<string, true>>({});
  const count = photos.length;

  function go(step: number) {
    const el = scroller.current;
    if (!el) return;
    const next = (index + step + count) % count;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  function onScroll() {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index && i >= 0 && i < count) setIndex(i);
  }

  // Tombol panah: selalu tampil di layar sentuh, muncul saat kartu disorot di mouse.
  const arrow =
    "absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/55 text-white ring-1 ring-white/30 transition hover:bg-[#003a6b] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-orange-300 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100";

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`Foto ${label}`}
      className={`keep-dark relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${tone}`}
    >
      <div
        ref={scroller}
        onScroll={onScroll}
        tabIndex={0}
        aria-label={`Foto ${label}, geser untuk melihat foto lain`}
        className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-300 [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, i) => (
          <div
            key={photo.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} dari ${count}: ${photo.caption}`}
            className="relative h-full w-full shrink-0 snap-center snap-always overflow-hidden"
          >
            {failed[photo.src] ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-6 text-center text-white">
                <span className="text-sm font-semibold">{photo.caption}</span>
                <span className="text-xs text-white/80">{unavailable}</span>
              </div>
            ) : (
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={sizes}
                onError={() => setFailed((f) => ({ ...f, [photo.src]: true }))}
                className="object-cover transition duration-500 motion-safe:group-hover:scale-105"
              />
            )}
          </div>
        ))}
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/60 to-transparent"
      />

      {count > 1 && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute top-3 right-3 rounded-full bg-slate-950/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-white tabular-nums ring-1 ring-white/20"
          >
            {index + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={`Foto ${label} sebelumnya`}
            className={`${arrow} left-2`}
          >
            <Chevron className="h-4 w-4 rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={`Foto ${label} berikutnya`}
            className={`${arrow} right-2`}
          >
            <Chevron className="h-4 w-4" />
          </button>
        </>
      )}

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-center gap-2">
        {badge}
      </div>
    </div>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}
