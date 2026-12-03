import Link from "next/link";
import {
  Accessibility,
  ArrowUpDown,
  ChevronRight,
  DoorOpen,
  Footprints,
  LogIn,
  SquareParking,
  Toilet,
  type LucideIcon,
} from "lucide-react";
import { ChipStatusFasilitas, penandaKepercayaan } from "@/components/ui/Chip";
import { kelasTeksNada } from "@/components/tempat/HasilRingkas";
import { ukuranBerlabel, type FasilitasTempat } from "@/lib/tempat/detail";
import type { KodeFitur } from "@/types/tempat";

export const ikonFitur: Record<KodeFitur, LucideIcon> = {
  akses_masuk: LogIn,
  lebar_pintu: DoorOpen,
  ramp: Accessibility,
  jalur_bebas_tangga: Footprints,
  toilet_aksesibel: Toilet,
  lift: ArrowUpDown,
  parkir_aksesibel: SquareParking,
};

type BarisFasilitasProps = {
  fasilitas: FasilitasTempat;
  href: string;
};

const labelSumberData: Record<string, string> = {
  osm: "data OpenStreetMap",
  moderator: "data moderator",
};

export function keteranganKepercayaan(fasilitas: FasilitasTempat) {
  if (fasilitas.status === "tidak_diketahui") return "Belum ada laporan";
  const { label } = penandaKepercayaan[fasilitas.kepercayaan.tingkat];
  if (fasilitas.jumlahLaporan > 0) return `${label} · ${fasilitas.jumlahLaporan} laporan`;
  // Status yang sudah diketahui tanpa laporan pengguna berasal dari impor OpenStreetMap atau moderator.
  const sumber = fasilitas.sumberData ? labelSumberData[fasilitas.sumberData] : undefined;
  return sumber ? `${label} · ${sumber}` : label;
}

export function BarisFasilitas({ fasilitas, href }: BarisFasilitasProps) {
  const Ikon = ikonFitur[fasilitas.kode];
  const ukuran = ukuranBerlabel(fasilitas);
  const adaData = fasilitas.status !== "tidak_diketahui";
  const kepercayaan = penandaKepercayaan[fasilitas.kepercayaan.tingkat];
  const IkonKepercayaan = kepercayaan.ikon;

  return (
    <Link
      href={href}
      className="flex min-h-19 items-center gap-3 rounded-kontrol px-1 py-4 hover:bg-permukaan sm:gap-4 lg:px-2"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-kontrol bg-primer-muda text-primer">
        <Ikon aria-hidden="true" className="size-6" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-isi font-bold text-tinta">{fasilitas.nama}</span>
          {ukuran && (
            <span className="text-kecil text-teks-sekunder">
              {ukuran.label}{" "}
              <span className="font-angka font-semibold text-isi text-tinta">{ukuran.nilai}</span>
            </span>
          )}
        </span>
        <span className="flex items-center gap-1 text-kecil text-teks-sekunder">
          {adaData && (
            <IkonKepercayaan
              aria-hidden="true"
              className={`size-4 shrink-0 ${kelasTeksNada[kepercayaan.nada]}`}
            />
          )}
          {keteranganKepercayaan(fasilitas)}
        </span>
        <span className="mt-1 sm:hidden">
          <span className="sr-only">Status: </span>
          <ChipStatusFasilitas status={fasilitas.status} />
        </span>
      </span>
      <span className="hidden shrink-0 sm:block">
        <span className="sr-only">Status: </span>
        <ChipStatusFasilitas status={fasilitas.status} />
      </span>
      <span className="sr-only">, lihat bukti</span>
      <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-teks-sekunder" />
    </Link>
  );
}
