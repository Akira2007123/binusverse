import { notFound } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Panel } from "@/components/admin/Panel";
import { ADMIN } from "@/content/admin";
import { HAS_ADMIN_PAGES } from "@/lib/siteMode";

export default function AdminLoginPage() {
  if (!process.env.DATABASE_URL || !HAS_ADMIN_PAGES) notFound();
  const t = ADMIN.login;
  return (
    <Panel>
      <h1 className="font-heading text-2xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.note}</p>
      <LoginForm />
    </Panel>
  );
}
