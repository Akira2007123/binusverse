"use client";

import { useEffect, useState } from "react";

/**
 * true saat pengguna di dekat atas halaman atau sedang scroll ke atas,
 * false saat scroll ke bawah. Dipakai navbar dan sidebar kanan.
 */
export function useShowOnScrollUp(topOffset = 80, threshold = 8) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < topOffset) setVisible(true);
        else if (y < last - threshold) setVisible(true);
        else if (y > last + threshold) setVisible(false);
        else return;
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [topOffset, threshold]);

  return visible;
}
