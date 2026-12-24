import { SignInForm } from "@/components/account/SignInForm";
import { ACCOUNT } from "@/content/account";

export default function SignInPage() {
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{ACCOUNT.signIn.title}</h1>
      <SignInForm />
    </>
  );
}
