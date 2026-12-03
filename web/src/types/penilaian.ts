import type { KategoriKesesuaian } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

export type HasilKriteria = "terpenuhi" | "sebagian" | "tidak_terpenuhi" | "tidak_diketahui";

export type RincianKriteria = {
  kode: KodeFitur;
  nama: string;
  bobot: number;
  hasil: HasilKriteria;
  syarat: string;
  kondisiTempat: string;
  kepercayaanRendah: boolean;
};

export type HasilPenilaian = {
  skor: number | null;
  kategori: KategoriKesesuaian;
  kelengkapan: number;
  jumlahKebutuhan: number;
  jumlahTerpenuhi: number;
  kriteria: RincianKriteria[];
  dihitungPada: string;
};
