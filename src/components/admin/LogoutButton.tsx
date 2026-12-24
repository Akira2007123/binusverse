"use client";

import { useState } from "react";
import { ADMIN } from "@/content/admin";
import { callAuth } from "@/lib/authApi";

export function LogoutButton() {
  const t = ADMIN.home;
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");

  async function logout() {
    setState("sending");
    if ((await callAuth("admin/session", "DELETE")).problem) setState("failed");
    else window.location.replace("/admin/login");
  }

  return (
    <div>
      <button
        type="button"
        onClick={logout}
        disabled={state === "sending"}
        className="min-h-11 rounded-full px-5 font-heading text-sm font-semibold ring-1 ring-white/30 transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
      >
        {state === "sending" ? t.loggingOut : t.logout}
      </button>
      <p role="alert" className="mt-2 text-sm text-amber-200 empty:hidden">
        {state === "failed" ? t.logoutFailed : null}
      </p>
    </div>
  );
}
