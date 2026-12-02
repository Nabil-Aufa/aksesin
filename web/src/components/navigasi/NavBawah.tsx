"use client";

import Link from "next/link";
import {
  CirclePlus,
  LogIn,
  Map as IkonPeta,
  Search,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useSudahMasuk } from "@/lib/auth/sesi";

export type ItemNavBawah = "cari" | "peta" | "lapor" | "saya";

type Item = { kode: ItemNavBawah | "masuk"; label: string; href: string; ikon: LucideIcon };

const itemUmum: Item[] = [
  { kode: "cari", label: "Cari", href: "/cari", ikon: Search },
  { kode: "peta", label: "Peta", href: "/cari?tampilan=peta", ikon: IkonPeta },
  { kode: "lapor", label: "Lapor", href: "/lapor", ikon: CirclePlus },
];

const itemSaya: Item = { kode: "saya", label: "Saya", href: "/saya", ikon: UserRound };
const itemMasuk: Item = { kode: "masuk", label: "Masuk", href: "/masuk", ikon: LogIn };

type NavBawahProps = {
  aktif?: ItemNavBawah;
  sudahMasuk?: boolean;
};

export function NavBawah({ aktif, sudahMasuk: paksaMasuk }: NavBawahProps) {
  const sudahMasuk = useSudahMasuk(paksaMasuk) === true;
  const item = [...itemUmum, sudahMasuk ? itemSaya : itemMasuk];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-garis-dekoratif bg-latar p-2 lg:hidden"
    >
      <ul className="mx-auto grid max-w-konten grid-cols-4">
        {item.map(({ kode, label, href, ikon: Ikon }) => {
          const dipilih = aktif === kode;
          return (
            <li key={kode}>
              <Link
                href={href}
                aria-current={dipilih ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-kontrol text-kecil font-bold ${dipilih ? "text-primer" : "text-teks-sekunder"}`}
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full ${dipilih ? "bg-primer-muda" : ""}`}
                >
                  <Ikon aria-hidden="true" className="size-6" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
