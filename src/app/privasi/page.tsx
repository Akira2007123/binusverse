import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/account/Card";
import { hint } from "@/components/account/styles";
import { PRIVACY } from "@/content/privacy";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";

export const metadata: Metadata = { title: PRIVACY.metaTitle };

export default function PrivacyPage() {
  if (!ACCOUNTS_ENABLED) notFound();
  return (
    <Card>
      <h1 className="mt-4 font-heading text-2xl font-semibold">{PRIVACY.title}</h1>
      <p className={`mt-1 ${hint}`}>{PRIVACY.versionLabel}</p>
      {PRIVACY.sections.map((section) => (
        <section key={section.title} className="mt-5">
          <h2 className="font-heading font-semibold">{section.title}</h2>
          <p className={`mt-1 ${hint}`}>{section.body}</p>
        </section>
      ))}
    </Card>
  );
}
