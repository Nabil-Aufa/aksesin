import { adalahUuid } from "@/lib/bukti/tipe";
import {
  hitungKesesuaian,
  type DataFasilitasTempat,
  type KodeFitur,
  type StatusFasilitas,
} from "@/lib/penilaian/skor-kesesuaian";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type BarisFitur = {
  feature_type_id: number;
  status: StatusFasilitas;
  nilai_numerik: number | string | null;
  confidence_efektif: number | string | null;
};

function galat(status: number, kode: string, pesan: string) {
  return Response.json({ galat: { kode, pesan } }, { status });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/tempat/[id]/kesesuaian">) {
  const { id } = await params;
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");

  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  const idPengguna = typeof sesi?.claims?.sub === "string" ? sesi.claims.sub : null;
  if (!idPengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Silakan masuk terlebih dahulu");

  try {
    const [tempat, profil, jenis, fitur] = await Promise.all([
      supabase.from("places").select("place_id").eq("place_id", id).maybeSingle(),
      supabase
        .from("accessibility_profiles")
        .select(
          "tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel",
        )
        .eq("user_id", idPengguna)
        .maybeSingle(),
      supabase.from("feature_types").select("feature_type_id, kode"),
      supabase
        .from("v_place_features")
        .select("feature_type_id, status, nilai_numerik, confidence_efektif")
        .eq("place_id", id),
    ]);
    const galatKueri = tempat.error ?? profil.error ?? jenis.error ?? fitur.error;
    if (galatKueri) throw galatKueri;
    if (!tempat.data) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
    if (!profil.data) {
      return galat(409, "PROFIL_BELUM_ADA", "Lengkapi profil kebutuhan aksesibilitas terlebih dahulu");
    }

    const kodeJenis = new Map(
      (jenis.data ?? []).map((j) => [j.feature_type_id as number, j.kode as KodeFitur]),
    );
    const fasilitas: DataFasilitasTempat = {};
    for (const baris of (fitur.data ?? []) as BarisFitur[]) {
      const kode = kodeJenis.get(baris.feature_type_id);
      if (!kode) continue;
      fasilitas[kode] = {
        status: baris.status,
        nilaiNumerik: baris.nilai_numerik === null ? null : Number(baris.nilai_numerik),
        confidenceEfektif: Number(baris.confidence_efektif ?? 0),
      };
    }

    const p = profil.data;
    const hasil = hitungKesesuaian(
      {
        tinggiUndakanMaksCm: Number(p.tinggi_undakan_maks_cm),
        lebarPintuMinCm: Number(p.lebar_pintu_min_cm),
        butuhRamp: p.butuh_ramp,
        butuhJalurBebasTangga: p.butuh_jalur_bebas_tangga,
        butuhToiletAksesibel: p.butuh_toilet_aksesibel,
        butuhLift: p.butuh_lift,
        butuhParkirAksesibel: p.butuh_parkir_aksesibel,
      },
      fasilitas,
      new Date().toISOString(),
    );

    // Hasil selalu dihitung ulang karena status fasilitas dan confidence berubah tanpa menghapus cache.
    // Baris ini hanya cadangan untuk tampilan daftar tempat.
    const { error: galatSimpan } = await createAdminClient()
      .from("compatibility_assessments")
      .upsert(
        {
          user_id: idPengguna,
          place_id: id,
          skor: hasil.skor,
          kategori: hasil.kategori,
          rincian_penilaian: hasil,
          dihitung_pada: hasil.dihitungPada,
        },
        { onConflict: "user_id,place_id" },
      );
    if (galatSimpan) console.error("Gagal menyimpan hasil kesesuaian:", galatSimpan.message);

    return Response.json(hasil);
  } catch {
    return galat(500, "GALAT_SERVER", "Skor kesesuaian gagal dihitung");
  }
}
