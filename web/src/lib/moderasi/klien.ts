import type { AntreanModerasi, StatusTanda } from "@/lib/moderasi/tipe";

export type HasilAksi<T = null> = { ok: true; data: T } | { ok: false; pesan: string; status?: number };

async function minta<T>(url: string, metode: string, body?: unknown): Promise<HasilAksi<T>> {
  const respons = await fetch(url, {
    method: metode,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (!respons) return { ok: false, pesan: "Koneksi terputus. Coba lagi." };
  const isi = await respons.json().catch(() => null);
  if (respons.ok) return { ok: true, data: isi as T };
  if (respons.status === 401) return { ok: false, status: 401, pesan: "Sesimu sudah berakhir. Masuk lagi, lalu coba ulang." };
  return { ok: false, status: respons.status, pesan: isi?.galat?.pesan ?? "Permintaan gagal. Coba lagi sebentar lagi." };
}

export function kirimTanda(idLaporan: string, alasan: string) {
  return minta<{ id: string }>(`/api/laporan/${encodeURIComponent(idLaporan)}/tanda`, "POST", { alasan });
}

export function ambilAntreanModerasi(halaman: number) {
  return minta<AntreanModerasi>(`/api/moderasi/laporan?halaman=${halaman}`, "GET");
}

export function putuskanLaporan(idLaporan: string, keputusan: "disetujui" | "ditolak") {
  return minta<{ id: string; statusModerasi: string }>(`/api/moderasi/laporan/${encodeURIComponent(idLaporan)}`, "PATCH", { keputusan });
}

export function ubahStatusTanda(idTanda: string, status: Exclude<StatusTanda, "terbuka">) {
  return minta<{ id: string; status: StatusTanda }>(`/api/moderasi/tanda/${encodeURIComponent(idTanda)}`, "PATCH", { status });
}

export function ubahTempat(idTempat: string, data: { nama?: string; kategori?: string; alamat?: string }) {
  return minta<{ id: string; nama: string; kategori: string | null; alamat: string | null }>(
    `/api/moderasi/tempat/${encodeURIComponent(idTempat)}`,
    "PATCH",
    data,
  );
}
