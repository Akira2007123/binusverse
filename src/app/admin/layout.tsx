import type { Metadata } from "next";
import { Card } from "@/components/account/Card";
import { ADMIN } from "@/content/admin";

export const metadata: Metadata = {
  title: ADMIN.metaTitle,
  description: ADMIN.login.note,
  robots: { index: false, follow: false },
};

/** Hanya tampilan. Izin masuk diperiksa di tiap halaman lewat requireAdmin(). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Card>{children}</Card>;
}
