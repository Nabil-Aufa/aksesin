import { deteksiFotoLaporan, statusModerasiTerkini } from "@/lib/laporan/ai";
import { createClient } from "@/lib/supabase/server";
import { galatPerKolom, skemaLaporan, type LaporanTerkirim } from "@/lib/laporan/skema";

const BUCKET = "foto-laporan";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user: pengguna },
  } = await supabase.auth.getUser();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk mengirim laporan");

  const isi = await request.json().catch(() => null);
  const hasil = skemaLaporan.safeParse(isi);
  if (!hasil.success) {
    return galat(400, "VALIDASI_GAGAL", "Periksa kembali isian laporan", galatPerKolom(hasil.error) as Record<string, string>);
  }
  const laporan = hasil.data;

  const bukanMilik = laporan.foto.some((f) => !f.path.startsWith(`${pengguna.id}/`) || f.path.includes(".."));
  if (bukanMilik) {
    return galat(400, "VALIDASI_GAGAL", "Periksa kembali isian laporan", { foto: "Foto harus diunggah dari akunmu sendiri" });
  }

  const storage = supabase.storage.from(BUCKET);
  const ada = await Promise.all(laporan.foto.map((f) => storage.exists(f.path)));
  if (ada.some((a) => a.error || !a.data)) {
    return galat(400, "VALIDASI_GAGAL", "Periksa kembali isian laporan", { foto: "Ada foto yang belum selesai diunggah. Unggah ulang foto itu." });
  }

  const [tempat, fitur] = await Promise.all([
    supabase.from("places").select("place_id").eq("place_id", laporan.tempatId).maybeSingle(),
    supabase.from("feature_types").select("feature_type_id").eq("kode", laporan.kodeFitur).single(),
  ]);
  if (tempat.error || fitur.error) return galat(500, "GALAT_SERVER", "Laporan gagal dikirim. Coba lagi sebentar lagi.");
  if (!tempat.data) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");

  const simpan = await supabase
    .from("reports")
    .insert({
      place_id: laporan.tempatId,
      user_id: pengguna.id,
      feature_type_id: fitur.data.feature_type_id,
      status_dilaporkan: laporan.status,
      nilai_numerik: laporan.nilaiNumerik,
      catatan: laporan.catatan,
    })
    .select("report_id, status_moderasi")
    .single();
  if (simpan.error) return galat(500, "GALAT_SERVER", "Laporan gagal dikirim. Coba lagi sebentar lagi.");

  let foto: LaporanTerkirim["foto"] = [];
  if (laporan.foto.length > 0) {
    const simpanFoto = await supabase
      .from("photos")
      .insert(
        laporan.foto.map((f) => ({
          report_id: simpan.data.report_id,
          url_penyimpanan: storage.getPublicUrl(f.path).data.publicUrl,
          nama_berkas: f.namaBerkas,
          ukuran_byte: f.ukuranByte,
        })),
      )
      .select("photo_id, url_penyimpanan");
    if (simpanFoto.error) {
      await supabase.from("reports").delete().eq("report_id", simpan.data.report_id);
      return galat(500, "GALAT_SERVER", "Foto gagal disimpan. Laporan belum terkirim, coba lagi.");
    }
    foto = await deteksiFotoLaporan(simpanFoto.data.map((f) => ({ id: f.photo_id, url: f.url_penyimpanan })));
  }

  const respons: LaporanTerkirim = {
    id: simpan.data.report_id,
    statusModerasi: (foto.length > 0 && (await statusModerasiTerkini(simpan.data.report_id))) || simpan.data.status_moderasi,
    foto,
  };
  return Response.json(respons, { status: 201 });
}
