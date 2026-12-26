import Image from "next/image";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { Icon } from "@/components/landing/Icon";
import { eyebrowStyle, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Ajakan terakhir: foto gedung melebur ke biru gelap (cta-scrim), searah dengan hero. */
export function FinalCta({
  finalCta,
  photo,
}: {
  finalCta: LandingText["finalCta"];
  photo: string;
}) {
  return (
    <section className="keep-dark relative overflow-hidden bg-[#00203f]">
      <Image src={photo} alt="" fill sizes="100vw" className="object-cover object-[70%_30%]" />
      <div className="cta-scrim absolute inset-0" />
      <div
        className={`${wrap} relative flex flex-col items-start gap-8 py-16 lp-desk:flex-row lp-desk:items-end lp-desk:justify-between lp-desk:py-24`}
      >
        <div className="flex max-w-xl flex-col gap-4">
          <p className={eyebrowStyle}>{finalCta.eyebrow}</p>
          <h2 className="font-heading text-[1.75rem] leading-[1.2] font-bold tracking-[-0.02em] text-balance lp-sm:text-[2.375rem]">
            {finalCta.title}
          </h2>
          <p className="text-base leading-7 text-slate-200">{finalCta.body}</p>
          <ul className="mt-1 flex flex-col gap-2 text-sm text-slate-200 lp-sm:flex-row lp-sm:flex-wrap lp-sm:gap-x-6">
            {finalCta.perks.map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <Icon name="check" className="h-4 w-4 text-orange-300" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
        <EnterCampus size="xl" />
      </div>
    </section>
  );
}
