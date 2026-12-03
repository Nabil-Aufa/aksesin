import { createClient } from "@/lib/supabase/server";
import { ringkasanVerifikasi } from "@/lib/bukti/server";
import { adalahUuid, skemaVerifikasi } from "@/lib/bukti/tipe";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

async function persiapan(params: Promise<{ id: string }>) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { id, supabase, pengguna: user };
}

export async function POST(request: Request, { params }: RouteContext<"/api/laporan/[id]/verifikasi">) {
  const { id, supabase, pengguna } = await persiapan(params);
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk memverifikasi laporan");

  const hasil = skemaVerifikasi.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    return galat(400, "VALIDASI_GAGAL", "Pilih setuju atau sanggah", { jenis: hasil.error.issues[0].message });
  }
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");

  const laporan = await supabase.from("reports").select("user_id, status_moderasi").eq("report_id", id).maybeSingle();
  if (laporan.error) return galat(500, "GALAT_SERVER", "Verifikasi gagal disimpan");
  if (!laporan.data || laporan.data.status_moderasi === "ditolak") {
    return galat(404, "TIDAK_DITEMUKAN", "Laporan tidak ditemukan");
  }
  if (laporan.data.user_id === pengguna.id) {
    return galat(403, "TIDAK_DIIZINKAN", "Kamu tidak bisa memverifikasi laporanmu sendiri");
  }

  const simpan = await supabase
    .from("verifications")
    .insert({ report_id: id, user_id: pengguna.id, jenis_verifikasi: hasil.data.jenis });
  if (simpan.error?.code === "23505") {
    return galat(409, "KONFLIK", "Kamu sudah memverifikasi laporan ini. Batalkan dulu untuk mengganti pilihan.");
  }
  if (simpan.error?.code === "42501") return galat(403, "TIDAK_DIIZINKAN", "Kamu tidak bisa memverifikasi laporan ini");
  if (simpan.error) return galat(500, "GALAT_SERVER", "Verifikasi gagal disimpan");

  try {
    return Response.json({ verifikasi: await ringkasanVerifikasi(supabase, id, pengguna.id) }, { status: 201 });
  } catch {
    return galat(500, "GALAT_SERVER", "Verifikasi tersimpan, tetapi jumlahnya gagal dimuat");
  }
}

export async function DELETE(_: Request, { params }: RouteContext<"/api/laporan/[id]/verifikasi">) {
  const { id, supabase, pengguna } = await persiapan(params);
  if (!pengguna) return galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu untuk membatalkan verifikasi");
  if (!adalahUuid(id)) return galat(404, "TIDAK_DITEMUKAN", "Verifikasi tidak ditemukan");

  const hapus = await supabase
    .from("verifications")
    .delete()
    .eq("report_id", id)
    .eq("user_id", pengguna.id)
    .select("verification_id");
  if (hapus.error) return galat(500, "GALAT_SERVER", "Verifikasi gagal dibatalkan");
  if (!hapus.data?.length) return galat(404, "TIDAK_DITEMUKAN", "Kamu belum memverifikasi laporan ini");

  try {
    return Response.json({ verifikasi: await ringkasanVerifikasi(supabase, id, pengguna.id) });
  } catch {
    return galat(500, "GALAT_SERVER", "Verifikasi dibatalkan, tetapi jumlahnya gagal dimuat");
  }
}
