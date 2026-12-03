import { adalahUuid } from "@/lib/bukti/tipe";
import { galatModerasi, pastikanModerator } from "@/lib/moderasi/server";
import { skemaStatusTanda } from "@/lib/moderasi/tipe";

export async function PATCH(request: Request, { params }: RouteContext<"/api/moderasi/tanda/[id]">) {
  const periksa = await pastikanModerator();
  if (periksa.galat) return periksa.galat;
  const { id } = await params;

  const hasil = skemaStatusTanda.safeParse(await request.json().catch(() => null));
  if (!hasil.success) return galatModerasi(400, "VALIDASI_GAGAL", "Status tanda tidak dikenali", { status: hasil.error.issues[0].message });
  if (!adalahUuid(id)) return galatModerasi(404, "TIDAK_DITEMUKAN", "Tanda tidak ditemukan");

  const ubah = await periksa.supabase.from("flags").update({ status: hasil.data.status }).eq("flag_id", id).select("flag_id, status");
  if (ubah.error) return galatModerasi(500, "GALAT_SERVER", "Status tanda gagal disimpan");
  if (!ubah.data?.length) return galatModerasi(404, "TIDAK_DITEMUKAN", "Tanda tidak ditemukan");
  return Response.json({ id, status: ubah.data[0].status });
}
