import type { RingkasanTempat } from "@/types/tempat";

export type Koordinat = { lat: number; lon: number };

const JARI_JARI_BUMI_METER = 6371000;

export function jarakMeter(a: Koordinat, b: Koordinat) {
  const radian = (derajat: number) => (derajat * Math.PI) / 180;
  const dLat = radian(b.lat - a.lat);
  const dLon = radian(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radian(a.lat)) * Math.cos(radian(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * JARI_JARI_BUMI_METER * Math.asin(Math.sqrt(h));
}

// Endpoint dari #18 belum ada. Halaman menampilkan keterangan, bukan data contoh.
export class TerdekatBelumTersedia extends Error {}

export async function tempatTerdekat(
  lokasi: Koordinat,
  jumlah: number,
  signal?: AbortSignal,
): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({ lat: String(lokasi.lat), lon: String(lokasi.lon) });
  const respons = await fetch(`/api/tempat/terdekat?${parameter}`, { signal });

  if (respons.status === 404) throw new TerdekatBelumTersedia();
  if (!respons.ok) throw new Error(`Gagal memuat tempat terdekat (${respons.status})`);

  const isi: { hasil: RingkasanTempat[] } = await respons.json();
  return isi.hasil.slice(0, jumlah);
}
