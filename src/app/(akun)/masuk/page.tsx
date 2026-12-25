import { SignInForm } from "@/components/account/SignInForm";
import { hint } from "@/components/account/styles";
import { ACCOUNT } from "@/content/account";

export default function SignInPage() {
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{ACCOUNT.signIn.title}</h1>
      <p className={`mt-2 ${hint}`}>{ACCOUNT.independent}</p>
      <SignInForm />
    </>
  );
}
