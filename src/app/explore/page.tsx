import type { Metadata } from "next";
import { CampusExplorer } from "@/components/explorer/CampusExplorer";
import { EXPLORER } from "@/content/explorer";

export const metadata: Metadata = {
  title: EXPLORER.metaTitle,
  description: EXPLORER.metaDescription,
};

export default function ExplorePage() {
  return <CampusExplorer />;
}
