import { Suspense } from "react";
import { hint } from "@/components/account/styles";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SupportInbox } from "@/components/admin/SupportInbox";
import { ADMIN } from "@/content/admin";
import { requireAdmin } from "@/server/requireAdmin";

/** Chat menu Support. Bingkainya langsung tampil, isinya setelah sesinya terbukti berlaku. */
export default function AdminMessagesPage() {
  return (
    <div className="mx-auto w-full max-w-7xl">
      <Suspense fallback={<p className={hint}>{ADMIN.home.checking}</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const admin = await requireAdmin();
  return (
    <>
      <AdminHeader admin={admin} page="messages" />
      <SupportInbox />
    </>
  );
}
