import type { StatusFasilitas, TingkatKepercayaan } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";
import { tempatContoh } from "@/lib/tempat/data-contoh";

export type FasilitasTempat = {
  kode: KodeFitur;
  nama: string;
  status: StatusFasilitas;
  nilaiNumerik: number | null;
  satuan: string | null;
  sumberData: "osm" | "laporan_pengguna" | "moderator" | null;
  kepercayaan: { nilai: number; tingkat: TingkatKepercayaan };
  terakhirDiverifikasi: string | null;
  jumlahLaporan: number;
  jumlahFoto: number;
};

export type DetailTempat = {
  tempat: {
    id: string;
    nama: string;
    kategori: string | null;
    alamat: string | null;
    latitude: number;
    longitude: number;
  };
  fasilitas: FasilitasTempat[];
};

export const daftarFitur: { kode: KodeFitur; nama: string; satuan: string | null }[] = [
  { kode: "akses_masuk", nama: "Akses masuk", satuan: "cm" },
  { kode: "lebar_pintu", nama: "Lebar pintu", satuan: "cm" },
  { kode: "ramp", nama: "Ramp", satuan: null },
  { kode: "jalur_bebas_tangga", nama: "Jalur bebas tangga", satuan: null },
  { kode: "toilet_aksesibel", nama: "Toilet aksesibel", satuan: null },
  { kode: "lift", nama: "Lift", satuan: null },
  { kode: "parkir_aksesibel", nama: "Parkir aksesibel", satuan: null },
];

export class TempatTidakDitemukan extends Error {}

async function adalahGalatApi(respons: Response) {
  if (!respons.headers.get("content-type")?.includes("application/json")) return false;
  const isi = await respons.json().catch(() => null);
  return Boolean(isi?.galat);
}

export async function ambilDetailTempat(id: string, signal?: AbortSignal): Promise<DetailTempat> {
  const respons = await fetch(`/api/tempat/${encodeURIComponent(id)}`, { signal });

  if (respons.status === 404) {
    if (await adalahGalatApi(respons)) throw new TempatTidakDitemukan();
    // Endpoint dari #16 belum ada. Selama itu, pakai data contoh.
    const contoh = detailContoh(id);
    if (!contoh) throw new TempatTidakDitemukan();
    return contoh;
  }
  if (!respons.ok) throw new Error(`Detail tempat gagal dimuat (${respons.status})`);
  return respons.json();
}

export async function imporTempat(sumberEksternalId: string, signal?: AbortSignal) {
  const respons = await fetch("/api/tempat/impor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sumberEksternalId }),
    signal,
  });

  if (respons.status === 404 && !(await adalahGalatApi(respons))) {
    const contoh = tempatContoh.find((t) => t.sumberEksternalId === sumberEksternalId);
    if (!contoh) throw new TempatTidakDitemukan();
    return `contoh-impor-${encodeURIComponent(sumberEksternalId)}`;
  }
  if (respons.status === 404) throw new TempatTidakDitemukan();
  if (!respons.ok) throw new Error(`Tempat gagal diimpor (${respons.status})`);
  const isi: { id: string } = await respons.json();
  return isi.id;
}

type Penyesuaian = Partial<Record<KodeFitur, Partial<FasilitasTempat>>>;

const penyesuaianContoh: Record<string, Penyesuaian> = {
  "contoh-perpustakaan-ugm": {
    ramp: { status: "terbatas", kepercayaan: { nilai: 0.58, tingkat: "sedang" } },
    parkir_aksesibel: { kepercayaan: { nilai: 0.32, tingkat: "rendah" }, jumlahLaporan: 1 },
  },
  "contoh-perpustakaan-kota": {
    ramp: { status: "terbatas", kepercayaan: { nilai: 0.58, tingkat: "sedang" } },
    lebar_pintu: { nilaiNumerik: 85 },
  },
  "contoh-perpustakaan-uny": {
    akses_masuk: {
      status: "tidak_tersedia",
      nilaiNumerik: 12,
      kepercayaan: { nilai: 0.74, tingkat: "tinggi" },
      jumlahLaporan: 2,
    },
    lift: { status: "tidak_tersedia", kepercayaan: { nilai: 0.7, tingkat: "tinggi" }, jumlahLaporan: 2 },
  },
};

const HARI = 24 * 60 * 60 * 1000;

export function detailContoh(id: string, sekarang = Date.now()): DetailTempat | null {
  const sumberImpor = id.startsWith("contoh-impor-")
    ? decodeURIComponent(id.slice("contoh-impor-".length))
    : null;
  const tempat = sumberImpor
    ? tempatContoh.find((t) => t.sumberEksternalId === sumberImpor)
    : tempatContoh.find((t) => t.id === id);
  if (!tempat) return null;

  const penyesuaian = sumberImpor ? {} : (penyesuaianContoh[id] ?? {});
  const fasilitas = daftarFitur.map(({ kode, nama, satuan }, i): FasilitasTempat => {
    const ada = !sumberImpor && tempat.fiturTersedia.includes(kode);
    const dasar: FasilitasTempat = ada
      ? {
          kode,
          nama,
          status: "tersedia",
          nilaiNumerik: kode === "akses_masuk" ? 0 : kode === "lebar_pintu" ? 90 : null,
          satuan,
          sumberData: "laporan_pengguna",
          kepercayaan: { nilai: 0.82, tingkat: "tinggi" },
          terakhirDiverifikasi: new Date(sekarang - (5 + i * 3) * HARI).toISOString(),
          jumlahLaporan: 3,
          jumlahFoto: 2,
        }
      : {
          kode,
          nama,
          status: "tidak_diketahui",
          nilaiNumerik: null,
          satuan,
          sumberData: null,
          kepercayaan: { nilai: 0, tingkat: "rendah" },
          terakhirDiverifikasi: null,
          jumlahLaporan: 0,
          jumlahFoto: 0,
        };
    const ubahan = penyesuaian[kode];
    if (!ubahan) return dasar;
    return {
      ...dasar,
      sumberData: "laporan_pengguna",
      terakhirDiverifikasi: new Date(sekarang - (12 + i) * HARI).toISOString(),
      jumlahLaporan: dasar.jumlahLaporan || 1,
      ...ubahan,
    };
  });

  return {
    tempat: {
      id: tempat.id ?? id,
      nama: tempat.nama,
      kategori: tempat.kategori,
      alamat: tempat.alamat,
      latitude: tempat.latitude,
      longitude: tempat.longitude,
    },
    fasilitas,
  };
}

export function formatUkuran(fasilitas: FasilitasTempat) {
  if (fasilitas.nilaiNumerik === null) return null;
  const angka = fasilitas.nilaiNumerik.toLocaleString("id-ID");
  return fasilitas.satuan ? `${angka} ${fasilitas.satuan}` : angka;
}

const labelUkuran: Partial<Record<KodeFitur, string>> = {
  akses_masuk: "Undakan tertinggi",
  lebar_pintu: "Lebar tersempit",
};

export function ukuranBerlabel(fasilitas: FasilitasTempat) {
  const nilai = formatUkuran(fasilitas);
  if (nilai === null) return null;
  return { label: labelUkuran[fasilitas.kode] ?? "Ukuran", nilai };
}

export function formatWaktuLalu(iso: string, sekarang = Date.now()) {
  const selisihHari = Math.round((Date.parse(iso) - sekarang) / HARI);
  const format = new Intl.RelativeTimeFormat("id", { numeric: "auto" });
  if (Math.abs(selisihHari) < 30) return format.format(selisihHari, "day");
  if (Math.abs(selisihHari) < 365) return format.format(Math.round(selisihHari / 30), "month");
  return format.format(Math.round(selisihHari / 365), "year");
}

export function daftarNama(nama: string[]) {
  if (nama.length <= 1) return nama.join("");
  if (nama.length === 2) return `${nama[0]} dan ${nama[1]}`;
  return `${nama.slice(0, -1).join(", ")}, dan ${nama.at(-1)}`;
}

const BATAS_NAMA_DISEBUT = 2;

export function pesanDataKosong(namaKosong: string[], jumlahFasilitas: number) {
  if (namaKosong.length === 0) return null;
  if (namaKosong.length === jumlahFasilitas) {
    return "Belum ada data aksesibilitas untuk tempat ini. Kalau kamu pernah ke sini, jadilah yang pertama melaporkan.";
  }
  const subjek =
    namaKosong.length <= BATAS_NAMA_DISEBUT
      ? daftarNama(namaKosong.map((n) => n.toLowerCase()))
      : `${namaKosong.length} fasilitas`;
  return `Data ${subjek} belum ada. Kalau kamu pernah ke sini, bantu lengkapi.`;
}
