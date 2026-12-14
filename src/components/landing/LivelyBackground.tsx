/**
 * Latar landing yang hidup: cahaya warna BINUS (biru, oranye) plus biru muda
 * dan ungu yang bergerak pelan, pola titik halus, dan kilau di atas.
 * Diam bila prefers-reduced-motion. Posisi fixed, jadi tetap terlihat saat scroll.
 *
 * Cahaya dibuat dari gradasi radial (lihat .aurora di globals.css), bukan
 * lingkaran yang di-blur: filter blur besar yang bergerak dihitung ulang GPU
 * setiap frame dan membuat halaman patah-patah di laptop dengan grafis bawaan.
 */
export function LivelyBackground() {
  return (
    <div
      aria-hidden
      className="lively-bg pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#00336a]"
    >
      <div className="aurora aurora-a" />
      <div className="aurora aurora-b" />
      <div className="aurora aurora-c" />
      <div className="aurora aurora-d" />
      <div className="aurora aurora-e" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.10)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className="lively-shade absolute inset-0 bg-gradient-to-b from-transparent via-[#00336a]/20 to-[#00264d]/50" />
    </div>
  );
}
