import type { TeleportSpotId } from "@/scene/campus/layout";

/**
 * Teks menu Teleport di /explore: pilih tempat, pemain langsung pindah ke
 * sana. Posisi tiap titik ada di TELEPORT_SPOTS (src/scene/campus/layout.ts).
 * Baru area luar gedung; ruangan dalam ditambahkan setelah dipasang di model.
 */
export const TELEPORT = {
  button: "Teleport",
  open: "buka menu teleport",
  shortcut: "T",
  title: "Teleport",
  subtitle: "Pilih tempat, kamu langsung pindah ke sana untuk melihatnya dari dekat.",
  dialogLabel: "Menu teleport",
  close: "Tutup",
  closeHint: "atau tekan T / Esc",
  groups: [
    {
      name: "Di luar gedung",
      spots: [
        { id: "plazaDepan", name: "Plaza depan", desc: "Titik mulai, menghadap menara 21 lantai" },
        { id: "terasLobi", name: "Teras lobi menara", desc: "Teras beratap di kaki menara" },
        { id: "dropoff", name: "Kanopi drop-off", desc: "Kanopi depan gedung selatan taman" },
        { id: "taman", name: "Taman BINUS", desc: "Huruf BINUS dan teras bertingkat" },
        { id: "admission", name: "Gedung ADMISSION", desc: "Gedung utara taman, 6 lantai" },
        { id: "sampingKanan", name: "Gedung samping", desc: "Dua lantai dengan atap terbuka" },
        { id: "belakangMenara", name: "Belakang menara", desc: "Menara dilihat dari utara" },
      ],
    },
  ],
} as const satisfies {
  groups: readonly {
    name: string;
    spots: readonly { id: TeleportSpotId; name: string; desc: string }[];
  }[];
} & Record<string, unknown>;
