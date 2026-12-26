import { PlaceGallery } from "@/components/landing/PlaceGallery";
import { Reveal } from "@/components/landing/Reveal";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { section, wrap } from "@/components/landing/styles";
import type { LandingText } from "@/content/landing";

/** Student Life: galeri foto asli, pilih tempat lewat tab. */
export function StudentLife({ studentLife }: { studentLife: LandingText["studentLife"] }) {
  return (
    <section id="student-life" className={section}>
      <div className={`${wrap} flex flex-col gap-10`}>
        <Reveal>
          <SectionHeading
            href="#student-life"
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
  );
}
