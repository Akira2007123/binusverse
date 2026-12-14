type SectionHeadingProps = {
  /** Nomor bagian ("01"), tampil di depan nama bagian. */
  index?: string;
  eyebrow: string;
  title: string;
  body?: string;
};

/**
 * Judul tiap bagian landing: nomor + nama bagian (sama dengan navbar) dalam
 * huruf mono, judul besar, lalu satu paragraf pendek. Selalu rata kiri supaya
 * tepi kiri halaman membentuk satu garis yang rapi.
 */
export function SectionHeading({ index, eyebrow, title, body }: SectionHeadingProps) {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <p className="flex items-center gap-3 font-mono text-xs font-medium tracking-[0.14em] text-orange-300 uppercase">
        {index && (
          <>
            <span>{index}</span>
            <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          </>
        )}
        <span>{eyebrow}</span>
      </p>
      <h2 className="text-[1.875rem] leading-[1.15] font-extrabold tracking-[-0.015em] text-balance lp-sm:text-[2.375rem]">
        {title}
      </h2>
      {body && <p className="text-base leading-7 text-slate-300 lp-sm:text-[1.0625rem]">{body}</p>}
    </div>
  );
}
