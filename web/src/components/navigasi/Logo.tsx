import Link from "next/link";
import { MapPinCheck } from "lucide-react";

type LogoProps = {
  terang?: boolean;
  className?: string;
};

export function Logo({ terang = false, className = "" }: LogoProps) {
  return (
    <Link
      href="/"
      className={`inline-flex min-h-11 items-center gap-2 rounded-kontrol ${className}`}
    >
      <span
        className={`flex size-8 items-center justify-center rounded-kontrol ${terang ? "bg-latar text-primer" : "bg-primer text-latar"}`}
      >
        <MapPinCheck aria-hidden="true" className="size-5" />
      </span>
      <span
        className={`font-judul text-judul-3 font-extrabold ${terang ? "text-latar" : "text-tinta"}`}
      >
        Aksesin
      </span>
    </Link>
  );
}
