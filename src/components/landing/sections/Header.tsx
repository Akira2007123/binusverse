import { AccountLinks } from "@/components/landing/AccountLinks";
import { AutoHideHeader } from "@/components/landing/AutoHideHeader";
import { BinusLogo } from "@/components/landing/BinusLogo";
import { EnterCampus } from "@/components/landing/EnterCampus";
import { GuideButton } from "@/components/guide/GuideButton";
import { LanguageSwitch } from "@/components/landing/LanguageSwitch";
import { MobileMenu } from "@/components/landing/MobileMenu";
import { ScrollSpyNav } from "@/components/landing/ScrollSpyNav";
import { ThemeToggle } from "@/components/landing/ThemeToggle";
import { wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Logo, tombol, dan nama bagian halaman. */
export function Header({ text }: { text: Pick<LandingText, "toTop" | "logoAlt"> }) {
  return (
    <AutoHideHeader>
      <div className={`${wrap} relative flex items-center justify-between gap-3 py-3 lp-sm:gap-6`}>
        <a
          href="#"
          className="flex min-w-0 items-center gap-3 max-[389px]:gap-2 lp-sm:gap-4"
          aria-label={text.toTop}
        >
          <span className="flex h-11 shrink-0 items-center">
            <BinusLogo
              alt={text.logoAlt}
              width={80}
              height={45}
              className="w-[4.25rem] max-[389px]:w-[3.5rem] lp-sm:w-[5rem]"
              preload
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
  );
}
