import { create } from "zustand";

export type PhoneScreen = "home" | "maya";
export type MayaTab = "beranda" | "jadwal" | "kuliah" | "profil";

/**
 * HP di dalam game. Saat terbuka, gerak, lompat, dan lihat sekeliling berhenti
 * supaya pemain bisa memakai aplikasinya.
 */
type PhoneState = {
  open: boolean;
  screen: PhoneScreen;
  tab: MayaTab;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  openApp: () => void;
  goHome: () => void;
  setTab: (tab: MayaTab) => void;
};

export const usePhoneStore = create<PhoneState>()((set, get) => ({
  open: false,
  screen: "home",
  tab: "beranda",
  setOpen: (open) => set({ open }),
  toggle: () => set({ open: !get().open }),
  openApp: () => set({ screen: "maya" }),
  goHome: () => set({ screen: "home", tab: "beranda" }),
  setTab: (tab) => set({ tab }),
}));
