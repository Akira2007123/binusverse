import type { Metadata } from "next";
import { HOME, LANG_KEY } from "@/lib/locale";
import { THEME_KEY } from "@/lib/theme";
import "./globals.css";

/** Tema: pilihan user (localStorage) atau ikut pengaturan sistem. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||(!t&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.classList.add("light")}catch(e){}`;

/**
 * HP dengan mode "situs desktop": Chrome/Safari memaksa viewport 980px dan
 * mengabaikan meta viewport, jadi isi tampak sangat kecil. Deteksi lewat rasio
 * lebar viewport terhadap lebar layar (sesuai orientasi) pada perangkat sentuh
 * berlayar kecil, lalu pasang kelas .hp-desktop + --hp-scale di <html>.
 * Hanya landing yang memakainya (lihat globals.css); halaman lain tidak berubah.
 */
const HP_DESKTOP_SCRIPT = `(function(){function f(){try{var d=document.documentElement,s=screen,a=Math.min(s.width,s.height),b=Math.max(s.width,s.height),w=matchMedia("(orientation: landscape)").matches?b:a,r=innerWidth/w,on=a<600&&matchMedia("(pointer: coarse)").matches&&r>1.3;d.classList.toggle("hp-desktop",on);d.style.setProperty("--hp-scale",on?Math.min(r,2.6).toFixed(3):"1")}catch(e){}}f();addEventListener("resize",f);addEventListener("orientationchange",f)})()`;

/**
 * Landing berbahasa Inggris (/en). Yang pernah memilih bendera Inggris langsung dibawa ke sana
 * saat membuka halaman utama, sebelum teks Indonesianya sempat tampil. Bahasa <html> dipasang di
 * sini karena layout ini dipakai bersama; LandingText.tsx menjaganya saat pindah halaman.
 * Datang dari landing bahasa lain berarti benderanya yang ditekan, juga saat React belum jalan
 * atau benderanya dibuka di tab baru, jadi pilihannya disimpan di sini.
 */
const LANG_SCRIPT = `try{var d=document.documentElement,l=location,k="${LANG_KEY}",f=document.referrer.split(/[?#]/)[0];if(l.pathname==="${HOME.en}"){d.lang="en";if(f===l.origin+"${HOME.id}")localStorage.setItem(k,"en")}else if(l.pathname==="${HOME.id}"&&localStorage.getItem(k)==="en"){if(f===l.origin+"${HOME.en}")localStorage.setItem(k,"id");else{d.style.visibility="hidden";l.replace("${HOME.en}"+l.search+l.hash)}}}catch(e){}`;

/** Alamat situs aslinya, untuk tautan antarbahasa di <head>. Diisi Vercel saat build. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: host ? new URL(`https://${host}`) : undefined,
  title: "BINUSVERSE",
  description:
    "Kenali kampus BINUS @Alam Sutera sebelum kuliah: foto fasilitas, jurusan, simulasi absen, dan kampus 3D versi awal yang masih dikembangkan. Proyek independen mahasiswa, tidak berafiliasi resmi dengan BINUS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Pasang tema sebelum halaman tampil supaya tidak berkedip */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: HP_DESKTOP_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
