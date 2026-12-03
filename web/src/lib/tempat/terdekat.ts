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

type OpsiTerdekat = { radius?: number; urutkan?: "jarak" | "skor"; signal?: AbortSignal };

export async function tempatTerdekat(
  lokasi: Koordinat,
  jumlah: number,
  { radius = 1000, urutkan = "jarak", signal }: OpsiTerdekat = {},
): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({
    lat: String(lokasi.lat),
    lon: String(lokasi.lon),
    radius: String(radius),
    urutkan,
  });
  const respons = await fetch(`/api/tempat/terdekat?${parameter}`, { signal });
  if (!respons.ok) throw new Error(`Gagal memuat tempat terdekat (${respons.status})`);

  const isi: { hasil: RingkasanTempat[] } = await respons.json();
  return isi.hasil.slice(0, jumlah);
}
