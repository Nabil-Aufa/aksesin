import { z } from "zod";
import { KODE_FITUR } from "@/lib/laporan/skema";
import { createClient } from "@/lib/supabase/server";
import { cariNominatim } from "@/lib/tempat/layanan-osm";
import { cariTempatLokal } from "@/lib/tempat/server";
import { tambahKesesuaian, urutkanMenurutSkor } from "@/lib/penilaian/daftar";
import { jarakMeter } from "@/lib/tempat/terdekat";
import type { RingkasanTempat } from "@/types/tempat";

const BATAS_HASIL = 20;
const MINIMAL_HASIL_LOKAL = 5;

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

const skemaCari = z
  .object({
    q: z.string().trim().min(3, "Minimal 3 karakter").max(100, "Maksimal 100 karakter"),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
    urutkan: z.enum(["relevansi", "jarak", "skor"]).default("relevansi"),
    lokal: z.enum(["1"]).optional(),
    kategori: z
      .string()
      .optional()
      .transform((nilai) => (nilai ? nilai.split(",").filter(Boolean) : []))
      .pipe(z.array(z.enum(KODE_FITUR))),
  })
  .refine((p) => (p.lat === undefined) === (p.lon === undefined), {
    message: "lat dan lon harus diisi bersamaan",
    path: ["lat"],
  });

export async function GET(request: Request) {
  const parameter = Object.fromEntries(
    [...new URL(request.url).searchParams].filter(([, nilai]) => nilai !== ""),
  );
  const hasilValidasi = skemaCari.safeParse(parameter);
  if (!hasilValidasi.success) {
    const detail = Object.fromEntries(hasilValidasi.error.issues.map((i) => [String(i.path[0]), i.message]));
    return galat(400, "VALIDASI_GAGAL", "Parameter pencarian tidak valid", detail);
  }
  const { q, lat, lon, urutkan, kategori, lokal } = hasilValidasi.data;
  const lokasi = lat !== undefined && lon !== undefined ? { lat, lon } : null;

  const supabase = await createClient();
  let hasil: RingkasanTempat[];
  try {
    hasil = await cariTempatLokal(supabase, q, lokasi, kategori, BATAS_HASIL);
  } catch {
    return galat(500, "GALAT_SERVER", "Pencarian gagal dimuat");
  }

  // lokal=1 dipakai saat pengguna masih mengetik, karena kebijakan Nominatim melarang pencarian sambil mengetik.
  let nominatimGagal = false;
  if (!lokal && hasil.length < MINIMAL_HASIL_LOKAL && kategori.length === 0) {
    try {
      const sudahAda = new Set(hasil.map((t) => t.sumberEksternalId));
      const luar = (await cariNominatim(q))
        .filter((t) => !sudahAda.has(t.sumberEksternalId))
        .map((t) => ({
          ...t,
          jarakMeter: lokasi ? hitungJarak(lokasi, t) : null,
        }));
      hasil = [...hasil, ...luar];
    } catch {
      // Hasil lokal tetap dikirim walau Nominatim gagal, kecuali tidak ada hasil sama sekali.
      nominatimGagal = true;
    }
  }
  if (nominatimGagal && hasil.length === 0) {
    return galat(502, "LAYANAN_LUAR_GAGAL", "OpenStreetMap sedang tidak bisa dihubungi");
  }

  const { data: sesi } = await supabase.auth.getClaims();
  const idPengguna = typeof sesi?.claims?.sub === "string" ? sesi.claims.sub : null;
  hasil = await tambahKesesuaian(supabase, idPengguna, hasil);

  if (urutkan === "jarak" && lokasi) {
    hasil = [...hasil].sort((a, b) => (a.jarakMeter ?? Infinity) - (b.jarakMeter ?? Infinity));
  } else if (urutkan === "skor") {
    hasil = urutkanMenurutSkor(hasil);
  }
  return Response.json({ hasil: hasil.slice(0, BATAS_HASIL) });
}

function hitungJarak(lokasi: { lat: number; lon: number }, t: RingkasanTempat) {
  return Math.round(jarakMeter(lokasi, { lat: t.latitude, lon: t.longitude }));
}
