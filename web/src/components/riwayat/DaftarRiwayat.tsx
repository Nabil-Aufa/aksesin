import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { penandaStatusFasilitas } from "@/components/ui/Chip";
import { LabelStatusLaporan } from "@/components/ui/LabelStatusLaporan";
import type { ItemRiwayat } from "@/lib/riwayat/ambil";
import { daftarFitur } from "@/lib/tempat/detail";

const formatTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const formatTanggalPendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

export function keteranganLaporan(item: ItemRiwayat) {
  const fitur = daftarFitur.find((f) => f.kode === item.fitur.kode)?.nama ?? item.fitur.nama;
  const bagian = [fitur, penandaStatusFasilitas[item.status].label.toLowerCase()];
  if (item.nilaiNumerik !== null) bagian.push(`${item.nilaiNumerik.toLocaleString("id-ID")} cm`);
  return bagian.join(" · ");
}

export function DaftarRiwayat({ riwayat }: { riwayat: ItemRiwayat[] }) {
  return (
    <ul className="flex flex-col divide-y divide-garis-dekoratif">
      {riwayat.map((item) => (
        <li key={item.laporanId}>
          <Link
            href={`/tempat/${encodeURIComponent(item.tempat.id)}`}
            className="group flex items-center gap-3 rounded-kontrol py-4 hover:bg-permukaan sm:gap-4 sm:px-2"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-isi font-bold wrap-break-word text-tinta group-hover:underline sm:text-judul-3 sm:font-judul">
                    {item.tempat.nama}
                  </span>
                  <time dateTime={item.dibuatPada} className="shrink-0 font-angka text-kecil text-teks-sekunder sm:hidden">
                    {formatTanggalPendek.format(new Date(item.dibuatPada))}
                  </time>
                </div>
                <span className="text-kecil text-teks-sekunder sm:text-isi">{keteranganLaporan(item)}</span>
              </div>
              <time dateTime={item.dibuatPada} className="shrink-0 font-angka text-kecil text-teks-sekunder max-sm:hidden">
                {formatTanggal.format(new Date(item.dibuatPada))}
              </time>
              <span className="self-start sm:self-auto">
                <LabelStatusLaporan statusModerasi={item.statusModerasi} verifikasi={item.ringkasanVerifikasi} />
              </span>
            </div>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-teks-sekunder" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
