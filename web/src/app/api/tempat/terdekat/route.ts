import { z } from "zod";
import { KODE_FITUR } from "@/lib/laporan/skema";
import { tambahKesesuaian, urutkanMenurutSkor } from "@/lib/penilaian/daftar";
import { createClient } from "@/lib/supabase/server";
import { cariTempatTerdekat } from "@/lib/tempat/server";

const BATAS_HASIL = 20;

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

const skemaTerdekat = z.object({
  lat: z.coerce.number({ error: "Lintang wajib diisi" }).min(-90).max(90),
  lon: z.coerce.number({ error: "Bujur wajib diisi" }).min(-180).max(180),
  radius: z.coerce
    .number()
    .int("Radius harus bilangan bulat")
    .min(100, "Radius paling kecil 100 meter")
    .max(5000, "Radius paling besar 5000 meter")
    .default(1000),
  urutkan: z.enum(["jarak", "skor"]).default("jarak"),
  kategori: z
    .string()
    .optional()
    .transform((nilai) => (nilai ? nilai.split(",").filter(Boolean) : []))
    .pipe(z.array(z.enum(KODE_FITUR))),
});

export async function GET(request: Request) {
  const parameter = Object.fromEntries([...new URL(request.url).searchParams].filter(([, nilai]) => nilai !== ""));
  const hasilValidasi = skemaTerdekat.safeParse(parameter);
  if (!hasilValidasi.success) {
    const detail = Object.fromEntries(hasilValidasi.error.issues.map((i) => [String(i.path[0]), i.message]));
    return galat(400, "VALIDASI_GAGAL", "Parameter lokasi tidak valid", detail);
  }
  const { lat, lon, radius, urutkan, kategori } = hasilValidasi.data;

  const supabase = await createClient();
  try {
    const { data: sesi } = await supabase.auth.getClaims();
    const idPengguna = typeof sesi?.claims?.sub === "string" ? sesi.claims.sub : null;
    let hasil = await cariTempatTerdekat(supabase, { lat, lon }, radius, kategori, BATAS_HASIL);
    hasil = await tambahKesesuaian(supabase, idPengguna, hasil);
    if (urutkan === "skor") hasil = urutkanMenurutSkor(hasil);
    return Response.json({ hasil });
  } catch {
    return galat(500, "GALAT_SERVER", "Tempat terdekat gagal dimuat");
  }
}
