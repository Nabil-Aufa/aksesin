import { adalahUuid } from "@/lib/bukti/tipe";
import { deteksiFotoLaporan } from "@/lib/laporan/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function galat(status: number, kode: string, pesan: string) {
  return Response.json({ galat: { kode, pesan } }, { status });
}

export async function POST(_request: Request, { params }: RouteContext<"/api/laporan/[id]/deteksi-ulang">) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user: pengguna },
  } = await supabase.auth.getUser();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk menjalankan deteksi ulang");
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");

  const admin = createAdminClient();
  const [laporan, moderator] = await Promise.all([
    admin.from("reports").select("user_id").eq("report_id", id).maybeSingle(),
    supabase.rpc("adalah_moderator"),
  ]);
  if (laporan.error || moderator.error) return galat(500, "GALAT_SERVER", "Deteksi ulang gagal dijalankan");
  if (!laporan.data) return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");
  if (laporan.data.user_id !== pengguna.id && !moderator.data) {
    return galat(403, "TIDAK_DIIZINKAN", "Hanya pelapor atau moderator yang dapat menjalankan deteksi ulang");
  }

  const foto = await admin
    .from("photos")
    .select("photo_id, url_penyimpanan")
    .eq("report_id", id)
    .in("status_deteksi", ["gagal", "menunggu"]);
  if (foto.error) return galat(500, "GALAT_SERVER", "Deteksi ulang gagal dijalankan");

  const hasil = await deteksiFotoLaporan(foto.data.map((f) => ({ id: f.photo_id, url: f.url_penyimpanan })));
  return Response.json({ foto: hasil });
}
