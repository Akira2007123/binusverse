"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { HOME, savedLang } from "@/lib/locale";

const subscribe = () => () => {};

/** Tautan ke halaman utama, langsung ke bahasa yang pernah dipilih lewat bendera. */
export function HomeLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const lang = useSyncExternalStore(subscribe, savedLang, () => null);
  return <Link {...props} href={lang === "en" ? HOME.en : HOME.id} />;
}
