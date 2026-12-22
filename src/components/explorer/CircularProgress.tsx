type CircularProgressProps = {
  /** Progres 0 sampai 100. */
  value: number;
  /** Nama untuk pembaca layar. */
  label: string;
  /** Keterangan tahap, dibacakan setelah persen. */
  status: string;
  /** Cahaya tipis berputar sepanjang lingkaran: tanda masih bekerja. */
  busy: boolean;
  className?: string;
};

const ring = { cx: 60, cy: 60, r: 53, fill: "none", strokeWidth: 8 } as const;
const layer = "absolute inset-0 h-full w-full";

/** Lingkaran progres dengan persen di tengah. Terisi searah jarum jam dari atas. */
export function CircularProgress({ value, label, status, busy, className }: CircularProgressProps) {
  const percent = Math.round(value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}% · ${status}`}
      className={`relative shrink-0 ${className ?? ""}`}
    >
      <svg aria-hidden viewBox="0 0 120 120" className={layer}>
        <circle {...ring} className="stroke-white/15" />
      </svg>
      <svg aria-hidden viewBox="0 0 120 120" className={`${layer} -rotate-90`}>
        {/* Di 0% ujung garis yang bulat tetap tergambar sebagai titik, jadi dilewati. */}
        {value >= 0.5 && (
          <circle
            {...ring}
            pathLength={100}
            strokeDasharray={`${value} 100`}
            strokeLinecap="round"
            className="stroke-orange-500"
          />
        )}
      </svg>
      {/* SVG sendiri supaya putarannya dijalankan GPU: tetap bergerak walau thread
          utama sibuk menyiapkan scene dan angka persennya sempat berhenti. Letaknya di
          atas isi, jadi tetap terlihat saat lingkaran hampir penuh. */}
      {busy && (
        <svg
          aria-hidden
          viewBox="0 0 120 120"
          className={`${layer} animate-spin will-change-transform [animation-duration:1.8s] motion-reduce:hidden`}
        >
          <circle
            {...ring}
            pathLength={100}
            strokeDasharray="14 86"
            strokeLinecap="round"
            className="stroke-white/30"
          />
        </svg>
      )}
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center font-brand text-4xl font-semibold tabular-nums short:text-2xl"
      >
        {percent}
        <span className="ml-0.5 text-xl text-orange-300 short:text-base">%</span>
      </span>
    </div>
  );
}
