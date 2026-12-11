type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  body?: string;
};

export function SectionHeading({ eyebrow, title, body }: SectionHeadingProps) {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h2>
      {body && <p className="text-base leading-7 text-slate-300">{body}</p>}
    </div>
  );
}
