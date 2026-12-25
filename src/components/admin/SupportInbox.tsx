"use client";

import Link from "next/link";
import { useEffect } from "react";
import { hint, textLink } from "@/components/account/styles";
import { Unread } from "@/components/admin/AdminNav";
import { Composer } from "@/components/chat/Composer";
import { Messages } from "@/components/chat/Messages";
import { ADMIN } from "@/content/admin";
import { usePolling } from "@/hooks/usePolling";
import type { Conversation } from "@/lib/chat";
import { formatTime } from "@/lib/formatTime";
import { useInboxStore } from "@/stores/inboxStore";

const pane = "lp-surface overflow-hidden rounded-xl bg-[var(--lp-card)] ring-1 ring-white/10";

/** Pesan dari menu Support. Di HP daftar dan percakapannya bergantian, di laptop bersebelahan. */
export function SupportInbox() {
  const t = ADMIN.messages;
  const { inbox, opened, loaded, problem, failed, load, open } = useInboxStore();
  // Percakapan yang dibuka kembali dimuat dulu; galat lamanya bisa sudah tidak berlaku.
  const lost = opened !== null && opened === loaded ? failed[opened]?.problem : null;
  const signedOut = [problem, lost].some((p) => p?.code === "SIGNED_OUT");
  usePolling(load, { active: true, signedOut, subject: opened });
  const list = inbox?.conversations;
  const unsent = list?.filter(({ id }) => id !== opened && failed[id]).map(({ name }) => name);

  return (
    <section aria-label={t.title} className="mt-6">
      <p className={hint}>{t.note}</p>
      <p role="alert" className="mt-3 text-sm text-amber-200 empty:hidden">
        {problem?.message ?? (unsent?.length ? t.unsent(unsent.join(", ")) : null)}
      </p>
      {signedOut && (
        <Link href="/admin/login" target="_blank" className={textLink}>
          {t.signIn}
        </Link>
      )}
      {!list || (!list.length && opened === null) ? (
        <p role="status" className={`mt-4 empty:hidden ${hint}`}>
          {list ? t.none : problem ? null : t.loading}
        </p>
      ) : (
        <div className="mt-4 h-[70dvh] min-h-96 lp-desk:grid lp-desk:h-[calc(100dvh-19rem)] lp-desk:grid-cols-[22rem_1fr] lp-desk:gap-4">
          <div
            className={`${pane} h-full overflow-y-auto ${opened === null ? "" : "hidden lp-desk:block"}`}
          >
            <ul>
              {list.map((conversation) => (
                <Row
                  key={conversation.id}
                  conversation={conversation}
                  current={conversation.id === opened}
                  onOpen={() => open(conversation.id)}
                />
              ))}
            </ul>
            {inbox?.older && <p className={`p-4 ${hint}`}>{t.older}</p>}
          </div>
          <div className={`${pane} h-full ${opened === null ? "hidden lp-desk:block" : ""}`}>
            {opened === null ? (
              <p className={`p-6 ${hint}`}>{t.choose}</p>
            ) : (
              <OpenConversation id={opened} who={list.find(({ id }) => id === opened)} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

type RowProps = { conversation: Conversation; current: boolean; onOpen: () => void };

const Row = ({ conversation: c, current, onOpen }: RowProps) => (
  <li className="border-b border-white/10 last:border-0">
    <button
      type="button"
      aria-current={current || undefined}
      onClick={onOpen}
      className={`block w-full px-4 py-3 text-left text-sm transition ${
        current ? "bg-white/15" : "hover:bg-white/10"
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="truncate font-semibold">{c.name}</span>
        {c.unread > 0 && <Unread count={c.unread} />}
      </span>
      <span className={`mt-0.5 block truncate ${c.unread ? "font-semibold" : "text-slate-300"}`}>
        {c.fromAdmin ? `${ADMIN.messages.you}: ` : ""}
        {c.text}
      </span>
      <span className="mt-0.5 block text-xs text-slate-300">{formatTime(c.createdAt)}</span>
    </button>
  </li>
);

/** `who` kosong: akunnya dihapus selagi percakapannya terbuka. */
function OpenConversation({ id, who }: { id: number; who?: Conversation }) {
  const t = ADMIN.messages;
  const { inbox, loaded, drafts, pending, failed, open, setDraft, send, markRead } =
    useInboxStore();
  const thread = loaded === id ? inbox?.thread : null;
  const unread = thread && who ? who.unread : 0;
  useEffect(() => {
    if (unread > 0) void markRead();
    // `thread`: pesan yang datang selagi ditandai membuat angkanya tetap sama.
  }, [thread, unread, markRead]);

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="border-b border-white/10 px-4 py-3">
        <button
          type="button"
          onClick={() => open(null)}
          className={`mb-1 lp-desk:hidden ${textLink}`}
        >
          {t.back}
        </button>
        {who ? (
          <>
            <h2 className="line-clamp-2 font-heading font-semibold break-words">{who.name}</h2>
            <p className={`line-clamp-2 break-words ${hint}`}>{t.who(who.id, who.school)}</p>
          </>
        ) : (
          <p role="status">{t.gone}</p>
        )}
      </div>
      {thread ? (
        <Messages
          key={id}
          admin
          thread={thread}
          pending={pending?.id === id ? pending.text : null}
          other={who?.name ?? ""}
          className="min-h-0 flex-1 px-4 pb-4"
        />
      ) : (
        <p role="status" className={`flex-1 p-4 ${hint}`}>
          {t.loading}
        </p>
      )}
      {who && (
        <div className="border-t border-white/10 p-3">
          <Composer
            value={drafts[id] ?? ""}
            busy={pending !== null}
            problem={failed[id]?.problem.message}
            problemClass="text-amber-200"
            onChange={setDraft}
            onSend={() => void send()}
          />
        </div>
      )}
    </div>
  );
}
