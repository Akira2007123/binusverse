"use client";

import { HomeLink } from "@/components/HomeLink";
import { Icon } from "@/components/landing/Icon";
import { EXPLORER } from "@/content/explorer";
import { useGuideStore } from "@/stores/guideStore";

const f = EXPLORER.fallback;
const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300";

/**
 * Jalan ke isi kampus tanpa 3D: foto fasilitas dan daftar jurusan di landing,
 * serta panduan Ariya. Dipakai saat kampus 3D tidak bisa atau gagal dibuka.
 */
export function TwoDOptions() {
  const openGuide = useGuideStore((s) => s.setOpen);
  return (
    <nav aria-label={f.twoDTitle} className="flex flex-col items-center gap-3">
      <p className="text-sm font-semibold text-slate-200">{f.twoDTitle}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <a href={f.photosHref} className={linkClass}>
          <Icon name="door" className="h-4 w-4 text-orange-300" />
          {f.photos}
        </a>
        <a href={f.majorsHref} className={linkClass}>
          <Icon name="book" className="h-4 w-4 text-orange-300" />
          {f.majors}
        </a>
        <button type="button" onClick={() => openGuide(true)} className={linkClass}>
          <Icon name="guide" className="h-4 w-4 text-orange-300" />
          {f.guide}
        </button>
      </div>
    </nav>
  );
}

/**
 * Layar pengganti kampus 3D (N-10, fallback 2D): browser tanpa WebGL2, atau
 * WebGL tanpa kartu grafis (sangat lambat). Untuk yang kedua pengguna tetap
 * boleh memaksa membuka 3D.
 */
export function ExplorerFallback({
  title,
  body,
  tip,
  onForce,
}: {
  title: string;
  body: string;
  tip?: string;
  onForce?: () => void;
}) {
  return (
    <div className="landing-bg absolute inset-0 z-20 flex justify-center overflow-y-auto px-6 py-20 text-white short:py-14">
      {/* my-auto, bukan items-center: di layar pendek bagian atasnya tetap bisa digulir. */}
      <div className="my-auto flex w-full max-w-lg flex-col items-center gap-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/40">
          <Icon name="info" className="h-6 w-6" />
        </span>
        <div className="flex flex-col gap-3">
          <h1 className="text-xl font-bold text-balance">{title}</h1>
          <p className="text-sm leading-6 text-slate-200">{body}</p>
          {tip && <p className="text-xs leading-5 text-slate-300">{tip}</p>}
        </div>
        {onForce && (
          <button
            type="button"
            onClick={onForce}
            className="rounded-full bg-orange-500 px-6 py-3 text-base font-bold text-[#00203f] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
          >
            {f.force}
          </button>
        )}
        <TwoDOptions />
        <HomeLink className="text-sm font-semibold text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300">
          {EXPLORER.loading.exit}
        </HomeLink>
        <p className="text-xs text-slate-300">{EXPLORER.independent}</p>
      </div>
    </div>
  );
}
