/** Tombol utama halaman akun dan admin, sama gayanya dengan tombol utama landing. */
export const primaryButton =
  "mt-6 flex min-h-12 w-full items-center justify-center rounded-full bg-orange-500 px-6 font-heading font-semibold text-[#00203f] transition hover:bg-orange-400 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60";

/** Tombol kedua, di bawah tombol utama. */
export const outlineButton =
  "mt-3 flex min-h-12 w-full items-center justify-center rounded-full px-6 font-heading font-semibold ring-1 ring-white/30 transition hover:bg-white/10 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60";

export const textLink =
  "py-1 text-sm font-semibold text-orange-300 underline-offset-4 hover:underline";

/** Kotak isian. Tingginya sama untuk teks, tanggal, dan pilihan. */
export const inputBox =
  "mt-1.5 h-12 w-full rounded-xl bg-white/10 px-4 text-base text-white ring-1 ring-white/20 focus:bg-white/15 focus:ring-2 focus:ring-orange-300 focus:outline-none aria-invalid:ring-2 aria-invalid:ring-amber-300 scheme-dark *:bg-[#003b78] [html.light_&]:text-[#00203f] [html.light_&]:scheme-light [html.light_&]:*:bg-white";

/** Satu angka kode email. Yang akan diisi ditandai selama isiannya aktif. */
export const codeBox =
  "flex h-14 items-center justify-center rounded-lg lp-sm:rounded-xl bg-white/10 font-heading text-2xl font-semibold text-white ring-1 ring-white/20 outline-orange-300 group-focus-within:data-active:outline-2 [html.light_&]:text-[#00203f] [html.light_&]:outline-[#c2410c]";

export const hint = "text-sm leading-relaxed text-slate-300";
