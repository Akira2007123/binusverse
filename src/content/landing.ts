/** Teks landing page (F-01). Semua teks UI dikumpulkan di src/content/. */
export const LANDING = {
  eyebrow: "BINUS @Alam Sutera · Tur kampus 3D",
  title: "Rasakan sehari kuliah di BINUS, langsung dari browser.",
  subtitle:
    "Jelajahi lima zona kampus Alam Sutera dari sudut pandang orang pertama, ikut tur berpemandu, dan coba absen lewat WiFi kampus. Tanpa install, tanpa login.",
  cta: "Masuk Kampus",
  duration: "Sekitar 10 menit",
  heroImageAlt: "Gedung tinggi kampus BINUS @Alam Sutera dengan pohon palem di depannya",
  heroImageCaption: "Kampus Alam Sutera, Tangerang",
  zonesLabel: "Zona yang bisa dijelajahi",
  features: [
    {
      title: "Jelajah bebas",
      body: "Jalan dengan WASD atau joystick, atau klik titik di lantai untuk pindah cepat.",
    },
    {
      title: "Tur berpemandu",
      body: "Lima checkpoint dari lobby sampai ruang kelas, lengkap dengan info singkat tiap fasilitas.",
    },
    {
      title: "Simulasi WiFi attendance",
      body: "Coba cara absen di kelas lewat WiFi kampus. Hanya demonstrasi, tanpa data akun.",
    },
  ],
  device: {
    desktop: "Desktop terdeteksi: kontrol WASD + mouse, kualitas grafis High.",
    mobile: "HP terdeteksi: kontrol joystick + geser layar, kualitas grafis Low.",
  },
  unsupported:
    "Browser ini belum mendukung WebGL2, jadi kampus 3D tidak bisa dibuka. Coba Chrome, Edge, atau Safari versi terbaru.",
  disclaimer:
    "Proyek independen mahasiswa BINUS Computer Science, tidak berafiliasi resmi dengan BINUS. Model 3D bersifat konseptual, bukan denah resmi.",
} as const;
