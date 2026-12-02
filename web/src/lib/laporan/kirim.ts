import type { GalatLaporan, HasilFoto, Laporan, LaporanTerkirim } from "@/lib/laporan/skema";

export type HasilKirim =
  | { ok: true; laporan: LaporanTerkirim }
  | { ok: false; galat: GalatLaporan; pesan?: string };

export async function kirimLaporan(laporan: Laporan): Promise<HasilKirim> {
  const respons = await fetch("/api/laporan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(laporan),
  }).catch(() => null);
  if (!respons) {
    return { ok: false, galat: {}, pesan: "Koneksi terputus. Isianmu tidak hilang, coba kirim lagi." };
  }
  const isi = await respons.json().catch(() => null);
  if (respons.status === 201 && isi) return { ok: true, laporan: isi as LaporanTerkirim };
  if (respons.status === 400 && isi?.galat?.detail) return { ok: false, galat: isi.galat.detail as GalatLaporan };
  if (respons.status === 401) {
    return { ok: false, galat: {}, pesan: "Sesimu sudah berakhir. Masuk lagi, lalu kirim ulang." };
  }
  return { ok: false, galat: {}, pesan: isi?.galat?.pesan ?? "Laporan gagal dikirim. Coba lagi sebentar lagi." };
}

export async function deteksiUlang(idLaporan: string): Promise<HasilFoto[]> {
  const respons = await fetch(`/api/laporan/${encodeURIComponent(idLaporan)}/deteksi-ulang`, { method: "POST" });
  if (!respons.ok) {
    const isi = await respons.json().catch(() => null);
    // Tanpa badan JSON berarti endpoint dari #27 belum ada.
    throw new Error(isi?.galat?.pesan ?? "Deteksi ulang belum bisa dijalankan. Coba lagi nanti.");
  }
  const isi = await respons.json();
  return Array.isArray(isi) ? isi : isi.foto;
}
