import { z } from "zod";
import type { FotoBukti, LaporanBukti } from "@/lib/bukti/tipe";
import type { StatusModerasi } from "@/lib/riwayat/ambil";
import type { StatusFasilitas } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

export const PER_HALAMAN_MODERASI = 20;

export type AlasanTinjau = "deteksi_bertentangan" | "ditandai_pengguna";
export type StatusTanda = "terbuka" | "ditindaklanjuti" | "diabaikan";

export type TandaLaporan = {
  id: string;
  pelapor: { nama: string };
  alasan: string;
  status: StatusTanda;
  dibuatPada: string;
};

export type ItemModerasi = LaporanBukti & {
  tempat: { id: string; nama: string };
  fitur: { kode: KodeFitur; nama: string };
  alasanTinjau: AlasanTinjau[];
  tanda: TandaLaporan[];
  fasilitasSaatIni: { status: StatusFasilitas; nilaiNumerik: number | null; terakhirDiverifikasi: string } | null;
};

export type AntreanModerasi = {
  laporan: ItemModerasi[];
  jumlah: number;
  halaman: number;
  totalHalaman: number;
};

export const STATUS_ANTREAN = ["perlu_tinjau", "aktif", "disetujui", "ditolak"] as const satisfies readonly StatusModerasi[];

export const skemaKeputusan = z.object({
  keputusan: z.enum(["disetujui", "ditolak"], { error: "Pilih setujui atau tolak" }),
});

export const skemaStatusTanda = z.object({
  status: z.enum(["diabaikan", "ditindaklanjuti"], { error: "Status tanda tidak dikenali" }),
});

export const skemaUbahTempat = z
  .object({
    nama: z.string().trim().min(1, "Nama tempat tidak boleh kosong").max(200).optional(),
    kategori: z.string().trim().max(100).optional(),
    alamat: z.string().trim().max(300).optional(),
  })
  .refine((isi) => Object.values(isi).some((v) => v !== undefined), { error: "Ubah minimal satu kolom" });

export const ALASAN_TANDA = [
  "Fasilitas sudah berubah atau dibongkar",
  "Foto tidak sesuai dengan fasilitas",
  "Informasi salah atau menyesatkan",
  "Konten tidak pantas",
] as const;

export const skemaTanda = z.object({
  alasan: z
    .string()
    .trim()
    .min(5, "Alasan minimal 5 karakter")
    .max(500, "Alasan paling banyak 500 karakter"),
});

export function susunAlasanTanda(pilihan: string, keterangan: string) {
  const tambahan = keterangan.trim();
  return tambahan ? `${pilihan}. ${tambahan}` : pilihan;
}

const labelPendukung: Partial<Record<KodeFitur, string[]>> = {
  akses_masuk: ["pintu"],
  lebar_pintu: ["pintu"],
  ramp: ["ramp"],
  toilet_aksesibel: ["toilet_aksesibel"],
};

export type KecocokanDeteksi = "cocok" | "bertentangan" | "tanpa_foto" | "belum_dideteksi" | "tidak_dinilai";

// Hanya laporan "tersedia" atau "terbatas" yang bisa dibantah foto. Tangga di foto membantah jalur bebas tangga.
export function kecocokanDeteksi(kode: KodeFitur, status: LaporanBukti["status"], foto: FotoBukti[]): KecocokanDeteksi {
  if (foto.length === 0) return "tanpa_foto";
  const selesai = foto.filter((f) => f.statusDeteksi === "selesai");
  if (selesai.length === 0) return "belum_dideteksi";
  const label = selesai.flatMap((f) => f.deteksi.map((d) => d.label));
  if (status === "tidak_tersedia") return "tidak_dinilai";
  if (kode === "jalur_bebas_tangga") return label.includes("tangga") ? "bertentangan" : "cocok";
  const pendukung = labelPendukung[kode];
  if (!pendukung) return "tidak_dinilai";
  return label.some((l) => pendukung.includes(l)) ? "cocok" : "bertentangan";
}

export function alasanTinjau(kecocokan: KecocokanDeteksi, tanda: TandaLaporan[]): AlasanTinjau[] {
  const alasan: AlasanTinjau[] = [];
  if (tanda.some((t) => t.status === "terbuka")) alasan.push("ditandai_pengguna");
  if (kecocokan === "bertentangan") alasan.push("deteksi_bertentangan");
  return alasan;
}
