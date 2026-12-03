import { adalahUuid } from "@/lib/bukti/tipe";
import { createClient } from "@/lib/supabase/server";
import { ambilDetailTempatServer } from "@/lib/tempat/server";

function galat(status: number, kode: string, pesan: string) {
  return Response.json({ galat: { kode, pesan } }, { status });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/tempat/[id]">) {
  const { id } = await params;
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");

  try {
    const detail = await ambilDetailTempatServer(await createClient(), id);
    if (!detail) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
    return Response.json(detail);
  } catch {
    return galat(500, "GALAT_SERVER", "Detail tempat gagal dimuat");
  }
}
