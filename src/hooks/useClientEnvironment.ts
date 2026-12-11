"use client";

import { useSyncExternalStore } from "react";
import {
  detectDevice,
  hasWebGL2,
  type ClientEnvironment,
} from "@/lib/environment";

let cached: ClientEnvironment | null = null;

const subscribe = () => () => {};

function getSnapshot(): ClientEnvironment | null {
  cached ??= { device: detectDevice(), webgl2: hasWebGL2() };
  return cached;
}

function getServerSnapshot(): ClientEnvironment | null {
  return null;
}

/** Jenis perangkat dan dukungan WebGL2. `null` saat render di server. */
export function useClientEnvironment(): ClientEnvironment | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
