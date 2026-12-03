import { createClient } from "@/lib/supabase/server";
import { ambilRiwayat, skemaHalaman } from "@/lib/riwayat/ambil";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user: pengguna },
  } = await supabase.auth.getUser();
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk melihat riwayat kontribusi");

  const parameter = new URL(request.url).searchParams.get("halaman") ?? undefined;
  const halaman = skemaHalaman.safeParse(parameter);
  if (!halaman.success) {
    return galat(400, "VALIDASI_GAGAL", "Nomor halaman tidak valid", { halaman: halaman.error.issues[0].message });
  }

  try {
    return Response.json(await ambilRiwayat(supabase, pengguna.id, halaman.data));
  } catch {
    return galat(500, "GALAT_SERVER", "Riwayat kontribusi gagal dimuat");
  }
}
