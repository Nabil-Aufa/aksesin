import type { SupabaseClient } from "@supabase/supabase-js";
import { tingkatKepercayaan } from "@/lib/bukti/tipe";
import { daftarFitur, type DetailTempat, type FasilitasTempat } from "@/lib/tempat/detail";
import type { TempatOsm } from "@/lib/tempat/osm";
import { jarakMeter, type Koordinat } from "@/lib/tempat/terdekat";
import type { KodeFitur, RingkasanTempat } from "@/types/tempat";

export class GagalMemuatTempat extends Error {}

type BarisTempat = {
  place_id: string;
  sumber_eksternal_id: string | null;
  nama: string;
  kategori: string | null;
  alamat: string | null;
  latitude: number;
  longitude: number;
};

const KOLOM_TEMPAT = "place_id, sumber_eksternal_id, nama, kategori, alamat, latitude, longitude";
const STATUS_ADA = ["tersedia", "terbatas"];

function polaIlike(kataKunci: string) {
  return `%${kataKunci.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export function keRingkasan(baris: BarisTempat, lokasi: Koordinat | null): RingkasanTempat {
  return {
    id: baris.place_id,
    sumberEksternalId: baris.sumber_eksternal_id,
    nama: baris.nama,
    kategori: baris.kategori,
    alamat: baris.alamat,
    latitude: baris.latitude,
    longitude: baris.longitude,
    jarakMeter: lokasi ? Math.round(jarakMeter(lokasi, { lat: baris.latitude, lon: baris.longitude })) : null,
    sudahDiimpor: true,
    kesesuaian: null,
  };
}

export async function idTempatDenganFitur(supabase: SupabaseClient, idTempat: string[], kategori: KodeFitur[]) {
  const { data, error } = await supabase
    .from("place_features")
    .select("place_id, status, feature_types!inner(kode)")
    .in("place_id", idTempat)
    .in("feature_types.kode", kategori)
    .in("status", STATUS_ADA);
  if (error) throw new GagalMemuatTempat(error.message);
  const jumlah = new Map<string, number>();
  for (const baris of data ?? []) jumlah.set(baris.place_id, (jumlah.get(baris.place_id) ?? 0) + 1);
  return new Set([...jumlah].filter(([, n]) => n >= kategori.length).map(([id]) => id));
}

export async function cariTempatLokal(
  supabase: SupabaseClient,
  kataKunci: string,
  lokasi: Koordinat | null,
  kategori: KodeFitur[],
  batas: number,
): Promise<RingkasanTempat[]> {
  const { data, error } = await supabase
    .from("places")
    .select(KOLOM_TEMPAT)
    .ilike("nama", polaIlike(kataKunci))
    .order("nama")
    .limit(batas);
  if (error) throw new GagalMemuatTempat(error.message);
  let baris = (data ?? []) as BarisTempat[];
  if (kategori.length > 0 && baris.length > 0) {
    const lolos = await idTempatDenganFitur(supabase, baris.map((b) => b.place_id), kategori);
    baris = baris.filter((b) => lolos.has(b.place_id));
  }
  return baris.map((b) => keRingkasan(b, lokasi));
}

type BarisTerdekat = BarisTempat & { jarak_meter: number };

// Memanggil fungsi basis data tempat_terdekat, yang memakai indeks places_lokasi_idx.
export async function cariTempatTerdekat(
  supabase: SupabaseClient,
  lokasi: Koordinat,
  radiusMeter: number,
  kategori: KodeFitur[],
  batas: number,
): Promise<RingkasanTempat[]> {
  const { data, error } = await supabase.rpc("tempat_terdekat", {
    lat: lokasi.lat,
    lon: lokasi.lon,
    radius_meter: radiusMeter,
    batas: kategori.length > 0 ? batas * 5 : batas,
  });
  if (error) throw new GagalMemuatTempat(error.message);
  let baris = (data ?? []) as BarisTerdekat[];
  if (kategori.length > 0 && baris.length > 0) {
    const lolos = await idTempatDenganFitur(supabase, baris.map((b) => b.place_id), kategori);
    baris = baris.filter((b) => lolos.has(b.place_id));
  }
  return baris.slice(0, batas).map((b) => ({ ...keRingkasan(b, null), jarakMeter: Math.round(b.jarak_meter) }));
}

type BarisFitur = {
  feature_type_id: number;
  status: FasilitasTempat["status"];
  nilai_numerik: number | string | null;
  sumber_data: FasilitasTempat["sumberData"];
  confidence_efektif: number | string;
  terakhir_diverifikasi: string;
};

// Mengembalikan null jika tempat tidak ada.
export async function ambilDetailTempatServer(supabase: SupabaseClient, idTempat: string): Promise<DetailTempat | null> {
  const [tempat, jenis, fitur, laporan] = await Promise.all([
    supabase.from("places").select(KOLOM_TEMPAT).eq("place_id", idTempat).maybeSingle(),
    supabase.from("feature_types").select("feature_type_id, kode"),
    supabase
      .from("v_place_features")
      .select("feature_type_id, status, nilai_numerik, sumber_data, confidence_efektif, terakhir_diverifikasi")
      .eq("place_id", idTempat),
    supabase
      .from("reports")
      .select("feature_type_id, photos(photo_id)")
      .eq("place_id", idTempat)
      .neq("status_moderasi", "ditolak"),
  ]);
  const galat = tempat.error ?? jenis.error ?? fitur.error ?? laporan.error;
  if (galat) throw new GagalMemuatTempat(galat.message);
  if (!tempat.data) return null;

  const idJenis = new Map((jenis.data ?? []).map((j) => [j.kode as KodeFitur, j.feature_type_id as number]));
  const barisFitur = (fitur.data ?? []) as BarisFitur[];
  const barisLaporan = (laporan.data ?? []) as { feature_type_id: number; photos: { photo_id: string }[] | null }[];

  const fasilitas = daftarFitur.map(({ kode, nama, satuan }): FasilitasTempat => {
    const id = idJenis.get(kode);
    const baris = barisFitur.find((b) => b.feature_type_id === id) ?? null;
    const laporanFitur = barisLaporan.filter((l) => l.feature_type_id === id);
    const nilai = baris ? Number(baris.confidence_efektif) : 0;
    return {
      kode,
      nama,
      status: baris?.status ?? "tidak_diketahui",
      nilaiNumerik: baris?.nilai_numerik == null ? null : Number(baris.nilai_numerik),
      satuan,
      sumberData: baris?.sumber_data ?? null,
      kepercayaan: { nilai, tingkat: tingkatKepercayaan(nilai) },
      terakhirDiverifikasi: baris?.terakhir_diverifikasi ?? null,
      jumlahLaporan: laporanFitur.length,
      jumlahFoto: laporanFitur.reduce((n, l) => n + (l.photos?.length ?? 0), 0),
    };
  });

  const t = tempat.data as BarisTempat;
  return {
    tempat: {
      id: t.place_id,
      nama: t.nama,
      kategori: t.kategori,
      alamat: t.alamat,
      latitude: t.latitude,
      longitude: t.longitude,
    },
    fasilitas,
  };
}

export async function cariIdTempatImpor(admin: SupabaseClient, sumberEksternalId: string) {
  const { data, error } = await admin
    .from("places")
    .select("place_id")
    .eq("sumber_eksternal_id", sumberEksternalId)
    .maybeSingle();
  if (error) throw new GagalMemuatTempat(error.message);
  return (data?.place_id as string | undefined) ?? null;
}

// Mengembalikan id tempat beserta penanda apakah baris baru dibuat.
export async function simpanTempatOsm(admin: SupabaseClient, tempat: TempatOsm) {
  const { data: jenis, error: galatJenis } = await admin.from("feature_types").select("feature_type_id, kode");
  if (galatJenis) throw new GagalMemuatTempat(galatJenis.message);

  const { data: baru, error: galatTempat } = await admin
    .from("places")
    .upsert(
      {
        sumber_eksternal_id: tempat.sumberEksternalId,
        nama: tempat.nama,
        kategori: tempat.kategori,
        alamat: tempat.alamat,
        latitude: tempat.latitude,
        longitude: tempat.longitude,
      },
      { onConflict: "sumber_eksternal_id", ignoreDuplicates: true },
    )
    .select("place_id");
  if (galatTempat) throw new GagalMemuatTempat(galatTempat.message);

  const idBaru = baru?.[0]?.place_id as string | undefined;
  if (!idBaru) {
    const idLama = await cariIdTempatImpor(admin, tempat.sumberEksternalId);
    if (!idLama) throw new GagalMemuatTempat("Tempat gagal disimpan");
    return { id: idLama, baru: false };
  }

  const idJenis = new Map((jenis ?? []).map((j) => [j.kode as KodeFitur, j.feature_type_id as number]));
  const { error: galatFitur } = await admin.from("place_features").insert(
    tempat.fitur.map((f) => ({
      place_id: idBaru,
      feature_type_id: idJenis.get(f.kode),
      status: f.status,
      nilai_numerik: f.nilaiNumerik,
      sumber_data: "osm",
      nilai_confidence: f.nilaiConfidence,
    })),
  );
  if (galatFitur) {
    await admin.from("places").delete().eq("place_id", idBaru);
    throw new GagalMemuatTempat(galatFitur.message);
  }
  return { id: idBaru, baru: true };
}
