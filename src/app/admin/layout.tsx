import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { textLink } from "@/components/account/styles";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { AUTH_UI } from "@/content/account";
import { ADMIN } from "@/content/admin";
import { ADMIN_SITE, HAS_ADMIN_PAGES } from "@/lib/siteMode";

export const metadata: Metadata = {
  title: ADMIN.metaTitle,
  description: ADMIN.login.note,
  robots: { index: false, follow: false },
};

/** Hanya tampilan. Izin masuk diperiksa di tiap halaman lewat requireAdmin(). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  if (!HAS_ADMIN_PAGES) notFound();
  return (
    <div
      className={`landing ${LANDING_FONTS} flex flex-1 flex-col bg-[var(--lp-bg)] text-slate-100`}
    >
      <header className="border-b border-white/10 bg-[var(--lp-card)] px-4 lp-sm:px-6">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4">
          <p className="font-brand text-sm font-semibold tracking-[0.18em]">
            BINUSVERSE <span className="text-orange-300">{ADMIN.badge}</span>
          </p>
          {/* Di website admin tidak ada halaman utama untuk dituju. */}
          {ADMIN_SITE ? null : (
            <Link href="/" className={textLink}>
              {AUTH_UI.back}
            </Link>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 py-8 lp-sm:px-6">{children}</main>
    </div>
  );
}
