import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Teks menu Teleport di /explore: pilih ruangan, pemain langsung pindah ke
 * sana. Posisi tiap titik ada di TELEPORT_SPOTS (src/scene/campus/layout.ts).
 */
export const TELEPORT = {
  button: "Teleport",
  open: "buka menu teleport ke ruangan",
  shortcut: "T",
  title: "Teleport ke ruangan",
  subtitle: "Pilih ruangan, kamu langsung pindah ke sana untuk melihatnya dari dekat.",
  dialogLabel: "Menu teleport ke ruangan",
  close: "Tutup",
  closeHint: "atau tekan T / Esc",
  groups: [
    {
      name: "Di dalam gedung",
      spots: [
        { id: "lobi", name: "Lobi utama", desc: "Pintu masuk, meja informasi, sofa" },
        { id: "atrium", name: "Atrium", desc: "Area belajar terbuka dan void tinggi" },
        { id: "lift", name: "Lift lobby", desc: "Lift ke lantai atas" },
        { id: "koridor", name: "Koridor utama", desc: "Loker, papan info, pintu ruangan" },
        { id: "kelas", name: "Ruang kelas", desc: "Kursi kuliah, whiteboard, proyektor" },
        {
          id: "ir",
          name: "Ruang International Relations",
          desc: "Lab MUN: meja bundar dan tribun",
        },
        { id: "perpus", name: "Perpustakaan", desc: "Rak buku, carrel, meja belajar" },
        { id: "fashion", name: "Studio Fashion", desc: "Mesin jahit, manekin, meja potong" },
        {
          id: "koridorFashion",
          name: "Koridor Studio Fashion",
          desc: "Dinding abu bergaris, ujung ke taman",
        },
        {
          id: "aulaMenara",
          name: "Aula gedung tertinggi",
          desc: "Lemari pajang kayu dan rak kisi hitam",
        },
      ],
    },
    {
      name: "Di luar gedung",
      spots: [
        { id: "beratap", name: "Koridor beratap", desc: "Jalan tertutup menuju taman" },
        { id: "taman", name: "Taman BINUS", desc: "Huruf BINUS dan menara tertinggi" },
        { id: "dropoff", name: "Drop-off", desc: "Tempat turun mobil dan parkir" },
        {
          id: "plazaMenara",
          name: "Plaza gedung tertinggi",
          desc: "Plaza beton, bolar, lorong dua lantai",
        },
      ],
    },
  ],
} as const satisfies {
  groups: readonly {
    name: string;
    spots: readonly { id: TeleportSpotId; name: string; desc: string }[];
  }[];
} & Record<string, unknown>;
