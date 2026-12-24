import type { ReactNode } from "react";

/** Kotak kecil di tengah halaman admin, untuk login dan pesan galat. */
export const Panel = ({ children }: { children: ReactNode }) => (
  <div className="lp-surface m-auto w-full max-w-md rounded-xl bg-[var(--lp-card)] p-6 ring-1 ring-white/10 lp-sm:p-8">
    {children}
  </div>
);
