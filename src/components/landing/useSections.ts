import { useMemo } from "react";
import { useLandingText } from "@/components/landing/LandingText";
import { useActiveSection } from "@/hooks/useActiveSection";

/**
 * Bagian landing untuk navbar dan sidebar kanan, urut seperti di halaman: Beranda (hero) lalu
 * kelima bagian. `active`: urutan bagian yang sedang dibaca.
 */
export function useSections() {
  const { home, nav } = useLandingText();
  const items = useMemo(() => [home, ...nav], [home, nav]);
  const ids = useMemo(() => items.map(({ href }) => href.slice(1)), [items]);
  const active = Math.max(0, ids.indexOf(useActiveSection(ids)));
  return { items, active };
}
