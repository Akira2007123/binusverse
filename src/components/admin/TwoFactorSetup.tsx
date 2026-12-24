import { hint, textLink } from "@/components/account/styles";
import { ADMIN } from "@/content/admin";

/** Dari auth_service/two_factor.py. `qr`: ukuran kotaknya dan isi satu <path>. */
export type Setup = { secret: string; uri: string; qr: { size: number; path: string } };

/** Kode QR dan kuncinya, sekali saja saat admin memasang verifikasi dua langkah. */
export function TwoFactorSetup({ setup: { secret, uri, qr } }: { setup: Setup }) {
  const t = ADMIN.twoFactor;
  return (
    <>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        <li>{t.install}</li>
        <li>{t.scan}</li>
      </ol>
      <svg
        role="img"
        aria-label={t.qr}
        viewBox={`0 0 ${qr.size} ${qr.size}`}
        shapeRendering="crispEdges"
        className="mx-auto mt-4 w-52 rounded-xl"
      >
        <rect width={qr.size} height={qr.size} fill="#fff" />
        <path d={qr.path} fill="#000" />
      </svg>
      <p className={`mt-4 ${hint}`}>
        {t.onPhone}{" "}
        <a href={uri} className={textLink}>
          {t.open}
        </a>
      </p>
      <p className={`mt-1 ${hint}`}>
        {t.typed}{" "}
        <code className="font-semibold break-words text-white">
          {secret.replace(/(.{4})(?=.)/g, "$1 ")}
        </code>
      </p>
    </>
  );
}
