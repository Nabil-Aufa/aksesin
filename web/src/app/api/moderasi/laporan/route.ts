import { ambilAntrean, galatModerasi, pastikanModerator } from "@/lib/moderasi/server";
import { STATUS_ANTREAN } from "@/lib/moderasi/tipe";
import { skemaHalaman, type StatusModerasi } from "@/lib/riwayat/ambil";

export async function GET(request: Request) {
  const periksa = await pastikanModerator();
  if (periksa.galat) return periksa.galat;

  const parameter = new URL(request.url).searchParams;
  const status = parameter.get("status") ?? "perlu_tinjau";
  if (!(STATUS_ANTREAN as readonly string[]).includes(status)) {
    return galatModerasi(400, "VALIDASI_GAGAL", "Status tidak dikenali", { status: "Pilih salah satu status moderasi" });
  }
  const halaman = skemaHalaman.safeParse(parameter.get("halaman") ?? undefined);
  if (!halaman.success) return galatModerasi(400, "VALIDASI_GAGAL", "Nomor halaman tidak valid", { halaman: halaman.error.issues[0].message });

  try {
    return Response.json(await ambilAntrean(periksa.supabase, periksa.pengguna.id, status as StatusModerasi, halaman.data));
  } catch {
    return galatModerasi(500, "GALAT_SERVER", "Antrean moderasi gagal dimuat");
  }
}
