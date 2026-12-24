import { Suspense } from "react";
import { hint } from "@/components/account/styles";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { SecurityLog } from "@/components/admin/SecurityLog";
import { VisitorList } from "@/components/admin/VisitorList";
import { ADMIN } from "@/content/admin";
import { formatTime } from "@/lib/formatTime";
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
  const t = ADMIN.home;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold">{t.title}</h1>
          <p className={`mt-1 ${hint}`}>{t.session(admin.username, formatTime(admin.expiresAt))}</p>
        </div>
        <LogoutButton />
      </div>
      <VisitorList />
      <SecurityLog />
    </>
  );
}
