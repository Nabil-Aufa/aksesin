import { adalahUuid } from "@/lib/bukti/tipe";
import { galatModerasi, pastikanModerator } from "@/lib/moderasi/server";
import { skemaKeputusan } from "@/lib/moderasi/tipe";

export async function PATCH(request: Request, { params }: RouteContext<"/api/moderasi/laporan/[id]">) {
  const periksa = await pastikanModerator();
  if (periksa.galat) return periksa.galat;
  const { id } = await params;

  const hasil = skemaKeputusan.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    return galatModerasi(400, "VALIDASI_GAGAL", "Pilih setujui atau tolak", { keputusan: hasil.error.issues[0].message });
  }
  if (!adalahUuid(id)) return galatModerasi(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");

  const ubah = await periksa.supabase
    .from("reports")
    .update({ status_moderasi: hasil.data.keputusan })
    .eq("report_id", id)
    .select("report_id, status_moderasi");
  if (ubah.error) return galatModerasi(500, "GALAT_SERVER", "Keputusan gagal disimpan");
  if (!ubah.data?.length) return galatModerasi(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");
  return Response.json({ id, statusModerasi: ubah.data[0].status_moderasi });
}
