import type { RingkasanTempat } from "@/types/tempat";
import { cariDataContoh } from "@/lib/tempat/data-contoh";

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

export function terdekatDataContoh(lokasi: Koordinat | null, jumlah: number) {
  const semua: RingkasanTempat[] = cariDataContoh("").filter((t) => t.sudahDiimpor);
  const denganJarak = semua.map((t) => ({
    ...t,
    jarakMeter: lokasi
      ? Math.round(jarakMeter(lokasi, { lat: t.latitude, lon: t.longitude }))
      : t.jarakMeter,
  }));
  return denganJarak
    .sort((a, b) => (a.jarakMeter ?? Infinity) - (b.jarakMeter ?? Infinity))
    .slice(0, jumlah);
}

export async function tempatTerdekat(
  lokasi: Koordinat,
  jumlah: number,
  signal?: AbortSignal,
): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({ lat: String(lokasi.lat), lon: String(lokasi.lon) });
  const respons = await fetch(`/api/tempat/terdekat?${parameter}`, { signal });

  // Endpoint dari #18 belum ada. Selama masih 404, pakai data contoh.
  if (respons.status === 404) return terdekatDataContoh(lokasi, jumlah);
  if (!respons.ok) throw new Error(`Gagal memuat tempat terdekat (${respons.status})`);

  const isi: { hasil: RingkasanTempat[] } = await respons.json();
  return isi.hasil.slice(0, jumlah);
}
