/**
 * Pemberitahuan privasi (/privasi), yang disetujui saat mendaftar.
 *
 * Kalau artinya berubah (data baru, tujuan baru, pihak baru), ganti PRIVACY_VERSION
 * di sini dan POLICY_VERSION di auth_service/settings.py. Versinya dicatat bersama
 * tiap persetujuan. DRAF: belum ditinjau ari.
 */
export const PRIVACY_VERSION = "2026-12-25.5";

export const PRIVACY = {
  metaTitle: "Pemberitahuan privasi · BINUSVERSE",
  title: "Pemberitahuan privasi",
  versionLabel: "Berlaku sejak 25 Desember 2026",
  sections: [
    {
      title: "Siapa yang mengelola",
      body: "BINUSVERSE dibuat oleh seorang mahasiswa Computer Science BINUS sebagai proyek independen. Ini bukan layanan resmi BINUS University, dan datamu tidak dikirim ke BINUS.",
    },
    {
      title: "Data yang disimpan",
      body: "Saat mendaftar: nama, alamat Gmail, nomor telepon, asal sekolah, dan waktu kamu menyetujui halaman ini. Kata sandimu tidak disimpan, hanya hasil acaknya (Argon2id) yang tidak bisa dibaca balik. Kalau kamu menulis ke pengelola, lewat Live Agent di panel Ariya atau menu Support di HP dalam kampus 3D (keduanya satu chat Support): isi pesanmu, balasannya, waktunya, dan kapan balasannya kamu buka. Kalau kamu bertanya ke Ariya: pertanyaannya, tanpa mencatat siapa yang bertanya. Alamat IP tidak disimpan.",
    },
    {
      title: "Pertanyaan ke Ariya",
      body: "Pertanyaan yang kamu ketik di panel Ariya dijawab AI, dan jawabannya bisa keliru. Yang dikirim ke AI-nya, yang dijalankan Cloudflare, hanya pertanyaan itu dan satu pertanyaanmu sebelumnya, tanpa nama, email, atau nomor akunmu. Alamat email dan nomor panjang yang ikut terketik dibuang dulu, tetapi nama yang kamu ketik sendiri tetap ikut, jadi jangan menuliskan data pribadi. Menurut ketentuan Cloudflare isinya tidak dipakai untuk melatih AI. Sejak 25 Desember 2026 BINUSVERSE juga menyimpan pertanyaannya (tanpa email dan nomor panjang tadi), waktunya, apakah terjawab, dan jawaban menu mana yang dipakai. Siapa yang bertanya tidak dicatat, dan jawabannya tidak disimpan. Sapaan tidak disimpan, begitu pula pertanyaan tentang menyakiti diri atau kekerasan yang dijawab Ariya dengan nomor telepon bantuan.",
    },
    {
      title: "Untuk apa",
      body: "Untuk membuat akunmu, yang diperlukan untuk membuka kampus 3D, dan supaya pengelola tahu siapa saja yang memakai BINUSVERSE dan dari sekolah mana. Pesan Support dipakai untuk membantumu. Pertanyaan ke Ariya dibaca pengelola untuk memperbaiki jawabannya. Datamu tidak dijual dan tidak dipakai untuk iklan.",
    },
    {
      title: "Siapa yang bisa melihat",
      body: "Kamu dan admin BINUSVERSE. Pertanyaan ke Ariya hanya bisa dibaca admin. Di sana tidak tercatat siapa yang menulisnya, tetapi admin bisa mengenalimu kalau kamu menulis namamu atau mengirim pertanyaan yang sama lewat Live Agent. Datanya disimpan di database Supabase di Singapura, situsnya berjalan di Vercel, dan email kode serta pemberitahuan untuk pengelola dikirim lewat Gmail milik pengelola.",
    },
    {
      title: "Berapa lama",
      body: "Sampai akunnya dihapus, termasuk pesan Support. Pertanyaan ke Ariya dihapus otomatis setelah 90 hari. Pendaftaran yang tidak diselesaikan dengan kode tidak menjadi akun, dan datanya dibuang otomatis, biasanya dalam sehari. Email kode yang sudah terkirim tetap ada di Gmail pengelola; isinya hanya alamatmu dan kodenya. Pemberitahuan bahwa ada pesan Support juga tetap di sana; isinya hanya nomor akunmu. Salinan cadangan yang dibuat sebelum akunmu dihapus masih memuat datamu sampai salinannya diganti.",
    },
    {
      title: "Di bawah 18 tahun",
      body: "Mintalah izin orang tua atau walimu dulu. Orang tua atau wali boleh meminta akun anaknya dihapus.",
    },
    {
      title: "Hakmu",
      body: "Lihat datamu di Akun saya, dan pesanmu di chat Support. Chatnya menampilkan pesan terbaru; yang lebih lama boleh kamu minta. Kamu boleh meminta datamu diperbaiki atau akunmu dihapus, atau bertanya, kapan saja: tulis di chat Support, atau balas email kode dari BINUSVERSE. Pertanyaan ke Ariya tidak terhubung ke akunmu, jadi tidak ikut terhapus bersama akunnya; kalau ada yang ingin dihapus lebih cepat, sebutkan isinya.",
    },
    {
      title: "Cookie",
      body: "Saat kamu login, satu cookie menyimpan tanda bahwa kamu sudah login, paling lama 7 hari. Selama menunggu kode dari email, satu cookie lain bertahan 15 menit dan alamat emailmu diingat di tab itu. Browsermu juga mencatat bahwa kamu sudah login supaya halaman utama menampilkan tombol yang sesuai, dan catatan itu hilang saat kamu logout. Semuanya tidak dipakai untuk melacakmu.",
    },
  ],
} as const;
