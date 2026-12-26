import { Icon } from "@/components/landing/Icon";
import { MajorsExplorer } from "@/components/landing/MajorsExplorer";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { section, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Explore Majors: pencarian di kiri (menempel), daftar fakultas di kanan. */
export function Majors({ majors }: { majors: LandingText["majors"] }) {
  return (
    <section id="jurusan" className={`${section} bg-[var(--lp-band)]`}>
      <div className={wrap}>
        <MajorsExplorer
          intro={
            <SectionHeading
              href="#jurusan"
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
  );
}
