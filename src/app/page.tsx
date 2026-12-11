import Image from "next/image";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { Icon, type IconName } from "@/components/landing/Icon";
import { MajorsExplorer } from "@/components/landing/MajorsExplorer";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { LANDING } from "@/content/landing";
import { ZONES } from "@/content/zones";

const card =
  "rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 backdrop-blur transition duration-300 lg:p-7";
/** Card yang bereaksi saat disorot (hover/fokus). */
const interactiveCard = `${card} group hover:bg-slate-900/80 hover:ring-orange-400/50 motion-safe:hover:-translate-y-1`;
const section = "scroll-mt-24 py-16 lg:py-24";
const glass = "rounded-2xl bg-[#00264d]/80 ring-1 ring-white/15 backdrop-blur-md shadow-xl";

const ZONE_ICONS: IconName[] = ["door", "walk", "book", "tree", "class"];

export default function Home() {
  const { tour, simulation, studentLife, majors, howItWorks, finalCta, footer, preview } = LANDING;

  return (
    <main className="landing-bg relative flex min-h-full flex-1 flex-col overflow-hidden text-slate-100">
      {/* Header menempel di atas saat scroll */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#003a6b]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3 sm:px-10">
          <a href="#" className="flex items-center gap-4" aria-label="BINUSVERSE, ke atas halaman">
            <span className="flex h-11 shrink-0 items-center">
              <Image
                src="/images/landing/binus-logo.png"
                alt={LANDING.logoAlt}
                width={80}
                height={45}
                priority
              />
            </span>
            <span className="font-brand text-base font-semibold tracking-[0.25em]">BINUSVERSE</span>
          </a>
          <nav
            aria-label="Bagian halaman"
            className="hidden items-center gap-7 text-sm whitespace-nowrap text-slate-300 lg:flex"
          >
            {LANDING.nav.map((item) => (
              <a key={item.href} href={item.href} className="py-1.5 transition hover:text-white">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="hidden sm:block">
            <EnterCampus size="small" />
          </div>
        </div>
      </header>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 sm:px-10">
        {/* 1. Hero */}
        <div className="grid items-center gap-14 py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-20">
          <section className="flex flex-col justify-center gap-7">
            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-[0.15em] text-orange-200 uppercase ring-1 ring-white/15">
              <Icon name="spark" className="h-4 w-4" />
              {LANDING.eyebrow}
            </p>
            <h1 className="text-4xl leading-[1.1] font-extrabold text-balance sm:text-[3.6rem]">
              {LANDING.title}{" "}
              <span className="bg-gradient-to-r from-orange-300 to-orange-500 bg-clip-text text-transparent">
                {LANDING.titleAccent}
              </span>
            </h1>
            <p className="max-w-lg text-lg leading-8 text-slate-200">{LANDING.subtitle}</p>
            <div className="flex flex-wrap items-center gap-4">
              <EnterCampus />
              <a
                href="#cara"
                className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-base font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10"
              >
                {LANDING.ctaSecondary}
              </a>
            </div>
            <dl className="mt-2 grid max-w-md grid-cols-3 gap-4 border-t border-white/15 pt-6">
              {LANDING.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col gap-1">
                  <dt className="order-2 text-xs leading-5 text-slate-300">{stat.label}</dt>
                  <dd className="order-1 text-2xl font-extrabold text-white sm:text-3xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Preview kampus: foto gedung + cuplikan tampilan di dalam tur */}
          <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-[0_30px_80px_rgba(0,20,50,0.6)] ring-1 ring-white/15">
              <Image
                src="/images/landing/gedung-alam-sutera.jpg"
                alt={LANDING.heroImageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-[50%_35%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#00264d] via-transparent to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm text-slate-100">
                {LANDING.heroImageCaption}
              </figcaption>
            </div>
            <div
              aria-hidden
              className={`${glass} absolute top-6 -left-4 flex items-center gap-3 px-4 py-3 sm:-left-8`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white">
                <Icon name="pin" className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[11px] text-slate-300">{preview.zoneLabel}</span>
                <span className="text-sm font-semibold">{preview.zone}</span>
              </span>
            </div>
            <div
              aria-hidden
              className={`${glass} absolute top-28 -right-3 px-4 py-3 text-sm font-semibold sm:-right-6`}
            >
              <span className="mb-2 block">{preview.checkpoint}</span>
              <span className="block h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full w-1/5 rounded-full bg-orange-500" />
              </span>
            </div>
            <div
              aria-hidden
              className={`${glass} absolute bottom-16 -left-3 flex items-center gap-3 px-4 py-3 sm:-left-6`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <Icon name="wifi" className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[11px] text-slate-300">{preview.wifi}</span>
                <span className="text-sm font-semibold text-emerald-300">{preview.wifiStatus}</span>
              </span>
            </div>
          </figure>
        </div>

        {/* 2. Virtual Campus Tour */}
        <section id="tur" className={`${section} flex flex-col gap-10 border-t border-white/10`}>
          <SectionHeading eyebrow={tour.eyebrow} title={tour.title} body={tour.body} />
          <ol aria-label={LANDING.zonesLabel} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ZONES.map((zone, index) => (
              <li key={zone.id} className={`${interactiveCard} flex flex-col gap-4 !p-5`}>
                <span className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-300 transition group-hover:bg-orange-500 group-hover:text-white">
                    <Icon name={ZONE_ICONS[index] ?? "pin"} />
                  </span>
                  <span className="text-xs font-semibold text-slate-300">0{index + 1}</span>
                </span>
                <span className="leading-6 font-semibold">{zone.name}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. Learning Simulation */}
        <section
          id="simulasi"
          className={`${section} grid items-center gap-12 border-t border-white/10 lg:grid-cols-2 lg:gap-16`}
        >
          <div className="flex flex-col gap-8">
            <SectionHeading
              eyebrow={simulation.eyebrow}
              title={simulation.title}
              body={simulation.body}
            />
            <ol className="flex flex-col gap-4">
              {simulation.steps.map((step, index) => (
                <li key={step.title} className="flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold ring-1 ring-white/20">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{step.title}</span>
                    <span className="block text-sm text-slate-300">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-sm text-amber-200">{simulation.note}</p>
          </div>

          {/* Cuplikan layar simulasi absen */}
          <div aria-hidden className="mx-auto w-full max-w-sm">
            <div className="rounded-[2rem] bg-[#00264d] p-3 shadow-[0_30px_80px_rgba(0,20,50,0.6)] ring-1 ring-white/15">
              <div className="flex flex-col gap-3 rounded-[1.5rem] bg-gradient-to-b from-sky-900/60 to-[#00264d] p-5">
                <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
                  <Icon name="wifi" className="h-6 w-6 text-sky-300" />
                  <span className="flex-1 text-sm">
                    <span className="block font-semibold">{simulation.mock.network}</span>
                    <span className="block text-xs text-slate-300">Jaringan tersedia</span>
                  </span>
                  <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white">
                    {simulation.mock.connect}
                  </span>
                </div>
                <div className="rounded-2xl bg-white p-5 text-[#003a6b]">
                  <span className="block text-xs font-semibold text-slate-500">
                    Mata kuliah contoh
                  </span>
                  <span className="mt-1 block font-bold">{simulation.mock.course}</span>
                  <span className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2">
                    <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                      <Icon name="check" className="h-5 w-5" />
                      {simulation.mock.status}
                    </span>
                    <span className="text-xs text-emerald-700">08.00</span>
                  </span>
                </div>
                <span className="text-center text-[11px] text-slate-300">Demonstrasi</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Student Life */}
        <section
          id="student-life"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <SectionHeading eyebrow={studentLife.eyebrow} title={studentLife.title} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {studentLife.items.map((item) => (
              <article key={item.title} className={interactiveCard}>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-200 transition group-hover:bg-orange-500 group-hover:text-white">
                  <Icon name={item.icon} />
                </span>
                <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{item.body}</p>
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
          <MajorsExplorer />
          <a
            href={majors.sourceHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-fit py-1 text-sm font-semibold text-orange-300 hover:text-orange-200"
          >
            {majors.sourceLabel} ↗
          </a>
        </section>

        {/* 6. How It Works */}
        <section id="cara" className={`${section} flex flex-col gap-12 border-t border-white/10`}>
          <SectionHeading eyebrow={howItWorks.eyebrow} title={howItWorks.title} center />
          <ol className="relative grid gap-8 sm:grid-cols-3">
            <span
              aria-hidden
              className="absolute top-7 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-orange-500/0 via-orange-400/60 to-orange-500/0 sm:block"
            />
            {howItWorks.steps.map((step, index) => (
              <li
                key={step.title}
                className="relative flex flex-col items-center gap-3 text-center"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#003a6b] text-xl font-extrabold text-orange-300 ring-2 ring-orange-400">
                  {index + 1}
                </span>
                <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
                <p className="max-w-56 text-sm leading-6 text-slate-300">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 7. Call to Action */}
        <section className="relative my-10 overflow-hidden rounded-3xl p-8 ring-1 ring-orange-400/30 sm:p-14">
          <Image
            src="/images/landing/gedung-alam-sutera.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[50%_40%] opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#00264d] via-[#00264d]/90 to-[#003a6b]/60" />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-orange-300 uppercase">
                {finalCta.eyebrow}
              </p>
              <h2 className="text-3xl leading-tight font-extrabold text-balance sm:text-4xl">
                {finalCta.title}
              </h2>
              <p className="text-base leading-7 text-slate-200">{finalCta.body}</p>
            </div>
            <EnterCampus />
          </div>
        </section>
      </div>

      {/* Footer: identitas proyek */}
      <footer className="border-t border-white/10 bg-[#00213f]/70">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:px-10">
          <div className="flex flex-col gap-4">
            <span className="font-brand text-base font-semibold tracking-[0.25em]">BINUSVERSE</span>
            <p className="max-w-sm text-sm leading-6 text-slate-300">{footer.tagline}</p>
            <p className="max-w-md text-xs leading-6 text-slate-300">{LANDING.disclaimer}</p>
          </div>
          <nav aria-label={footer.linksTitle} className="flex flex-col gap-3 text-sm">
            <span className="text-xs font-semibold tracking-[0.2em] text-orange-300 uppercase">
              {footer.linksTitle}
            </span>
            {LANDING.nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="w-fit py-0.5 text-slate-300 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-slate-300 sm:px-10">
            © {footer.year} BINUSVERSE · {footer.madeBy}
          </p>
        </div>
      </footer>
    </main>
  );
}
