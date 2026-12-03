import type { Deteksi, StatusFasilitas } from "@/types/status";
import type { KodeFitur } from "@/types/tempat";

export type Kecocokan = "mendukung" | "bertentangan" | "netral";

// Harus sama dengan fungsi kecocokan_deteksi di basis data (docs/plans/05-algoritma-penilaian.md).
export function kecocokanDeteksi(kode: KodeFitur, status: StatusFasilitas, deteksi: Deteksi[]): Kecocokan {
  const maks = (label: string) => Math.max(0, ...deteksi.filter((d) => d.label === label).map((d) => d.keyakinan));
  const ada = status === "tersedia" || status === "terbatas";

  switch (kode) {
    case "ramp":
      if (ada) return maks("ramp") >= 0.6 ? "mendukung" : "netral";
      return maks("ramp") >= 0.7 ? "bertentangan" : "netral";
    case "toilet_aksesibel":
      if (ada) return maks("toilet_aksesibel") >= 0.6 ? "mendukung" : maks("toilet_aksesibel") < 0.5 ? "bertentangan" : "netral";
      return maks("toilet_aksesibel") >= 0.7 ? "bertentangan" : "netral";
    case "jalur_bebas_tangga":
      if (status === "tersedia") return maks("tangga") >= 0.7 ? "bertentangan" : "netral";
      return maks("tangga") >= 0.6 ? "mendukung" : "netral";
    case "akses_masuk":
    case "lebar_pintu":
      return maks("pintu") >= 0.6 ? "mendukung" : "netral";
    default:
      return "netral";
  }
}

// Daftar deteksinya sudah disebut keterangan GambarTempat, jadi ini hanya menilai kecocokan.
export function kalimatKecocokan(kode: KodeFitur, status: StatusFasilitas, deteksi: Deteksi[]) {
  const kecocokan = kecocokanDeteksi(kode, status, deteksi);
  if (kecocokan === "mendukung") return "Cocok dengan laporanmu.";
  if (kecocokan === "bertentangan") {
    return "Belum cocok dengan fasilitas yang kamu laporkan. Laporanmu tetap tersimpan dan akan ditinjau moderator.";
  }
  return "Laporanmu tetap tersimpan dan diverifikasi pengguna lain.";
}
