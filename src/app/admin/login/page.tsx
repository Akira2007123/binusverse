import { notFound } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { ADMIN } from "@/content/admin";

export default function AdminLoginPage() {
  if (!process.env.DATABASE_URL) notFound();
  const t = ADMIN.login;
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.note}</p>
      <LoginForm />
    </>
  );
}
