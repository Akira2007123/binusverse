"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/landing/Icon";
import type { GuideCategory, GuideOption } from "@/content/guide";
import { GUIDE_UI as ui } from "@/content/guideUi";
import { recordGuideSelection } from "@/lib/visitorApi";
import { useGuideStore } from "@/stores/guideStore";

type GuideModule = typeof import("@/content/guide");

/**
 * Isi menu dimuat saat panel pertama kali dibuka (bagian terpisah dari kode
 * halaman). Gagal = boleh dicoba lagi; janji yang gagal tidak disimpan.
 */
let loading: Promise<GuideModule> | null = null;
function loadGuide(): Promise<GuideModule> {
  loading ??= import("@/content/guide").catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

const row =
  "group flex w-full items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.11] hover:ring-orange-300/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 active:scale-[0.99] motion-reduce:active:scale-100 short:py-2.5";
const toolButton =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ring-1 ring-white/20 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 disabled:opacity-40";

/** Tombol pembuka panduan Ariya. Nama aksesnya diawali teks yang terlihat (WCAG 2.5.3). */
export function GuideButton({ variant }: { variant: "header" | "hud" }) {
  const open = useGuideStore((s) => s.open);
  const setOpen = useGuideStore((s) => s.setOpen);
  const label = `${ui.name}, ${ui.buttonHint}`;
  if (variant === "hud") {
    return (
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#003a6b]/85 py-2 pr-3.5 pl-3 text-sm font-semibold shadow-lg ring-1 ring-white/15 backdrop-blur transition hover:bg-[#004a87] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
      >
        <Icon name="guide" className="h-4 w-4 text-orange-300" />
        {ui.name}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
      className="flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold ring-1 ring-white/25 transition hover:bg-white/10 active:scale-95 lp-sm:px-3.5"
    >
      <Icon name="guide" className="h-5 w-5 shrink-0" />
      <span className="hidden lp-sm:inline">{ui.name}</span>
    </button>
  );
}

/**
 * Panduan Ariya (F-18): panel samping dengan menu bertingkat
 * Kategori -> Pertanyaan -> Jawaban, plus tombol Kembali dan Menu utama.
 * Sengaja tidak berbentuk obrolan (tanpa gelembung chat dan kolom ketik):
 * semua jawaban sudah disiapkan, tidak ada AI.
 *
 * `inGame`: di /explore mouse dilepas saat panel dibuka dan dikunci lagi
 * setelah ditutup (seperti menu Teleport). Di landing, halaman di belakangnya
 * tidak bisa digulir selama panel terbuka.
 */
export function GuidePanel({ inGame = false }: { inGame?: boolean }) {
  const open = useGuideStore((s) => s.open);
  const setOpen = useGuideStore((s) => s.setOpen);
  const categoryId = useGuideStore((s) => s.category);
  const optionId = useGuideStore((s) => s.option);
  const [guide, setGuide] = useState<GuideModule | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const wasLocked = useRef(false);

  // Muat isi menu saat panel dibuka pertama kali (atau saat Coba lagi).
  useEffect(() => {
    if (!open || guide || failed) return;
    let live = true;
    loadGuide().then(
      (mod) => live && setGuide(mod),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [open, guide, failed, attempt]);

  // Buka/tutup: simpan dan kembalikan fokus, lepas/kunci mouse, kunci gulir.
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (inGame) {
      wasLocked.current = document.pointerLockElement instanceof HTMLCanvasElement;
      if (document.pointerLockElement) document.exitPointerLock();
    }
    const overflow = document.body.style.overflow;
    if (!inGame) document.body.style.overflow = "hidden";
    const el = dialog.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      // Jebakan fokus: Tab berputar di dalam panel.
      if (e.key !== "Tab" || !el) return;
      const items = Array.from(
        el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']"),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !el.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !el.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      const focusInside = el?.contains(document.activeElement);
      if (inGame && wasLocked.current) {
        wasLocked.current = false;
        if (focusInside && document.activeElement instanceof HTMLElement)
          document.activeElement.blur();
        // Bisa ditolak browser (misalnya setelah Esc); pemain tinggal klik layar.
        document
          .querySelector("canvas")
          ?.requestPointerLock()
          ?.catch?.(() => {});
      } else if (focusInside || document.activeElement === document.body) {
        opener.current?.focus({ preventScroll: true });
      }
    };
  }, [open, inGame, setOpen]);

  // Setiap pindah tampilan: gulir ke atas dan fokus ke judulnya, supaya
  // pembaca layar membacakan judul baru dan Tab mulai dari atas.
  const viewKey = `${guide ? "ok" : failed ? "err" : "wait"}|${categoryId}|${optionId}`;
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      body.current?.scrollTo({ top: 0 });
      (heading.current ?? dialog.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, viewKey]);

  const category = guide?.GUIDE.find((c) => c.id === categoryId) ?? null;
  const option = category?.options.find((o) => o.id === optionId) ?? null;

  return (
    <div
      className={`keep-dark fixed inset-0 z-50 text-white ${open ? "" : "pointer-events-none"}`}
      inert={!open}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={ui.close}
        onClick={() => setOpen(false)}
        className={`absolute inset-0 cursor-default bg-[#001a33]/60 transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ariya-judul"
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[25rem] flex-col bg-[#00336a] shadow-[-24px_0_60px_rgba(0,10,30,0.45)] ring-1 ring-white/10 outline-none transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center gap-3 border-b border-white/10 px-5 py-4 short:py-2.5">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500 font-brand text-lg font-bold text-[#00203f] short:h-8 short:w-8 short:text-base"
          >
            A
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="ariya-judul" className="font-heading text-base leading-6 font-bold">
              {ui.name}
            </h2>
            <p className="text-xs leading-5 text-slate-300">{ui.role}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className={toolButton}>
            <Icon name="close" className="h-4 w-4" />
            {ui.close}
          </button>
        </header>

        {guide && category && (
          <nav
            aria-label={ui.breadcrumb}
            className="flex flex-col gap-2 border-b border-white/10 px-5 py-3 short:py-2"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => useGuideStore.getState().back()}
                className={toolButton}
              >
                <Icon name="back" className="h-4 w-4" />
                {ui.back}
              </button>
              <button
                type="button"
                onClick={() => useGuideStore.getState().home()}
                className={toolButton}
              >
                <Icon name="home" className="h-4 w-4" />
                {ui.home}
              </button>
            </div>
            <ol className="flex flex-wrap items-center gap-x-1.5 text-xs leading-5 text-slate-300 short:hidden">
              <li>{ui.home}</li>
              <li aria-hidden>/</li>
              <li aria-current={option ? undefined : "page"} className={option ? "" : "text-white"}>
                {category.title}
              </li>
              {option && (
                <>
                  <li aria-hidden>/</li>
                  <li aria-current="page" className="text-white">
                    {option.title}
                  </li>
                </>
              )}
            </ol>
          </nav>
        )}

        <div ref={body} className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 short:py-3">
          {!guide && !failed && (
            <div role="status" aria-busy="true" className="flex flex-col gap-3">
              <p className="text-sm text-slate-200">{ui.loading}</p>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  aria-hidden
                  className="h-16 animate-pulse rounded-xl bg-white/[0.06] motion-reduce:animate-none"
                />
              ))}
            </div>
          )}
          {!guide && failed && (
            <div role="status" className="flex flex-col items-start gap-4">
              <p className="text-sm leading-6 text-amber-200">
                {attempt > 0 ? ui.failedAgain : ui.failed}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (attempt > 0) {
                    window.location.reload();
                    return;
                  }
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
                className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-[#00203f] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
              >
                {attempt > 0 ? ui.reload : ui.retry}
              </button>
            </div>
          )}
          {guide && !category && <HomeView headingRef={heading} categories={guide.GUIDE} />}
          {guide && category && !option && (
            <CategoryView headingRef={heading} category={category} />
          )}
          {guide && category && option && (
            <AnswerView
              headingRef={heading}
              category={category}
              option={option}
              onInternalLink={() => setOpen(false)}
            />
          )}
        </div>

        <p className="border-t border-white/10 px-5 py-3 text-xs leading-5 text-slate-300 short:py-2">
          {ui.footer}
        </p>
      </div>
    </div>
  );
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

function HomeView({
  headingRef,
  categories,
}: {
  headingRef: HeadingRef;
  categories: readonly GuideCategory[];
}) {
  const openCategory = useGuideStore((s) => s.openCategory);
  return (
    <div className="flex flex-col gap-4">
      <h3 ref={headingRef} tabIndex={-1} className="font-heading text-xl font-bold outline-none">
        {ui.home}
      </h3>
      <p className="text-sm leading-6 text-slate-200">{ui.intro}</p>
      <ul className="flex flex-col gap-2">
        {categories.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => openCategory(c.id)} className={row}>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-semibold">{c.title}</span>
                <span className="text-xs leading-5 text-slate-300">
                  {c.description}. {ui.questions(c.options.length)}
                </span>
              </span>
              <Icon
                name="chevron"
                className="h-5 w-5 shrink-0 text-orange-300 transition group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OptionList({ category, exclude }: { category: GuideCategory; exclude?: string }) {
  const openOption = useGuideStore((s) => s.openOption);
  const choose = (option: GuideOption) => {
    openOption(option.id);
    // Jawaban draf belum terbit di database, jadi tidak ikut dicatat.
    if (!option.answer.draft) recordGuideSelection(category.id, option.id);
  };
  return (
    <ul className="flex flex-col gap-2">
      {category.options
        .filter((o) => o.id !== exclude)
        .map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => choose(o)} className={row}>
              <span className="min-w-0 flex-1 text-sm leading-6 font-semibold">{o.title}</span>
              <Icon name="chevron" className="h-5 w-5 shrink-0 text-orange-300" />
            </button>
          </li>
        ))}
    </ul>
  );
}

function CategoryView({
  headingRef,
  category,
}: {
  headingRef: HeadingRef;
  category: GuideCategory;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 ref={headingRef} tabIndex={-1} className="font-heading text-xl font-bold outline-none">
          {category.title}
        </h3>
        <p className="text-sm leading-6 text-slate-300">{category.description}</p>
      </div>
      <OptionList category={category} />
    </div>
  );
}

function AnswerView({
  headingRef,
  category,
  option,
  onInternalLink,
}: {
  headingRef: HeadingRef;
  category: GuideCategory;
  option: GuideOption;
  onInternalLink: () => void;
}) {
  const a = option.answer;
  const internal = a.link?.href.startsWith("/") ?? false;
  return (
    <div className="flex flex-col gap-6">
      <article className="flex flex-col gap-4">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-xl leading-7 font-bold outline-none"
        >
          {option.title}
        </h3>
        {a.draft && (
          <p className="w-fit rounded-md bg-amber-300/15 px-2 py-1 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/40">
            {ui.draft}
          </p>
        )}
        {a.paragraphs.map((p) => (
          <p key={p} className="text-[0.9375rem] leading-7 text-slate-100">
            {p}
          </p>
        ))}
        {a.list && (
          <ul className="flex flex-col gap-2 text-sm leading-6 text-slate-100">
            {a.list.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span
                  aria-hidden
                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-300"
                />
                {item}
              </li>
            ))}
          </ul>
        )}
        {a.link && (
          <a
            href={a.link.href}
            {...(internal
              ? { onClick: onInternalLink }
              : { target: "_blank", rel: "noopener noreferrer" })}
            className="w-fit rounded-full bg-orange-500 px-4 py-2.5 text-sm font-bold text-[#00203f] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
          >
            {a.link.label}
            {!internal && (
              <>
                {" "}
                <span aria-hidden>↗</span>
                <span className="sr-only"> {ui.external}</span>
              </>
            )}
          </a>
        )}
        <p className="border-t border-white/10 pt-3 text-xs leading-5 text-slate-300">
          {ui.source}: {a.source}
        </p>
      </article>
      {category.options.length > 1 && (
        <section className="flex flex-col gap-3" aria-labelledby="ariya-lainnya">
          <h4 id="ariya-lainnya" className="text-sm font-semibold text-slate-200">
            {ui.more(category.title)}
          </h4>
          <OptionList category={category} exclude={option.id} />
        </section>
      )}
    </div>
  );
}
