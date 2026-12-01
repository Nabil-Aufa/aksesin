import Link from "next/link";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Logo } from "@/components/navigasi/Logo";
import { TautanTombol } from "@/components/ui/Tombol";

export type MenuAktif = "cari" | "lapor" | "saya";

const menu: { kode: MenuAktif; label: string; href: string }[] = [
  { kode: "cari", label: "Cari", href: "/cari" },
  { kode: "lapor", label: "Lapor", href: "/lapor" },
  { kode: "saya", label: "Saya", href: "/saya" },
];

type HeaderDesktopProps = {
  aktif?: MenuAktif;
  kolomCari?: ReactNode;
};

export function HeaderDesktop({ aktif, kolomCari }: HeaderDesktopProps) {
  return (
    <header className="hidden border-b border-garis-dekoratif bg-latar lg:block">
      <div className="flex min-h-18 items-center gap-8 px-8">
        <Logo />
        <div className="flex-1">
          {kolomCari ?? (
            <form action="/cari" role="search" className="w-full">
              <KolomCariHeader />
            </form>
          )}
        </div>
        <nav aria-label="Navigasi utama">
          <ul className="flex items-center gap-2">
            {menu.map((m) => (
              <li key={m.kode}>
                <Link
                  href={m.href}
                  aria-current={aktif === m.kode ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-kontrol px-3 text-isi font-bold ${aktif === m.kode ? "bg-primer-muda text-primer" : "text-tinta hover:bg-permukaan"}`}
                >
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <TautanTombol href="/masuk" ukuran="ringkas">
          Masuk
        </TautanTombol>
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
    <label className="flex min-h-11 w-full items-center gap-2 rounded-kontrol border border-garis-kontrol bg-latar px-4">
      <Search aria-hidden="true" className="size-5 shrink-0 text-teks-sekunder" />
      <span className="sr-only">Cari tempat</span>
      <input
        type="search"
        name="q"
        value={nilai}
        onChange={onUbah ? (e) => onUbah(e.target.value) : undefined}
        placeholder="Cari tempat, alamat, atau kota"
        autoComplete="off"
        className="min-h-10 w-full rounded-kontrol bg-transparent text-isi text-tinta placeholder:text-teks-sekunder"
      />
    </label>
  );
}
