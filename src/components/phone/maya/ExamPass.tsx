"use client";

import { COURSES, MAYA, STUDENT } from "@/content/phone";

/** Pola kotak mirip kode QR, dibuat dari ID contoh (bukan kode sungguhan). */
function FakeQr() {
  const n = 21;
  let seed = 7;
  for (const ch of STUDENT.studentId) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    cells.push(seed % 3 === 0);
  }
  /** Tiga kotak penanda di sudut seperti kode QR; null = bukan area penanda. */
  const finder = (x: number, y: number): boolean | null => {
    for (const [fx, fy] of [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ] as const) {
      const dx = x - fx;
      const dy = y - fy;
      if (dx >= 0 && dy >= 0 && dx <= 6 && dy <= 6)
        return (
          dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
        );
    }
    return null;
  };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-32 w-32" shapeRendering="crispEdges" aria-hidden>
      <rect width={n} height={n} fill="#fff" />
      {cells.map((on, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        const fill = finder(x, y) ?? on;
        return fill ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0f172a" /> : null;
      })}
    </svg>
  );
}

/** Isi lembar kartu ujian contoh. */
export function ExamPass() {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <FakeQr />
      <p className="text-sm font-bold uppercase">{STUDENT.name}</p>
      <p className="text-[11px] text-slate-500">{STUDENT.studentId}</p>
      <p className="text-[11px] leading-snug text-slate-600">{MAYA.examPassBody}</p>
      <ul className="mt-1 w-full divide-y divide-slate-100 rounded-xl text-left ring-1 ring-slate-200">
        {COURSES.map((c) => (
          <li
            key={c.code}
            className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
          >
            <span className="min-w-0 truncate">{c.name}</span>
            <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-700">
              {MAYA.eligible}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[10px] font-bold tracking-wide text-orange-600">{MAYA.examPassNote}</p>
    </div>
  );
}
