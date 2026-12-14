import { useId } from "react";

/** Ikon garis sederhana untuk HP di dalam game (SVG sendiri, tanpa pustaka ikon). */
type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </svg>
  );
}

export function JumpIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.4}>
      <path d="M12 19V6" />
      <path d="m6.5 11.5 5.5-5.5 5.5 5.5" />
      <path d="M5 21.5h14" />
    </svg>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

export function BookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
      <path d="M12 6.5V20" />
    </svg>
  );
}

export function UserIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" />
    </svg>
  );
}

export function PinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function ChevronIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function TaskIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4M8.5 11l2 2 4-4M8.5 17h7" />
    </svg>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </svg>
  );
}

/** Sinyal, WiFi, dan baterai di status bar. */
export function StatusIcons({ className }: IconProps) {
  return (
    <span className={`flex items-center gap-1 ${className ?? ""}`} aria-hidden>
      <svg viewBox="0 0 18 12" className="h-2.5 w-3.5" fill="currentColor">
        <rect x="0" y="8" width="3" height="4" rx="0.8" />
        <rect x="5" y="5.5" width="3" height="6.5" rx="0.8" />
        <rect x="10" y="3" width="3" height="9" rx="0.8" />
        <rect x="15" y="0" width="3" height="12" rx="0.8" />
      </svg>
      <svg viewBox="0 0 16 12" className="h-2.5 w-3.5" fill="currentColor">
        <path d="M8 12 5.4 9.1a3.6 3.6 0 0 1 5.2 0L8 12Z" />
        <path d="M3.6 7.2a6.2 6.2 0 0 1 8.8 0l-1.2 1.3a4.5 4.5 0 0 0-6.4 0L3.6 7.2Z" opacity=".9" />
        <path
          d="M1.4 4.8a9.4 9.4 0 0 1 13.2 0l-1.2 1.3a7.6 7.6 0 0 0-10.8 0L1.4 4.8Z"
          opacity=".75"
        />
      </svg>
      <svg viewBox="0 0 26 12" className="h-2.5 w-5">
        <rect
          x="0.6"
          y="0.6"
          width="21.8"
          height="10.8"
          rx="3"
          fill="none"
          stroke="currentColor"
          opacity=".5"
        />
        <rect x="2.3" y="2.3" width="15.5" height="7.4" rx="1.6" fill="currentColor" />
        <rect x="23.6" y="3.8" width="1.8" height="4.4" rx="0.9" fill="currentColor" opacity=".5" />
      </svg>
    </span>
  );
}

/**
 * Ikon aplikasi portal mahasiswa simulasi: desain sendiri (topi wisuda di atas
 * buku terbuka), bukan logo resmi BINUS atau BinusMaya.
 */
export function MayaAppIcon({ className }: IconProps) {
  const id = useId();
  const bg = `${id}-bg`;
  const or = `${id}-or`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b6bc2" />
          <stop offset="1" stopColor="#002f5c" />
        </linearGradient>
        <linearGradient id={or} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fdba74" />
          <stop offset="1" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${bg})`} />
      <circle cx="50" cy="13" r="15" fill="#ffffff" opacity=".07" />
      <path
        d="M14 38.5c6-2.2 12.2-1.8 18 1.7 5.8-3.5 12-3.9 18-1.7V48c-6-2.2-12.2-1.8-18 1.7-5.8-3.5-12-3.9-18-1.7Z"
        fill="#fff"
      />
      <path d="M32 40.2v9.5" stroke="#002f5c" strokeWidth="1.6" opacity=".35" />
      <path d="m32 13.5 20 8.5-20 8.5-20-8.5Z" fill={`url(#${or})`} />
      <path d="M21 26v6.5c3 2.6 7 3.8 11 3.8s8-1.2 11-3.8V26l-11 4.6Z" fill="#fff" />
      <path d="M50 22.5v8.5" stroke="#fdba74" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="32.5" r="2" fill="#fdba74" />
    </svg>
  );
}

// ---------- Ikon aplikasi BinusMaya simulasi (gambar sendiri) ----------

function Line({
  className,
  children,
  w = 2,
}: IconProps & { children: React.ReactNode; w?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={w}>
      {children}
    </svg>
  );
}

export const ScanIcon = (p: IconProps) => (
  <Line {...p} w={2.4}>
    <path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" />
  </Line>
);
export const ChevronDownIcon = (p: IconProps) => (
  <Line {...p} w={2.4}>
    <path d="m6 9 6 6 6-6" />
  </Line>
);
export const ChevronLeftIcon = (p: IconProps) => (
  <Line {...p} w={2.4}>
    <path d="m15 5-7 7 7 7" />
  </Line>
);
export const BellIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5v4.2L3.6 16.4a1 1 0 0 0 .9 1.6h15a1 1 0 0 0 .9-1.6l-1.9-3.2V9A6.5 6.5 0 0 0 12 2.5Z" />
    <path d="M9.5 19.5a2.5 2.5 0 0 0 5 0Z" />
  </svg>
);
export const HomeSolidIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M12 3 2.5 11.2a1 1 0 0 0 .7 1.8H5v7a1 1 0 0 0 1 1h4v-5.5h4V21h4a1 1 0 0 0 1-1v-7h1.8a1 1 0 0 0 .7-1.8Z" />
  </svg>
);
export const CalendarSolidIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2Z" />
    <path
      fill="#fff"
      d="M6 10h3v2.5H6zM10.5 10h3v2.5h-3zM15 10h3v2.5h-3zM6 14.5h3V17H6zM10.5 14.5h3V17h-3zM15 14.5h3V17h-3z"
    />
  </svg>
);
export const BuildingIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4h4a1 1 0 0 1 1 1v11h-6v-4h-4v4Zm3-14v2h2V7Zm4 0v2h2V7Zm-4 4v2h2v-2Zm4 0v2h2v-2Zm5 0v2h2v-2Zm0 4v2h2v-2ZM7 15v2h2v-2Z" />
  </svg>
);
export const WifiIcon = (p: IconProps) => (
  <Line {...p} w={2.4}>
    <path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.5a9 9 0 0 1 12.4 0M9.2 16a4 4 0 0 1 5.6 0" />
    <circle cx="12" cy="19.3" r="0.9" fill="currentColor" />
  </Line>
);
export const VideoIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <rect x="2.5" y="6" width="13" height="12" rx="2" />
    <path d="m16.5 10.5 5-3v9l-5-3Z" />
  </svg>
);
export const FlameIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 21a6 6 0 0 0 6-6c0-4-3.5-5.5-3.5-9.5C11 7 9 9.5 9 12.5a2.5 2.5 0 0 1-2.4-2.3A6 6 0 0 0 12 21Z" />
  </Line>
);
export const ForumIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M3 4h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H8l-4 3v-3H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
    <path d="M18 8h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-1v3l-4-3h-6a1 1 0 0 1-1-1v-2h7a2 2 0 0 0 2-2Z" />
  </svg>
);
export const AttendanceIcon = (p: IconProps) => (
  <Line {...p} w={2.2}>
    <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
    <path d="M8 2.5v4M16 2.5v4M12 10v4l2.5 1.5" />
  </Line>
);
export const ClipboardIcon = (p: IconProps) => (
  <Line {...p} w={2.2}>
    <rect x="4.5" y="4" width="15" height="17.5" rx="2.5" />
    <path d="M9 2.5h6V6H9zM8.5 11h7M8.5 14.5h7M8.5 18h4" />
  </Line>
);
export const GridIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <rect x="3" y="3" width="8" height="8" rx="1.5" />
    <rect x="13" y="3" width="8" height="8" rx="1.5" />
    <rect x="3" y="13" width="8" height="8" rx="1.5" />
    <rect x="13" y="13" width="8" height="8" rx="1.5" />
  </svg>
);
export const DotsGridIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    {[5, 12, 19].flatMap((x) =>
      [7, 12, 17].map((y) => (
        <rect key={`${x}-${y}`} x={x - 2.2} y={y - 2} width="4.4" height="4" rx="1.2" />
      )),
    )}
  </svg>
);
export const FilterIcon = (p: IconProps) => (
  <Line {...p} w={2.2}>
    <path d="M4 7h16M7 12h10M10 17h4" />
  </Line>
);
export const ListIcon = (p: IconProps) => (
  <Line {...p} w={2.6}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Line>
);
export const EyeIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Line>
);
export const PhoneCallIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <path d="M6.6 3.5 9 3a1 1 0 0 1 1.1.6l1.3 3.2a1 1 0 0 1-.3 1.1L9.4 9.4a12 12 0 0 0 5.2 5.2l1.5-1.7a1 1 0 0 1 1.1-.3l3.2 1.3a1 1 0 0 1 .6 1.1l-.5 2.4a1 1 0 0 1-1 .8A16.5 16.5 0 0 1 5.8 4.5a1 1 0 0 1 .8-1Z" />
  </svg>
);
export const CheckIcon = (p: IconProps) => (
  <Line {...p} w={3}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Line>
);
export const CloseIcon = (p: IconProps) => (
  <Line {...p} w={2.8}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Line>
);
export const PersonIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden fill="currentColor">
    <circle cx="12" cy="8.5" r="4.5" />
    <path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7Z" />
  </svg>
);
export const LogoutIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M3.5 12h11M10.5 8l4 4-4 4" />
  </Line>
);
export const HalfCircleIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" className={p.className} aria-hidden>
    <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M12 3.5a8.5 8.5 0 0 0 0 17Z" fill="currentColor" />
  </svg>
);
export const KeyIcon = (p: IconProps) => (
  <Line {...p}>
    <circle cx="8" cy="12" r="3.5" />
    <path d="M11.5 12H21M17.5 12v3M20.5 12v2" />
  </Line>
);
export const ShieldIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6Z" />
    <rect x="9.5" y="11" width="5" height="4" rx="1" />
    <path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11" />
  </Line>
);
export const DocIcon = (p: IconProps) => (
  <Line {...p}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
  </Line>
);
export const HelpIcon = (p: IconProps) => (
  <Line {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.2v.1" />
  </Line>
);
export const MailIcon = (p: IconProps) => (
  <Line {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m4 7 8 6 8-6" />
  </Line>
);

/** Ikon bulat menu aplikasi di beranda (gaya tombol biru mengilap, glyph sendiri). */
export function AppGlyph({ id, className }: { id: string; className?: string }) {
  const glyph: Record<string, React.ReactNode> = {
    neksus: <path d="M8 17V7l8 10V7" strokeWidth={2.6} />,
    lms: <path d="m12 6 9 4-9 4-9-4Zm-5 6v4c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4" />,
    academic: <path d="M5 8h4M5 12h6M5 16h4M13 10l2 2 4-4M13 16h6" />,
    beelingua: <path d="M5 6h11a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-5l-4 3v-3H5Zm4 5h6" />,
    library: (
      <path d="M12 7c-2-1.5-4.5-2-7.5-1.5v12c3-.5 5.5 0 7.5 1.5 2-1.5 4.5-2 7.5-1.5v-12C16.5 5 14 5.5 12 7Zm0 0v12" />
    ),
    activity: <path d="M5 19V14M9 19v-7M13 19v-4M17 19V9M5 10l4-3 4 3 6-5" />,
    support: (
      <path d="M5 13v-1a7 7 0 0 1 14 0v1M5 13h2.5v5H5zM16.5 13H19v5h-2.5zM19 18c0 1.5-2 2.5-5 2.5" />
    ),
  };
  if (id === "more") {
    return (
      <span
        className={`flex items-center justify-center rounded-full bg-gradient-to-b from-slate-300 to-slate-400 text-white shadow-inner ${className ?? ""}`}
      >
        <DotsGridIcon className="h-1/2 w-1/2" />
      </span>
    );
  }
  return (
    <span
      className={`flex items-center justify-center rounded-full bg-gradient-to-b from-[#3aa0e8] to-[#0b5fa8] shadow-[inset_0_2px_0_rgba(255,255,255,0.35)] ${className ?? ""}`}
    >
      <span className="flex h-[62%] w-[62%] items-center justify-center rounded-[28%] bg-white text-[#f08a1c]">
        <svg viewBox="0 0 24 24" className="h-[78%] w-[78%]" {...base} strokeWidth={2.2}>
          {glyph[id]}
        </svg>
      </span>
    </span>
  );
}
