"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Logo } from "@/components/navigasi/Logo";
import { TombolKeluar } from "@/components/auth/TombolKeluar";
import { TautanTombol } from "@/components/ui/Tombol";
import { useSudahMasuk } from "@/lib/auth/sesi";

export type MenuAktif = "cari" | "lapor" | "saya";

const menu: { kode: MenuAktif; label: string; href: string; perluMasuk: boolean }[] = [
  { kode: "cari", label: "Cari", href: "/cari", perluMasuk: false },
  { kode: "lapor", label: "Lapor", href: "/lapor", perluMasuk: false },
  { kode: "saya", label: "Saya", href: "/saya", perluMasuk: true },
];

type HeaderDesktopProps = {
  aktif?: MenuAktif;
  kolomCari?: ReactNode;
  tampilkanCari?: boolean;
  sudahMasuk?: boolean;
  lebarPenuh?: boolean;
};

export function HeaderDesktop({
  aktif,
  kolomCari,
  tampilkanCari = true,
  sudahMasuk: paksaMasuk,
  lebarPenuh = false,
}: HeaderDesktopProps) {
  const sudahMasuk = useSudahMasuk(paksaMasuk);
  return (
    <header className="hidden border-b border-garis-dekoratif bg-latar lg:block">
      <div
        className={`flex min-h-18 items-center gap-8 px-8 ${lebarPenuh ? "" : "mx-auto max-w-360"}`}
      >
        <Logo />
        {tampilkanCari && (
          <div className="flex-1">
            {kolomCari ?? (
              <form action="/cari" role="search" className="w-full">
                <KolomCariHeader />
              </form>
            )}
          </div>
        )}
        <nav aria-label="Navigasi utama" className={tampilkanCari ? "" : "ml-auto"}>
          <ul className="flex items-center gap-1">
            {menu
              .filter((m) => sudahMasuk === true || !m.perluMasuk)
              .map((m) => (
                <li key={m.kode}>
                  <Link
                    href={m.href}
                    aria-current={aktif === m.kode ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-kontrol px-4 text-isi font-bold ${aktif === m.kode ? "bg-primer-muda text-primer" : "text-tinta hover:bg-permukaan"}`}
                  >
                    {m.label}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
        {sudahMasuk === true && <TombolKeluar ukuran="ringkas" />}
        {sudahMasuk === false && (
          <TautanTombol href="/masuk" ukuran="ringkas">
            Masuk
          </TautanTombol>
        )}
      </div>
    </header>
  );
}

type KolomCariHeaderProps = {
  nilai?: string;
  onUbah?: (nilai: string) => void;
};

export function KolomCariHeader({ nilai, onUbah }: KolomCariHeaderProps) {
  return (
    <label className="relative block w-full">
      <span className="sr-only">Cari tempat</span>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-teks-sekunder"
      />
      <input
        type="search"
        name="q"
        value={nilai}
        onChange={onUbah ? (e) => onUbah(e.target.value) : undefined}
        placeholder="Cari tempat, alamat, atau kota"
        autoComplete="off"
        className="min-h-11 w-full rounded-kontrol border border-garis-kontrol bg-latar pr-4 pl-12 text-isi text-tinta placeholder:text-teks-sekunder"
      />
    </label>
  );
}
