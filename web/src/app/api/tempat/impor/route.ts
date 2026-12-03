import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { ambilTempatOverpass, LayananLuarGagal } from "@/lib/tempat/layanan-osm";
import { cariIdTempatImpor, simpanTempatOsm } from "@/lib/tempat/server";

const BATAS_PER_MENIT = 10;
const MENIT_MS = 60 * 1000;
const riwayatPermintaan = new Map<string, number[]>();

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

// Pembatas per instance server. Cukup untuk menahan klik berulang, bukan pengganti batas di tingkat jaringan.
function melewatiBatas(ip: string, sekarang = Date.now()) {
  const baru = (riwayatPermintaan.get(ip) ?? []).filter((t) => sekarang - t < MENIT_MS);
  baru.push(sekarang);
  riwayatPermintaan.set(ip, baru);
  return baru.length > BATAS_PER_MENIT;
}

const skemaImpor = z.object({
  sumberEksternalId: z.string().regex(/^osm:(node|way|relation)\/\d+$/, "Format sumber tidak dikenali"),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "tanpa-ip";
  if (melewatiBatas(ip)) return galat(429, "TERLALU_BANYAK_PERMINTAAN", "Terlalu banyak permintaan, coba lagi sebentar lagi");

  const hasil = skemaImpor.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    return galat(400, "VALIDASI_GAGAL", "Sumber tempat tidak valid", {
      sumberEksternalId: hasil.error.issues[0]?.message ?? "Wajib diisi",
    });
  }
  const { sumberEksternalId } = hasil.data;
  const admin = createAdminClient();

  try {
    const idLama = await cariIdTempatImpor(admin, sumberEksternalId);
    if (idLama) return Response.json({ id: idLama });

    const tempat = await ambilTempatOverpass(sumberEksternalId);
    if (!tempat) return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan di OpenStreetMap");

    const { id, baru } = await simpanTempatOsm(admin, tempat);
    return Response.json({ id }, { status: baru ? 201 : 200 });
  } catch (e) {
    if (e instanceof LayananLuarGagal || (e instanceof DOMException && e.name === "TimeoutError")) {
      return galat(502, "LAYANAN_LUAR_GAGAL", "OpenStreetMap sedang tidak bisa dihubungi");
    }
    return galat(500, "GALAT_SERVER", "Tempat gagal diimpor");
  }
}
