import type { KodeFitur, RingkasanTempat } from "@/types/tempat";
import { cariDataContoh } from "@/lib/tempat/data-contoh";

export const MINIMAL_KARAKTER = 3;
export const JEDA_KETIK_MS = 500;

type ParameterCari = {
  kataKunci: string;
  kategori?: KodeFitur[];
  lokasi?: { lat: number; lon: number } | null;
  signal?: AbortSignal;
};

export async function cariTempat({
  kataKunci,
  kategori = [],
  lokasi,
  signal,
}: ParameterCari): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({ q: kataKunci.trim() });
  if (kategori.length > 0) parameter.set("kategori", kategori.join(","));
  if (lokasi) {
    parameter.set("lat", String(lokasi.lat));
    parameter.set("lon", String(lokasi.lon));
  }

  const respons = await fetch(`/api/tempat/cari?${parameter}`, { signal });

  // Endpoint dari #16 belum ada. Selama masih 404, pakai data contoh.
  if (respons.status === 404) return cariDataContoh(kataKunci, kategori);
  if (!respons.ok) throw new Error(`Pencarian gagal (${respons.status})`);

  const isi: { hasil: RingkasanTempat[] } = await respons.json();
  return isi.hasil;
}

export function formatJarak(meter: number | null) {
  if (meter === null) return null;
  if (meter < 1000) return `${Math.round(meter / 10) * 10} m`;
  return `${(meter / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}
