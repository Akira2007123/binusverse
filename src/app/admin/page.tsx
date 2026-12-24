import { Suspense } from "react";
import { LogoutButton } from "@/components/admin/LogoutButton";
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
    <Suspense fallback={<p className="mt-4 text-sm text-slate-300">{ADMIN.home.checking}</p>}>
      <AdminHome />
    </Suspense>
  );
}

async function AdminHome() {
  const admin = await requireAdmin();
  const t = ADMIN.home;
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt className="text-slate-300">{t.signedInAs}</dt>
        <dd className="font-semibold break-words">{admin.username}</dd>
        <dt className="text-slate-300">{t.until}</dt>
        <dd>{formatTime(admin.expiresAt)}</dd>
      </dl>
      <LogoutButton />
      <VisitorList />
    </>
  );
}
