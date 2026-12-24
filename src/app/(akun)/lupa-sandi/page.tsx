import { ResetForm } from "@/components/account/ResetForm";
import { ACCOUNT } from "@/content/account";

export default function ResetPage() {
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{ACCOUNT.reset.title}</h1>
      <ResetForm />
    </>
  );
}
