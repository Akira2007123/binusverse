import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { HOME } from "@/lib/locale";

export const metadata: Metadata = {
  title: "BINUSVERSE (English)",
  description:
    "Get to know the BINUS @Alam Sutera campus before you start college: photos of the facilities, majors, an attendance simulation, and an early version of the 3D campus that is still in development. An independent student project, not officially affiliated with BINUS.",
  alternates: { languages: HOME },
};

export default function EnglishHome() {
  return <LandingPage lang="en" />;
}
