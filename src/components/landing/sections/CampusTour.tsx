import Image from "next/image";
import { Icon } from "@/components/landing/Icon";
import { Reveal } from "@/components/landing/Reveal";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { section, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";
import type { ZoneId } from "@/content/zones";

type CampusTourProps = {
  tour: LandingText["tour"];
  zones: readonly { id: ZoneId; name: string }[];
  listLabel: string;
};

/**
 * Virtual Campus Tour: lima zona dengan foto kampus asli. Biru malam dengan aksen biru-ungu
 * tipis (lp-campus), selalu gelap di kedua tema.
 */
export function CampusTour({ tour, zones, listLabel }: CampusTourProps) {
  return (
    <section id="tur" className={`${section} lp-campus keep-dark`}>
      <div className={`${wrap} flex flex-col gap-10`}>
        <Reveal className="flex flex-col gap-6 lp-desk:flex-row lp-desk:items-end lp-desk:justify-between">
          <SectionHeading href="#tur" eyebrow={tour.eyebrow} title={tour.title} body={tour.body} />
          <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-white/5 px-3.5 py-1.5 font-label text-sm font-medium text-slate-200 ring-1 ring-white/10">
            <Icon name="clock" className="h-4 w-4 text-[var(--lp-electric)]" />
            {tour.totalLabel}
          </span>
        </Reveal>
        {/* HP: geser ke samping. Tablet: grid 6 kolom (3 + 2 kartu). Laptop lebar: 5 kolom. */}
        {/* HP: daftar ini bisa digeser, jadi bisa difokus dan digulir dengan tombol panah. */}
        <ol
          aria-label={listLabel}
          tabIndex={0}
          className="-mx-6 flex rounded-xl focus-visible:outline-offset-4 lp-sm:rounded-none snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] lp-sm:mx-0 lp-sm:grid lp-sm:grid-cols-2 lp-sm:overflow-visible lp-sm:px-0 lp-sm:pb-0 lp-md:grid-cols-6 lp-xl:grid-cols-5 [&::-webkit-scrollbar]:hidden"
        >
          {zones.map((zone, index) => {
            const stop = tour.stops[zone.id];
            const last = index === zones.length - 1;
            return (
              <li
                key={zone.id}
                className={`w-[78%] shrink-0 snap-start lp-sm:w-auto ${
                  index < 3 ? "lp-md:col-span-2" : "lp-md:col-span-3"
                } ${last ? "lp-sm:col-span-2" : ""} lp-xl:col-span-1`}
              >
                <Reveal delay={index * 70} className="h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-xl bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(255,255,255,0.025))] ring-1 ring-white/10">
                    <div className="relative aspect-[4/3] bg-[#00203f]">
                      <Image
                        src={stop.photo}
                        alt={stop.photoAlt}
                        fill
                        sizes="(min-width: 1280px) 14rem, (min-width: 640px) 50vw, 78vw"
                        className="object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-md bg-[var(--lp-night)]/85 px-2 py-1 font-label text-[0.8125rem] leading-4 font-medium text-[var(--lp-electric)] ring-1 ring-[#3d8bfd]/40">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <h3 className="font-heading leading-6 font-semibold">
                        <span className="sr-only">
                          {tour.stopLabel} {index + 1}:{" "}
                        </span>
                        {zone.name}
                      </h3>
                      <p className="text-sm leading-6 text-slate-300">{stop.body}</p>
                      <p className="mt-auto flex items-center gap-1.5 border-t border-white/10 pt-3 font-label text-[0.8125rem] font-medium text-slate-300">
                        <Icon name="clock" className="h-3.5 w-3.5 text-[var(--lp-electric)]" />±
                        {stop.minutes} {tour.minuteLabel}
                      </p>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
        <p className="flex max-w-3xl gap-3 border-l-2 border-amber-300/70 pl-4 text-sm leading-6 text-amber-200">
          {tour.devNote}
        </p>
      </div>
    </section>
  );
}
