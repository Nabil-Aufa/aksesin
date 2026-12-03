import { z } from "zod";
import type { Deteksi, StatusFasilitas, TingkatKepercayaan } from "@/types/status";
import type { FasilitasTempat } from "@/lib/tempat/detail";
import type { StatusDeteksi } from "@/lib/laporan/skema";
import type { StatusModerasi } from "@/lib/riwayat/ambil";

export const JENIS_VERIFIKASI = ["setuju", "sanggah"] as const;
export type JenisVerifikasi = (typeof JENIS_VERIFIKASI)[number];

export const skemaVerifikasi = z.object({
  jenis: z.enum(JENIS_VERIFIKASI, { error: "Pilih setuju atau sanggah" }),
});

export type RingkasanVerifikasiLaporan = {
  setuju: number;
  sanggah: number;
  milikSaya: JenisVerifikasi | null;
};

// Diisi hanya untuk foto berlisensi terbuka, misalnya dari Wikimedia Commons atau Mapillary.
export type AtribusiFoto = { pembuat: string; lisensi: string; url: string | null };

export type FotoBukti = {
  id: string;
  url: string;
  statusDeteksi: StatusDeteksi;
  deteksi: Deteksi[];
  atribusi: AtribusiFoto | null;
};

export type LaporanBukti = {
  id: string;
  pelapor: { nama: string };
  status: Exclude<StatusFasilitas, "tidak_diketahui">;
  nilaiNumerik: number | null;
  catatan: string | null;
  statusModerasi: StatusModerasi;
  dibuatPada: string;
  laporanSaya: boolean;
  verifikasi: RingkasanVerifikasiLaporan;
  foto: FotoBukti[];
};

export function hitungVerifikasi(
  baris: { user_id: string; jenis_verifikasi: string }[],
  idPengguna: string | null,
): RingkasanVerifikasiLaporan {
  const milik = idPengguna ? baris.find((v) => v.user_id === idPengguna) : undefined;
  return {
    setuju: baris.filter((v) => v.jenis_verifikasi === "setuju").length,
    sanggah: baris.filter((v) => v.jenis_verifikasi === "sanggah").length,
    milikSaya: (milik?.jenis_verifikasi as JenisVerifikasi | undefined) ?? null,
  };
}

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function adalahUuid(nilai: string) {
  return POLA_UUID.test(nilai);
}

export function tingkatKepercayaan(nilai: number): TingkatKepercayaan {
  if (nilai >= 0.7) return "tinggi";
  if (nilai >= 0.4) return "sedang";
  return "rendah";
}

export type BuktiFasilitas = {
  tempat: { id: string; nama: string };
  fasilitas: FasilitasTempat;
  laporan: LaporanBukti[];
};
