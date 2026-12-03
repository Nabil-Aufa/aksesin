import { z } from "zod";
import type { Deteksi } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

export const KODE_FITUR = [
  "akses_masuk",
  "lebar_pintu",
  "ramp",
  "jalur_bebas_tangga",
  "toilet_aksesibel",
  "lift",
  "parkir_aksesibel",
] as const satisfies readonly KodeFitur[];

export const STATUS_LAPORAN = ["tersedia", "terbatas", "tidak_tersedia"] as const;
export type StatusLaporan = (typeof STATUS_LAPORAN)[number];

export const BATAS_NILAI: Partial<Record<KodeFitur, { min: number; maks: number; label: string; bantuan: string }>> = {
  akses_masuk: {
    min: 0,
    maks: 100,
    label: "Tinggi undakan tertinggi (cm)",
    bantuan: "Ukur undakan paling tinggi di jalur masuk. Isi 0 jika rata tanpa undakan.",
  },
  lebar_pintu: {
    min: 30,
    maks: 300,
    label: "Lebar pintu (cm)",
    bantuan: "Ukur bagian tersempit pintu saat terbuka penuh.",
  },
};

export function butuhUkuran(kode: KodeFitur | null | undefined) {
  return Boolean(kode && BATAS_NILAI[kode]);
}

export const MAKS_FOTO = 5;
export const MAKS_BYTE_FOTO = 5 * 1024 * 1024;
export const MAKS_CATATAN = 500;

const skemaFoto = z.object({
  path: z.string().min(1),
  namaBerkas: z.string().min(1).max(255),
  ukuranByte: z.number().int().min(1).max(MAKS_BYTE_FOTO, "Foto paling besar 5 MB"),
});

export const skemaLaporan = z
  .object({
    tempatId: z.uuid({ error: "Tempat ini belum tersimpan di Aksesin" }),
    kodeFitur: z.enum(KODE_FITUR, { error: "Pilih fasilitas yang kamu laporkan" }),
    status: z.enum(STATUS_LAPORAN, { error: "Pilih kondisi fasilitas" }),
    nilaiNumerik: z.number().nullable(),
    catatan: z
      .string()
      .trim()
      .max(MAKS_CATATAN, `Catatan paling banyak ${MAKS_CATATAN} karakter`)
      .nullable()
      .transform((c) => (c ? c : null)),
    foto: z.array(skemaFoto).max(MAKS_FOTO, `Paling banyak ${MAKS_FOTO} foto`),
  })
  .superRefine((isi, ctx) => {
    const batas = BATAS_NILAI[isi.kodeFitur];
    const nilai = isi.nilaiNumerik;
    if (!batas) {
      if (nilai !== null) {
        ctx.addIssue({ code: "custom", path: ["nilaiNumerik"], message: "Fasilitas ini tidak memakai ukuran" });
      }
      return;
    }
    const nama = batas.label.replace(" (cm)", "");
    if (nilai === null || !Number.isFinite(nilai)) {
      ctx.addIssue({ code: "custom", path: ["nilaiNumerik"], message: `${nama} wajib diisi dengan angka` });
    } else if (nilai < batas.min || nilai > batas.maks) {
      ctx.addIssue({
        code: "custom",
        path: ["nilaiNumerik"],
        message: `${nama} harus antara ${batas.min} dan ${batas.maks} cm`,
      });
    } else if (Math.round(nilai * 10) !== nilai * 10) {
      ctx.addIssue({ code: "custom", path: ["nilaiNumerik"], message: `${nama} paling banyak satu angka desimal` });
    }
  }, {
    // Tetap periksa ukuran walau kolom lain galat, supaya semua galat tampil sekaligus.
    when: ({ value }) => {
      const isi = value as { kodeFitur?: unknown; nilaiNumerik?: unknown } | null;
      return (
        (KODE_FITUR as readonly unknown[]).includes(isi?.kodeFitur) &&
        (isi?.nilaiNumerik === null || typeof isi?.nilaiNumerik === "number")
      );
    },
  });

export type IsianLaporan = z.input<typeof skemaLaporan>;
export type Laporan = z.output<typeof skemaLaporan>;
export type KolomLaporan = keyof IsianLaporan;
export type GalatLaporan = Partial<Record<KolomLaporan, string>>;

export function galatPerKolom(galat: z.ZodError): GalatLaporan {
  const hasil: GalatLaporan = {};
  for (const isu of galat.issues) {
    const kolom = isu.path[0] as KolomLaporan | undefined;
    if (kolom && !hasil[kolom]) hasil[kolom] = isu.message;
  }
  return hasil;
}

export function keAngka(teks: string) {
  return teks.trim() === "" ? Number.NaN : Number(teks.replace(",", "."));
}

export type StatusDeteksi = "menunggu" | "selesai" | "gagal";

export type HasilFoto = { id: string; statusDeteksi: StatusDeteksi; deteksi: Deteksi[] };

export type LaporanTerkirim = {
  id: string;
  statusModerasi: "aktif" | "perlu_tinjau" | "disetujui" | "ditolak";
  foto: HasilFoto[];
};
