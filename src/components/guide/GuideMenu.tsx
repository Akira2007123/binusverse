"use client";

import type { RefObject } from "react";
import { Icon } from "@/components/landing/Icon";
import { NewReplies } from "@/components/phone/NewReplies";
import type { GuideCategory, GuideOption } from "@/content/guide";
import { recordGuideSelection } from "@/lib/visitorApi";
import { useAssistantStore } from "@/stores/assistantStore";
import { useGuideStore } from "@/stores/guideStore";
import { useSupportStore } from "@/stores/supportStore";
import { useAssistantText, useGuideText } from "./text";

type HeadingRef = RefObject<HTMLHeadingElement | null>;

const row =
  "group flex w-full items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3.5 text-left ring-1 ring-white/10 transition hover:bg-white/[0.11] hover:ring-orange-300/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 active:scale-[0.99] motion-reduce:active:scale-100 short:py-2.5";

/** Menu utama: daftar kategori. */
export function HomeView({
  headingRef,
  categories,
}: {
  headingRef: HeadingRef;
  categories: readonly GuideCategory[];
}) {
  const openCategory = useGuideStore((s) => s.openCategory);
  const chatted = useSupportStore((s) => !!s.chat?.messages.length);
  const callAgent = useAssistantStore((s) => s.callAgent);
  const ui = useGuideText();
  const assistant = useAssistantText();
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

/** Satu kategori: daftar pertanyaannya. */
export function CategoryView({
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

/** Satu jawaban, dan pertanyaan lain di kategori yang sama. */
export function AnswerView({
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
  const ui = useGuideText();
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
