import Image from "next/image";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { LANDING } from "@/content/landing";
import { ZONES } from "@/content/zones";

export default function Home() {
  return (
    <main className="landing-bg relative flex min-h-full flex-1 flex-col overflow-hidden text-slate-100">
      <div
        aria-hidden
        className="landing-floor pointer-events-none absolute inset-x-[-25%] bottom-0 h-[60%]"
      />
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-6 sm:px-10 lg:py-8">
        <header className="flex items-center justify-between">
          <span className="font-brand text-base font-semibold tracking-[0.25em]">
            BINUSVERSE
          </span>
          <span className="rounded-full px-3 py-1 text-xs text-slate-300 ring-1 ring-white/15">
            {LANDING.duration}
          </span>
        </header>

        <div className="grid flex-1 items-center gap-14 py-16 lg:gap-16 lg:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <section className="flex flex-col justify-center gap-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
            {LANDING.eyebrow}
          </p>
          <h1 className="mt-1 text-4xl font-extrabold leading-[1.15] text-pretty sm:text-[3.4rem]">
            {LANDING.title}
          </h1>
          <p className="mb-3 max-w-xl text-lg leading-8 text-slate-300">{LANDING.subtitle}</p>
          <EnterCampus />
          <ul aria-label={LANDING.zonesLabel} className="mt-5 flex flex-wrap gap-2.5">
            {ZONES.map((zone, index) => (
              <li
                key={zone.id}
                className="rounded-full bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10"
              >
                {index + 1}. {zone.name}
              </li>
            ))}
          </ul>
        </section>

        <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl ring-1 ring-white/15 shadow-[0_30px_80px_rgba(8,47,73,0.6)]">
            <Image
              src="/images/landing/gedung-alam-sutera.jpg"
              alt={LANDING.heroImageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 90vw"
              className="object-cover object-[50%_35%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm text-slate-200">
              {LANDING.heroImageCaption}
            </figcaption>
          </div>
        </figure>
        </div>

        <section className="grid gap-5 pb-12 pt-4 sm:grid-cols-3 lg:gap-6">
          {LANDING.features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 backdrop-blur lg:p-7"
            >
              <h2 className="text-lg font-bold">{feature.title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                {feature.body}
              </p>
            </article>
          ))}
        </section>

        <footer className="border-t border-white/10 py-6 text-xs leading-6 text-slate-400">
          {LANDING.disclaimer}
        </footer>
      </div>
    </main>
  );
}
