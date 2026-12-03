import {
  dariElemenOverpass,
  dariHasilNominatim,
  dariLookupNominatim,
  uraiSumberEksternalId,
  type ElemenOverpass,
  type HasilLookupNominatim,
  type HasilNominatim,
  type TempatOsm,
  type TipeOsm,
} from "@/lib/tempat/osm";
import type { RingkasanTempat } from "@/types/tempat";

const URL_NOMINATIM = "https://nominatim.openstreetmap.org/search";
const URL_NOMINATIM_LOOKUP = "https://nominatim.openstreetmap.org/lookup";
// Server utama sering membatasi IP penyedia cloud, jadi dicoba berurutan.
const DAFTAR_URL_OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const DETIK_CACHE_NOMINATIM = 24 * 60 * 60;
const BATAS_WAKTU_MS = 10000;
const BATAS_WAKTU_OVERPASS_MS = 4000;

export class LayananLuarGagal extends Error {}

function userAgent() {
  return process.env.NOMINATIM_USER_AGENT || "Aksesin/0.1 (proyek mahasiswa)";
}

export async function cariNominatim(kataKunci: string): Promise<RingkasanTempat[]> {
  const parameter = new URLSearchParams({
    q: kataKunci,
    format: "jsonv2",
    countrycodes: "id",
    limit: "20",
  });
  const respons = await fetch(`${URL_NOMINATIM}?${parameter}`, {
    headers: { "User-Agent": userAgent(), "Accept-Language": "id" },
    next: { revalidate: DETIK_CACHE_NOMINATIM },
    signal: AbortSignal.timeout(BATAS_WAKTU_MS),
  });
  if (!respons.ok) throw new LayananLuarGagal(`Nominatim ${respons.status}`);
  const hasil: HasilNominatim[] = await respons.json();
  return hasil.map(dariHasilNominatim).filter((t): t is RingkasanTempat => t !== null);
}

async function ambilElemenOverpass(url: string, kueri: string): Promise<ElemenOverpass | null> {
  const respons = await fetch(url, {
    method: "POST",
    headers: { "User-Agent": userAgent(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: kueri }),
    cache: "no-store",
    signal: AbortSignal.timeout(BATAS_WAKTU_OVERPASS_MS),
  });
  if (!respons.ok) throw new LayananLuarGagal(`Overpass ${respons.status}`);
  const isi: { elements?: ElemenOverpass[] } = await respons.json();
  return isi.elements?.[0] ?? null;
}

async function ambilElemenNominatim(tipe: TipeOsm, id: number): Promise<ElemenOverpass | null> {
  const parameter = new URLSearchParams({
    osm_ids: `${tipe[0].toUpperCase()}${id}`,
    format: "jsonv2",
    extratags: "1",
  });
  const respons = await fetch(`${URL_NOMINATIM_LOOKUP}?${parameter}`, {
    headers: { "User-Agent": userAgent(), "Accept-Language": "id" },
    cache: "no-store",
    signal: AbortSignal.timeout(BATAS_WAKTU_MS),
  });
  if (!respons.ok) throw new LayananLuarGagal(`Nominatim lookup ${respons.status}`);
  const hasil: HasilLookupNominatim[] = await respons.json();
  return hasil[0] ? dariLookupNominatim(hasil[0]) : null;
}

// Mengembalikan null jika elemen tidak ada di OpenStreetMap atau tidak punya nama.
export async function ambilTempatOverpass(sumberEksternalId: string): Promise<TempatOsm | null> {
  const sumber = uraiSumberEksternalId(sumberEksternalId);
  if (!sumber) return null;
  const kueri = `[out:json][timeout:4];${sumber.tipe}(${sumber.id});out center tags;`;

  const percobaan = [
    ...DAFTAR_URL_OVERPASS.map((url) => () => ambilElemenOverpass(url, kueri)),
    () => ambilElemenNominatim(sumber.tipe, sumber.id),
  ];
  let galatTerakhir: unknown = null;
  for (const coba of percobaan) {
    try {
      const elemen = await coba();
      return elemen ? dariElemenOverpass(elemen) : null;
    } catch (e) {
      galatTerakhir = e;
    }
  }
  throw galatTerakhir instanceof LayananLuarGagal ? galatTerakhir : new LayananLuarGagal(String(galatTerakhir));
}
