"use client";

import { SUPPORT, SUPPORT_EN } from "@/content/support";
import { useText } from "@/hooks/useLang";
import { useSupportStore } from "@/stores/supportStore";

/** Angka merah di sudut tombol: balasan Support yang belum dibuka. */
export function NewReplies({ className }: { className: string }) {
  const unread = useSupportStore((s) => s.chat?.unread ?? 0);
  const text = useText<Pick<typeof SUPPORT_EN, "unread">>(SUPPORT, SUPPORT_EN);
  if (!unread) return null;
  return (
    <span
      className={`absolute flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white ${className}`}
    >
      <span aria-hidden>{unread}</span>
      <span className="sr-only">, {text.unread(unread)}</span>
    </span>
  );
}
