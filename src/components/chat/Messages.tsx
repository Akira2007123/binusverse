"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CHAT } from "@/content/support";
import type { Thread } from "@/lib/chat";
import { formatTime } from "@/lib/formatTime";

type Props = {
  thread: Thread;
  /** Pesan sendiri yang sedang dikirim. */
  pending: string | null;
  /** Yang melihat adalah admin: balasan admin di kanan, dan sebaliknya. */
  admin?: boolean;
  /** Nama lawan bicara untuk pembaca layar. */
  other: string;
  className?: string;
  /** Di atas pesan pertama. */
  children?: ReactNode;
};

/**
 * Isi percakapan, dipakai di HP dalam game dan di halaman admin. Teksnya selalu lewat React, jadi
 * `<` tampil sebagai huruf biasa. flex-col-reverse menahan gulirannya di pesan terbawah.
 */
export function Messages({ thread, pending, admin = false, other, className, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pending !== null) box.current?.scrollTo({ top: 0 });
  }, [pending]);
  return (
    <div
      ref={box}
      role="log"
      aria-label={CHAT.label}
      tabIndex={0}
      className={`flex flex-col-reverse overflow-y-auto overscroll-contain ${className}`}
    >
      <div className="mb-auto">
        {children}
        {thread.older && <p className="py-2 text-center text-[0.85em] opacity-75">{CHAT.older}</p>}
        <ol>
          {thread.messages.map(({ id, fromAdmin, text, createdAt }) => (
            <Bubble
              key={id}
              own={fromAdmin === admin}
              name={fromAdmin === admin ? CHAT.you : other}
              text={text}
              note={formatTime(createdAt)}
            />
          ))}
          {pending !== null && <Bubble own name={CHAT.you} text={pending} note={CHAT.sending} />}
        </ol>
      </div>
    </div>
  );
}

function Bubble(props: { own: boolean; name: string; text: string; note: string }) {
  return (
    <li className={`mt-2 flex flex-col ${props.own ? "items-end" : "items-start"}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-3 py-2 leading-snug break-words whitespace-pre-wrap select-text ${
          props.own
            ? "keep-dark rounded-br-md bg-[#0b5fa8] text-white"
            : "rounded-bl-md bg-slate-100 text-slate-900"
        }`}
      >
        <span className="sr-only">{props.name}: </span>
        {props.text}
      </p>
      <span className="mt-0.5 px-1 text-[0.8em] opacity-75">{props.note}</span>
    </li>
  );
}
