import type { KodeFitur, RingkasanTempat } from "@/types/tempat";

export const MINIMAL_KARAKTER = 3;
export const JEDA_KETIK_MS = 500;

type ParameterCari = {
  kataKunci: string;
  kategori?: KodeFitur[];
  lokasi?: { lat: number; lon: number } | null;
  // Saat pengguna masih mengetik, hanya data Aksesin yang dicari. OpenStreetMap baru dicari saat Enter.
  hanyaLokal?: boolean;
  urutkan?: "relevansi" | "skor";
  signal?: AbortSignal;
};

export class LayananLuarGagal extends Error {}

export async function cariTempat({
  kataKunci,
  kategori = [],
  lokasi,
  hanyaLokal = false,
  urutkan = "relevansi",
  signal,
}: ParameterCari): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({ q: kataKunci.trim() });
  if (kategori.length > 0) parameter.set("kategori", kategori.join(","));
  if (lokasi) {
    parameter.set("lat", String(lokasi.lat));
    parameter.set("lon", String(lokasi.lon));
  }
  if (hanyaLokal) parameter.set("lokal", "1");
  if (urutkan !== "relevansi") parameter.set("urutkan", urutkan);

  const respons = await fetch(`/api/tempat/cari?${parameter}`, { signal });
  if (respons.status === 502) throw new LayananLuarGagal();
  if (!respons.ok) throw new Error(`Pencarian gagal (${respons.status})`);

  const isi: { hasil: RingkasanTempat[] } = await respons.json();
  return isi.hasil;
}

export function formatJarak(meter: number | null) {
  if (meter === null) return null;
  // Spasi tak terputus supaya angka dan satuan tidak terpisah baris.
  if (meter < 1000) return `${Math.round(meter / 10) * 10} m`;
  return `${(meter / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}
