"use client";

import { hudButton } from "@/components/explorer/styles";
import { Icon } from "@/components/landing/Icon";
import { NewReplies } from "@/components/phone/NewReplies";
import { SUPPORT, SUPPORT_EN } from "@/content/support";
import { useText } from "@/hooks/useLang";
import { useGuideStore } from "@/stores/guideStore";
import { useSupportStore } from "@/stores/supportStore";
import { useGuideText } from "./text";

/** Tombol pembuka panduan Ariya. Nama aksesnya diawali teks yang terlihat (WCAG 2.5.3). */
export function GuideButton({ variant }: { variant: "header" | "hud" }) {
  const open = useGuideStore((s) => s.open);
  const setOpen = useGuideStore((s) => s.setOpen);
  const unread = useSupportStore((s) => s.chat?.unread ?? 0);
  const ui = useGuideText();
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
        className={`${hudButton} pr-3.5 pl-3`}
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
