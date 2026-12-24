import Link from "next/link";
import { RegisterForm } from "@/components/account/RegisterForm";
import { hint, primaryButton } from "@/components/account/styles";
import { ACCOUNT } from "@/content/account";
import { REGISTRATION_OPEN } from "@/lib/authApi";

export default function RegisterPage() {
  if (REGISTRATION_OPEN) return <RegisterForm />;
  const t = ACCOUNT.register;
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{t.title}</h1>
      <p className={`mt-2 ${hint}`}>{t.closed}</p>
      <Link href="/masuk" className={primaryButton}>
        {t.signIn}
      </Link>
    </>
  );
}
