import { adalahUuid } from "@/lib/bukti/tipe";
import { galatModerasi, pastikanModerator } from "@/lib/moderasi/server";
import { skemaUbahTempat } from "@/lib/moderasi/tipe";

export async function PATCH(request: Request, { params }: RouteContext<"/api/moderasi/tempat/[id]">) {
  const periksa = await pastikanModerator();
  if (periksa.galat) return periksa.galat;
  const { id } = await params;

  const hasil = skemaUbahTempat.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    const detail: Record<string, string> = {};
    for (const isu of hasil.error.issues) detail[String(isu.path[0] ?? "tempat")] ??= isu.message;
    return galatModerasi(400, "VALIDASI_GAGAL", "Periksa kembali data tempat", detail);
  }
  if (!adalahUuid(id)) return galatModerasi(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");

  const ubah = await periksa.supabase
    .from("places")
    .update(hasil.data)
    .eq("place_id", id)
    .select("place_id, nama, kategori, alamat");
  if (ubah.error) return galatModerasi(500, "GALAT_SERVER", "Data tempat gagal disimpan");
  if (!ubah.data?.length) return galatModerasi(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
  const tempat = ubah.data[0];
  return Response.json({ id: tempat.place_id, nama: tempat.nama, kategori: tempat.kategori, alamat: tempat.alamat });
}
