import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { HOME } from "@/lib/locale";

export const metadata: Metadata = { alternates: { languages: HOME } };

export default function Home() {
  return <LandingPage lang="id" />;
}
