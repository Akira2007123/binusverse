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
