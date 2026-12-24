import { notFound } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Panel } from "@/components/admin/Panel";
import { HAS_ADMIN_PAGES } from "@/lib/siteMode";

export default function AdminLoginPage() {
  if (!process.env.DATABASE_URL || !HAS_ADMIN_PAGES) notFound();
  return (
    <Panel>
      <LoginForm />
    </Panel>
  );
}
