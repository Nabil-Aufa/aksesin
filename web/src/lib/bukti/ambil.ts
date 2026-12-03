import type { KodeFitur } from "@/types/tempat";
import { TempatTidakDitemukan } from "@/lib/tempat/detail";
import type { BuktiFasilitas, JenisVerifikasi, RingkasanVerifikasiLaporan } from "@/lib/bukti/tipe";

export async function ambilBukti(idTempat: string, kode: KodeFitur, signal?: AbortSignal): Promise<BuktiFasilitas> {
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
