import { Icon } from "@/components/landing/Icon";
import { Reveal } from "@/components/landing/Reveal";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { SimulationPhone } from "@/components/landing/sections/SimulationPhone";
import { section, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Learning Simulation: pita lebih gelap, langkah bernomor, dan contoh layar HP. */
export function Simulation({ simulation }: { simulation: LandingText["simulation"] }) {
  return (
    <section id="simulasi" className={`${section} bg-[var(--lp-band)]`}>
      <div
        className={`${wrap} grid items-center gap-12 lp-desk:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lp-desk:gap-16`}
      >
        <Reveal className="flex flex-col gap-8">
          <SectionHeading
            href="#simulasi"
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
                  <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-amber-300" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal className="mx-auto w-full max-w-[19rem]">
          <SimulationPhone simulation={simulation} />
          <p className="mt-5 text-center text-sm leading-6 text-slate-300">
            {simulation.mockCaption}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
