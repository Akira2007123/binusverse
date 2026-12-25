"use client";

import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { Composer } from "@/components/chat/Composer";
import { ASSISTANT, ASSISTANT_EN, QUESTION_LENGTH } from "@/content/assistant";
import type { GuideCategory } from "@/content/guide";
import { useLang, useText } from "@/hooks/useLang";
import { answerText } from "@/lib/answerText";
import type { Answer } from "@/lib/assistant";
import { isEnglish } from "@/lib/language";
import { useSignedIn } from "@/lib/signedIn";
import { useAssistantStore } from "@/stores/assistantStore";
import { useGuideStore } from "@/stores/guideStore";
import { AgentOffer } from "./LiveAgent";
import { orangeButton, outlineButton } from "./styles";

const usePanelText = () => useText(ASSISTANT, ASSISTANT_EN);

/** Kotak tanya di bawah panel Ariya, tampil di semua tampilannya. `inGame`: /explore wajib login. */
export function AskBox({ inGame }: { inGame: boolean }) {
  const signedIn = useSignedIn() || inGame;
  const { draft, pending, problem, setDraft, ask } = useAssistantStore();
  const ui = usePanelText();
  const lang = useLang();
  const signIn = (
    <Link
      href="/masuk"
      className={outlineButton}
      {...(inGame
        ? { target: "_blank" }
        : { onClick: () => useGuideStore.getState().setOpen(false) })}
    >
      {ui.signIn}
    </Link>
  );
  if (!signedIn) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm leading-6 text-slate-200">{ui.signInNote}</p>
        {signIn}
      </div>
    );
  }
  return (
    <Composer
      label={ui.input}
      maxLength={QUESTION_LENGTH}
      value={draft}
      busy={pending !== null}
      problem={problem ? ui.problems[problem] : undefined}
      problemClass="text-sm leading-6 text-amber-200"
      buttonClass={orangeButton}
      onChange={setDraft}
      onSend={() => void ask(lang)}
    >
      {problem === "signedOut" && <div className="pb-2">{signIn}</div>}
      {problem === "unavailable" && (
        <div className="pb-2">
          <AgentOffer question={draft} english={isEnglish(draft, undefined, lang)} />
        </div>
      )}
    </Composer>
  );
}

/** Isi percakapan. Setelah menjawab, pertanyaan terakhir digulir ke atas supaya jawabannya terbaca dari awal. */
export function Talk(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  menu: readonly GuideCategory[];
}) {
  const { headingRef, menu } = props;
  const { talk, pending } = useAssistantStore();
  const ui = usePanelText();
  const lang = useLang();
  const last = useRef<HTMLLIElement>(null);
  useEffect(() => {
    last.current?.scrollIntoView({ block: "start" });
  }, [talk.length, pending]);
  return (
    <div className="flex flex-col gap-4">
      <h3 ref={headingRef} tabIndex={-1} className="font-heading text-xl font-bold outline-none">
        {ui.title}
      </h3>
      <div role="log" aria-label={ui.log}>
        <ol className="flex flex-col gap-6">
          {talk.map(({ question, answer }, i) => (
            <li
              key={i}
              ref={pending === null && i === talk.length - 1 ? last : undefined}
              className="flex scroll-mt-3 flex-col gap-3"
            >
              <Question text={question} />
              <Reply
                question={question}
                english={isEnglish(question, talk[i - 1]?.question, lang)}
                answer={answer}
                menu={menu}
              />
            </li>
          ))}
          {pending !== null && (
            <li ref={last} className="flex scroll-mt-3 flex-col gap-3">
              <Question text={pending} />
              <p className="animate-pulse text-sm leading-6 text-slate-200 motion-reduce:animate-none">
                {ui.waiting}
              </p>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}

function Question({ text }: { text: string }) {
  const ui = usePanelText();
  return (
    <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-[#0b5fa8] px-3.5 py-2.5 text-[0.9375rem] leading-6 break-words whitespace-pre-wrap select-text">
      <span className="sr-only">{ui.you}: </span>
      {text}
    </p>
  );
}

/** AI tidak menemukan jawabannya, atau yang tampil hanya teks menu yang paling mirip. */
const unsure = (answer: Answer) =>
  answer.kind === "none" || ("by" in answer && answer.by === "menu");

/** Teks di sekitar jawabannya mengikuti bahasa pertanyaannya, bukan bahasa halamannya. */
function Reply({
  question,
  english,
  answer,
  menu,
}: {
  question: string;
  english: boolean;
  answer: Answer;
  menu: readonly GuideCategory[];
}) {
  const ui = usePanelText();
  const { fixed } = english ? ASSISTANT.english : ASSISTANT;
  return (
    <div className="flex flex-col gap-3 rounded-2xl rounded-bl-md bg-white/[0.06] px-3.5 py-3 ring-1 ring-white/10">
      <span className="sr-only">{ui.ariya}: </span>
      {answer.kind === "answer" ? (
        <Sourced {...answer} english={english} menu={menu} />
      ) : (
        <p lang={english ? "en" : "id"} className="text-[0.9375rem] leading-7 text-slate-100">
          {fixed[answer.kind]}
        </p>
      )}
      {unsure(answer) && (
        <div className="flex flex-col gap-1.5">
          <AgentOffer question={question} english={english} />
          <p className="text-xs leading-5 text-slate-300">
            {english ? ASSISTANT.english.hint : ASSISTANT.agent.hint}
          </p>
        </div>
      )}
    </div>
  );
}

function Sourced({
  by,
  text,
  sources,
  english,
  menu,
}: Extract<Answer, { kind: "answer" }> & { english: boolean; menu: readonly GuideCategory[] }) {
  // Server menjawab dengan menu Indonesia. Di /en menunya Inggris, jadi judul dan teksnya dari sana.
  const translate = useLang() === "en" && english;
  const { byAi, byMenu } = translate ? ASSISTANT_EN : english ? ASSISTANT.english : ASSISTANT;
  const translated = sources.map((source) => {
    const options = menu.find(({ id }) => id === source.category)?.options;
    const option = translate && options?.find(({ id }) => id === source.option);
    return option ? { ...source, title: option.title, answer: option.answer } : source;
  });
  const [first] = translated;
  const shown = by === "menu" && first && "answer" in first ? answerText(first.answer) : text;
  const show = (category: string, option: string) => {
    useGuideStore.getState().openCategory(category);
    useGuideStore.getState().openOption(option);
    useAssistantStore.getState().show("menu");
  };
  return (
    <>
      <p
        lang={isEnglish(shown) ? "en" : "id"}
        className="text-[0.9375rem] leading-7 break-words whitespace-pre-line text-slate-100 select-text"
      >
        {shown}
      </p>
      <div className="flex flex-col gap-1.5 border-t border-white/10 pt-3">
        <p className="text-xs leading-5 text-slate-300">{by === "ai" ? byAi : byMenu}</p>
        <ul className="flex flex-wrap gap-2">
          {translated.map(({ title, category, option }) => (
            <li key={`${category}.${option}`}>
              <button
                type="button"
                onClick={() => show(category, option)}
                className="min-h-9 rounded-full px-3 py-1.5 text-left text-xs leading-5 font-semibold ring-1 ring-white/25 transition hover:bg-white/10 hover:ring-orange-300/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
              >
                {title}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
