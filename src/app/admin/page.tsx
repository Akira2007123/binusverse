import { Suspense } from "react";
import { hint } from "@/components/account/styles";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SecurityLog } from "@/components/admin/SecurityLog";
import { VisitorList } from "@/components/admin/VisitorList";
import { ADMIN } from "@/content/admin";
import { requireAdmin } from "@/server/requireAdmin";

/**
 * Bingkai halaman langsung tampil, isinya baru dibuat setelah sesinya terbukti
 * berlaku. Yang belum masuk hanya menerima "Memeriksa sesi" lalu dialihkan.
 */
export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-7xl">
      <Suspense fallback={<p className={hint}>{ADMIN.home.checking}</p>}>
        <AdminHome />
      </Suspense>
    </div>
  );
}

async function AdminHome() {
  const admin = await requireAdmin();
  return (
    <>
      <AdminHeader admin={admin} page="home" />
      <VisitorList />
      <SecurityLog />
    </>
  );
}
