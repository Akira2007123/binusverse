import { Icon } from "@/components/landing/Icon";
import { Reveal } from "@/components/landing/Reveal";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { section, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Tombol keyboard kecil, sama seperti panel Kontrol di /explore. */
function Keycap({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-white/10 px-1.5 font-label text-[0.8125rem] font-medium text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)] ring-1 ring-white/20">
      {children}
    </kbd>
  );
}

/** How It Works: satu panel tiga kolom, dengan tombol keyboard asli. */
export function HowItWorks({ howItWorks }: { howItWorks: LandingText["howItWorks"] }) {
  return (
    <section id="cara" className={section}>
      <div className={`${wrap} flex flex-col gap-10`}>
        <Reveal>
          <SectionHeading href="#cara" eyebrow={howItWorks.eyebrow} title={howItWorks.title} />
        </Reveal>
        <Reveal>
          <ol className="lp-surface rounded-xl bg-[var(--lp-card)] ring-1 ring-white/10 grid divide-y divide-white/10 lp-desk:grid-cols-3 lp-desk:divide-x lp-desk:divide-y-0">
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
  );
}
