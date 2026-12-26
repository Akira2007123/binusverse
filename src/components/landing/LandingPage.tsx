import Image from "next/image";
import { AccountLinks, AccountNote } from "@/components/landing/AccountLinks";
import { AutoHideHeader } from "@/components/landing/AutoHideHeader";
import { BackToTop } from "@/components/landing/BackToTop";
import { CampusNotice } from "@/components/landing/CampusNotice";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { GuideButton } from "@/components/guide/GuideButton";
import { GuidePanel } from "@/components/guide/GuidePanel";
import { Icon } from "@/components/landing/Icon";
import { LandingTextProvider } from "@/components/landing/LandingText";
import { LanguageSwitch } from "@/components/landing/LanguageSwitch";
import { MajorsExplorer } from "@/components/landing/MajorsExplorer";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { MobileMenu } from "@/components/landing/MobileMenu";
import { PlaceGallery } from "@/components/landing/PlaceGallery";
import { Reveal } from "@/components/landing/Reveal";
import { ScrollSpyNav } from "@/components/landing/ScrollSpyNav";
import { SectionSidebar } from "@/components/landing/SectionSidebar";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { HERO_STATS, LANDING, type LandingText } from "@/content/landing";
import { HERO_STATS_EN, LANDING_EN, ZONES_EN } from "@/content/landing.en";
import { MAYA } from "@/content/phone";
import { ZONES } from "@/content/zones";
import type { Lang } from "@/lib/locale";
import { version } from "../../../package.json";

/** Lebar isi halaman: sama di semua bagian supaya tepi kiri-kanan segaris. */
const wrap = "mx-auto w-full max-w-6xl px-6 lp-sm:px-16 lp-xl:px-10";
// Header dua baris mulai lp-desk, jadi jarak berhenti saat lompat ke bagian lebih besar.
const section = "scroll-mt-24 py-16 lp-desk:scroll-mt-32 lp-desk:py-24";
/** Kartu dan panel: satu gaya permukaan untuk seluruh landing (token di globals.css). */
const card = "lp-surface rounded-xl bg-[var(--lp-card)] ring-1 ring-white/10";

/** Isi halaman per bahasa. Hanya yang dipilih yang dikirim ke browser. */
const CONTENT = {
  id: { text: LANDING as LandingText, stats: HERO_STATS, zones: ZONES },
  en: { text: LANDING_EN, stats: HERO_STATS_EN, zones: ZONES_EN },
};

function clientText(text: LandingText) {
  const { nav, home, languages, cta, ctaNotice, ctaNoticeClose } = text;
  const { majors, theme, footer, unsupported } = text;
  return {
    ...{ nav, home, languages, cta, ctaNotice, ctaNoticeClose },
    ...{ majors, theme, footer, unsupported },
  };
}

/** Nomor bagian ("01") sesuai urutan navbar. */
const numberOf = (href: string) =>
  String(LANDING.nav.findIndex((item) => item.href === href) + 1).padStart(2, "0");

/** Tombol keyboard kecil, sama seperti panel Kontrol di /explore. */
function Keycap({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-white/10 px-1.5 font-label text-[0.8125rem] font-medium text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)] ring-1 ring-white/20">
      {children}
    </kbd>
  );
}

/** Landing page (F-01): `/` berbahasa Indonesia, `/en` berbahasa Inggris. */
export function LandingPage({ lang }: { lang: Lang }) {
  const { text, stats, zones } = CONTENT[lang];
  const { tour, simulation, studentLife, majors, howItWorks, finalCta, footer, heroPhoto } = text;
  const m = simulation.mock;

  return (
    <LandingTextProvider lang={lang} text={clientText(text)}>
      <main
        lang={lang}
        className={`landing ${LANDING_FONTS} relative flex min-h-full flex-1 flex-col overflow-x-clip bg-[var(--lp-bg)] text-slate-100`}
      >
        <a
          href="#beranda"
          className="sr-only rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-[#00203f] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          {text.skipLink}
        </a>
        {/* Header menempel di atas saat scroll */}
        <AutoHideHeader>
          <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3 lp-sm:gap-6 lp-sm:px-16 lp-xl:px-10">
            <a
              href="#"
              className="flex min-w-0 items-center gap-3 max-[389px]:gap-2 lp-sm:gap-4"
              aria-label={text.toTop}
            >
              <span className="flex h-11 shrink-0 items-center">
                {/* Logo versi putih untuk tema gelap, logo asli untuk tema terang */}
                <Image
                  src="/images/landing/binus-logo-gelap.png"
                  alt={text.logoAlt}
                  width={80}
                  height={45}
                  className="h-auto w-[4.25rem] max-[389px]:w-[3.5rem] lp-sm:w-[5rem] [html.light_&]:hidden"
                  priority
                />
                <Image
                  src="/images/landing/binus-logo.png"
                  alt={text.logoAlt}
                  width={80}
                  height={45}
                  className="hidden h-auto w-[4.25rem] max-[389px]:w-[3.5rem] lp-sm:w-[5rem] [html.light_&]:block"
                  priority
                />
              </span>
              {/* HP sempit (< 390 px): logo dan jarak huruf sedikit dirapatkan supaya
                tombol Ariya, tema, dan menu muat tanpa menimpa nama. */}
              <span className="font-brand text-sm font-semibold tracking-[0.18em] max-[389px]:tracking-[0.1em] lp-sm:text-base lp-sm:tracking-[0.25em]">
                BINUSVERSE
              </span>
            </a>
            <div className="flex shrink-0 items-center gap-2 lp-sm:gap-3">
              <AccountLinks place="header" />
              <div className="hidden lp-md:block">
                <EnterCampus size="small" />
              </div>
              <LanguageSwitch place="header" className="hidden lp-desk:min-[64rem]:flex" />
              <GuideButton variant="header" />
              <ThemeToggle />
              <MobileMenu />
            </div>
          </div>
          {/* Baris kedua: nama bagian halaman, sama dengan judul tiap bagian */}
          <ScrollSpyNav />
        </AutoHideHeader>

        {/* 1. Hero: foto gedung jadi latar. Laptop: foto memenuhi sisi kanan dan melebur
          ke biru di belakang teks. HP: teks dulu, lalu foto utuh 4:3 selebar layar.
          Selalu gelap (keep-dark) di kedua tema supaya teks di atas foto terbaca. */}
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
                <p className="font-label text-[0.8125rem] font-medium tracking-[0.12em] text-orange-300 uppercase">
                  {text.eyebrow}
                </p>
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
                priority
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

        {/* 2. Virtual Campus Tour: 5 zona dengan foto kampus asli. Biru malam dengan aksen
          biru-ungu tipis (lp-campus), selalu gelap di kedua tema. */}
        <section id="tur" className={`${section} lp-campus keep-dark`}>
          <div className={`${wrap} flex flex-col gap-10`}>
            <Reveal className="flex flex-col gap-6 lp-desk:flex-row lp-desk:items-end lp-desk:justify-between">
              <SectionHeading
                index={numberOf("#tur")}
                eyebrow={tour.eyebrow}
                title={tour.title}
                body={tour.body}
              />
              <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-white/5 px-3.5 py-1.5 font-label text-sm font-medium text-slate-200 ring-1 ring-white/10">
                <Icon name="clock" className="h-4 w-4 text-[var(--lp-electric)]" />
                {tour.totalLabel}
              </span>
            </Reveal>
            {/* HP: geser ke samping. Tablet: grid 6 kolom (3 + 2 kartu). Laptop lebar: 5 kolom. */}
            {/* HP: daftar ini bisa digeser, jadi bisa difokus dan digulir dengan tombol panah. */}
            <ol
              aria-label={text.zonesLabel}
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

        {/* 3. Learning Simulation: pita lebih gelap, langkah bernomor + mockup HP */}
        <section id="simulasi" className={`${section} bg-[var(--lp-band)]`}>
          <div
            className={`${wrap} grid items-center gap-12 lp-desk:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lp-desk:gap-16`}
          >
            <Reveal className="flex flex-col gap-8">
              <SectionHeading
                index={numberOf("#simulasi")}
                eyebrow={simulation.eyebrow}
                title={simulation.title}
                body={simulation.body}
              />
              <ol className="flex flex-col">
                {simulation.steps.map((step, index) => (
                  <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {index < simulation.steps.length - 1 && (
                      <span
                        aria-hidden
                        className="absolute top-8 bottom-0 left-[0.9375rem] w-px bg-white/20"
                      />
                    )}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500 font-heading text-sm font-semibold text-[#00203f]">
                      <span className="sr-only">{simulation.stepLabel} </span>
                      {index + 1}
                    </span>
                    <span className="flex flex-col gap-1 pt-1">
                      <span className="font-heading font-semibold">{step.title}</span>
                      <span className="text-sm leading-6 text-slate-300">{step.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {/* Batasan simulasi: teks lengkap per poin, bukan hanya warna. */}
              <div className="flex flex-col gap-3 border-l-2 border-amber-300/70 pl-4">
                <p className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <Icon name="info" className="h-4 w-4 shrink-0" />
                  {simulation.limits.title}
                </p>
                <ul className="flex flex-col gap-2 text-sm leading-6 text-slate-200">
                  {simulation.limits.items.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        aria-hidden
                        className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-amber-300"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            {/* Mockup layar kelas di HP: semua data contoh, tanpa foto atau logo asli.
              Label (MAYA) diambil dari aplikasi BinusMaya simulasi di /explore,
              jadi selalu sama dengan yang dilihat pemain. */}
            <Reveal className="mx-auto w-full max-w-[19rem]">
              <div
                aria-hidden
                className="keep-dark relative rounded-[2.75rem] bg-slate-950 p-3 shadow-[0_24px_48px_-16px_rgba(0,10,30,0.55)] ring-1 ring-white/20"
              >
                <span className="absolute top-5 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
                <span className="absolute -top-3 -right-3 z-20 rounded-md bg-orange-500 px-2.5 py-1 font-label text-xs font-medium tracking-[0.1em] text-[#00203f]">
                  {simulation.mockBadge}
                </span>
                <div className="flex flex-col overflow-hidden rounded-[2.2rem] bg-white">
                  {/* Bagian atas biru */}
                  <div className="bg-gradient-to-b from-sky-500 to-indigo-500 px-4 pt-11 pb-4 text-white">
                    <div className="flex items-center justify-between text-[0.625rem] font-semibold text-white/90">
                      <span>{m.clock}</span>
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
          </div>
        </section>

        {/* 4. Student Life: galeri foto asli, pilih tempat lewat tab */}
        <section id="student-life" className={section}>
          <div className={`${wrap} flex flex-col gap-10`}>
            <Reveal>
              <SectionHeading
                index={numberOf("#student-life")}
                eyebrow={studentLife.eyebrow}
                title={studentLife.title}
                body={studentLife.body}
              />
            </Reveal>
            <Reveal>
              <PlaceGallery
                places={studentLife.items}
                labels={{
                  places: studentLife.placesLabel,
                  photos: studentLife.photosLabel,
                  unavailable: studentLife.photoUnavailable,
                }}
              />
            </Reveal>
          </div>
        </section>

        {/* 5. Explore Majors: pencarian di kiri (menempel), daftar fakultas di kanan */}
        <section id="jurusan" className={`${section} bg-[var(--lp-band)]`}>
          <div className={wrap}>
            <MajorsExplorer
              intro={
                <SectionHeading
                  index={numberOf("#jurusan")}
                  eyebrow={majors.eyebrow}
                  title={majors.title}
                  body={majors.body}
                />
              }
              aside={
                <a
                  href={majors.sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 py-1 text-sm font-semibold text-orange-300 hover:text-orange-200"
                >
                  {majors.sourceLabel}
                  <Icon name="external" className="h-4 w-4 shrink-0" />
                </a>
              }
            />
          </div>
        </section>

        {/* 6. How It Works: satu panel tiga kolom, tombol keyboard asli */}
        <section id="cara" className={section}>
          <div className={`${wrap} flex flex-col gap-10`}>
            <Reveal>
              <SectionHeading
                index={numberOf("#cara")}
                eyebrow={howItWorks.eyebrow}
                title={howItWorks.title}
              />
            </Reveal>
            <Reveal>
              <ol
                className={`${card} grid divide-y divide-white/10 lp-desk:grid-cols-3 lp-desk:divide-x lp-desk:divide-y-0`}
              >
                {howItWorks.steps.map((step, index) => (
                  <li key={step.title} className="flex flex-col gap-3 p-6 lp-desk:p-8">
                    <span className="flex items-center gap-3 font-label text-sm font-medium text-orange-300">
                      <span className="sr-only">{howItWorks.stepLabel} </span>
                      {String(index + 1).padStart(2, "0")}
                      <Icon name={step.icon} className="h-5 w-5" />
                    </span>
                    <h3 className="font-heading text-[1.1875rem] leading-7 font-semibold">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-6 text-slate-300">{step.body}</p>
                    <div className="mt-auto flex flex-col gap-2 pt-3">
                      {"keys" in step && (
                        <>
                          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 pointer-coarse:hidden">
                            {step.keys.map((group) => (
                              <span key={group.label} className="flex items-center gap-1.5">
                                {group.keys.map((k) => (
                                  <Keycap key={k}>{k}</Keycap>
                                ))}
                                <span className="ml-1 text-xs text-slate-300">{group.label}</span>
                              </span>
                            ))}
                          </p>
                          <p className="hidden text-xs text-slate-300 pointer-coarse:block">
                            {step.touch}
                          </p>
                        </>
                      )}
                      {"hint" in step && (
                        <p className="font-label text-[0.8125rem] font-medium text-slate-300">
                          {step.hint}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* 7. Ajakan terakhir: foto gedung melebur ke biru gelap (cta-scrim), searah dengan hero */}
        <section className="keep-dark relative overflow-hidden bg-[#00203f]">
          <Image
            src={text.ctaPhoto}
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[70%_30%]"
          />
          <div className="cta-scrim absolute inset-0" />
          <div
            className={`${wrap} relative flex flex-col items-start gap-8 py-16 lp-desk:flex-row lp-desk:items-end lp-desk:justify-between lp-desk:py-24`}
          >
            <div className="flex max-w-xl flex-col gap-4">
              <p className="font-label text-[0.8125rem] font-medium tracking-[0.12em] text-orange-300 uppercase">
                {finalCta.eyebrow}
              </p>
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

        <SectionSidebar />
        <BackToTop />
        <CampusNotice />
        <GuidePanel />

        {/* Footer: identitas proyek */}
        <footer className="relative border-t border-white/10 bg-[var(--lp-deep)]">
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
              <p className="max-w-md text-xs leading-6 text-slate-300">{text.disclaimer}</p>
            </div>
            <nav aria-label={footer.linksTitle} className="flex flex-col gap-3 text-sm">
              <span className="font-label text-[0.8125rem] font-medium tracking-[0.12em] text-orange-300 uppercase">
                {footer.linksTitle}
              </span>
              {text.nav.map((item) => (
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
              <p>
                {footer.versionLabel} {version}, {footer.status}
              </p>
              <a
                href="#beranda"
                className="inline-flex items-center gap-1.5 font-semibold hover:text-white"
              >
                <Icon name="up" className="h-3.5 w-3.5" />
                {footer.backToTop}
              </a>
            </div>
          </div>
        </footer>
      </main>
    </LandingTextProvider>
  );
}
