import { EXPLORER } from "@/content/explorer";
import { HERO_STATS, LANDING } from "@/content/landing";
import { TELEPORT } from "@/content/teleport";
import { ZONES } from "@/content/zones";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import { BACKEND_ENABLED } from "@/lib/visitorApi";

/**
 * Isi panduan Ariya (F-18, spec v3): menu bertingkat
 * Kategori -> Pertanyaan -> Jawaban yang sudah disiapkan. Jawaban yang bukan
 * draf juga menjadi sumber AI untuk pertanyaan yang diketik
 * (src/server/assistant/knowledge.ts).
 *
 * Aturan isi (F-19): jawaban DIAMBIL dari teks situs yang sudah tampil di
 * landing dan /explore (konstanta yang sama, jadi selalu sesuai dan tidak ada
 * info kampus baru), kecuali kategori "kampus": permintaan ari 25 Desember
 * 2026, isinya fakta dari halaman resmi BINUS yang ditulis di `source`, dengan
 * kalimat sendiri. `source` menyebut bagian asalnya. Kalimat yang ditulis
 * baru untuk Ariya diberi `draft: true` dan tampil berlabel "Draf" sampai
 * ditinjau ari.
 *
 * File ini sumber isinya. prisma/seed menyalinnya ke tabel ERD v1.0:
 * kategori = GuideCategory, pertanyaan = GuideOption (category_id),
 * jawaban = GuideOption.response_text, urutan array = display_order. Jawaban
 * `draft` ikut disalin tetapi tidak terbit.
 *
 * Yang diubah di sini diubah juga di guide.en.ts, menu untuk landing berbahasa Inggris.
 */
export type GuideAnswer = {
  paragraphs: readonly string[];
  list?: readonly string[];
  /** Tautan lanjutan. Diawali "/" = bagian situs ini, selain itu situs luar. */
  link?: { label: string; href: string };
  /** Bagian situs asal teks jawaban. */
  source: string;
  /** Kalimat baru untuk Ariya, belum ditinjau pemilik konten. */
  draft?: boolean;
};

export type GuideOption = { id: string; title: string; answer: GuideAnswer };

export type GuideCategory = {
  id: string;
  title: string;
  description: string;
  options: readonly GuideOption[];
};

const { tour, simulation, studentLife, majors, howItWorks } = LANDING;
const programCount = majors.schools.flatMap((school) => school.majors).length;
// "Gratis" dan keterangannya dari angka di hero.
const free = HERO_STATS[2]!;

const storedDataSource = { source: "Ditulis untuk Ariya dari cara kerja situs", draft: true };

/**
 * Jawaban "Data apa yang disimpan?", dengan dan tanpa pencatatan ke database.
 * Harus selalu cocok dengan yang benar-benar dikirim (src/lib/visitorApi.ts),
 * isi formulir pendaftaran (src/content/privacy.ts),
 * dan lama simpannya (SESSION di src/server/config.ts, PURGE di auth_service/questions.py).
 */
const accountStorage = ACCOUNTS_ENABLED
  ? " Setelah kamu login, browser juga menyimpan tanda login paling lama 7 hari."
  : "";
const accountData = ACCOUNTS_ENABLED
  ? "Halaman utama bisa dibuka tanpa akun; kampus 3D perlu akun. Saat kamu mendaftar, BINUSVERSE menyimpan nama, alamat Gmail, nomor telepon, dan asal sekolahmu. Kamu bisa melihatnya di Akun saya. Pesan yang kamu tulis ke pengelola, lewat Live Agent di sini atau menu Support di HP dalam kampus 3D, juga disimpan. Pertanyaan yang kamu ketik ke Ariya dikirim ke layanan AI tanpa nama atau emailmu, dan disimpan 90 hari tanpa mencatat siapa yang bertanya. Rinciannya, termasuk cara meminta akunmu dihapus, ada di pemberitahuan privasi saat mendaftar."
  : "BINUSVERSE tidak meminta nama, email, nomor HP, atau login.";

export const STORED_DATA: Record<"on" | "off", GuideAnswer> = {
  on: {
    paragraphs: [
      accountData,
      "Saat kamu memilih pertanyaan di Ariya atau mencoba simulasi absen, server mencatat pilihan dan waktunya dengan kode sesi acak. Kode itu disimpan di satu cookie selama 24 jam. Nama kelas, alamat IP, dan jenis perangkatmu tidak ikut disimpan di database, dan catatannya dihapus mulai 30 hari setelah sesinya berakhir.",
      `Browser kamu juga menyimpan pilihan bahasa, tema terang/gelap, dan kualitas grafis kampus 3D, supaya tidak perlu diatur ulang di kunjungan berikutnya.${accountStorage}`,
    ],
    ...storedDataSource,
  },
  off: {
    paragraphs: [
      `${accountData} Tidak ada alat pelacak pengunjung.`,
      `Browser kamu ${ACCOUNTS_ENABLED ? "" : "hanya "}menyimpan pilihan bahasa, tema terang/gelap, dan kualitas grafis kampus 3D, supaya tidak perlu diatur ulang di kunjungan berikutnya.${accountStorage} Absen di simulasi hilang saat halaman ditutup.`,
    ],
    ...storedDataSource,
  },
};

export const GUIDE: readonly GuideCategory[] = [
  {
    id: "tentang",
    title: "Tentang BINUSVERSE",
    description: "Apa ini, siapa pembuatnya, dan data apa yang disimpan",
    options: [
      {
        id: "apa",
        title: "Apa itu BINUSVERSE?",
        answer: { paragraphs: [LANDING.subtitle], source: "Halaman utama, bagian Beranda" },
      },
      {
        id: "resmi",
        title: "Apakah ini situs resmi BINUS?",
        answer: { paragraphs: [LANDING.disclaimer], source: "Halaman utama, footer" },
      },
      {
        id: "akun",
        title: "Perlu daftar akun atau bayar?",
        answer: {
          paragraphs: [`${free.value}, ${free.label}.`, howItWorks.steps[0].body],
          source: "Halaman utama, Beranda dan How It Works",
        },
      },
      {
        id: "data",
        title: "Data apa yang disimpan?",
        answer: BACKEND_ENABLED ? STORED_DATA.on : STORED_DATA.off,
      },
    ],
  },
  {
    id: "kampus",
    title: "BINUS @Alam Sutera",
    description: "Kenalan dengan kampus aslinya, dan alamatnya",
    options: [
      {
        id: "apa",
        title: "Apa itu BINUS @Alam Sutera?",
        answer: {
          paragraphs: [
            "BINUS @Alam Sutera adalah kampus BINUS University di Alam Sutera, Tangerang. Kampus ini mulai beroperasi pada September 2014, untuk mahasiswa dari Tangerang dan sekitarnya.",
            `Kompleks gedungnya seluas 18.410 m² dan bisa menampung sedikitnya 5.600 mahasiswa. Ada ${programCount} program studi S1 yang bisa kamu pilih di sini.`,
            "Fasilitasnya antara lain lobi dan atrium, perpustakaan, ruang kelas, ruang diskusi, auditorium, dan lab komputer.",
          ],
          link: {
            label: "Buka situs resmi BINUS @Alam Sutera",
            href: "https://binus.ac.id/alsut/",
          },
          // https://curriculum.binus.ac.id/reguler/2/, dibaca 25 Desember 2026.
          source:
            "BINUS Curriculum Center (diperbarui 29 Juli 2026), serta Student Life dan Explore Majors di halaman utama",
        },
      },
      {
        id: "alamat",
        title: "Di mana alamat kampusnya?",
        answer: {
          paragraphs: [
            "Kampus Alam Sutera ada di Jl. Jalur Sutera Barat Kav. 21, Alam Sutera, Serpong, Tangerang.",
            "Ada juga Kampus Mall Alam Sutera, di Mall @ Alam Sutera sisi East Side, Jl. Jalur Sutera Barat Kav. 16.",
          ],
          link: {
            label: "Lihat alamat resminya di BINUS Support",
            href: "https://support.binus.ac.id/919-1911607/",
          },
          // Dibaca 25 Desember 2026.
          source: "BINUS Support, Kampus Universitas Bina Nusantara (diperbarui 27 November 2026)",
        },
      },
    ],
  },
  {
    id: "kampus-3d",
    title: "Kampus 3D",
    description: "Status pengembangan, zona, tempat, dan cara bergerak",
    options: [
      {
        id: "status",
        title: "Apakah kampus 3D sudah selesai?",
        answer: {
          paragraphs: [LANDING.heroStatus, tour.devNote],
          source: "Halaman utama, Beranda dan Virtual Campus Tour",
        },
      },
      {
        id: "zona",
        title: "Zona apa saja yang ada?",
        answer: {
          paragraphs: [`${tour.title}:`],
          list: ZONES.map((z) => `${z.name}. ${tour.stops[z.id].body}`),
          link: { label: "Lihat foto tiap zona", href: "/#tur" },
          source: "Halaman utama, Virtual Campus Tour",
        },
      },
      {
        id: "ruangan",
        title: "Tempat apa saja yang bisa dikunjungi?",
        answer: {
          paragraphs: [TELEPORT.subtitle],
          list: TELEPORT.groups.flatMap((g) => g.spots.map((s) => `${s.name}: ${s.desc}`)),
          source: "Kampus 3D, menu Teleport",
        },
      },
      {
        id: "laptop",
        title: "Cara bergerak di laptop",
        answer: {
          paragraphs: [EXPLORER.loading.tips.desktop[0]],
          list: EXPLORER.controls.desktop.map(
            (row) => `${row.keys.join(" ")}: ${row.action}${"alt" in row ? ` (${row.alt})` : ""}`,
          ),
          source: "Kampus 3D, panel Kontrol",
        },
      },
      {
        id: "hp",
        title: "Cara bergerak di HP",
        answer: {
          paragraphs: [EXPLORER.rotate.body],
          list: EXPLORER.loading.tips.touch,
          source: "Kampus 3D, tips saat memuat",
        },
      },
    ],
  },
  {
    id: "absensi",
    title: "Simulasi absensi",
    description: "Cara mencoba dan batasannya",
    options: [
      {
        id: "apa",
        title: "Apa itu simulasi absensi?",
        answer: {
          paragraphs: [`${simulation.title}.`, simulation.body],
          source: "Halaman utama, Learning Simulation",
        },
      },
      {
        id: "langkah",
        title: "Bagaimana cara mencobanya?",
        answer: {
          paragraphs: [],
          list: simulation.steps.map((s) => `${s.title}. ${s.body}`),
          link: { label: "Lihat contoh tampilannya", href: "/#simulasi" },
          source: "Halaman utama, Learning Simulation",
        },
      },
      {
        id: "resmi",
        title: "Apakah absensinya resmi?",
        answer: {
          paragraphs: [`${simulation.limits.title}.`],
          list: simulation.limits.items,
          source: "Halaman utama, Learning Simulation",
        },
      },
    ],
  },
  {
    id: "fasilitas",
    title: "Fasilitas kampus",
    description: "Tempat yang akan jadi keseharianmu di Alam Sutera",
    options: studentLife.items.map((item) => ({
      id: item.title.toLowerCase().replace(/[^a-z]+/g, "-"),
      title: item.title,
      answer: {
        paragraphs: [item.body],
        link: {
          label: `Lihat ${item.photos.length} foto asli di Student Life`,
          href: "/#student-life",
        },
        source: "Halaman utama, Student Life",
      },
    })),
  },
  {
    id: "jurusan",
    title: "Jurusan",
    description: "Program studi S1 di kampus Alam Sutera",
    options: [
      {
        id: "jumlah",
        title: "Ada berapa program studi?",
        answer: {
          paragraphs: [majors.body],
          link: { label: "Cari jurusan di halaman utama", href: "/#jurusan" },
          source: "Halaman utama, Explore Majors",
        },
      },
      {
        id: "fakultas",
        title: "Fakultas dan program studinya",
        answer: {
          paragraphs: [],
          list: majors.schools.map((s) => `${s.name}: ${s.majors.join(", ")}`),
          link: { label: majors.sourceLabel, href: majors.sourceHref },
          source: "Halaman utama, Explore Majors",
        },
      },
    ],
  },
];
