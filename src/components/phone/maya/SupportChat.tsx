"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Composer } from "@/components/chat/Composer";
import { Messages } from "@/components/chat/Messages";
import { SUPPORT } from "@/content/support";
import { usePolling } from "@/hooks/usePolling";
import { ACCOUNTS_ENABLED, SIGN_IN_FOR_CAMPUS } from "@/lib/authApi";
import { usePhoneStore } from "@/stores/phoneStore";
import { useSupportStore } from "@/stores/supportStore";
import { ChevronLeftIcon, InfoIcon } from "../icons";

const NONE = { messages: [], older: false };

/** Chat sungguhan dengan admin. Satu-satunya bagian BinusMaya di sini yang bukan simulasi. */
export function SupportChat() {
  const phoneOpen = usePhoneStore((s) => s.open);
  const openSupport = usePhoneStore((s) => s.openSupport);
  const { chat, problem, failed, draft, pending } = useSupportStore();
  const { load, send, markRead, setDraft } = useSupportStore();
  const signedOut = [problem, failed?.problem].some((p) => p?.code === "SIGNED_OUT");
  usePolling(load, { active: phoneOpen && ACCOUNTS_ENABLED, signedOut });

  const unread = chat?.unread ?? 0;
  useEffect(() => {
    if (phoneOpen && unread > 0) void markRead();
    // `chat`: pesan yang datang selagi ditandai membuat angkanya tetap sama.
  }, [phoneOpen, chat, unread, markRead]);

  return (
    <div className="flex h-full flex-col bg-white text-[13px] text-slate-900">
      <div className="flex items-center gap-2 bg-gradient-to-r from-[#1f8ad0] to-[#5b5fae] px-3 pt-9 pb-2.5 text-white short:pt-8 short:pb-1.5">
        <button type="button" aria-label={SUPPORT.back} onClick={() => openSupport(false)}>
          <ChevronLeftIcon className="h-7 w-7" />
        </button>
        <div className="min-w-0">
          <h2 className="text-[15px] leading-tight font-bold">{SUPPORT.title}</h2>
          <p className="truncate text-[11px]">{SUPPORT.subtitle}</p>
        </div>
      </div>

      <Messages
        thread={chat ?? NONE}
        pending={pending}
        other={SUPPORT.other}
        className="min-h-0 flex-1 px-3 pb-3"
      >
        <p className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-950 ring-1 ring-amber-200">
          <InfoIcon className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {ACCOUNTS_ENABLED ? SUPPORT.notice : SUPPORT.off}{" "}
            {ACCOUNTS_ENABLED && (
              <a
                href="/privasi"
                target="_blank"
                className="font-semibold whitespace-nowrap underline"
              >
                {SUPPORT.privacy}
              </a>
            )}
          </span>
        </p>
        {ACCOUNTS_ENABLED && !problem && !chat?.messages.length && pending === null && (
          <p role="status" className="mt-4 text-center text-slate-600">
            {chat ? SUPPORT.empty : SUPPORT.loading}
          </p>
        )}
      </Messages>

      {ACCOUNTS_ENABLED && (
        <div className="border-t border-slate-200 px-3 pt-2 pb-7 short:pb-6">
          <Composer
            autoFocus={phoneOpen}
            value={draft}
            busy={pending !== null}
            problem={(failed?.problem ?? problem)?.message}
            problemClass="text-red-700"
            onChange={setDraft}
            onSend={() => void send()}
          >
            {signedOut && (
              <Link
                href={SIGN_IN_FOR_CAMPUS}
                target="_blank"
                className="mb-2 flex min-h-11 items-center justify-center rounded-full text-sm font-semibold text-[#0b5fa8] underline ring-1 ring-[#0b5fa8]/40"
              >
                {SUPPORT.signIn}
              </Link>
            )}
          </Composer>
        </div>
      )}
    </div>
  );
}
