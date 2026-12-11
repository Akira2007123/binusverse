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
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <span className="text-base font-semibold tracking-[0.25em]">
            BINUSVERSE
          </span>
          <span className="rounded-full px-3 py-1 text-xs text-slate-300 ring-1 ring-white/15">
            {LANDING.duration}
          </span>
        </header>

        <section className="flex flex-1 flex-col justify-center gap-7 py-14 lg:max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">
            {LANDING.eyebrow}
          </p>
          <h1 className="text-4xl font-semibold leading-tight text-balance sm:text-5xl">
            {LANDING.title}
          </h1>
          <p className="text-lg leading-8 text-slate-300">{LANDING.subtitle}</p>
          <EnterCampus />
          <ul aria-label={LANDING.zonesLabel} className="flex flex-wrap gap-2">
            {ZONES.map((zone, index) => (
              <li
                key={zone.id}
                className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-200 ring-1 ring-white/10"
              >
                {index + 1}. {zone.name}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 pb-8 sm:grid-cols-3">
          {LANDING.features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl bg-slate-900/60 p-5 ring-1 ring-white/10 backdrop-blur"
            >
              <h2 className="font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {feature.body}
              </p>
            </article>
          ))}
        </section>

        <footer className="border-t border-white/10 pt-4 text-xs leading-5 text-slate-400">
          {LANDING.disclaimer}
        </footer>
      </div>
    </main>
  );
}
