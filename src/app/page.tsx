import Image from "next/image";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { LANDING } from "@/content/landing";
import { ZONES } from "@/content/zones";

const card = "rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 backdrop-blur lg:p-7";
const section = "scroll-mt-24 py-16 lg:py-24";

export default function Home() {
  const { tour, simulation, studentLife, majors, howItWorks, finalCta } = LANDING;

  return (
    <main className="landing-bg relative flex min-h-full flex-1 flex-col overflow-hidden text-slate-100">
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-6 sm:px-10 lg:py-8">
        <header className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="flex h-12 shrink-0 items-center">
              <Image
                src="/images/landing/binus-logo.png"
                alt={LANDING.logoAlt}
                width={88}
                height={50}
                priority
              />
            </span>
            <span className="font-brand text-base font-semibold tracking-[0.25em]">BINUSVERSE</span>
          </div>
          <nav
            aria-label="Bagian halaman"
            className="hidden items-center gap-7 whitespace-nowrap text-sm text-slate-300 xl:flex"
          >
            {LANDING.nav.map((item) => (
              <a key={item.href} href={item.href} className="py-1.5 transition hover:text-white">
                {item.label}
              </a>
            ))}
          </nav>
          <span className="hidden shrink-0 rounded-full px-3 py-1 text-xs text-slate-300 ring-1 ring-white/15 sm:inline">
            {LANDING.duration}
          </span>
        </header>

        {/* 1. Hero */}
        <div className="grid items-center gap-14 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-16 lg:py-20">
          <section className="flex flex-col justify-center gap-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
              {LANDING.eyebrow}
            </p>
            <h1 className="mt-1 text-4xl font-extrabold leading-[1.15] text-pretty sm:text-[3.4rem]">
              {LANDING.title}
            </h1>
            <p className="mb-3 max-w-xl text-lg leading-8 text-slate-300">{LANDING.subtitle}</p>
            <EnterCampus />
          </section>

          <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-[0_30px_80px_rgba(0,40,80,0.6)] ring-1 ring-white/15">
              <Image
                src="/images/landing/gedung-alam-sutera.jpg"
                alt={LANDING.heroImageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-[50%_35%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#003a6b] via-transparent to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm text-slate-200">
                {LANDING.heroImageCaption}
              </figcaption>
            </div>
          </figure>
        </div>

        {/* 2. Virtual Campus Tour */}
        <section
          id="tur"
          className={`${section} grid gap-10 border-t border-white/10 lg:grid-cols-2 lg:gap-16`}
        >
          <div className="flex flex-col gap-8">
            <SectionHeading eyebrow={tour.eyebrow} title={tour.title} body={tour.body} />
            <ul className="flex flex-col gap-3 text-sm text-slate-200">
              {tour.points.map((point) => (
                <li key={point} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-500"
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <ol aria-label={LANDING.zonesLabel} className="flex flex-col gap-3">
            {ZONES.map((zone, index) => (
              <li key={zone.id} className={`${card} flex items-center gap-5 !py-5`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-400/15 text-sm font-bold text-orange-200">
                  {index + 1}
                </span>
                <span className="font-semibold">{zone.name}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. Learning Simulation */}
        <section
          id="simulasi"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <SectionHeading
            eyebrow={simulation.eyebrow}
            title={simulation.title}
            body={simulation.body}
          />
          <ol className="grid gap-5 sm:grid-cols-3 lg:gap-6">
            {simulation.steps.map((step, index) => (
              <li key={step.title} className={card}>
                <p className="text-xs font-semibold text-orange-400">Langkah {index + 1}</p>
                <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-300">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-amber-200/90">{simulation.note}</p>
        </section>

        {/* 4. Student Life */}
        <section
          id="student-life"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <SectionHeading
            eyebrow={studentLife.eyebrow}
            title={studentLife.title}
            body={studentLife.body}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {studentLife.items.map((item) => (
              <article key={item.title} className={card}>
                <h3 className="text-lg font-bold">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. Explore Majors */}
        <section
          id="jurusan"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <SectionHeading eyebrow={majors.eyebrow} title={majors.title} body={majors.body} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {majors.schools.map((school) => (
              <article key={school.name} className={card}>
                <h3 className="font-bold leading-6">{school.name}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {school.majors.map((major) => (
                    <li
                      key={major}
                      className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-200 ring-1 ring-white/10"
                    >
                      {major}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <a
              href={majors.sourceHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-1 font-semibold text-orange-400 hover:text-orange-200"
            >
              {majors.sourceLabel} ↗
            </a>
          </div>
        </section>

        {/* 6. How It Works */}
        <section id="cara" className={`${section} flex flex-col gap-10 border-t border-white/10`}>
          <SectionHeading eyebrow={howItWorks.eyebrow} title={howItWorks.title} />
          <ol className="grid gap-5 sm:grid-cols-3 lg:gap-6">
            {howItWorks.steps.map((step, index) => (
              <li key={step.title} className={`${card} flex flex-col gap-3`}>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500 text-base font-extrabold text-white">
                  {index + 1}
                </span>
                <h3 className="text-lg font-bold">{step.title}</h3>
                <p className="text-sm leading-7 text-slate-300">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 7. Call to Action */}
        <section className="my-8 flex flex-col items-start gap-6 rounded-3xl bg-gradient-to-br from-orange-500/20 via-slate-900/70 to-sky-600/25 p-8 ring-1 ring-orange-400/25 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex max-w-xl flex-col gap-3">
            <h2 className="text-3xl font-extrabold leading-tight">{finalCta.title}</h2>
            <p className="text-base leading-7 text-slate-300">{finalCta.body}</p>
          </div>
          <EnterCampus />
        </section>

        <footer className="mt-8 border-t border-white/10 py-6 text-xs leading-6 text-slate-300">
          {LANDING.disclaimer}
        </footer>
      </div>
    </main>
  );
}
