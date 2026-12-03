import type { SupabaseClient } from "@supabase/supabase-js";
import {
  hitungKesesuaian,
  type DataFasilitasTempat,
  type KategoriKesesuaian,
  type KodeFitur,
  type StatusFasilitas,
} from "@/lib/penilaian/skor-kesesuaian";
import type { RingkasanTempat } from "@/types/tempat";

const KOLOM_PROFIL =
  "tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel";

type BarisFitur = {
  place_id: string;
  feature_type_id: number;
  status: StatusFasilitas;
  nilai_numerik: number | string | null;
  confidence_efektif: number | string | null;
};

// Mengisi kesesuaian setiap tempat yang sudah diimpor untuk pengguna yang punya profil.
// Tanpa sesi atau tanpa profil, hasil dikembalikan apa adanya dengan kesesuaian null, sesuai kontrak.
export async function tambahKesesuaian(
  supabase: SupabaseClient,
  idPengguna: string | null,
  hasil: RingkasanTempat[],
): Promise<RingkasanTempat[]> {
  const idTempat = hasil.map((t) => t.id).filter((id): id is string => id !== null);
  if (!idPengguna || idTempat.length === 0) return hasil;

  const [profil, jenis, fitur] = await Promise.all([
    supabase.from("accessibility_profiles").select(KOLOM_PROFIL).eq("user_id", idPengguna).maybeSingle(),
    supabase.from("feature_types").select("feature_type_id, kode"),
    supabase
      .from("v_place_features")
      .select("place_id, feature_type_id, status, nilai_numerik, confidence_efektif")
      .in("place_id", idTempat),
  ]);
  // Kesesuaian hanya pelengkap daftar, jadi galat di sini tidak menggagalkan pencarian.
  if (profil.error || jenis.error || fitur.error || !profil.data) return hasil;

  const p = profil.data;
  const profilPengguna = {
    tinggiUndakanMaksCm: Number(p.tinggi_undakan_maks_cm),
    lebarPintuMinCm: Number(p.lebar_pintu_min_cm),
    butuhRamp: p.butuh_ramp,
    butuhJalurBebasTangga: p.butuh_jalur_bebas_tangga,
    butuhToiletAksesibel: p.butuh_toilet_aksesibel,
    butuhLift: p.butuh_lift,
    butuhParkirAksesibel: p.butuh_parkir_aksesibel,
  };
  const kodeJenis = new Map((jenis.data ?? []).map((j) => [j.feature_type_id as number, j.kode as KodeFitur]));
  const perTempat = new Map<string, DataFasilitasTempat>();
  for (const baris of (fitur.data ?? []) as BarisFitur[]) {
    const kode = kodeJenis.get(baris.feature_type_id);
    if (!kode) continue;
    const data = perTempat.get(baris.place_id) ?? {};
    data[kode] = {
      status: baris.status,
      nilaiNumerik: baris.nilai_numerik === null ? null : Number(baris.nilai_numerik),
      confidenceEfektif: Number(baris.confidence_efektif ?? 0),
    };
    perTempat.set(baris.place_id, data);
  }

  const sekarang = new Date().toISOString();
  return hasil.map((t) => {
    if (!t.id) return t;
    const penilaian = hitungKesesuaian(profilPengguna, perTempat.get(t.id) ?? {}, sekarang);
    return { ...t, kesesuaian: { kategori: penilaian.kategori, skor: penilaian.skor } };
  });
}

const PERINGKAT: Record<KategoriKesesuaian, number> = {
  sesuai: 0,
  sebagian_sesuai: 1,
  kurang_sesuai: 2,
  tidak_sesuai: 3,
  belum_cukup_data: 4,
};

// Tidak sesuai dan belum cukup data selalu di bawah, lalu tempat tanpa kesesuaian (belum diimpor atau tanpa profil).
export function urutkanMenurutSkor(hasil: RingkasanTempat[]): RingkasanTempat[] {
  const peringkat = (t: RingkasanTempat) => (t.kesesuaian ? PERINGKAT[t.kesesuaian.kategori] : 5);
  return hasil
    .map((t, i) => ({ t, i }))
    .sort((a, b) => {
      const beda = peringkat(a.t) - peringkat(b.t);
      if (beda !== 0) return beda;
      const skor = (b.t.kesesuaian?.skor ?? -1) - (a.t.kesesuaian?.skor ?? -1);
      return skor !== 0 ? skor : a.i - b.i;
    })
    .map(({ t }) => t);
}
