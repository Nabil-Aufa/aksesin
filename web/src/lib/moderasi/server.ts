import type { SupabaseClient, User } from "@supabase/supabase-js";
import { keLaporanBukti } from "@/lib/bukti/server";
import { createClient } from "@/lib/supabase/server";
import { daftarFitur } from "@/lib/tempat/detail";
import type { KodeFitur } from "@/types/tempat";
import {
  alasanTinjau,
  kecocokanDeteksi,
  PER_HALAMAN_MODERASI,
  type AntreanModerasi,
  type ItemModerasi,
  type StatusTanda,
} from "@/lib/moderasi/tipe";
import type { StatusModerasi } from "@/lib/riwayat/ambil";

function galat(status: number, kode: string, pesan: string, detail?: Record<string, string>) {
  return Response.json({ galat: { kode, pesan, ...(detail ? { detail } : {}) } }, { status });
}

export { galat as galatModerasi };

type HasilPeriksa = { supabase: SupabaseClient; pengguna: User; galat?: undefined } | { galat: Response };

// Semua endpoint moderasi memakai pemeriksaan yang sama: 401 tanpa sesi, 403 untuk pengguna biasa.
export async function pastikanModerator(): Promise<HasilPeriksa> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { galat: galat(401, "TIDAK_TERAUTENTIKASI", "Masuk dulu sebagai moderator") };
  const { data: moderator, error } = await supabase.rpc("adalah_moderator");
  if (error) return { galat: galat(500, "GALAT_SERVER", "Peran pengguna gagal diperiksa") };
  if (!moderator) return { galat: galat(403, "TIDAK_DIIZINKAN", "Halaman ini khusus moderator") };
  return { supabase, pengguna: user };
}

const KOLOM_LAPORAN =
  "report_id, user_id, place_id, feature_type_id, status_dilaporkan, nilai_numerik, catatan, status_moderasi, dibuat_pada, users(nama), places(place_id, nama), feature_types(kode, nama), photos(photo_id, url_penyimpanan, status_deteksi, atribusi_pembuat, atribusi_lisensi, atribusi_url, ai_detections(label_kelas, nilai_keyakinan, bbox_x, bbox_y, bbox_w, bbox_h)), verifications(user_id, jenis_verifikasi), flags(flag_id, alasan, status, dibuat_pada, users(nama))";

type BarisModerasi = Parameters<typeof keLaporanBukti>[0] & {
  place_id: string;
  feature_type_id: number;
  places: { place_id: string; nama: string } | null;
  feature_types: { kode: KodeFitur; nama: string } | null;
  flags: { flag_id: string; alasan: string; status: StatusTanda; dibuat_pada: string; users: { nama: string } | null }[] | null;
};

type BarisFitur = {
  place_id: string;
  feature_type_id: number;
  status: ItemModerasi["status"] | "tidak_diketahui";
  nilai_numerik: number | string | null;
  terakhir_diverifikasi: string;
};

export function keItemModerasi(baris: BarisModerasi, fitur: BarisFitur | undefined, idPengguna: string): ItemModerasi {
  const laporan = keLaporanBukti(baris, idPengguna);
  const kode = baris.feature_types?.kode ?? "akses_masuk";
  const tanda = (baris.flags ?? [])
    .map((t) => ({
      id: t.flag_id,
      pelapor: { nama: t.users?.nama ?? "Pengguna Aksesin" },
      alasan: t.alasan,
      status: t.status,
      dibuatPada: t.dibuat_pada,
    }))
    .sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
  return {
    ...laporan,
    tempat: { id: baris.places?.place_id ?? baris.place_id, nama: baris.places?.nama ?? "Tempat tidak tersedia" },
    fitur: { kode, nama: daftarFitur.find((f) => f.kode === kode)?.nama ?? baris.feature_types?.nama ?? kode },
    tanda,
    alasanTinjau: alasanTinjau(kecocokanDeteksi(kode, laporan.status, laporan.foto), tanda),
    fasilitasSaatIni: fitur
      ? {
          status: fitur.status,
          nilaiNumerik: fitur.nilai_numerik === null ? null : Number(fitur.nilai_numerik),
          terakhirDiverifikasi: fitur.terakhir_diverifikasi,
        }
      : null,
  };
}

export class GagalMemuatAntrean extends Error {}

export async function ambilAntrean(
  supabase: SupabaseClient,
  idPengguna: string,
  status: StatusModerasi,
  halaman: number,
): Promise<AntreanModerasi> {
  const dari = (halaman - 1) * PER_HALAMAN_MODERASI;
  const daftar = await supabase
    .from("reports")
    .select(KOLOM_LAPORAN, { count: "exact" })
    .eq("status_moderasi", status)
    .order("dibuat_pada", { ascending: true })
    .range(dari, dari + PER_HALAMAN_MODERASI - 1);
  const jumlah = daftar.count ?? 0;
  if (daftar.error) {
    // Halaman di luar jangkauan bukan galat, hanya daftar kosong.
    if (daftar.error.code === "PGRST103") return { laporan: [], jumlah, halaman, totalHalaman: Math.max(1, Math.ceil(jumlah / PER_HALAMAN_MODERASI)) };
    throw new GagalMemuatAntrean(daftar.error.message);
  }
  const baris = (daftar.data ?? []) as unknown as BarisModerasi[];

  const idTempat = [...new Set(baris.map((b) => b.place_id))];
  const fitur = idTempat.length
    ? await supabase
        .from("v_place_features")
        .select("place_id, feature_type_id, status, nilai_numerik, terakhir_diverifikasi")
        .in("place_id", idTempat)
    : { data: [] as BarisFitur[], error: null };
  if (fitur.error) throw new GagalMemuatAntrean(fitur.error.message);
  const petaFitur = new Map((fitur.data as BarisFitur[]).map((f) => [`${f.place_id}|${f.feature_type_id}`, f]));

  return {
    laporan: baris.map((b) => keItemModerasi(b, petaFitur.get(`${b.place_id}|${b.feature_type_id}`), idPengguna)),
    jumlah,
    halaman,
    totalHalaman: Math.max(1, Math.ceil(jumlah / PER_HALAMAN_MODERASI)),
  };
}
