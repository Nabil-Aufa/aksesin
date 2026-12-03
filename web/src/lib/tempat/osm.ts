import type { StatusFasilitas } from "@/types/status";
import type { KodeFitur, RingkasanTempat } from "@/types/tempat";

export const CONFIDENCE_OSM = 0.4;

export type TipeOsm = "node" | "way" | "relation";

export type FiturOsm = {
  kode: KodeFitur;
  status: StatusFasilitas;
  nilaiNumerik: number | null;
  nilaiConfidence: number;
};

export type ElemenOverpass = {
  type: TipeOsm;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export type HasilNominatim = {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  type?: string;
};

export type HasilLookupNominatim = HasilNominatim & {
  category?: string;
  extratags?: Record<string, string> | null;
};

export type TempatOsm = {
  sumberEksternalId: string;
  nama: string;
  kategori: string | null;
  alamat: string | null;
  latitude: number;
  longitude: number;
  fitur: FiturOsm[];
};

const POLA_SUMBER = /^osm:(node|way|relation)\/(\d+)$/;

export function uraiSumberEksternalId(sumber: string): { tipe: TipeOsm; id: number } | null {
  const cocok = POLA_SUMBER.exec(sumber);
  if (!cocok) return null;
  return { tipe: cocok[1] as TipeOsm, id: Number(cocok[2]) };
}

const URUTAN_FITUR: KodeFitur[] = [
  "akses_masuk",
  "lebar_pintu",
  "ramp",
  "jalur_bebas_tangga",
  "toilet_aksesibel",
  "lift",
  "parkir_aksesibel",
];

function angka(nilai: string | undefined) {
  if (nilai === undefined) return null;
  const hasil = Number.parseFloat(nilai.replace(",", "."));
  return Number.isFinite(hasil) ? hasil : null;
}

function lebarPintuCm(nilai: string | undefined) {
  const hasil = angka(nilai);
  if (hasil === null || hasil <= 0) return null;
  if (/cm\s*$/i.test(nilai!)) return Math.round(hasil * 10) / 10;
  return Math.round(hasil * 1000) / 10;
}

function yaTidak(nilai: string | undefined): StatusFasilitas {
  if (nilai === "yes") return "tersedia";
  if (nilai === "no") return "tidak_tersedia";
  return "tidak_diketahui";
}

export function petakanTagOsm(tags: Record<string, string> = {}): FiturOsm[] {
  const hasil: Partial<Record<KodeFitur, Omit<FiturOsm, "kode" | "nilaiConfidence">>> = {};

  const kursiRoda = tags.wheelchair;
  if (kursiRoda === "yes") hasil.akses_masuk = { status: "tersedia", nilaiNumerik: 0 };
  else if (kursiRoda === "limited") hasil.akses_masuk = { status: "terbatas", nilaiNumerik: null };
  else if (kursiRoda === "no") hasil.akses_masuk = { status: "tidak_tersedia", nilaiNumerik: null };

  const jumlahAnakTangga = angka(tags.step_count);
  if (jumlahAnakTangga !== null && jumlahAnakTangga > 0) {
    hasil.jalur_bebas_tangga = { status: "tidak_tersedia", nilaiNumerik: null };
  }

  hasil.ramp = { status: yaTidak(tags["ramp:wheelchair"]), nilaiNumerik: null };
  hasil.toilet_aksesibel = { status: yaTidak(tags["toilets:wheelchair"]), nilaiNumerik: null };

  const lebar = lebarPintuCm(tags["door:width"]);
  if (lebar !== null) hasil.lebar_pintu = { status: "tersedia", nilaiNumerik: lebar };

  const parkir = tags["capacity:disabled"];
  const jumlahParkir = angka(parkir);
  if (parkir === "no" || jumlahParkir === 0) {
    hasil.parkir_aksesibel = { status: "tidak_tersedia", nilaiNumerik: null };
  } else if (parkir === "yes" || (jumlahParkir !== null && jumlahParkir > 0)) {
    hasil.parkir_aksesibel = { status: "tersedia", nilaiNumerik: null };
  }

  return URUTAN_FITUR.map((kode) => {
    const fitur = hasil[kode] ?? { status: "tidak_diketahui" as const, nilaiNumerik: null };
    return {
      kode,
      ...fitur,
      nilaiConfidence: fitur.status === "tidak_diketahui" ? 0 : CONFIDENCE_OSM,
    };
  });
}

const TAG_KATEGORI = ["amenity", "shop", "tourism", "leisure", "office", "healthcare", "building"];

function kategoriDariTag(tags: Record<string, string>) {
  for (const kunci of TAG_KATEGORI) {
    const nilai = tags[kunci];
    if (nilai && nilai !== "yes") return nilai;
  }
  return null;
}

function alamatDariTag(tags: Record<string, string>) {
  if (tags["addr:full"]) return tags["addr:full"];
  const jalan = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  const bagian = [jalan, tags["addr:suburb"], tags["addr:city"]].filter(Boolean);
  return bagian.length > 0 ? bagian.join(", ") : null;
}

export function dariElemenOverpass(elemen: ElemenOverpass): TempatOsm | null {
  const tags = elemen.tags ?? {};
  const latitude = elemen.lat ?? elemen.center?.lat;
  const longitude = elemen.lon ?? elemen.center?.lon;
  if (!tags.name || latitude === undefined || longitude === undefined) return null;
  return {
    sumberEksternalId: `osm:${elemen.type}/${elemen.id}`,
    nama: tags.name,
    kategori: kategoriDariTag(tags),
    alamat: alamatDariTag(tags),
    latitude,
    longitude,
    fitur: petakanTagOsm(tags),
  };
}

export function dariHasilNominatim(hasil: HasilNominatim): RingkasanTempat | null {
  if (!["node", "way", "relation"].includes(hasil.osm_type)) return null;
  const latitude = Number(hasil.lat);
  const longitude = Number(hasil.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const [bagianPertama, ...sisa] = hasil.display_name.split(",").map((b) => b.trim());
  const nama = hasil.name?.trim() || bagianPertama;
  const alamat = (hasil.name ? hasil.display_name.split(",").map((b) => b.trim()).filter((b) => b !== nama) : sisa)
    .slice(0, 3)
    .join(", ");

  return {
    id: null,
    sumberEksternalId: `osm:${hasil.osm_type}/${hasil.osm_id}`,
    nama,
    kategori: hasil.type && hasil.type !== "yes" ? hasil.type : null,
    alamat: alamat || null,
    latitude,
    longitude,
    jarakMeter: null,
    sudahDiimpor: false,
    kesesuaian: null,
  };
}

// Mengubah hasil lookup Nominatim ke bentuk elemen Overpass, dipakai jika Overpass tidak bisa dihubungi.
export function dariLookupNominatim(hasil: HasilLookupNominatim): ElemenOverpass | null {
  if (!["node", "way", "relation"].includes(hasil.osm_type)) return null;
  const tags: Record<string, string> = { ...(hasil.extratags ?? {}) };
  if (hasil.name) tags.name = hasil.name;
  if (hasil.category && hasil.type && !tags[hasil.category]) tags[hasil.category] = hasil.type;
  const alamat = hasil.display_name
    .split(",")
    .map((b) => b.trim())
    .filter((b) => b && b !== hasil.name)
    .slice(0, 3)
    .join(", ");
  if (alamat && !tags["addr:full"]) tags["addr:full"] = alamat;
  return {
    type: hasil.osm_type as TipeOsm,
    id: hasil.osm_id,
    lat: Number(hasil.lat),
    lon: Number(hasil.lon),
    tags,
  };
}
