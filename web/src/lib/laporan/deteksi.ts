import type { Deteksi } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

const labelCocok: Partial<Record<KodeFitur, string[]>> = {
  akses_masuk: ["pintu"],
  lebar_pintu: ["pintu"],
  ramp: ["ramp"],
  toilet_aksesibel: ["toilet_aksesibel"],
};

// Daftar deteksinya sudah disebut keterangan GambarTempat, jadi ini hanya menilai kecocokan.
export function kalimatKecocokan(kode: KodeFitur, deteksi: Deteksi[]) {
  const label = labelCocok[kode];
  if (!label) return "Laporanmu tetap tersimpan dan diverifikasi pengguna lain.";
  if (deteksi.some((d) => label.includes(d.label))) return "Cocok dengan laporanmu.";
  return "Belum cocok dengan fasilitas yang kamu laporkan. Laporanmu tetap tersimpan dan diverifikasi pengguna lain.";
}
