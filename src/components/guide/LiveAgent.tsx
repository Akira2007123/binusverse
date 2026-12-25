"use client";

import Link from "next/link";
import type { RefObject } from "react";
import { Composer } from "@/components/chat/Composer";
import { Messages } from "@/components/chat/Messages";
import { ASSISTANT } from "@/content/assistant";
import { SUPPORT } from "@/content/support";
import { useSupportChat } from "@/hooks/useSupportChat";
import { useAssistantStore } from "@/stores/assistantStore";
import { orangeButton, outlineButton } from "./styles";

const ui = ASSISTANT.agent;
const NONE = { messages: [], older: false };

/** Tawaran saat AI tidak bisa menjawab. Pertanyaannya ikut disalin. */
export function AgentOffer({ question, english }: { question: string; english: boolean }) {
  const callAgent = useAssistantStore((s) => s.callAgent);
  return (
    <button type="button" onClick={() => callAgent(question)} className={outlineButton}>
      {english ? ASSISTANT.english.offer : ui.offer}
    </button>
  );
}

/**
 * Chat dengan pengelola di panel Ariya. Percakapannya sama dengan menu Support di HP dalam game,
 * dan dibalas dari /admin/pesan.
 */
export function LiveAgent({
  headingRef,
  visible,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  visible: boolean;
}) {
  const { chat, problem, notice, signedOut, draft, pending, send, setDraft } =
    useSupportChat(visible);
  return (
    <>
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="px-5 pt-5 pb-2 font-heading text-xl font-bold outline-none short:pt-2 short:pb-0 short:text-base"
      >
        {ui.name}
      </h3>
      <Messages
        thread={chat ?? NONE}
        pending={pending}
        other={SUPPORT.other}
        className="min-h-0 flex-1 px-5 pb-4 text-[0.9375rem]"
      >
        <p className="rounded-xl bg-white/[0.06] px-3.5 py-3 text-sm leading-6 text-slate-200 ring-1 ring-white/10">
          {ui.notice}{" "}
          <a href="/privasi" target="_blank" className="font-semibold whitespace-nowrap underline">
            {SUPPORT.privacy}
          </a>
        </p>
        {!problem && !chat?.messages.length && pending === null && (
          <p role="status" className="mt-4 text-center text-sm text-slate-300">
            {chat ? ui.empty : SUPPORT.loading}
          </p>
        )}
      </Messages>
      <div className="border-t border-white/10 px-5 py-3 short:py-2">
        <Composer
          autoFocus={visible}
          value={draft}
          busy={pending !== null}
          problem={notice}
          problemClass="text-sm leading-6 text-amber-200"
          buttonClass={orangeButton}
          onChange={setDraft}
          onSend={() => void send()}
        >
          {signedOut && (
            <Link href="/masuk" target="_blank" className={`mb-2 ${outlineButton}`}>
              {SUPPORT.signIn}
            </Link>
          )}
        </Composer>
      </div>
    </>
  );
}
