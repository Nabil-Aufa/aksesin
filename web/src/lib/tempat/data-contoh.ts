import type { KodeFitur, RingkasanTempat } from "@/types/tempat";

type TempatContoh = RingkasanTempat & { fiturTersedia: KodeFitur[] };

export const tempatContoh: TempatContoh[] = [
  {
    id: "contoh-perpustakaan-ugm",
    sumberEksternalId: "osm:way/1001",
    nama: "Perpustakaan UGM",
    kategori: "Perpustakaan",
    alamat: "Bulaksumur, Sleman",
    latitude: -7.7713,
    longitude: 110.3775,
    jarakMeter: 650,
    sudahDiimpor: true,
    kesesuaian: { kategori: "sesuai", skor: 92 },
    fiturTersedia: ["akses_masuk", "lebar_pintu", "ramp", "toilet_aksesibel", "lift", "parkir_aksesibel"],
  },
  {
    id: "contoh-grhatama-pustaka",
    sumberEksternalId: "osm:way/1002",
    nama: "Grhatama Pustaka",
    kategori: "Perpustakaan",
    alamat: "Jl. Janti, Banguntapan",
    latitude: -7.7986,
    longitude: 110.4092,
    jarakMeter: 3100,
    sudahDiimpor: true,
    kesesuaian: { kategori: "sesuai", skor: 88 },
    fiturTersedia: ["akses_masuk", "lebar_pintu", "lift", "toilet_aksesibel", "parkir_aksesibel"],
  },
  {
    id: "contoh-perpustakaan-kota",
    sumberEksternalId: "osm:node/1003",
    nama: "Perpustakaan Kota Yogyakarta",
    kategori: "Perpustakaan",
    alamat: "Jl. Suroto, Kotabaru",
    latitude: -7.7854,
    longitude: 110.3742,
    jarakMeter: 1900,
    sudahDiimpor: true,
    kesesuaian: { kategori: "sebagian_sesuai", skor: 64 },
    fiturTersedia: ["lebar_pintu", "ramp"],
  },
  {
    id: "contoh-perpustakaan-uny",
    sumberEksternalId: "osm:way/1004",
    nama: "Perpustakaan UNY",
    kategori: "Perpustakaan",
    alamat: "Karangmalang, Sleman",
    latitude: -7.7745,
    longitude: 110.3871,
    jarakMeter: 2400,
    sudahDiimpor: true,
    kesesuaian: { kategori: "tidak_sesuai", skor: 31 },
    fiturTersedia: ["toilet_aksesibel"],
  },
  {
    id: "contoh-kopi-ruang-teduh",
    sumberEksternalId: "osm:node/1005",
    nama: "Kopi Ruang Teduh",
    kategori: "Kafe",
    alamat: "Jl. Kaliurang Km 5, Sleman",
    latitude: -7.7601,
    longitude: 110.3812,
    jarakMeter: 350,
    sudahDiimpor: true,
    kesesuaian: { kategori: "sebagian_sesuai", skor: 64 },
    fiturTersedia: ["akses_masuk", "ramp"],
  },
  {
    id: "contoh-taman-pintar",
    sumberEksternalId: "osm:way/1006",
    nama: "Taman Pintar",
    kategori: "Tempat wisata",
    alamat: "Jl. Panembahan Senopati, Gondomanan",
    latitude: -7.8006,
    longitude: 110.3675,
    jarakMeter: 1200,
    sudahDiimpor: true,
    kesesuaian: { kategori: "belum_cukup_data", skor: null },
    fiturTersedia: [],
  },
  {
    id: "contoh-stasiun-tugu",
    sumberEksternalId: "osm:way/1007",
    nama: "Stasiun Yogyakarta",
    kategori: "Stasiun",
    alamat: "Jl. Margo Utomo, Gedong Tengen",
    latitude: -7.7891,
    longitude: 110.3633,
    jarakMeter: 2800,
    sudahDiimpor: true,
    kesesuaian: { kategori: "kurang_sesuai", skor: 46 },
    fiturTersedia: ["lift", "toilet_aksesibel", "parkir_aksesibel"],
  },
  {
    id: null,
    sumberEksternalId: "osm:node/1008",
    nama: "Perpustakaan Kolese St. Ignatius",
    kategori: "Perpustakaan",
    alamat: "Jl. Abu Bakar Ali, Kotabaru",
    latitude: -7.7829,
    longitude: 110.3711,
    jarakMeter: 2100,
    sudahDiimpor: false,
    kesesuaian: null,
    fiturTersedia: [],
  },
];

export function cariDataContoh(kataKunci: string, kategori: KodeFitur[] = []): RingkasanTempat[] {
  const kata = kataKunci.trim().toLowerCase().split(/\s+/);
  return tempatContoh
    .filter((t) => {
      const teks = `${t.nama} ${t.kategori ?? ""} ${t.alamat ?? ""}`.toLowerCase();
      return kata.every((k) => teks.includes(k));
    })
    .filter((t) => kategori.every((k) => t.sudahDiimpor && t.fiturTersedia.includes(k)))
    .map((t) => {
      const ringkasan: RingkasanTempat & { fiturTersedia?: KodeFitur[] } = { ...t };
      delete ringkasan.fiturTersedia;
      return ringkasan;
    });
}
