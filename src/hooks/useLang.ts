import { createContext, use } from "react";
import type { Lang } from "@/lib/locale";

/** Diisi landing (components/landing/LandingText.tsx). Di halaman lain selalu Indonesia. */
export const LangContext = createContext<Lang>("id");

export const useLang = () => use(LangContext);

/** Teks dalam bahasa halamannya, untuk komponen yang juga dipakai di luar landing. */
export function useText<T>(id: NoInfer<T>, en: T): T {
  return useLang() === "en" ? en : id;
}
