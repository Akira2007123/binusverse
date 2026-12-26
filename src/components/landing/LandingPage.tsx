import { BackToTop } from "@/components/landing/BackToTop";
import { CampusNotice } from "@/components/landing/CampusNotice";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { GuidePanel } from "@/components/guide/GuidePanel";
import { LandingTextProvider } from "@/components/landing/LandingText";
import { SectionSidebar } from "@/components/landing/SectionSidebar";
import { CampusTour } from "@/components/landing/sections/CampusTour";
import { FinalCta } from "@/components/landing/sections/FinalCta";
import { Footer } from "@/components/landing/sections/Footer";
import { Header } from "@/components/landing/sections/Header";
import { Hero } from "@/components/landing/sections/Hero";
import { HowItWorks } from "@/components/landing/sections/HowItWorks";
import { Majors } from "@/components/landing/sections/Majors";
import { Simulation } from "@/components/landing/sections/Simulation";
import { StudentLife } from "@/components/landing/sections/StudentLife";
import { HERO_STATS, LANDING, type LandingText } from "@/content/landing";
import { HERO_STATS_EN, LANDING_EN, ZONES_EN } from "@/content/landing.en";
import { ZONES } from "@/content/zones";
import type { Lang } from "@/lib/locale";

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

/** Landing page (F-01): `/` berbahasa Indonesia, `/en` berbahasa Inggris. */
export function LandingPage({ lang }: { lang: Lang }) {
  const { text, stats, zones } = CONTENT[lang];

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
        <Header text={text} />
        <Hero text={text} stats={stats} />
        <CampusTour tour={text.tour} zones={zones} listLabel={text.zonesLabel} />
        <Simulation simulation={text.simulation} />
        <StudentLife studentLife={text.studentLife} />
        <Majors majors={text.majors} />
        <HowItWorks howItWorks={text.howItWorks} />
        <FinalCta finalCta={text.finalCta} photo={text.ctaPhoto} />

        <SectionSidebar />
        <BackToTop />
        <CampusNotice />
        <GuidePanel />

        <Footer text={text} />
      </main>
    </LandingTextProvider>
  );
}
