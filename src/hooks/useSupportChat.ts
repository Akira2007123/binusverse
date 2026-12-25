import { useEffect } from "react";
import { ACCOUNTS_ENABLED } from "@/lib/authApi";
import { useSupportStore } from "@/stores/supportStore";
import { usePolling } from "./usePolling";

/**
 * Chat dengan pengelola, selama `visible`: balasan baru diambil berkala dan langsung ditandai sudah
 * dibuka. Percakapannya satu, dipakai di HP dalam game dan di panel Ariya.
 */
export function useSupportChat(visible: boolean) {
  const support = useSupportStore();
  const { chat, problem, failed, load, markRead } = support;
  const signedOut = [problem, failed?.problem].some((p) => p?.code === "SIGNED_OUT");
  usePolling(load, { active: visible && ACCOUNTS_ENABLED, signedOut });

  const unread = chat?.unread ?? 0;
  useEffect(() => {
    if (visible && unread > 0) void markRead();
    // `chat`: pesan yang datang selagi ditandai membuat angkanya tetap sama.
  }, [visible, chat, unread, markRead]);

  return { ...support, signedOut, notice: (failed?.problem ?? problem)?.message };
}
