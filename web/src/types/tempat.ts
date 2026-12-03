import type { KategoriKesesuaian } from "@/types/status";

export type KodeFitur =
  | "akses_masuk"
  | "lebar_pintu"
  | "ramp"
  | "jalur_bebas_tangga"
  | "toilet_aksesibel"
  | "lift"
  | "parkir_aksesibel";

export type RingkasanTempat = {
  id: string | null;
  sumberEksternalId: string | null;
  nama: string;
  kategori: string | null;
  alamat: string | null;
  latitude: number;
  longitude: number;
  jarakMeter: number | null;
  sudahDiimpor: boolean;
  kesesuaian: { kategori: KategoriKesesuaian; skor: number | null } | null;
};
