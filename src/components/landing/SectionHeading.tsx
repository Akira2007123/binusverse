import { eyebrowStyle } from "@/components/landing/styles";
import { LANDING } from "@/content/landing";

type SectionHeadingProps = {
  /** Tautan bagian ini di navbar. Urutannya di sana menjadi nomor di depan nama bagian ("01"). */
  href: (typeof LANDING.nav)[number]["href"];
  eyebrow: string;
  title: string;
  body?: string;
};

/**
 * Judul tiap bagian landing: nomor + nama bagian (sama dengan navbar) dalam
 * font label, judul besar, lalu satu paragraf pendek. Selalu rata kiri supaya
 * tepi kiri halaman membentuk satu garis yang rapi.
 */
export function SectionHeading({ href, eyebrow, title, body }: SectionHeadingProps) {
  const number = LANDING.nav.findIndex((item) => item.href === href) + 1;

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <p className={`flex items-center gap-3 ${eyebrowStyle}`}>
        <span>{String(number).padStart(2, "0")}</span>
        <span aria-hidden className="h-px w-8 bg-current opacity-50" />
        <span>{eyebrow}</span>
      </p>
      <h2 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-balance lp-sm:text-[2.25rem]">
        {title}
      </h2>
      {body && (
        <p className="text-base leading-7 text-pretty text-slate-300 lp-sm:text-[1.0625rem]">
          {body}
        </p>
      )}
    </div>
  );
}
