import { Fira_Sans, Open_Sans, Poppins } from "next/font/google";

/**
 * Font landing (ari, 22 Des 2026): tiga font, satu tugas masing-masing.
 *
 * - Poppins: judul, nama BINUSVERSE, angka besar, tombol utama. Bentuk hurufnya
 *   bulat dan tegas, jadi langsung terbaca sebagai judul.
 * - Open Sans: paragraf, menu, formulir. Huruf kecilnya tinggi dan terbuka,
 *   nyaman untuk teks panjang di layar HP.
 * - Fira Sans: label kecil dan angka data (nomor bagian, jumlah foto, durasi).
 *   Dirancang untuk ukuran kecil di layar.
 *
 * Hanya ketebalan yang dipakai yang diunduh: Poppins 600/700 dan Fira Sans 500.
 * Jadi pakai font-semibold/font-bold bersama font-heading, dan font-medium
 * bersama font-label; ketebalan lain akan ditebalkan paksa oleh browser.
 *
 * Dimuat di sini (bukan di layout utama) supaya halaman lain tidak menunggunya
 * saat pertama dibuka.
 * Peran tiap font dipasang di globals.css (.landing).
 */
const poppins = Poppins({
  variable: "--font-poppins",
  weight: ["600", "700"],
  subsets: ["latin"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
});

const firaSans = Fira_Sans({
  variable: "--font-fira-sans",
  weight: "500",
  subsets: ["latin"],
});

/** Pasang bersama kelas "landing", termasuk di elemen yang dirender lewat portal. */
export const LANDING_FONTS = `${poppins.variable} ${openSans.variable} ${firaSans.variable}`;
