import type { SupabaseClient } from "@supabase/supabase-js";
import type { KodeFitur } from "@/types/tempat";
import { hitungVerifikasi, tingkatKepercayaan, type BuktiFasilitas, type LaporanBukti } from "@/lib/bukti/tipe";
import { daftarFitur, type FasilitasTempat } from "@/lib/tempat/detail";

type BarisDeteksi = {
  label_kelas: string;
  nilai_keyakinan: number | string;
  bbox_x: number;
  bbox_y: number;
  bbox_w: number;
  bbox_h: number;
};

type BarisBukti = {
  report_id: string;
  user_id: string;
  status_dilaporkan: LaporanBukti["status"];
  nilai_numerik: number | string | null;
  catatan: string | null;
  status_moderasi: LaporanBukti["statusModerasi"];
  dibuat_pada: string;
  users: { nama: string } | null;
  photos: {
    photo_id: string;
    url_penyimpanan: string;
    status_deteksi: LaporanBukti["foto"][number]["statusDeteksi"];
    atribusi_pembuat?: string | null;
    atribusi_lisensi?: string | null;
    atribusi_url?: string | null;
    ai_detections: BarisDeteksi[] | null;
  }[] | null;
  verifications: { user_id: string; jenis_verifikasi: string }[] | null;
};

export function keLaporanBukti(baris: BarisBukti, idPengguna: string | null): LaporanBukti {
  return {
    id: baris.report_id,
    pelapor: { nama: baris.users?.nama ?? "Pengguna Aksesin" },
    status: baris.status_dilaporkan,
    nilaiNumerik: baris.nilai_numerik === null ? null : Number(baris.nilai_numerik),
    catatan: baris.catatan,
    statusModerasi: baris.status_moderasi,
    dibuatPada: baris.dibuat_pada,
    laporanSaya: idPengguna !== null && baris.user_id === idPengguna,
    verifikasi: hitungVerifikasi(baris.verifications ?? [], idPengguna),
    foto: (baris.photos ?? []).map((f) => ({
      id: f.photo_id,
      url: f.url_penyimpanan,
      atribusi:
        f.atribusi_pembuat && f.atribusi_lisensi
          ? { pembuat: f.atribusi_pembuat, lisensi: f.atribusi_lisensi, url: f.atribusi_url ?? null }
          : null,
      statusDeteksi: f.status_deteksi,
      deteksi: (f.ai_detections ?? []).map((d) => ({
        label: d.label_kelas,
        keyakinan: Number(d.nilai_keyakinan),
        bbox: { x: d.bbox_x, y: d.bbox_y, w: d.bbox_w, h: d.bbox_h },
      })),
    })),
  };
}

export class GagalMemuatBukti extends Error {}

// Laporan yang ditolak tidak pernah tampil sebagai bukti, termasuk untuk pemiliknya.
export async function ambilLaporanBukti(
  supabase: SupabaseClient,
  idTempat: string,
  kode: KodeFitur,
  idPengguna: string | null,
): Promise<LaporanBukti[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(
      "report_id, user_id, status_dilaporkan, nilai_numerik, catatan, status_moderasi, dibuat_pada, users(nama), feature_types!inner(kode), photos(photo_id, url_penyimpanan, status_deteksi, atribusi_pembuat, atribusi_lisensi, atribusi_url, ai_detections(label_kelas, nilai_keyakinan, bbox_x, bbox_y, bbox_w, bbox_h)), verifications(user_id, jenis_verifikasi)",
    )
    .eq("place_id", idTempat)
    .eq("feature_types.kode", kode)
    .neq("status_moderasi", "ditolak")
    .order("dibuat_pada", { ascending: false });
  if (error) throw new GagalMemuatBukti(error.message);
  return (data as unknown as BarisBukti[]).map((b) => keLaporanBukti(b, idPengguna));
}

export async function ringkasanVerifikasi(supabase: SupabaseClient, idLaporan: string, idPengguna: string) {
  const { data, error } = await supabase
    .from("verifications")
    .select("user_id, jenis_verifikasi")
    .eq("report_id", idLaporan);
  if (error) throw new GagalMemuatBukti(error.message);
  return hitungVerifikasi(data ?? [], idPengguna);
}

type BarisFitur = {
  status: FasilitasTempat["status"];
  nilai_numerik: number | string | null;
  sumber_data: FasilitasTempat["sumberData"];
  confidence_efektif: number | string;
  terakhir_diverifikasi: string;
};

export function keFasilitas(
  kode: KodeFitur,
  baris: BarisFitur | null,
  laporan: LaporanBukti[],
): FasilitasTempat {
  const jenis = daftarFitur.find((f) => f.kode === kode)!;
  const nilai = baris ? Number(baris.confidence_efektif) : 0;
  return {
    kode,
    nama: jenis.nama,
    status: baris?.status ?? "tidak_diketahui",
    nilaiNumerik: baris?.nilai_numerik == null ? null : Number(baris.nilai_numerik),
    satuan: jenis.satuan,
    sumberData: baris?.sumber_data ?? null,
    kepercayaan: { nilai, tingkat: tingkatKepercayaan(nilai) },
    terakhirDiverifikasi: baris?.terakhir_diverifikasi ?? null,
    jumlahLaporan: laporan.length,
    jumlahFoto: laporan.reduce((jumlah, l) => jumlah + l.foto.length, 0),
  };
}

// Mengembalikan null jika tempat tidak ada.
export async function ambilBuktiFasilitas(
  supabase: SupabaseClient,
  idTempat: string,
  kode: KodeFitur,
  idPengguna: string | null,
): Promise<BuktiFasilitas | null> {
  const [tempat, jenis, laporan] = await Promise.all([
    supabase.from("places").select("place_id, nama").eq("place_id", idTempat).maybeSingle(),
    supabase.from("feature_types").select("feature_type_id").eq("kode", kode).single(),
    ambilLaporanBukti(supabase, idTempat, kode, idPengguna),
  ]);
  if (tempat.error || jenis.error) throw new GagalMemuatBukti((tempat.error ?? jenis.error)!.message);
  if (!tempat.data) return null;
  const fitur = await supabase
    .from("v_place_features")
    .select("status, nilai_numerik, sumber_data, confidence_efektif, terakhir_diverifikasi")
    .eq("place_id", idTempat)
    .eq("feature_type_id", jenis.data.feature_type_id)
    .maybeSingle();
  if (fitur.error) throw new GagalMemuatBukti(fitur.error.message);
  return {
    tempat: { id: tempat.data.place_id, nama: tempat.data.nama },
    fasilitas: keFasilitas(kode, fitur.data as BarisFitur | null, laporan),
    laporan,
  };
}
