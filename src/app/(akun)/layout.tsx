import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/account/Card";
import { ACCOUNT } from "@/content/account";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";

export const metadata: Metadata = {
  title: ACCOUNT.metaTitle,
  description: ACCOUNT.metaDescription,
};

/** Halaman akun pengunjung. Semuanya statis; datanya hanya lewat /api/account. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!ACCOUNTS_ENABLED) notFound();
  return <Card>{children}</Card>;
}
