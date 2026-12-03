import { createClient } from "@/lib/supabase/server";
import { ambilBuktiFasilitas } from "@/lib/bukti/server";
import { adalahUuid } from "@/lib/bukti/tipe";
import { KODE_FITUR } from "@/lib/laporan/skema";
import type { KodeFitur } from "@/types/tempat";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

export async function GET(request: Request, { params }: RouteContext<"/api/tempat/[id]/bukti">) {
  const { id } = await params;
  const fitur = new URL(request.url).searchParams.get("fitur");
  if (!fitur || !(KODE_FITUR as readonly string[]).includes(fitur)) {
    return galat(400, "VALIDASI_GAGAL", "Fasilitas tidak dikenali", { fitur: "Pilih salah satu fasilitas" });
  }
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");

  const supabase = await createClient();
  const { data: sesi } = await supabase.auth.getClaims();
  const idPengguna = typeof sesi?.claims?.sub === "string" ? sesi.claims.sub : null;

  try {
    const bukti = await ambilBuktiFasilitas(supabase, id, fitur as KodeFitur, idPengguna);
    if (!bukti) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
    return Response.json(bukti);
  } catch {
    return galat(500, "GALAT_SERVER", "Bukti fasilitas gagal dimuat");
  }
}
