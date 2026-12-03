import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type NadaKeadaan = "netral" | "galat" | "peringatan";

const kelasWadahIkon: Record<NadaKeadaan, string> = {
  netral: "bg-latar text-teks-sekunder",
  galat: "bg-bahaya-latar text-bahaya",
  peringatan: "bg-peringatan-latar text-peringatan",
};

type PesanKeadaanProps = {
  ikon: LucideIcon;
  judul: string;
  nada?: NadaKeadaan;
  aksi?: ReactNode;
  children: ReactNode;
};

export function PesanKeadaan({
  ikon: Ikon,
  judul,
  nada = "netral",
  aksi,
  children,
}: PesanKeadaanProps) {
  return (
    <div
      role={nada === "galat" ? "alert" : undefined}
      className="flex flex-col items-center gap-3 rounded-kartu bg-permukaan px-4 py-10 text-center"
    >
      <span
        className={`flex size-16 items-center justify-center rounded-full ${kelasWadahIkon[nada]}`}
      >
        <Ikon aria-hidden="true" className="size-8" />
      </span>
      <h2 className="font-judul text-judul-3 text-tinta">{judul}</h2>
      <p className="max-w-80 text-isi text-teks-sekunder">{children}</p>
      {aksi}
    </div>
  );
}

export function KerangkaHasil({ jumlah = 4 }: { jumlah?: number }) {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-3">
      {Array.from({ length: jumlah }, (_, i) => (
        <li
          key={i}
          className="flex items-center gap-3 rounded-kontrol border border-garis-dekoratif bg-latar p-3"
        >
          <span className="size-13 shrink-0 animate-pulse rounded-kontrol bg-garis-dekoratif motion-reduce:animate-none" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-4 w-3/4 animate-pulse rounded-full bg-garis-dekoratif motion-reduce:animate-none" />
            <span className="h-3 w-1/2 animate-pulse rounded-full bg-garis-dekoratif motion-reduce:animate-none" />
          </span>
        </li>
      ))}
    </ul>
  );
}
