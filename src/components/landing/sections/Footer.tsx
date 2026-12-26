import { BinusLogo } from "@/components/landing/BinusLogo";
import { Icon } from "@/components/landing/Icon";
import { eyebrowStyle, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";
import { version } from "../../../../package.json";

/** Identitas proyek, tautan bagian, dan versi. */
export function Footer({ text }: { text: Pick<LandingText, "footer" | "disclaimer" | "nav"> }) {
  const { footer } = text;

  return (
    <footer className="relative border-t border-white/10 bg-[var(--lp-deep)]">
      <div className={`${wrap} grid gap-10 py-12 lp-sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]`}>
        <div className="flex flex-col gap-4">
          <span className="flex items-center gap-4">
            <BinusLogo alt="" width={72} height={41} className="w-[4.5rem]" />
            <span className="font-brand text-base font-semibold tracking-[0.25em]">BINUSVERSE</span>
          </span>
          <p className="max-w-sm text-sm leading-6 text-slate-300">{footer.tagline}</p>
          <p className="max-w-md text-xs leading-6 text-slate-300">{text.disclaimer}</p>
        </div>
        <nav aria-label={footer.linksTitle} className="flex flex-col gap-3 text-sm">
          <span className={eyebrowStyle}>{footer.linksTitle}</span>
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
        <div
          className={`${wrap} flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-slate-300`}
        >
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
  );
}
