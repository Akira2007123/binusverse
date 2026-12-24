import type { Metadata } from "next";
import { Suspense } from "react";
import { CampusExplorer } from "@/components/explorer/CampusExplorer";
import { EXPLORER } from "@/content/explorer";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import { requireVisitor } from "@/server/requireVisitor";

export const metadata: Metadata = {
  title: EXPLORER.metaTitle,
  description: EXPLORER.metaDescription,
};

/** Selama akun aktif, kampus baru ditampilkan setelah login terbukti di server. */
export default function ExplorePage() {
  if (!ACCOUNTS_ENABLED) return <CampusExplorer />;
  return (
    <Suspense
      fallback={
        <main className="fixed inset-0 grid place-items-center bg-[#003a6b] p-6 text-white">
          <p role="status">{EXPLORER.gate.checking}</p>
        </main>
      }
    >
      <SignedInCampus />
    </Suspense>
  );
}

async function SignedInCampus() {
  await requireVisitor();
  return <CampusExplorer />;
}
