import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { penandaKesesuaian, type NadaChip } from "@/components/ui/Chip";
import { formatJarak } from "@/lib/tempat/cari";
import type { RingkasanTempat } from "@/types/tempat";
import { labelKategori } from "@/lib/tempat/kategori";

export const kelasTeksNada: Record<NadaChip, string> = {
  sukses: "text-sukses",
  peringatan: "text-peringatan",
  bahaya: "text-bahaya",
  netral: "text-teks-sekunder",
  primer: "text-primer",
};

export function tautanTempat(tempat: RingkasanTempat) {
  if (tempat.id) return `/tempat/${tempat.id}`;
  return `/tempat/impor?sumber=${encodeURIComponent(tempat.sumberEksternalId ?? "")}`;
}

type HasilRingkasProps = {
  tempat: RingkasanTempat;
  terpilih?: boolean;
};

export function HasilRingkas({ tempat, terpilih = false }: HasilRingkasProps) {
  const jarak = formatJarak(tempat.jarakMeter);
  const keterangan = [tempat.alamat, jarak].filter(Boolean).join(" · ");
  const kesesuaian = tempat.kesesuaian;
  const penanda = kesesuaian ? penandaKesesuaian[kesesuaian.kategori] : null;
  const IkonKategori = penanda?.ikon;

  return (
    <Link
      href={tautanTempat(tempat)}
      aria-current={terpilih ? "true" : undefined}
      className={`flex items-center gap-3 rounded-kontrol border p-3 lg:gap-4 lg:p-4 ${terpilih ? "border-primer bg-primer-muda" : "border-garis-dekoratif bg-latar hover:border-garis-kontrol"}`}
    >
      {kesesuaian && (
        <span
          aria-hidden="true"
          className={`flex size-13 shrink-0 items-center justify-center rounded-kontrol font-judul text-judul-3 font-extrabold text-tinta lg:size-16 lg:text-judul-1 ${kesesuaian.kategori === "sesuai" ? "bg-sinyal" : "bg-permukaan"}`}
        >
          {kesesuaian.skor ?? "-"}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-judul text-isi font-bold text-tinta lg:text-judul-3">
          {tempat.nama}
        </span>
        {keterangan && (
          <span className="text-kecil text-teks-sekunder">{keterangan}</span>
        )}
        {penanda && IkonKategori ? (
          <span className={`flex items-center gap-1 text-kecil font-bold ${kelasTeksNada[penanda.nada]}`}>
            <IkonKategori aria-hidden="true" className="size-4 shrink-0" />
            {penanda.label}
            {kesesuaian?.skor != null && (
              <span className="sr-only">, skor {kesesuaian.skor} dari 100</span>
            )}
          </span>
        ) : (
          tempat.kategori && (
            <span className="text-kecil text-teks-sekunder">{labelKategori(tempat.kategori)}</span>
          )
        )}
      </span>
      <ChevronRight
        aria-hidden="true"
        className="hidden size-6 shrink-0 text-teks-sekunder lg:block"
      />
    </Link>
  );
}
