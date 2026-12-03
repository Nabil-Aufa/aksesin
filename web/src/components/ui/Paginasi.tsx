import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginasiProps = {
  label: string;
  halaman: number;
  totalHalaman: number;
  tautan: (halaman: number) => string;
};

export function nomorTampil(halaman: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const tengah = [halaman - 1, halaman, halaman + 1].filter((n) => n > 1 && n < total);
  const hasil: (number | "…")[] = [1];
  if (tengah[0] > 2) hasil.push("…");
  hasil.push(...tengah);
  if (tengah[tengah.length - 1] < total - 1) hasil.push("…");
  hasil.push(total);
  return hasil;
}

const kelasDasar =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-kontrol border px-3 text-isi font-bold";

export function Paginasi({ label, halaman, totalHalaman, tautan }: PaginasiProps) {
  if (totalHalaman <= 1) return null;
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {halaman > 1 && (
          <li>
            <Link href={tautan(halaman - 1)} className={`${kelasDasar} border-garis-kontrol bg-latar text-tinta hover:bg-permukaan`}>
              <ChevronLeft aria-hidden="true" className="size-5" />
              <span className="max-sm:sr-only">Sebelumnya</span>
            </Link>
          </li>
        )}
        {nomorTampil(halaman, totalHalaman).map((n, i) =>
          n === "…" ? (
            <li key={`jeda-${i}`} aria-hidden="true" className="px-1 text-teks-sekunder">
              …
            </li>
          ) : (
            <li key={n}>
              <Link
                href={tautan(n)}
                aria-current={n === halaman ? "page" : undefined}
                className={`${kelasDasar} font-angka ${n === halaman ? "border-tinta bg-tinta text-latar" : "border-garis-kontrol bg-latar text-tinta hover:bg-permukaan"}`}
              >
                <span className="sr-only">Halaman </span>
                {n}
              </Link>
            </li>
          ),
        )}
        {halaman < totalHalaman && (
          <li>
            <Link href={tautan(halaman + 1)} className={`${kelasDasar} border-garis-kontrol bg-latar text-tinta hover:bg-permukaan`}>
              <span className="max-sm:sr-only">Berikutnya</span>
              <ChevronRight aria-hidden="true" className="size-5" />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
