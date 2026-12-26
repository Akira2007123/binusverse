import { Icon } from "@/components/landing/Icon";
import type { LandingText } from "@/content/landing";
import { MAYA } from "@/content/phone";

/**
 * Contoh layar kelas di HP: semua data contoh, tanpa foto atau logo asli. Label (MAYA) diambil
 * dari aplikasi BinusMaya simulasi di /explore, jadi selalu sama dengan yang dilihat pemain.
 */
export function SimulationPhone({ simulation }: { simulation: LandingText["simulation"] }) {
  const m = simulation.mock;

  return (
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
            <p className="mt-2 border-t border-white/40 pt-2 text-[0.625rem]">{MAYA.thingsToDo}</p>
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
  );
}
