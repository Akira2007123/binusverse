"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CLASS_KIND_LABEL, MAYA, PHONE, STUDENT, type ClassKind } from "@/content/phone";
import { usePhoneStore } from "@/stores/phoneStore";
import { BuildingIcon, ChevronDownIcon, ScanIcon, VideoIcon, WifiIcon } from "../icons";

/** Foto profil diganti inisial (data dianonimkan). */
export function Avatar({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 font-extrabold text-white ring-2 ring-white ${className}`}
    >
      {STUDENT.initials}
    </span>
  );
}

/** Penanda di layar yang tidak memuat baris atas, supaya tidak dikira aplikasi resminya. */
export function SimulationBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-orange-800 uppercase ring-1 ring-orange-300 ${className}`}
    >
      {PHONE.app.badge}
    </span>
  );
}

/** Baris atas tab utama: pil peran, tombol pindai, foto profil. */
export function TopBar() {
  const showToast = usePhoneStore((s) => s.showToast);
  const setTab = usePhoneStore((s) => s.setTab);
  return (
    <div className="flex items-center gap-2 px-3 pt-9 pb-2 short:pt-8">
      <button
        type="button"
        onClick={() => showToast(MAYA.roleNotInSim)}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white py-1.5 pr-2.5 pl-3.5 text-left shadow-sm"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12px] leading-tight font-bold text-slate-900">
            {STUDENT.role}
          </span>
          <span className="block truncate text-[10px] leading-tight text-slate-600">
            {STUDENT.org}
          </span>
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-800" />
      </button>
      <button
        type="button"
        aria-label="Scan"
        onClick={() => showToast(MAYA.scanNotInSim)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm"
      >
        <ScanIcon className="h-5 w-5" />
      </button>
      <button type="button" aria-label={MAYA.settings} onClick={() => setTab("settings")}>
        <Avatar className="h-9 w-9 text-xs" />
      </button>
    </div>
  );
}

export function KindChip({ kind }: { kind: ClassKind }) {
  const style = {
    onsite: "text-slate-700 ring-slate-500",
    online: "text-slate-700 ring-sky-500",
    virtual: "text-slate-700 ring-purple-700",
  }[kind];
  const Icon = kind === "onsite" ? BuildingIcon : kind === "online" ? WifiIcon : VideoIcon;
  const iconColor =
    kind === "onsite" ? "text-slate-500" : kind === "online" ? "text-sky-500" : "text-purple-700";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-[1.5px] ${style}`}
    >
      <Icon className={`h-3 w-3 ${iconColor}`} />
      {CLASS_KIND_LABEL[kind]}
    </span>
  );
}

/** Baris ikon + teks di kartu jadwal. */
export function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-[11px] text-slate-700">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 ring-1 ring-slate-200">
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Judulnya tampil di atas isinya. `label`: hanya untuk pembaca layar, kalau judulnya tidak ada. */
type SheetName = { title: string; label?: undefined } | { title?: undefined; label: string };

/**
 * Lembar bawah di dalam layar HP. Selama terbuka, yang ditutupinya inert (MayaApp dan InGamePhone),
 * jadi Tab langsung masuk ke lembar. Setelah ditutup, fokus kembali ke tempatnya semula.
 */
export function Sheet({ title, label = title, children }: SheetName & { children: ReactNode }) {
  const openSheet = usePhoneStore((s) => s.openSheet);
  const dialog = useRef<HTMLDivElement>(null);
  // Dicatat sebelum lembarnya tampil: tombol yang menjadi inert langsung kehilangan fokusnya.
  const [opener] = useState(() => document.activeElement);
  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    return () => {
      if (document.activeElement === document.body && opener instanceof HTMLElement)
        opener.focus({ preventScroll: true });
    };
  }, [opener]);
  return (
    <div
      ref={dialog}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className="absolute inset-0 z-30 flex flex-col justify-end outline-none"
    >
      <button
        type="button"
        aria-label="Tutup"
        onClick={() => openSheet(null)}
        className="absolute inset-0 cursor-default bg-black/45"
      />
      <div className="maya-sheet relative max-h-[85%] overflow-y-auto rounded-t-3xl bg-white px-4 pt-2 pb-7 text-slate-900 shadow-2xl">
        <div className="mb-2 flex justify-end">
          <span className="absolute top-2 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-slate-300" />
          <SimulationBadge />
        </div>
        {title && <h3 className="mb-3 text-sm font-bold">{title}</h3>}
        {children}
      </div>
    </div>
  );
}

/** Pesan singkat di bawah layar, hilang sendiri. */
export function Toast() {
  const toast = usePhoneStore((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => {
      if (usePhoneStore.getState().toast?.seq === toast.seq)
        usePhoneStore.setState({ toast: null });
    }, 2400);
    return () => window.clearTimeout(id);
  }, [toast]);
  if (!toast) return null;
  return (
    <p
      role="status"
      key={toast.seq}
      className="pointer-events-none absolute inset-x-6 bottom-20 z-40 rounded-xl bg-slate-900/90 px-3 py-2 text-center text-[11px] text-white shadow-lg short:bottom-6"
    >
      {toast.text}
    </p>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  tone = "orange",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "orange" | "green" | "slate";
}) {
  const tones = {
    orange: "bg-gradient-to-b from-orange-400 to-orange-500 text-white",
    green: "bg-emerald-500 text-white",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-center gap-2 rounded-lg py-2 text-[13px] font-bold tracking-wide uppercase shadow-sm transition active:scale-[0.98] disabled:opacity-60 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-2xl bg-white shadow-sm ${className}`}>
      {children}
    </section>
  );
}
