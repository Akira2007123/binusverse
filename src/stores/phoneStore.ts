import { create } from "zustand";
import type { Place } from "@/content/phone";

export type PhoneScreen = "home" | "maya";
export type MayaTab = "home" | "schedule" | "notifications" | "settings";

/** Lembar bawah (bottom sheet) di aplikasi BinusMaya simulasi. */
export type MayaSheet =
  | {
      kind: "attendance";
      ok: boolean;
      place: Place;
      course: string;
      at: number;
      /** Jam mulai kelas (ms) bila diabsen sebelum kelasnya dimulai. */
      early?: number;
    }
  | { kind: "examPass" }
  | { kind: "filter" }
  | { kind: "lms" }
  | { kind: "library" }
  | { kind: "classMore" }
  | { kind: "forum"; code: string }
  | { kind: "courseAttendance"; code: string }
  | { kind: "assessment"; code?: string };

/** Jenis kelas yang bisa disembunyikan lewat filter jadwal. */
export type ClassType = "onsite" | "online" | "virtual";

/**
 * HP di dalam game. Saat terbuka, gerak, lompat, dan lihat sekeliling berhenti
 * supaya pemain bisa memakai aplikasinya.
 */
type PhoneState = {
  open: boolean;
  screen: PhoneScreen;
  tab: MayaTab;
  /** Halaman Classroom yang sedang dibuka (kode mata kuliah), menutupi tab. */
  classroom: string | null;
  /** Chat Support sedang dibuka, menutupi tab. */
  support: boolean;
  sheet: MayaSheet | null;
  toast: { text: string; seq: number } | null;
  /** Kelas yang sudah diabsen di sesi ini: kunci kelas -> waktu absen (ms). */
  attended: Record<string, number>;
  notificationsRead: boolean;
  /** Jenis kelas yang tampil di jadwal (filter). */
  shownTypes: Record<ClassType, boolean>;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  openApp: () => void;
  goHome: () => void;
  setTab: (tab: MayaTab) => void;
  openClassroom: (code: string | null) => void;
  openSupport: (support: boolean) => void;
  openSheet: (sheet: MayaSheet | null) => void;
  showToast: (text: string) => void;
  markAttended: (key: string) => void;
  markAllRead: () => void;
  setShownTypes: (types: Record<ClassType, boolean>) => void;
};

/** Tidak ada halaman atau lembar yang menutupi tab. */
const NO_PAGE = { classroom: null, support: false, sheet: null };

export const usePhoneStore = create<PhoneState>()((set, get) => ({
  open: false,
  screen: "home",
  tab: "home",
  classroom: null,
  support: false,
  sheet: null,
  toast: null,
  attended: {},
  notificationsRead: false,
  shownTypes: { onsite: true, online: true, virtual: true },
  setOpen: (open) => set({ open }),
  toggle: () => set({ open: !get().open }),
  openApp: () => set({ screen: "maya" }),
  goHome: () => set({ screen: "home", tab: "home", ...NO_PAGE, toast: null }),
  setTab: (tab) => set({ tab, ...NO_PAGE }),
  openClassroom: (classroom) => set({ ...NO_PAGE, classroom }),
  openSupport: (support) => set({ ...NO_PAGE, support }),
  openSheet: (sheet) => set({ sheet }),
  showToast: (text) => set({ toast: { text, seq: (get().toast?.seq ?? 0) + 1 } }),
  markAttended: (key) => set({ attended: { ...get().attended, [key]: Date.now() } }),
  markAllRead: () => set({ notificationsRead: true }),
  setShownTypes: (shownTypes) => set({ shownTypes }),
}));
