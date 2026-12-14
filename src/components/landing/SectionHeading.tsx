type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  body?: string;
  center?: boolean;
};

export function SectionHeading({ eyebrow, title, body, center = false }: SectionHeadingProps) {
  return (
    <div
      className={`flex max-w-2xl flex-col gap-4 ${center ? "mx-auto items-center text-center" : ""}`}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">{eyebrow}</p>
      <h2 className="text-3xl font-extrabold leading-tight text-balance lp-sm:text-4xl">{title}</h2>
      {body && <p className="text-base leading-7 text-slate-300">{body}</p>}
    </div>
  );
}
