"use client";

import { GUIDE_UI } from "@/content/guideUi";
import { TOUR_STOPS, TOUR_UI as ui } from "@/content/tour";
import { useAriyaStore } from "@/stores/ariyaStore";
import { useGuideStore } from "@/stores/guideStore";
import { usePhoneStore } from "@/stores/phoneStore";
import { useTourStore } from "@/stores/tourStore";
import { HudAction, useHudFree, useHudKeys } from "./tourHud";

type Action = { label: string; run: () => void };
type Card = {
  title?: string;
  tag?: string;
  text: string;
  main: Action & { short?: string };
  second: Action;
};

/** Label tombol untuk memulai tur: baru, dilanjutkan, atau diulang setelah selesai. */
export function startLabel(started: boolean, index: number) {
  if (started) return ui.resume;
  return index > 0 ? ui.restart : ui.start;
}

/**
 * Kartu ucapan Ariya, di sebelah kanannya supaya Ariya tetap terlihat (ia
 * berdiri sedikit di kiri tengah layar, lihat tourSpots): sapaan saat didekati,
 * narasi tiap titik tur, dan ringkasan setelah titik terakhir. Tombolnya bisa ditekan lewat
 * keyboard (E dan Q) karena mouse terkunci selama berjalan di laptop.
 */
export function AriyaPrompt({ touch }: { touch: boolean }) {
  const free = useHudFree();
  const near = useAriyaStore((s) => s.near);
  const quiet = useAriyaStore((s) => s.quiet);
  const { phase, index, started, start, next, exit } = useTourStore();
  const stop = TOUR_STOPS[index]!;
  const following = TOUR_STOPS[index + 1];
  const ask = { label: GUIDE_UI.ask, run: () => useGuideStore.getState().setOpen(true) };

  let card: Card | null = null;
  if (phase === "done") {
    card = {
      title: ui.doneTitle,
      text: ui.doneBody,
      main: {
        label: ui.tryPhone,
        run: () => {
          exit();
          usePhoneStore.getState().setOpen(true);
        },
      },
      second: { label: ui.close, run: exit },
    };
  } else if (phase === "stop" && near) {
    card = {
      tag: ui.progress(index + 1),
      title: stop.name,
      text: stop.text,
      main: {
        label: following ? ui.next(following.name) : ui.finish,
        // HP miring: tujuan berikutnya langsung tampil di bar tur, jadi cukup "Lanjut".
        short: following ? ui.nextShort : undefined,
        run: next,
      },
      second: ask,
    };
  } else if (phase === "idle" && near && !quiet) {
    card = {
      text: GUIDE_UI.greeting,
      main: { label: `${startLabel(started, index)} (${ui.total})`, run: start },
      second: ask,
    };
  }
  if (!free) card = null;
  useHudKeys({ [ui.keyMain]: card?.main.run, [ui.keySecond]: card?.second.run });

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none absolute right-3 left-1/2 flex sm:right-4 short:left-[46%] ${
        touch ? "bottom-32 short:bottom-[6.25rem]" : "bottom-10 pl-4"
      }`}
    >
      {card && (
        <div className="flex max-w-md flex-col gap-3 rounded-2xl rounded-bl-sm bg-[#003a6b]/90 px-5 py-4 shadow-lg ring-1 ring-white/15 backdrop-blur short:gap-1.5 short:px-3.5 short:py-2">
          <div>
            {card.title && (
              // HP miring: titik dan namanya sudah ada di bar tur di kiri atas.
              <p className={`mb-1 ${card.tag ? "short:sr-only" : ""}`}>
                {card.tag && (
                  <span className="block text-xs font-semibold text-orange-300">{card.tag}</span>
                )}
                <span className="text-base font-bold short:text-sm">{card.title}</span>
              </p>
            )}
            <p className="text-sm leading-6 text-slate-100 short:text-[13px] short:leading-[1.15rem]">
              {card.text}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <HudAction primary onPress={card.main.run} hotkey={touch ? undefined : ui.keyMain}>
              {card.main.short ? (
                <>
                  <span className="short:sr-only">{card.main.label}</span>
                  <span aria-hidden className="hidden short:inline">
                    {card.main.short}
                  </span>
                </>
              ) : (
                card.main.label
              )}
            </HudAction>
            <HudAction onPress={card.second.run} hotkey={touch ? undefined : ui.keySecond}>
              {card.second.label}
            </HudAction>
          </div>
        </div>
      )}
    </div>
  );
}
