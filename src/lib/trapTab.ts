/** Yang bisa dicapai dengan Tab. Belakang panel yang gelap (tabIndex -1) tidak termasuk. */
const TABBABLE =
  "a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex='0']";

/**
 * Tab dan Shift+Tab berputar di dalam `box` (HP, menu, panel): dari yang terakhir kembali ke yang
 * pertama, dan sebaliknya. Fokus yang ada di luarnya dibawa masuk lagi.
 */
export function trapTab(event: KeyboardEvent, box: HTMLElement | null) {
  if (event.key !== "Tab" || !box) return;
  const items = Array.from(box.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    // getClientRects kosong: sedang disembunyikan (display: none). inert: tertutup lembar.
    (item) => item.tabIndex >= 0 && item.getClientRects().length > 0 && !item.closest("[inert]"),
  );
  const next = event.shiftKey ? items.at(-1) : items[0];
  if (!next) return;
  const active = document.activeElement;
  const ahead = event.shiftKey
    ? Node.DOCUMENT_POSITION_PRECEDING
    : Node.DOCUMENT_POSITION_FOLLOWING;
  // Masih ada tujuan di arah itu: biarkan browser yang memindahkannya.
  if (
    active &&
    box.contains(active) &&
    items.some((item) => active.compareDocumentPosition(item) & ahead)
  )
    return;
  event.preventDefault();
  next.focus();
}
