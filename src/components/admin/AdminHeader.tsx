import { hint } from "@/components/account/styles";
import { AdminNav, type AdminPage } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { ADMIN } from "@/content/admin";
import { formatTime } from "@/lib/formatTime";
import type { requireAdmin } from "@/server/requireAdmin";

type Props = { admin: Awaited<ReturnType<typeof requireAdmin>>; page: AdminPage };

/** Judul, menu, dan tombol keluar. `admin` dari requireAdmin() di halamannya. */
export const AdminHeader = ({ admin, page }: Props) => (
  <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-semibold">{ADMIN[page].title}</h1>
        <p className={`mt-1 ${hint}`}>
          {ADMIN.home.session(admin.username, formatTime(admin.expiresAt))}
        </p>
      </div>
      <LogoutButton />
    </div>
    <AdminNav page={page} />
  </>
);
