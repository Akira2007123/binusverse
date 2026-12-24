"use client";

import { primaryButton } from "@/components/account/styles";
import { Panel } from "@/components/admin/Panel";
import { ADMIN } from "@/content/admin";

export default function AdminError({ retry }: { retry: () => void }) {
  const t = ADMIN.error;
  return (
    <Panel>
      <div role="alert">
        <h1 className="font-heading text-2xl font-semibold">{t.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.body}</p>
        <button type="button" onClick={() => retry()} className={primaryButton}>
          {t.retry}
        </button>
      </div>
    </Panel>
  );
}
