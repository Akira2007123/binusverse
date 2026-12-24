import { AccountPanel } from "@/components/account/AccountPanel";
import { ACCOUNT } from "@/content/account";

export default function AccountPage() {
  return (
    <>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{ACCOUNT.home.title}</h1>
      <AccountPanel />
    </>
  );
}
