"use client";

import Link from "next/link";
import { showCampusNotice } from "@/components/landing/CampusNotice";
import { Icon } from "@/components/landing/Icon";
import { useLandingText } from "@/components/landing/LandingText";
import { useClientEnvironment } from "@/hooks/useClientEnvironment";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";

/**
 * Gaya tombol utama, dipakai juga oleh tombol lain di landing: oranye BINUS
 * dengan teks biru gelap. Kontrasnya sekitar 5,7:1 (lulus WCAG AA), sedangkan teks
 * putih di oranye hanya 2,8:1 (oranye 500) atau 3,6:1 (oranye 600).
 * Tanpa cahaya/bayangan berpendar: warna tombol sudah cukup menonjol.
 */
export const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 font-heading font-semibold text-[#00203f] transition hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-300 active:scale-[0.98]";

const SIZES = {
  small: "px-4 py-2 text-sm",
  large: "px-7 py-3.5 text-base lp-sm:text-lg",
  xl: "w-full px-9 py-4 text-lg lp-sm:w-auto lp-desk:shrink-0",
} as const;

type EnterCampusProps = {
  /** "small" untuk header. */
  size?: "large" | "small" | "xl";
};

/** Tombol "Masuk Kampus", atau penjelasan kalau browsernya tidak bisa menampilkan 3D. */
export function EnterCampus({ size = "large" }: EnterCampusProps) {
  const env = useClientEnvironment();
  const { unsupported } = useLandingText();

  if (env && !env.webgl2) {
    if (size === "small") return null;
    // Teks biasa, bukan role="alert": pesan ini sudah ada sejak halaman dibuka dan
    // tampil di dua tempat, jadi alert membuat pembaca layar menyelanya dua kali.
    return (
      <p className="max-w-xl rounded-xl bg-amber-400/10 p-4 text-sm leading-6 text-amber-200 ring-1 ring-amber-300/30">
        {unsupported}
      </p>
    );
  }

  return <EnterCampusButton className={SIZES[size]} />;
}

/**
 * Tanpa akun, tombol ini hanya menampilkan notif (CampusNotice), karena kampus 3D masih
 * dikembangkan. Selama akun aktif, tombolnya membuka /explore, yang meminta login dulu.
 */
export function EnterCampusButton(props: { className: string; onClick?: () => void }) {
  const { cta } = useLandingText();
  const className = `${PRIMARY_BUTTON} ${props.className}`;
  const label = (
    <>
      {cta}
      <Icon name="right" className="h-[1.1em] w-[1.1em] shrink-0" />
    </>
  );
  if (ACCOUNTS_ENABLED) {
    return (
      <Link href="/explore" prefetch={false} onClick={props.onClick} className={className}>
        {label}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        props.onClick?.();
        showCampusNotice();
      }}
      className={className}
    >
      {label}
    </button>
  );
}
