import Image from "next/image";
import { AccountNote } from "@/components/landing/AccountLinks";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { LanguageSwitch } from "@/components/landing/LanguageSwitch";
import { eyebrowStyle, wrap } from "@/components/landing/styles";
import type { HERO_STATS, LandingText } from "@/content/landing";
import type { Translated } from "@/lib/locale";

type HeroProps = { text: LandingText; stats: Translated<typeof HERO_STATS> };

/**
 * Beranda: foto gedung jadi latar. Laptop: foto memenuhi sisi kanan dan melebur ke biru di
 * belakang teks. HP: teks dulu, lalu foto utuh 4:3 selebar layar. Selalu gelap (keep-dark) di
 * kedua tema supaya teks di atas foto terbaca.
 */
export function Hero({ text, stats }: HeroProps) {
  const { heroPhoto } = text;

  return (
    <section
      id="beranda"
      className="keep-dark relative isolate scroll-mt-24 overflow-hidden bg-[#00336a] lp-desk:scroll-mt-32"
    >
      <div
        className={`${wrap} relative z-10 flex flex-col gap-10 pt-10 pb-10 lp-sm:pt-14 lp-desk:min-h-[min(44rem,calc(100svh-7rem))] lp-desk:justify-center lp-desk:gap-12 lp-desk:py-20`}
      >
        <div className="flex max-w-xl flex-col gap-6 lp-desk:max-w-[30rem] lp-xl:max-w-[35rem]">
          <div className="flex flex-col gap-5">
            {/* Di layar sempit header tidak muat, jadi benderanya di sini (dan di menu) */}
            <LanguageSwitch place="hero" className="flex w-fit lp-desk:min-[64rem]:hidden" />
            <p className={eyebrowStyle}>{text.eyebrow}</p>
            <h1 className="font-heading text-[clamp(1.875rem,9.2vw,2.25rem)] leading-[1.12] font-bold tracking-[-0.025em] text-balance lp-sm:text-[3.25rem] lp-desk:text-[2.875rem] lp-xl:text-[3.5rem]">
              {text.title} <span className="text-orange-400">{text.titleAccent}</span>
            </h1>
          </div>
          <p className="max-w-xl text-base leading-7 text-slate-200 lp-sm:text-lg lp-sm:leading-8">
            {text.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <EnterCampus />
            <a
              href="#cara"
              className="inline-flex items-center gap-2 rounded-full bg-white/5 px-5 py-3.5 font-heading text-base font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/12 hover:ring-white/50"
            >
              {text.ctaSecondary}
            </a>
          </div>
          <AccountNote />
          <p className="flex items-center gap-2.5 text-sm leading-6 text-amber-200">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
            {text.heroStatus}
          </p>
        </div>

        <dl className="grid max-w-xl grid-cols-3 lp-desk:flex">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className={`flex flex-col gap-1 ${i > 0 ? "border-l border-white/15 pl-4 lp-desk:pl-6" : "pr-4 lp-desk:pr-6"} ${i === 1 ? "lp-desk:pr-6" : ""}`}
            >
              <dt className="order-2 text-xs leading-5 text-slate-300">{stat.label}</dt>
              <dd className="order-1 font-heading text-[1.625rem] leading-none font-bold tracking-[-0.02em] text-white tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Foto gedung kampus (sementara, sampai visual kampus 3D selesai). */}
      <figure className="relative lp-desk:absolute lp-desk:inset-y-0 lp-desk:right-0 lp-desk:w-[52%] lp-xl:w-[56%]">
        <div className="relative aspect-[4/3] bg-[#00203f] lp-desk:aspect-auto lp-desk:h-full">
          <Image
            src={heroPhoto.src}
            alt={heroPhoto.alt}
            fill
            preload
            sizes="(min-width: 960px) 56vw, 100vw"
            className="object-cover object-center lp-desk:object-[60%_45%]"
          />
          <span aria-hidden className="hero-photo-scrim absolute inset-0" />
        </div>
        <figcaption className="absolute right-6 bottom-4 z-10 font-label text-xs leading-5 font-medium text-slate-200 lp-sm:right-16 lp-desk:right-8 lp-desk:bottom-6 lp-xl:right-10">
          {heroPhoto.caption}
        </figcaption>
      </figure>
      <span aria-hidden className="hero-fade pointer-events-none absolute inset-0 z-[1]" />
    </section>
  );
}
