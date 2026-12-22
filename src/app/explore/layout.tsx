import { Geist, Plus_Jakarta_Sans } from "next/font/google";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Dipakai juga oleh papan nama di kampus 3D (scene/campus/textures.ts).
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

/**
 * Font halaman kampus 3D. Dimuat di sini, bukan di layout utama, supaya landing
 * (yang memakai font lain) tidak ikut mengunduhnya. Pembungkus ini memakai
 * display: contents, jadi tidak memengaruhi tata letak.
 */
export default function ExploreLayout({ children }: LayoutProps<"/explore">) {
  return (
    <div className={`explore contents ${geistSans.variable} ${jakarta.variable}`}>{children}</div>
  );
}
