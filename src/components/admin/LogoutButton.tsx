"use client";

import { useState } from "react";
import { primaryButton } from "@/components/account/styles";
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
    <>
      <button
        type="button"
        onClick={logout}
        disabled={state === "sending"}
        className={`${primaryButton} lp-sm:w-auto`}
      >
        {state === "sending" ? t.loggingOut : t.logout}
      </button>
      <p role="alert" className="mt-3 text-sm text-amber-200 empty:hidden">
        {state === "failed" ? t.logoutFailed : null}
      </p>
    </>
  );
}
