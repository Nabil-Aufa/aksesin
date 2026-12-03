import { createClient } from "@/lib/supabase/server";
import { dariBaris, galatPerKolom, keBaris, skemaProfilKebutuhan } from "@/lib/profil/skema";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

async function penggunaSaatIni() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, pengguna: data.user };
}

export async function GET() {
  const { supabase, pengguna } = await penggunaSaatIni();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk melihat profil kebutuhan");

  const { data, error } = await supabase
    .from("accessibility_profiles")
    .select(
      "jenis_alat_bantu, tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel",
    )
    .eq("user_id", pengguna.id)
    .maybeSingle();

  if (error) return galat(500, "GALAT_SERVER", "Profil kebutuhan gagal dimuat");
  if (!data) return galat(404, "TIDAK_DITEMUKAN", "Profil kebutuhan belum ada");
  return Response.json(dariBaris(data));
}

export async function PUT(request: Request) {
  const { supabase, pengguna } = await penggunaSaatIni();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk menyimpan profil kebutuhan");

  const isi = await request.json().catch(() => null);
  const hasil = skemaProfilKebutuhan.safeParse(isi);
  if (!hasil.success) {
    return galat(400, "VALIDASI_GAGAL", "Periksa kembali isian profil", galatPerKolom(hasil.error) as Record<string, string>);
  }

  const { error } = await supabase
    .from("accessibility_profiles")
    .upsert(keBaris(hasil.data, pengguna.id), { onConflict: "user_id" });
  if (error) return galat(500, "GALAT_SERVER", "Profil kebutuhan gagal disimpan");

  const hapusCache = await supabase
    .from("compatibility_assessments")
    .delete()
    .eq("user_id", pengguna.id);
  if (hapusCache.error) {
    return galat(500, "GALAT_SERVER", "Profil tersimpan, tetapi skor lama gagal diperbarui. Coba simpan sekali lagi.");
  }
  return Response.json(hasil.data);
}
