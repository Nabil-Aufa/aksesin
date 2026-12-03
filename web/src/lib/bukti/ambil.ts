import type { KodeFitur } from "@/types/tempat";
import { detailContoh, TempatTidakDitemukan } from "@/lib/tempat/detail";
import type { BuktiFasilitas, JenisVerifikasi, LaporanBukti, RingkasanVerifikasiLaporan } from "@/lib/bukti/tipe";

const HARI = 24 * 60 * 60 * 1000;

export function adalahTempatContoh(id: string) {
  return id.startsWith("contoh-");
}

const pelaporContoh = ["Rizky A.", "Sari W.", "Dimas P."];

const catatanContoh: Record<KodeFitur, string> = {
  akses_masuk: "Pintu utama rata dengan trotoar, tidak ada undakan.",
  lebar_pintu: "Pintu kaca dua daun, satu daun saja sudah cukup lebar.",
  ramp: "Ramp di pintu samping, agak curam di ujung. Pegangan hanya di satu sisi.",
  jalur_bebas_tangga: "Ada jalur landai dari parkiran sampai lobi.",
  toilet_aksesibel: "Toilet difabel di lantai 1 dekat lift, pintunya geser.",
  lift: "Lift berfungsi, tombolnya bisa dijangkau dari kursi roda.",
  parkir_aksesibel: "Dua slot parkir difabel dekat pintu masuk.",
};

// Data contoh hanya untuk tempat contoh selama impor tempat (#16) belum ada.
export function buktiContoh(idTempat: string, kode: KodeFitur, sekarang = Date.now()): LaporanBukti[] {
  const fasilitas = detailContoh(idTempat, sekarang)?.fasilitas.find((f) => f.kode === kode);
  if (!fasilitas || fasilitas.status === "tidak_diketahui") return [];
  const jumlah = Math.min(fasilitas.jumlahLaporan, pelaporContoh.length);
  return Array.from({ length: jumlah }, (_, i) => ({
    id: `contoh-${idTempat}-${kode}-${i}`,
    pelapor: { nama: pelaporContoh[i] },
    status: fasilitas.status as LaporanBukti["status"],
    nilaiNumerik: fasilitas.nilaiNumerik,
    catatan: i === 0 ? catatanContoh[kode] : null,
    statusModerasi: "aktif",
    dibuatPada: new Date(sekarang - (5 + i * 9) * HARI).toISOString(),
    laporanSaya: false,
    verifikasi: { setuju: 3 - i, sanggah: i, milikSaya: null },
    foto: [],
  }));
}

export async function ambilBukti(idTempat: string, kode: KodeFitur, signal?: AbortSignal): Promise<BuktiFasilitas> {
  if (adalahTempatContoh(idTempat)) {
    const detail = detailContoh(idTempat);
    const fasilitas = detail?.fasilitas.find((f) => f.kode === kode);
    if (!detail || !fasilitas) throw new TempatTidakDitemukan();
    const laporan = buktiContoh(idTempat, kode);
    return {
      tempat: { id: detail.tempat.id, nama: detail.tempat.nama },
      fasilitas: { ...fasilitas, jumlahLaporan: laporan.length, jumlahFoto: 0 },
      laporan,
    };
  }
  const respons = await fetch(`/api/tempat/${encodeURIComponent(idTempat)}/bukti?fitur=${kode}`, { signal });
  if (respons.status === 404) throw new TempatTidakDitemukan();
  if (!respons.ok) throw new Error(`Bukti fasilitas gagal dimuat (${respons.status})`);
  return respons.json();
}

export type HasilVerifikasi =
  | { ok: true; verifikasi: RingkasanVerifikasiLaporan }
  | { ok: false; alasan: "belum-login" | "galat"; pesan: string };

async function minta(idLaporan: string, metode: "POST" | "DELETE", jenis?: JenisVerifikasi): Promise<HasilVerifikasi> {
  const respons = await fetch(`/api/laporan/${encodeURIComponent(idLaporan)}/verifikasi`, {
    method: metode,
    headers: jenis ? { "Content-Type": "application/json" } : undefined,
    body: jenis ? JSON.stringify({ jenis }) : undefined,
  }).catch(() => null);
  if (!respons) return { ok: false, alasan: "galat", pesan: "Koneksi terputus. Coba lagi." };
  const isi = await respons.json().catch(() => null);
  if (respons.ok && isi?.verifikasi) return { ok: true, verifikasi: isi.verifikasi };
  if (respons.status === 401) return { ok: false, alasan: "belum-login", pesan: "Masuk dulu untuk memverifikasi laporan." };
  return { ok: false, alasan: "galat", pesan: isi?.galat?.pesan ?? "Verifikasi gagal disimpan. Coba lagi." };
}

// Menekan pilihan yang sama membatalkannya. Mengganti pilihan berarti batalkan lalu kirim ulang, sesuai kontrak.
export async function ubahVerifikasi(
  idLaporan: string,
  sebelumnya: JenisVerifikasi | null,
  dipilih: JenisVerifikasi,
): Promise<HasilVerifikasi> {
  if (sebelumnya) {
    const batal = await minta(idLaporan, "DELETE");
    if (!batal.ok || sebelumnya === dipilih) return batal;
  }
  return minta(idLaporan, "POST", dipilih);
}

export function ubahVerifikasiContoh(
  sekarang: RingkasanVerifikasiLaporan,
  dipilih: JenisVerifikasi,
): RingkasanVerifikasiLaporan {
  const hasil = { ...sekarang };
  if (hasil.milikSaya) hasil[hasil.milikSaya] -= 1;
  if (hasil.milikSaya === dipilih) return { ...hasil, milikSaya: null };
  hasil[dipilih] += 1;
  return { ...hasil, milikSaya: dipilih };
}
