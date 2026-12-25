"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "@/components/landing/Icon";
import { GALLERY, GALLERY_EN } from "@/content/gallery";
import { useText } from "@/hooks/useLang";

export type GalleryPhoto = { src: string; alt: string; caption: string };

export type Place = {
  icon: IconName;
  title: string;
  body: string;
  tags: readonly string[];
  photos: readonly GalleryPhoto[];
};

type Labels = {
  /** Nama daftar tab tempat (dibacakan pembaca layar). */
  places: string;
  /** "foto", dipakai di tab: "11 foto". */
  photos: string;
  /** Teks pengganti saat foto gagal dimuat. */
  unavailable: string;
};

/**
 * Galeri Student Life: foto dulu, teks singkat di samping.
 * Pilih tempat lewat tab (panah kiri/kanan berpindah tab), lalu lihat foto
 * besar: geser jari di HP (scroll-snap), tombol panah, tombol panah keyboard
 * saat foto difokus, atau klik foto kecil di bawahnya. Keterangan foto tidak
 * ditampilkan di atas foto (ari, 14 Des 2026), hanya dibacakan pembaca layar.
 */
export function PlaceGallery({ places, labels }: { places: readonly Place[]; labels: Labels }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const place = places[active]!;

  function onTabKey(e: KeyboardEvent, i: number) {
    const n = places.length;
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % n
        : e.key === "ArrowLeft"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label={labels.places}
        className="-mx-6 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lp-sm:mx-0 lp-sm:px-0 lp-desk:grid lp-desk:grid-cols-4 lp-desk:gap-3 [&::-webkit-scrollbar]:hidden"
      >
        {places.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={p.title}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`flex shrink-0 snap-start items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 transition ${
                on
                  ? "bg-white text-[#00336a] ring-white"
                  : "lp-surface bg-[var(--lp-card)] text-slate-100 ring-white/10 hover:ring-white/25"
              }`}
            >
              <Icon name={p.icon} className="h-5 w-5 shrink-0" />
              <span className="flex flex-col">
                <span className="text-sm leading-5 font-semibold whitespace-nowrap">{p.title}</span>
                <span className="font-label text-xs leading-4 font-medium opacity-75">
                  {p.photos.length} {labels.photos}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        className="grid gap-6 lp-desk:grid-cols-[minmax(0,1fr)_16.5rem] lp-desk:gap-10"
      >
        {/* key: ganti tempat = galeri mulai lagi dari foto pertama */}
        <Stage key={place.title} place={place} unavailable={labels.unavailable} />
        <div className="flex flex-col gap-3 lp-desk:pt-1">
          <h3 className="font-heading text-[1.375rem] leading-tight font-semibold">
            {place.title}
          </h3>
          <p className="text-base leading-7 text-slate-300">{place.body}</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {place.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md px-2.5 py-1 font-label text-xs font-medium text-slate-200 ring-1 ring-white/20"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Stage({ place, unavailable }: { place: Place; unavailable: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<string, true>>({});
  const photos = place.photos;
  const count = photos.length;
  const label = useText(GALLERY, GALLERY_EN);

  const smooth = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  function show(i: number) {
    const el = scroller.current;
    if (!el) return;
    const next = (i + count) % count;
    el.scrollTo({ left: next * el.clientWidth, behavior: smooth() });
  }

  function onScroll() {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i === index || i < 0 || i >= count) return;
    setIndex(i);
    // Foto kecil yang aktif digeser ke tengah deretan (hanya ke samping, halaman tidak ikut bergerak).
    const row = strip.current;
    const thumb = row?.children[i] as HTMLElement | undefined;
    if (row && thumb) {
      row.scrollTo({
        left: thumb.offsetLeft - row.clientWidth / 2 + thumb.clientWidth / 2,
        behavior: smooth(),
      });
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    show(index + (e.key === "ArrowRight" ? 1 : -1));
  }

  const arrow =
    "flex h-10 w-10 items-center justify-center rounded-full bg-[#00203f]/80 text-white ring-1 ring-white/25 transition hover:bg-[#00203f]";

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={label.photos(place.title)}
        className="keep-dark lp-surface relative aspect-[3/2] overflow-hidden rounded-2xl bg-[#00203f]"
      >
        <div
          ref={scroller}
          onScroll={onScroll}
          onKeyDown={onKey}
          tabIndex={0}
          aria-label={label.stage(place.title)}
          className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-300 [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <div
              key={photo.src}
              role="group"
              aria-roledescription="slide"
              aria-label={label.position(i + 1, count, photo.caption)}
              className="relative h-full w-full shrink-0 snap-center snap-always"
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
                  sizes="(min-width: 960px) 46rem, 100vw"
                  onError={() => setFailed((f) => ({ ...f, [photo.src]: true }))}
                  className="object-cover"
                />
              )}
            </div>
          ))}
        </div>

        {count > 1 && (
          <div className="absolute right-3 bottom-3 flex items-center gap-2">
            <span
              aria-hidden
              className="rounded-full bg-[#00203f]/80 px-3 py-1.5 font-label text-[0.8125rem] leading-4 font-medium text-white tabular-nums ring-1 ring-white/20"
            >
              {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => show(index - 1)}
              aria-label={label.previous(place.title)}
              className={arrow}
            >
              <Icon name="right" className="h-4 w-4 rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => show(index + 1)}
              aria-label={label.next(place.title)}
              className={arrow}
            >
              <Icon name="right" className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {count > 1 && (
        <div
          ref={strip}
          className="relative flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => show(i)}
              aria-label={label.open(i + 1, photo.caption)}
              aria-current={i === index ? "true" : undefined}
              className={`keep-dark relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-[#00203f] ring-2 transition lp-sm:h-16 lp-sm:w-24 ${
                i === index
                  ? "opacity-100 ring-orange-400"
                  : "opacity-55 ring-transparent hover:opacity-100"
              }`}
            >
              {!failed[photo.src] && (
                <Image src={photo.src} alt="" fill sizes="6rem" className="object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
