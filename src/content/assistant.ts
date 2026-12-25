/** Teks kolom ketik di panel Ariya. Dimuat bersama tombolnya, jadi isi menunya tidak ikut di sini. */

import type { Translated } from "@/lib/locale";

/** Panjang satu pertanyaan. Diperiksa lagi di server (src/server/schemas.ts). */
export const QUESTION_LENGTH = 300;

export const ASSISTANT = {
  input: "Tanya Ariya",
  title: "Percakapan",
  /** Chat dengan pengelola situs, dibalas dari /admin/pesan. Nama tombolnya dari ari. */
  agent: {
    name: "Live Agent",
    offer: "Tanya Live Agent",
    hint: "Chat dengan pengelola BINUSVERSE. Dibalas orang, jadi bisa butuh waktu.",
    notice:
      "Di sini kamu chat dengan orang, bukan AI: pengelola BINUSVERSE, seorang mahasiswa, bukan layanan resmi BINUS. Balasannya muncul di sini dan bisa butuh waktu. Jangan kirim kata sandi atau kode.",
    empty: "Tulis pertanyaanmu di bawah, lalu tekan Kirim.",
  },
  log: "Percakapan dengan Ariya",
  you: "Kamu",
  ariya: "Ariya",
  waiting: "Ariya sedang mencari jawaban…",
  /** Di atas sumbernya. Pengunjung harus tahu mana yang ditulis AI. */
  byAi: "Dijawab AI, dari:",
  /** Jawaban tanpa AI: teks menu yang paling cocok, apa adanya. */
  byMenu: "Jawaban paling cocok dari menu:",
  signIn: "Login untuk bertanya",
  signInNote: "Mau bertanya dengan kata-katamu sendiri? Login dulu.",
  privacy: "Pemberitahuan privasi",
  footer:
    "Pertanyaan yang diketik dijawab AI dan bisa keliru, jadi cek sumbernya. Isinya disimpan 90 hari tanpa akunmu, jadi jangan tulis nama atau data pribadi lain. Ariya bukan layanan resmi BINUS.",
  problems: {
    signedOut: "Sesi loginmu sudah berakhir. Login lagi untuk bertanya.",
    crowded: "Pertanyaanmu terlalu cepat atau terlalu banyak. Coba lagi beberapa saat lagi.",
    offline: "Ariya tidak terhubung. Periksa koneksi internet, lalu kirim lagi.",
    unavailable: "Ariya sedang tidak bisa menjawab. Coba lagi nanti, atau tanya Live Agent.",
  },
  /** Jawaban tetap, tidak pernah ditulis AI. */
  fixed: {
    greeting:
      "Halo! Tanya apa saja tentang BINUSVERSE atau kampus BINUS @Alam Sutera, misalnya program studi, fasilitas, atau cara memakai kampus 3D.",
    /** Kalimat terakhirnya untuk yang tidak dikenali daftar pola di server/assistant/fixed.ts. */
    none: "Maaf, saya tidak menemukan jawabannya di sumber yang boleh saya pakai, jadi saya tidak mau menebak. Kamu bisa bertanya ke Live Agent. Untuk info resmi seperti biaya dan pendaftaran kuliah, buka binus.ac.id. Kalau kamu sedang mengalami hal yang berat atau merasa tidak aman, telepon Healing 119 (119 ekstensi 8, 24 jam) atau SAPA 129.",
    help: "Kamu tidak harus menghadapinya sendirian. Ceritakan ke orang dewasa yang kamu percaya sekarang juga. Untuk teman bicara, hubungi Healing 119 dari Kementerian Kesehatan, 24 jam: telepon 119 ekstensi 8, atau buka healing119.id. Kalau ada yang menyakitimu, hubungi SAPA 129, layanan pemerintah untuk perempuan dan anak: telepon 129 atau WhatsApp 08111-129-129. Kalau ada bahaya saat ini, telepon 112 atau datang ke IGD terdekat.",
  },
  /** Yang sama untuk pertanyaan berbahasa Inggris (lib/language.ts) di halaman berbahasa Indonesia. */
  english: {
    byAi: "Answered by AI, from (in Indonesian):",
    byMenu: "Closest answer from the menu (in Indonesian):",
    offer: "Ask a Live Agent",
    hint: "Chat with the person who runs BINUSVERSE. A human replies, so it can take a while.",
    fixed: {
      greeting:
        "Hi! Ask me anything about BINUSVERSE or the BINUS @Alam Sutera campus, such as study programs, facilities, or how to use the 3D campus.",
      none: "Sorry, I couldn't find the answer in the sources I'm allowed to use, so I'd rather not guess. You can ask a Live Agent. For official information such as tuition and admission, visit binus.ac.id. If you are going through something hard or don't feel safe, call Healing 119 (119 extension 8, 24 hours) or SAPA 129.",
      help: "You don't have to face this alone. Please tell an adult you trust right now. To talk to someone, contact Healing 119 from Indonesia's Ministry of Health, 24 hours a day: call 119 extension 8, or visit healing119.id. If someone is hurting you, contact SAPA 129, the government service for women and children: call 129 or WhatsApp 08111-129-129. If you are in danger now, call 112 or go to the nearest emergency room.",
    },
  },
} as const;

const { fixed, offer, hint } = ASSISTANT.english;

/** Panel Ariya di landing berbahasa Inggris (/en). Menunya juga Inggris: content/guide.en.ts. */
export const ASSISTANT_EN: Translated<Omit<typeof ASSISTANT, "english">> = {
  input: "Ask Ariya",
  title: "Conversation",
  agent: {
    name: "Live Agent",
    offer,
    hint,
    notice:
      "Here you are chatting with a person, not an AI: the student who runs BINUSVERSE. This is not an official BINUS service. Replies appear here and can take a while. Do not send passwords or codes.",
    empty: "Write your question below, then press Send.",
  },
  log: "Conversation with Ariya",
  you: "You",
  ariya: "Ariya",
  waiting: "Ariya is looking for the answer…",
  byAi: "Answered by AI, from:",
  byMenu: "Closest answer from the menu:",
  signIn: "Log in to ask",
  signInNote: "Want to ask in your own words? Log in first (the login page is in Indonesian).",
  privacy: "Privacy notice (in Indonesian)",
  footer:
    "Typed questions are answered by AI, and the answers can be wrong, so check the source. Your questions are stored for 90 days, not linked to your account, so do not write your name or other personal data. Ariya is not an official BINUS service.",
  problems: {
    signedOut: "Your login has expired. Log in again to ask.",
    crowded: "You are asking too fast or too often. Try again in a little while.",
    offline: "Ariya is not connected. Check your internet connection, then send it again.",
    unavailable: "Ariya cannot answer right now. Try again later, or ask a Live Agent.",
  },
  fixed,
};
