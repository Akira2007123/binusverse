"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/landing/Icon";
import { NewReplies } from "@/components/phone/NewReplies";
import type { GuideCategory, GuideOption } from "@/content/guide";
import { ASSISTANT, ASSISTANT_EN } from "@/content/assistant";
import { GUIDE_UI, GUIDE_UI_EN } from "@/content/guideUi";
import { SUPPORT, SUPPORT_EN } from "@/content/support";
import { useLang, useText } from "@/hooks/useLang";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import type { Lang } from "@/lib/locale";
import { useAccountMark, useSignedIn } from "@/lib/signedIn";
import { recordGuideSelection } from "@/lib/visitorApi";
import { ownedBy, useAssistantStore } from "@/stores/assistantStore";
import { useGuideStore } from "@/stores/guideStore";
import { useSupportStore } from "@/stores/supportStore";
import { AskBox, Talk } from "./AskAriya";
import { LiveAgent } from "./LiveAgent";
import { toolButton } from "./styles";

type Menu = readonly GuideCategory[];

const MENUS: Record<Lang, () => Promise<Menu>> = {
  id: () => import("@/content/guide").then(({ GUIDE }) => GUIDE),
  en: () => import("@/content/guide.en").then(({ GUIDE_EN }) => GUIDE_EN),
};

/**
 * Isi menu dimuat saat panel pertama kali dibuka (bagian terpisah dari kode
 * halaman). Gagal = boleh dicoba lagi; janji yang gagal tidak disimpan.
 */
const loading: Partial<Record<Lang, Promise<Menu>>> = {};
function loadMenu(lang: Lang): Promise<Menu> {
  loading[lang] ??= MENUS[lang]().catch((error: unknown) => {
    delete loading[lang];
    throw error;
  });
  return loading[lang];
}

const usePanelText = () => ({
  ui: useText(GUIDE_UI, GUIDE_UI_EN),
  assistant: useText(ASSISTANT, ASSISTANT_EN),
});

const row =
  "group flex w-full items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.11] hover:ring-orange-300/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 active:scale-[0.99] motion-reduce:active:scale-100 short:py-2.5";

/** Tombol pembuka panduan Ariya. Nama aksesnya diawali teks yang terlihat (WCAG 2.5.3). */
export function GuideButton({ variant }: { variant: "header" | "hud" }) {
  const open = useGuideStore((s) => s.open);
  const setOpen = useGuideStore((s) => s.setOpen);
  const unread = useSupportStore((s) => s.chat?.unread ?? 0);
  const { ui } = usePanelText();
  const support = useText<Pick<typeof SUPPORT_EN, "unread">>(SUPPORT, SUPPORT_EN);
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
      aria-label={unread > 0 ? `${label}, ${support.unread(unread)}` : label}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
      className="relative flex h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold ring-1 ring-white/25 transition hover:bg-white/10 active:scale-95 lp-sm:px-3.5"
    >
      <Icon name="guide" className="h-5 w-5 shrink-0" />
      <span className="hidden lp-sm:inline">{ui.name}</span>
      <NewReplies className="-top-1.5 -right-1" />
    </button>
  );
}

/**
 * Panduan Ariya (F-18): panel samping dengan menu bertingkat
 * Kategori -> Pertanyaan -> Jawaban yang sudah disiapkan, plus tombol Kembali
 * dan Menu utama. Di bawahnya ada kotak tanya (AskAriya.tsx): yang diketik
 * dijawab AI dari jawaban-jawaban yang sama, dan tampil sebagai percakapan.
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
  const view = useAssistantStore((s) => s.view);
  const inMenu = view === "menu";
  const talked = useAssistantStore((s) => s.talk.length > 0 || s.pending !== null);
  const show = useAssistantStore((s) => s.show);
  const { ui, assistant } = usePanelText();
  const lang = useLang();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const wasLocked = useRef(false);

  // Muat isi menu saat panel dibuka pertama kali (atau saat Coba lagi).
  useEffect(() => {
    if (!open || menu || failed) return;
    let live = true;
    loadMenu(lang).then(
      (loaded) => live && setMenu(loaded),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [open, menu, failed, attempt, lang]);

  const account = useAccountMark();
  useEffect(() => ownedBy(account), [account]);

  // Balasan Live Agent dicek saat halaman dan panelnya dibuka. Di /explore HP-nya juga mengecek,
  // tetapi HP itu tidak ada kalau kampus 3D-nya tidak bisa jalan.
  const signedIn = useSignedIn();
  const loadReplies = useSupportStore((s) => s.load);
  useEffect(() => {
    if (inGame ? open : signedIn) void loadReplies();
  }, [account, signedIn, inGame, open, loadReplies]);

  // Sebelum isi panelnya mengambil fokus, supaya yang dicatat memang tombol pembukanya.
  useLayoutEffect(() => {
    if (!open) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, [open]);

  // Buka/tutup: kembalikan fokus, lepas/kunci mouse, kunci gulir.
  useEffect(() => {
    if (!open) return;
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
        el.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), textarea, [tabindex='0']",
        ),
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
  // Percakapan mengatur gulirannya sendiri, dan yang sedang mengetik tidak dipindahkan.
  const menuKey = `${menu ? "ok" : failed ? "err" : "wait"}|${categoryId}|${optionId}`;
  const viewKey = inMenu ? menuKey : view;
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      if (inMenu) body.current?.scrollTo({ top: 0 });
      if (document.activeElement instanceof HTMLTextAreaElement) return;
      (heading.current ?? dialog.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, inMenu, viewKey]);

  const category = (inMenu && menu?.find((c) => c.id === categoryId)) || null;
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
        className={`absolute inset-y-0 right-0 flex w-full max-w-[25rem] flex-col bg-[#00336a] ring-1 ring-white/10 outline-none transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0 shadow-[-24px_0_60px_rgba(0,10,30,0.45)]" : "translate-x-full"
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

        {(category || talked || !inMenu) && (
          <nav
            aria-label={ui.breadcrumb}
            className="flex flex-col gap-2 border-b border-white/10 px-5 py-3 short:py-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              {(category || !inMenu) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (view === "agent" && talked) show("talk");
                      else if (!inMenu) show("menu");
                      else useGuideStore.getState().back();
                    }}
                    className={toolButton}
                  >
                    <Icon name="back" className="h-4 w-4" />
                    {ui.back}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      show("menu");
                      useGuideStore.getState().home();
                    }}
                    className={toolButton}
                  >
                    <Icon name="home" className="h-4 w-4" />
                    {ui.home}
                  </button>
                </>
              )}
              {inMenu && talked && (
                <button type="button" onClick={() => show("talk")} className={toolButton}>
                  {assistant.title}
                </button>
              )}
            </div>
            {category && (
              <ol className="flex flex-wrap items-center gap-x-1.5 text-xs leading-5 text-slate-300 short:hidden">
                <li>{ui.home}</li>
                <li aria-hidden>/</li>
                <li
                  aria-current={option ? undefined : "page"}
                  className={option ? "" : "text-white"}
                >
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
            )}
          </nav>
        )}

        {view === "agent" ? (
          <LiveAgent headingRef={heading} visible={open} />
        ) : (
          <>
            <div
              ref={body}
              className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 short:py-3"
            >
              {view === "talk" && <Talk headingRef={heading} menu={menu ?? []} />}
              {inMenu && !menu && !failed && (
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
              {inMenu && !menu && failed && (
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
              {inMenu && menu && !category && <HomeView headingRef={heading} categories={menu} />}
              {category && !option && <CategoryView headingRef={heading} category={category} />}
              {category && option && (
                <AnswerView
                  headingRef={heading}
                  category={category}
                  option={option}
                  onInternalLink={() => setOpen(false)}
                />
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-white/10 px-5 py-3 short:py-2">
              {ACCOUNTS_ENABLED && <AskBox inGame={inGame} />}
              <p className={`text-xs leading-5 text-slate-300 ${inMenu ? "" : "short:hidden"}`}>
                {ui.footer}{" "}
                {ACCOUNTS_ENABLED && (
                  <a href="/privasi" target="_blank" className="font-semibold underline">
                    {assistant.privacy}
                  </a>
                )}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

function HomeView({ headingRef, categories }: { headingRef: HeadingRef; categories: Menu }) {
  const openCategory = useGuideStore((s) => s.openCategory);
  const chatted = useSupportStore((s) => !!s.chat?.messages.length);
  const callAgent = useAssistantStore((s) => s.callAgent);
  const { ui, assistant } = usePanelText();
  return (
    <div className="flex flex-col gap-4">
      <h3 ref={headingRef} tabIndex={-1} className="font-heading text-xl font-bold outline-none">
        {ui.home}
      </h3>
      <p className="text-sm leading-6 text-slate-200">{ui.intro}</p>
      <ul className="flex flex-col gap-2">
        {/* Setelah pernah menulis ke pengelola, supaya balasannya langsung terlihat. */}
        {chatted && (
          <li>
            <button type="button" onClick={() => callAgent()} className={`relative ${row}`}>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-semibold">{assistant.agent.name}</span>
                <span className="text-xs leading-5 text-slate-300">{assistant.agent.hint}</span>
              </span>
              <NewReplies className="top-2 right-3" />
              <Icon name="chevron" className="h-5 w-5 shrink-0 text-orange-300" />
            </button>
          </li>
        )}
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
  const { ui } = usePanelText();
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
