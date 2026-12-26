import Image from "next/image";

type BinusLogoProps = {
  /** Dibaca pembaca layar. Kosong bila logonya hanya hiasan. */
  alt: string;
  width: number;
  height: number;
  /** Lebar logo di layar. */
  className: string;
  preload?: boolean;
};

/** Logo BINUS: versi putih untuk tema gelap, logo asli untuk tema terang. */
export function BinusLogo({ alt, className, ...image }: BinusLogoProps) {
  return (
    <>
      <Image
        src="/images/landing/binus-logo-gelap.png"
        alt={alt}
        className={`h-auto ${className} [html.light_&]:hidden`}
        {...image}
      />
      <Image
        src="/images/landing/binus-logo.png"
        alt={alt}
        className={`hidden h-auto ${className} [html.light_&]:block`}
        {...image}
      />
    </>
  );
}
