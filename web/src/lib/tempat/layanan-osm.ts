import {
  dariElemenOverpass,
  dariHasilNominatim,
  uraiSumberEksternalId,
  type ElemenOverpass,
  type HasilNominatim,
  type TempatOsm,
} from "@/lib/tempat/osm";
import type { RingkasanTempat } from "@/types/tempat";

const URL_NOMINATIM = "https://nominatim.openstreetmap.org/search";
const URL_OVERPASS = "https://overpass-api.de/api/interpreter";
const DETIK_CACHE_NOMINATIM = 24 * 60 * 60;
const BATAS_WAKTU_MS = 10000;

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

// Mengembalikan null jika elemen tidak ada di OpenStreetMap atau tidak punya nama.
export async function ambilTempatOverpass(sumberEksternalId: string): Promise<TempatOsm | null> {
  const sumber = uraiSumberEksternalId(sumberEksternalId);
  if (!sumber) return null;
  const kueri = `[out:json][timeout:8];${sumber.tipe}(${sumber.id});out center tags;`;
  const respons = await fetch(URL_OVERPASS, {
    method: "POST",
    headers: { "User-Agent": userAgent(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: kueri }),
    cache: "no-store",
    signal: AbortSignal.timeout(BATAS_WAKTU_MS),
  });
  if (!respons.ok) throw new LayananLuarGagal(`Overpass ${respons.status}`);
  const isi: { elements?: ElemenOverpass[] } = await respons.json();
  const elemen = isi.elements?.[0];
  return elemen ? dariElemenOverpass(elemen) : null;
}
