import { createClient } from "@/lib/supabase/server";
import { adalahUuid } from "@/lib/bukti/tipe";
import { skemaTanda } from "@/lib/moderasi/tipe";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

export async function POST(request: Request, { params }: RouteContext<"/api/laporan/[id]/tanda">) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user: pengguna },
  } = await supabase.auth.getUser();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk menandai laporan");

  const hasil = skemaTanda.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    return galat(400, "VALIDASI_GAGAL", "Periksa kembali alasan tanda", { alasan: hasil.error.issues[0].message });
  }
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");

  const laporan = await supabase.from("reports").select("user_id, status_moderasi").eq("report_id", id).maybeSingle();
  if (laporan.error) return galat(500, "GALAT_SERVER", "Tanda gagal dikirim");
  if (!laporan.data || laporan.data.status_moderasi === "ditolak") return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");
  if (laporan.data.user_id === pengguna.id) return galat(403, "TIDAK_DIIZINKAN", "Kamu tidak bisa menandai laporanmu sendiri");

  const simpan = await supabase
    .from("flags")
    .insert({ report_id: id, user_id: pengguna.id, alasan: hasil.data.alasan })
    .select("flag_id")
    .single();
  if (simpan.error?.code === "23505") return galat(409, "KONFLIK", "Kamu sudah menandai laporan ini. Moderator akan meninjaunya.");
  if (simpan.error) return galat(500, "GALAT_SERVER", "Tanda gagal dikirim");
  return Response.json({ id: simpan.data.flag_id }, { status: 201 });
}
