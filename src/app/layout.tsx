import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Tema: pilihan user (localStorage) atau ikut pengaturan sistem. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("bv-theme");if(t==="light"||(!t&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.classList.add("light")}catch(e){}`;

/**
 * HP dengan mode "situs desktop": Chrome/Safari memaksa viewport 980px dan
 * mengabaikan meta viewport, jadi isi tampak sangat kecil. Deteksi lewat rasio
 * lebar viewport terhadap lebar layar (sesuai orientasi) pada perangkat sentuh
 * berlayar kecil, lalu pasang kelas .hp-desktop + --hp-scale di <html>.
 * Hanya landing yang memakainya (lihat globals.css); halaman lain tidak berubah.
 */
const HP_DESKTOP_SCRIPT = `(function(){function f(){try{var d=document.documentElement,s=screen,a=Math.min(s.width,s.height),b=Math.max(s.width,s.height),w=matchMedia("(orientation: landscape)").matches?b:a,r=innerWidth/w,on=a<600&&matchMedia("(pointer: coarse)").matches&&r>1.3;d.classList.toggle("hp-desktop",on);d.style.setProperty("--hp-scale",on?Math.min(r,2.6).toFixed(3):"1")}catch(e){}}f();addEventListener("resize",f);addEventListener("orientationchange",f)})()`;

export const metadata: Metadata = {
  title: "BINUSVERSE",
  description:
    "Kenali kampus BINUS @Alam Sutera sebelum kuliah: foto fasilitas, jurusan, simulasi absen, dan kampus 3D versi awal yang masih dikembangkan. Proyek independen mahasiswa, tidak berafiliasi resmi dengan BINUS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${jakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Pasang tema sebelum halaman tampil supaya tidak berkedip */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: HP_DESKTOP_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
