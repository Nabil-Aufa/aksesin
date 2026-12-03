import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { StatusFasilitas } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

export const PER_HALAMAN = 10;

export const skemaHalaman = z.coerce
  .number({ error: "Halaman harus berupa angka" })
  .int("Halaman harus bilangan bulat")
  .min(1, "Halaman mulai dari 1")
  .default(1);

export type RingkasanVerifikasi = "terverifikasi" | "disanggah" | "menunggu_verifikasi";
export type StatusModerasi = "aktif" | "perlu_tinjau" | "disetujui" | "ditolak";

export type ItemRiwayat = {
  laporanId: string;
  tempat: { id: string; nama: string };
  fitur: { kode: KodeFitur; nama: string };
  status: Exclude<StatusFasilitas, "tidak_diketahui">;
  nilaiNumerik: number | null;
  statusModerasi: StatusModerasi;
  ringkasanVerifikasi: RingkasanVerifikasi;
  dibuatPada: string;
};

export type Riwayat = {
  statistik: { laporan: number; verifikasi: number; foto: number };
  riwayat: ItemRiwayat[];
  halaman: number;
  totalHalaman: number;
};

// Aturan dari dokumen 04: setuju minimal 2 dan lebih banyak dari sanggah.
export function ringkasVerifikasi(jenis: string[]): RingkasanVerifikasi {
  const setuju = jenis.filter((j) => j === "setuju").length;
  const sanggah = jenis.length - setuju;
  if (setuju >= 2 && setuju > sanggah) return "terverifikasi";
  if (sanggah > setuju) return "disanggah";
  return "menunggu_verifikasi";
}

type BarisLaporan = {
  report_id: string;
  status_dilaporkan: ItemRiwayat["status"];
  nilai_numerik: number | string | null;
  status_moderasi: StatusModerasi;
  dibuat_pada: string;
  places: { place_id: string; nama: string } | null;
  feature_types: { kode: KodeFitur; nama: string } | null;
  verifications: { jenis_verifikasi: string }[] | null;
};

export function keItemRiwayat(baris: BarisLaporan): ItemRiwayat {
  return {
    laporanId: baris.report_id,
    tempat: { id: baris.places?.place_id ?? "", nama: baris.places?.nama ?? "Tempat tidak tersedia" },
    fitur: { kode: baris.feature_types?.kode ?? "akses_masuk", nama: baris.feature_types?.nama ?? "" },
    status: baris.status_dilaporkan,
    nilaiNumerik: baris.nilai_numerik === null ? null : Number(baris.nilai_numerik),
    statusModerasi: baris.status_moderasi,
    ringkasanVerifikasi: ringkasVerifikasi((baris.verifications ?? []).map((v) => v.jenis_verifikasi)),
    dibuatPada: baris.dibuat_pada,
  };
}

export class GagalMemuatRiwayat extends Error {}

export async function ambilRiwayat(supabase: SupabaseClient, userId: string, halaman: number): Promise<Riwayat> {
  const [laporan, foto, verifikasi] = await Promise.all([
    supabase.from("reports").select("report_id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("photos")
      .select("photo_id, reports!inner(user_id)", { count: "exact", head: true })
      .eq("reports.user_id", userId),
    supabase.from("verifications").select("verification_id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  if (laporan.error || foto.error || verifikasi.error) throw new GagalMemuatRiwayat("Riwayat kontribusi gagal dimuat");

  const jumlah = laporan.count ?? 0;
  const dari = (halaman - 1) * PER_HALAMAN;
  let riwayat: ItemRiwayat[] = [];
  if (dari < jumlah) {
    const daftar = await supabase
      .from("reports")
      .select(
        "report_id, status_dilaporkan, nilai_numerik, status_moderasi, dibuat_pada, places(place_id, nama), feature_types(kode, nama), verifications(jenis_verifikasi)",
      )
      .eq("user_id", userId)
      .order("dibuat_pada", { ascending: false })
      .range(dari, dari + PER_HALAMAN - 1);
    if (daftar.error) throw new GagalMemuatRiwayat("Riwayat kontribusi gagal dimuat");
    riwayat = (daftar.data as unknown as BarisLaporan[]).map(keItemRiwayat);
  }

  return {
    statistik: { laporan: jumlah, verifikasi: verifikasi.count ?? 0, foto: foto.count ?? 0 },
    riwayat,
    halaman,
    totalHalaman: Math.max(1, Math.ceil(jumlah / PER_HALAMAN)),
  };
}
