import Image from "next/image";
import { AutoHideHeader } from "@/components/landing/AutoHideHeader";
import { BackToTop } from "@/components/landing/BackToTop";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { Icon, type IconName } from "@/components/landing/Icon";
import { LivelyBackground } from "@/components/landing/LivelyBackground";
import { MajorsExplorer } from "@/components/landing/MajorsExplorer";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { MobileMenu } from "@/components/landing/MobileMenu";
import { Reveal } from "@/components/landing/Reveal";
import { ScrollSpyNav } from "@/components/landing/ScrollSpyNav";
import { SectionSidebar } from "@/components/landing/SectionSidebar";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { ZoneGallery } from "@/components/landing/ZoneGallery";
import { LANDING } from "@/content/landing";
import { MAYA } from "@/content/phone";
import { ZONES } from "@/content/zones";

// Tanpa backdrop-blur: latar di belakang kartu sudah lembut, sedangkan blur di
// atas latar yang bergerak dihitung ulang setiap frame (berat di laptop).
const card =
  "rounded-2xl bg-slate-900/60 p-6 ring-1 ring-white/10 transition duration-300 lp-desk:p-7";
/** Card yang bereaksi saat disorot (hover/fokus). */
const interactiveCard = `${card} group hover:bg-slate-900/80 hover:ring-orange-400/50 motion-safe:hover:-translate-y-1`;
// Header dua baris mulai lp-desk, jadi jarak berhenti saat lompat ke bagian lebih besar.
const section = "scroll-mt-24 py-16 lp-desk:scroll-mt-32 lp-desk:py-24";
const glass = "rounded-2xl bg-[#00264d]/80 ring-1 ring-white/15 shadow-xl";
/** Ikon fitur/lokasi: lingkaran biru BINUS dengan cincin oranye (dipakai di beberapa bagian). */
const featureIcon =
  "flex shrink-0 items-center justify-center rounded-full bg-[#003a6b] text-orange-300 ring-2 ring-orange-400";

const ZONE_ICONS: IconName[] = ["door", "walk", "book", "tree", "class"];

export default function Home() {
  const { tour, simulation, studentLife, majors, howItWorks, finalCta, footer, preview } = LANDING;
  const m = simulation.mock;

  return (
    <main className="landing relative flex min-h-full flex-1 flex-col overflow-x-clip bg-[#00336a] text-slate-100">
      <a
        href="#beranda"
        className="sr-only rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        {LANDING.skipLink}
      </a>
      <LivelyBackground />
      {/* Header menempel di atas saat scroll */}
      <AutoHideHeader>
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3 lp-sm:px-16 lp-xl:px-10">
          <a href="#" className="flex items-center gap-4" aria-label="BINUSVERSE, ke atas halaman">
            <span className="flex h-11 shrink-0 items-center">
              {/* Logo versi putih untuk tema gelap, logo asli untuk tema terang */}
              <Image
                src="/images/landing/binus-logo-gelap.png"
                alt={LANDING.logoAlt}
                width={80}
                height={45}
                className="h-auto w-[5rem] [html.light_&]:hidden"
                priority
              />
              <Image
                src="/images/landing/binus-logo.png"
                alt={LANDING.logoAlt}
                width={80}
                height={45}
                className="hidden h-auto w-[5rem] [html.light_&]:block"
                priority
              />
            </span>
            <span className="font-brand text-base font-semibold tracking-[0.25em]">BINUSVERSE</span>
          </a>
          <div className="flex items-center gap-3">
            <div className="hidden lp-sm:block">
              <EnterCampus size="small" />
            </div>
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
        {/* Baris kedua: nama bagian halaman, sama dengan judul tiap bagian */}
        <ScrollSpyNav />
      </AutoHideHeader>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 lp-sm:px-16 lp-xl:px-10">
        {/* 1. Hero */}
        <div
          id="beranda"
          className="scroll-mt-24 lp-desk:scroll-mt-32 grid items-center gap-14 pt-10 pb-16 lp-sm:pt-14 lp-desk:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lp-desk:gap-16 lp-desk:pt-16 lp-desk:pb-20"
        >
          <section className="flex flex-col justify-center gap-6 lp-sm:gap-7">
            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-[0.15em] text-orange-200 uppercase ring-1 ring-white/15">
              <Icon name="spark" className="h-4 w-4" />
              {LANDING.eyebrow}
            </p>
            <h1 className="text-[2.6rem] leading-[1.05] font-extrabold tracking-tight text-balance lp-sm:text-6xl lp-desk:text-5xl lp-xl:text-[4.1rem]">
              {LANDING.title}{" "}
              <span className="bg-gradient-to-r from-orange-300 to-orange-500 bg-clip-text text-transparent">
                {LANDING.titleAccent}
              </span>
            </h1>
            <p className="max-w-xl text-base leading-7 text-slate-100 lp-sm:text-lg lp-sm:leading-8">
              {LANDING.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 lp-sm:gap-4">
              <EnterCampus />
              <a
                href="#cara"
                className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-base font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10"
              >
                {LANDING.ctaSecondary}
              </a>
            </div>
            <dl className="mt-1 grid max-w-md grid-cols-3 gap-4 border-t border-white/15 pt-6">
              {LANDING.stats.map((stat) => (
                <div key={stat.label} className="flex flex-col gap-1">
                  <dt className="order-2 text-xs leading-5 text-slate-300">{stat.label}</dt>
                  <dd className="order-1 text-2xl font-extrabold text-white lp-sm:text-3xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Preview kampus: foto gedung + cuplikan tampilan di dalam tur */}
          <figure className="keep-dark relative mx-auto w-full max-w-sm lp-sm:max-w-md lp-desk:mr-0 lp-desk:max-w-[27rem]">
            <div
              aria-hidden
              className="absolute -inset-3 -z-0 rounded-[2.5rem] bg-gradient-to-br from-orange-500/20 via-sky-400/10 to-transparent blur-2xl"
            />
            {/* Latar gradasi = cadangan bila foto gagal dimuat */}
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-gradient-to-b from-[#0a6fc2] to-[#00264d] shadow-[0_18px_40px_rgba(0,20,50,0.28)] ring-1 ring-white/15">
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
              className={`${glass} absolute top-6 -left-4 flex items-center gap-3 px-4 py-3 lp-sm:-left-8`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white">
                <Icon name="pin" className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[0.6875rem] text-slate-300">{preview.zoneLabel}</span>
                <span className="text-sm font-semibold">{preview.zone}</span>
              </span>
            </div>
            <div
              aria-hidden
              className={`${glass} absolute top-28 -right-3 flex items-center gap-3 px-4 py-3 lp-sm:-right-6`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-400/20 text-sky-200">
                <Icon name="compass" className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[0.6875rem] text-slate-300">{preview.teleport}</span>
                <span className="text-sm font-semibold">{preview.teleportStatus}</span>
              </span>
            </div>
            <div
              aria-hidden
              className={`${glass} absolute bottom-16 -left-3 flex items-center gap-3 px-4 py-3 lp-sm:-left-6`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <Icon name="wifi" className="h-5 w-5" />
              </span>
              <span className="flex flex-col">
                <span className="text-[0.6875rem] text-slate-300">{preview.wifi}</span>
                <span className="text-sm font-semibold text-emerald-300">{preview.wifiStatus}</span>
              </span>
            </div>
          </figure>
        </div>

        {/* 2. Virtual Campus Tour: 5 zona, urutan yang disarankan */}
        <section id="tur" className={`${section} flex flex-col gap-10 border-t border-white/10`}>
          <Reveal className="flex flex-col gap-6 lp-sm:flex-row lp-sm:items-end lp-sm:justify-between">
            <SectionHeading eyebrow={tour.eyebrow} title={tour.title} body={tour.body} />
            <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/15">
              <Icon name="clock" className="h-4 w-4 text-orange-300" />
              {tour.totalLabel}
            </span>
          </Reveal>
          {/* Tablet: 3 + 2 kartu memenuhi baris (grid 6 kolom), tanpa slot kosong.
              Panah antarkartu sama dengan How It Works: ke bawah saat bertumpuk,
              ke kanan saat 5 kolom. Menit ada di bawah kartu supaya baris atas rapi. */}
          <ol
            aria-label={LANDING.zonesLabel}
            className="grid gap-4 lp-sm:grid-cols-2 lp-md:grid-cols-6 lp-xl:grid-cols-5"
          >
            {ZONES.map((zone, index) => {
              const stop = tour.stops[zone.id];
              const last = index === ZONES.length - 1;
              return (
                <li
                  key={zone.id}
                  className={`relative ${index < 3 ? "lp-md:col-span-2" : "lp-md:col-span-3"} ${
                    last ? "lp-sm:col-span-2" : ""
                  } lp-xl:col-span-1`}
                >
                  <Reveal delay={index * 90} className="h-full">
                    <div className={`${interactiveCard} flex h-full flex-col gap-3 !p-5`}>
                      <span
                        className={`${featureIcon} h-12 w-12 transition group-hover:bg-orange-500 group-hover:text-white`}
                      >
                        <Icon name={ZONE_ICONS[index] ?? "pin"} />
                      </span>
                      <span className="mt-2 text-xs font-semibold tracking-[0.15em] text-orange-300 uppercase">
                        {tour.stopLabel} {index + 1}
                      </span>
                      <h3 className="leading-6 font-bold">{zone.name}</h3>
                      <p className="text-sm leading-6 text-slate-300">{stop.body}</p>
                      <span className="mt-auto flex items-center gap-1.5 pt-1 text-xs font-semibold text-slate-200">
                        <Icon name="clock" className="h-3.5 w-3.5 text-orange-300" />±{stop.minutes}{" "}
                        menit
                      </span>
                    </div>
                  </Reveal>
                  {!last && (
                    <span
                      aria-hidden
                      className="absolute -bottom-[1.375rem] left-1/2 z-10 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[#00336a] text-orange-300 ring-1 ring-orange-400/50 lp-sm:hidden lp-xl:top-[2.75rem] lp-xl:-right-[1.375rem] lp-xl:bottom-auto lp-xl:left-auto lp-xl:flex lp-xl:translate-x-0 lp-xl:-translate-y-1/2"
                    >
                      <Icon name="down" className="h-3.5 w-3.5 lp-xl:hidden" />
                      <Icon name="right" className="hidden h-3.5 w-3.5 lp-xl:block" />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="flex gap-2.5 rounded-xl bg-amber-400/10 p-4 text-sm leading-6 text-amber-200 ring-1 ring-amber-300/30">
            <Icon name="info" className="mt-0.5 h-5 w-5 shrink-0" />
            {tour.devNote}
          </p>
        </section>

        {/* 3. Learning Simulation */}
        <section
          id="simulasi"
          className={`${section} grid items-center gap-12 border-t border-white/10 lp-desk:grid-cols-2 lp-desk:gap-16`}
        >
          <Reveal className="flex flex-col gap-8">
            <SectionHeading
              eyebrow={simulation.eyebrow}
              title={simulation.title}
              body={simulation.body}
            />
            {/* Tiap langkah punya ikon sendiri, dihubungkan garis vertikal */}
            <ol className="flex flex-col">
              {simulation.steps.map((step, index) => (
                <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < simulation.steps.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute top-11 bottom-1 left-[1.375rem] w-0.5 -translate-x-1/2 rounded-full bg-orange-400/40"
                    />
                  )}
                  <span className={`${featureIcon} h-11 w-11`}>
                    <Icon name={step.icon} className="h-5 w-5" />
                  </span>
                  <span className="flex flex-col gap-1 pt-0.5">
                    <span className="text-xs font-semibold tracking-[0.15em] text-orange-300 uppercase">
                      {simulation.stepLabel} {index + 1}
                    </span>
                    <span className="font-bold">{step.title}</span>
                    <span className="text-sm leading-6 text-slate-300">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="flex gap-2.5 rounded-xl bg-amber-400/10 p-4 text-sm leading-6 text-amber-200 ring-1 ring-amber-300/30">
              <Icon name="info" className="mt-0.5 h-5 w-5 shrink-0" />
              {simulation.note}
            </p>
          </Reveal>

          {/* Mockup layar kelas di HP: semua data contoh, tanpa foto atau logo asli.
              Label (MAYA) diambil dari aplikasi BinusMaya simulasi di /explore,
              jadi selalu sama dengan yang dilihat pemain. */}
          <Reveal className="mx-auto w-full max-w-[19rem]">
            <div
              aria-hidden
              className="keep-dark relative rounded-[2.75rem] bg-slate-950 p-3 shadow-[0_20px_45px_rgba(0,10,30,0.3)] ring-1 ring-white/20 motion-safe:transition motion-safe:duration-500 motion-safe:hover:-rotate-1"
            >
              <span className="absolute top-5 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
              <span className="absolute -top-3 -right-3 z-20 rounded-full bg-orange-600 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.15em] text-white shadow-lg ring-2 ring-white/80">
                {simulation.mockBadge}
              </span>
              <div className="flex flex-col overflow-hidden rounded-[2.2rem] bg-white">
                {/* Bagian atas biru */}
                <div className="bg-gradient-to-b from-sky-500 to-indigo-500 px-4 pt-11 pb-4 text-white">
                  <div className="flex items-center justify-between text-[0.625rem] font-semibold text-white/90">
                    <span>07.25</span>
                    <Icon name="wifi" className="h-3 w-3" />
                  </div>
                  <p className="mt-3 text-sm">‹ {MAYA.classroom}</p>
                  <p className="mt-3 text-[0.6875rem] font-bold">{m.classCode}</p>
                  <p className="text-lg leading-tight">{m.course}</p>
                  <p className="mt-3 border-t border-white/30 pt-2 text-[0.6875rem] font-bold">
                    {MAYA.facilitators}
                  </p>
                  <div className="mt-2 flex gap-1.5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className="flex h-7 w-7 items-end justify-center overflow-hidden rounded-full bg-slate-300"
                      >
                        <span className="h-3.5 w-5 rounded-t-full bg-slate-100" />
                      </span>
                    ))}
                  </div>
                </div>
                {/* Menu oranye */}
                <div className="-mt-1 bg-indigo-500 px-3 pb-3">
                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-white px-1 py-2 shadow">
                    {Object.values(MAYA.classActions).map((label, i) => (
                      <span key={label} className="flex flex-col items-center gap-1">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-white">
                          <Icon
                            name={(["class", "clock", "book", "spark"] as const)[i] ?? "spark"}
                            className="h-4 w-4"
                          />
                        </span>
                        <span className="text-[0.5625rem] text-slate-700">{label}</span>
                      </span>
                    ))}
                  </div>
                </div>
                {/* Sesi */}
                <div className="flex flex-col gap-2.5 px-3 pt-3 pb-5">
                  <p className="text-sm text-slate-800">{MAYA.session}</p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`flex h-9 flex-1 items-center justify-center rounded-md text-base ${
                          n === 1 ? "bg-orange-500 text-white" : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                  <div className="rounded-lg bg-gradient-to-b from-orange-400 to-orange-600 p-3 text-white">
                    <p className="text-sm leading-snug">{m.sessionTitle}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[0.5625rem] leading-tight">
                      <span>
                        <span className="block font-bold">{MAYA.start}</span>
                        {m.start}
                      </span>
                      <span>
                        <span className="block font-bold">{MAYA.end}</span>
                        {m.end}
                      </span>
                      <span className="col-span-2">
                        <span className="block font-bold">{MAYA.deliveryMode}</span>
                        {m.mode}
                      </span>
                    </div>
                    <p className="mt-2 border-t border-white/40 pt-2 text-[0.625rem]">
                      {MAYA.thingsToDo}
                    </p>
                    <div className="mt-2 flex items-center gap-2.5 border-t border-white/40 pt-2">
                      <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-white text-slate-500">
                        <Icon name="wifi" className="h-4 w-4" />
                        <span className="absolute -top-1 -left-1 flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-emerald-500 text-white">
                          <Icon name="check" className="h-2.5 w-2.5" />
                        </span>
                      </span>
                      <span className="text-[0.6875rem] leading-tight">
                        <span className="block font-semibold">{MAYA.wifiAttendance}</span>
                        {m.wifiStatus}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5 border-t border-white/40 pt-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-slate-500">
                        <Icon name="book" className="h-4 w-4" />
                      </span>
                      <span className="text-[0.6875rem] leading-tight">
                        <span className="block font-semibold">{m.task}</span>
                        {m.taskDue}
                      </span>
                    </div>
                  </div>
                  <span className="text-center text-[0.625rem] text-slate-500">{m.footnote}</span>
                </div>
              </div>
            </div>
            <p className="mt-5 text-center text-sm leading-6 text-slate-300">
              {simulation.mockCaption}
            </p>
          </Reveal>
        </section>

        {/* 4. Student Life */}
        <section
          id="student-life"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <Reveal>
            <SectionHeading
              eyebrow={studentLife.eyebrow}
              title={studentLife.title}
              body={studentLife.body}
            />
          </Reveal>
          <div className="grid gap-5 lp-sm:grid-cols-2 lp-xl:grid-cols-4 lp-xl:gap-6">
            {studentLife.items.map((item, index) => (
              <Reveal key={item.title} delay={index * 90} className="h-full">
                <article className={`${interactiveCard} flex h-full flex-col overflow-hidden !p-0`}>
                  {/* Galeri foto asli fasilitas, ikon zona di pojok */}
                  <ZoneGallery
                    photos={item.photos}
                    label={item.title}
                    tone={item.tone}
                    unavailable={studentLife.photoUnavailable}
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    badge={
                      <span
                        aria-hidden
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003a6b]/85 text-orange-300 ring-1 ring-white/25 backdrop-blur"
                      >
                        <Icon name={item.icon} className="h-5 w-5" />
                      </span>
                    }
                  />
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className="text-sm leading-6 text-slate-300">{item.body}</p>
                    <ul className="mt-auto flex flex-wrap gap-2 pt-2">
                      {item.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-full bg-white/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-slate-100"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 5. Explore Majors */}
        <section
          id="jurusan"
          className={`${section} flex flex-col gap-10 border-t border-white/10`}
        >
          <Reveal>
            <SectionHeading eyebrow={majors.eyebrow} title={majors.title} body={majors.body} />
          </Reveal>
          <Reveal>
            <MajorsExplorer />
          </Reveal>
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
          <Reveal>
            <SectionHeading eyebrow={howItWorks.eyebrow} title={howItWorks.title} center />
          </Reveal>
          <ol className="grid gap-5 lp-desk:grid-cols-3 lp-desk:gap-6">
            {howItWorks.steps.map((step, index) => (
              <li key={step.title} className="relative">
                <Reveal delay={index * 80} className="h-full">
                  <div className={`${interactiveCard} flex h-full flex-col gap-4`}>
                    <span className="flex items-center justify-between">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-[0_10px_30px_rgba(249,115,22,0.35)] transition motion-safe:group-hover:scale-105">
                        <Icon name={step.icon} className="h-7 w-7" />
                      </span>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold whitespace-nowrap text-orange-200 ring-1 ring-orange-300/40">
                        {howItWorks.stepLabel} {index + 1}
                      </span>
                    </span>
                    <h3 className="text-xl font-bold">{step.title}</h3>
                    <p className="text-sm leading-6 text-slate-300">{step.body}</p>
                    <span className="mt-auto w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100">
                      {"hintTouch" in step ? (
                        <>
                          <span className="pointer-coarse:hidden">{step.hint}</span>
                          <span className="hidden pointer-coarse:inline">{step.hintTouch}</span>
                        </>
                      ) : (
                        step.hint
                      )}
                    </span>
                  </div>
                </Reveal>
                {index < howItWorks.steps.length - 1 && (
                  // Panah antarlangkah, tepat di tengah celah antarkartu: ke bawah
                  // saat kartu bertumpuk (celah 1.25rem), ke kanan saat 3 kolom (celah 1.5rem).
                  <span
                    aria-hidden
                    className="absolute -bottom-[1.625rem] left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-[#00336a] text-orange-300 ring-1 ring-orange-400/50 lp-desk:top-1/2 lp-desk:-right-7 lp-desk:bottom-auto lp-desk:left-auto lp-desk:translate-x-0 lp-desk:-translate-y-1/2"
                  >
                    <Icon name="down" className="h-4 w-4 lp-desk:hidden" />
                    <Icon name="right" className="hidden h-4 w-4 lp-desk:block" />
                  </span>
                )}
              </li>
            ))}
          </ol>
          <Reveal className="flex justify-center">
            <EnterCampus />
          </Reveal>
        </section>

        {/* 7. Call to Action */}
        <section className="keep-dark relative my-10 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a6fc2] via-[#0057a8] to-[#1b2f7a] p-8 shadow-[0_20px_50px_rgba(0,20,60,0.3)] ring-1 ring-white/20 lp-sm:p-14">
          <Image
            src="/images/landing/gedung-alam-sutera.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[50%_40%] opacity-20 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#00336a]/90 via-[#00336a]/50 to-transparent" />
          <div
            aria-hidden
            className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-orange-500/40 blur-3xl"
          />
          <div className="relative flex flex-col items-start gap-6 lp-desk:flex-row lp-desk:items-center lp-desk:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-orange-300 uppercase">
                {finalCta.eyebrow}
              </p>
              <h2 className="text-3xl leading-tight font-extrabold text-balance lp-sm:text-4xl">
                {finalCta.title}
              </h2>
              <p className="text-base leading-7 text-slate-200">{finalCta.body}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {finalCta.perks.map((perk) => (
                  <li
                    key={perk}
                    className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/15"
                  >
                    <Icon name="check" className="h-3.5 w-3.5 text-emerald-300" />
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
            <EnterCampus size="xl" />
          </div>
        </section>
      </div>

      <SectionSidebar />
      <BackToTop />

      {/* Footer: identitas proyek */}
      <footer className="relative z-10 border-t border-white/10 bg-[#00213f]/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lp-sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lp-sm:px-16 lp-xl:px-10">
          <div className="flex flex-col gap-4">
            <span className="flex items-center gap-4">
              <Image
                src="/images/landing/binus-logo-gelap.png"
                alt=""
                width={72}
                height={41}
                className="h-auto w-[4.5rem] [html.light_&]:hidden"
              />
              <Image
                src="/images/landing/binus-logo.png"
                alt=""
                width={72}
                height={41}
                className="hidden h-auto w-[4.5rem] [html.light_&]:block"
              />
              <span className="font-brand text-base font-semibold tracking-[0.25em]">
                BINUSVERSE
              </span>
            </span>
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
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-slate-300 lp-sm:px-16 lp-xl:px-10">
            <p>
              © {footer.year} BINUSVERSE · {footer.madeBy}
            </p>
            <a href="#beranda" className="font-semibold hover:text-white">
              ↑ {footer.backToTop}
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
