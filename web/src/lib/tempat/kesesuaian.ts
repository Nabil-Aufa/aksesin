import type { HasilKriteria, HasilPenilaian, RincianKriteria } from "@/types/penilaian";

export type KeadaanKesesuaian =
  | { jenis: "memuat" }
  | { jenis: "belum-login" }
  | { jenis: "belum-profil" }
  | { jenis: "galat" }
  | { jenis: "hasil"; hasil: HasilPenilaian };

export async function ambilKesesuaian(
  idTempat: string,
  signal?: AbortSignal,
): Promise<Exclude<KeadaanKesesuaian, { jenis: "memuat" } | { jenis: "galat" }>> {
  const respons = await fetch(`/api/tempat/${encodeURIComponent(idTempat)}/kesesuaian`, {
    signal,
  });
  if (respons.status === 401) return { jenis: "belum-login" };
  if (respons.status === 409) return { jenis: "belum-profil" };

  const json = respons.headers.get("content-type")?.includes("application/json");
  // Endpoint dari #29 belum ada. Selama itu, sesi dan profil dicek lewat endpoint profil,
  // dan pengguna yang sudah punya profil melihat contoh penilaian.
  if (respons.status === 404 && !json) {
    const profil = await fetch("/api/saya/profil-kebutuhan", { signal });
    if (profil.status === 401) return { jenis: "belum-login" };
    if (profil.status === 404) return { jenis: "belum-profil" };
    if (!profil.ok) throw new Error(`Profil kebutuhan gagal dimuat (${profil.status})`);
    return { jenis: "hasil", hasil: penilaianContoh.K3 };
  }
  if (!respons.ok) throw new Error(`Kesesuaian gagal dihitung (${respons.status})`);
  return { jenis: "hasil", hasil: await respons.json() };
}

export function kalimatTerpenuhi(hasil: HasilPenilaian) {
  const sebagian = hasil.kriteria.filter((k) => k.hasil === "sebagian").length;
  const dasar = `${hasil.jumlahTerpenuhi} dari ${hasil.jumlahKebutuhan} kebutuhan terpenuhi`;
  return sebagian > 0 ? `${dasar}, ${sebagian} sebagian` : dasar;
}

export function jumlahBelumDiketahui(hasil: HasilPenilaian) {
  return hasil.kriteria.filter((k) => k.hasil === "tidak_diketahui").length;
}

type Kriteria = [kode: RincianKriteria["kode"], hasil: HasilKriteria, kondisi: string, rendah?: boolean];

const metadata: Record<RincianKriteria["kode"], { nama: string; bobot: number; syarat: string }> = {
  akses_masuk: { nama: "Akses masuk", bobot: 3, syarat: "Undakan maksimal 3 cm" },
  lebar_pintu: { nama: "Lebar pintu", bobot: 3, syarat: "Lebar pintu minimal 80 cm" },
  ramp: { nama: "Ramp", bobot: 2, syarat: "Wajib tersedia" },
  jalur_bebas_tangga: { nama: "Jalur bebas tangga", bobot: 2, syarat: "Wajib tersedia" },
  toilet_aksesibel: { nama: "Toilet aksesibel", bobot: 2, syarat: "Wajib tersedia" },
  lift: { nama: "Lift", bobot: 1, syarat: "Wajib tersedia" },
  parkir_aksesibel: { nama: "Parkir aksesibel", bobot: 1, syarat: "Wajib tersedia" },
};

function buatPenilaian(
  skor: number | null,
  kategori: HasilPenilaian["kategori"],
  kelengkapan: number,
  kriteria: Kriteria[],
): HasilPenilaian {
  const rincian = kriteria.map(([kode, hasil, kondisiTempat, rendah = false]) => ({
    kode,
    ...metadata[kode],
    hasil,
    kondisiTempat,
    kepercayaanRendah: rendah,
  }));
  return {
    skor,
    kategori,
    kelengkapan,
    jumlahKebutuhan: rincian.length,
    jumlahTerpenuhi: rincian.filter((k) => k.hasil === "terpenuhi").length,
    kriteria: rincian,
    dihitungPada: "2026-12-02T00:00:00.000Z",
  };
}

const dasarK1: Kriteria[] = [
  ["akses_masuk", "terpenuhi", "Tanpa undakan"],
  ["lebar_pintu", "terpenuhi", "Lebar pintu 90 cm"],
  ["ramp", "terpenuhi", "Tersedia"],
  ["jalur_bebas_tangga", "terpenuhi", "Tersedia"],
  ["toilet_aksesibel", "terpenuhi", "Tersedia"],
  ["parkir_aksesibel", "terpenuhi", "Tersedia"],
];

function ganti(dasar: Kriteria[], ...ubahan: Kriteria[]) {
  return dasar.map((k) => ubahan.find((u) => u[0] === k[0]) ?? k);
}

export const penilaianContoh = {
  K2: buatPenilaian(
    39,
    "tidak_sesuai",
    1,
    ganti(dasarK1, ["toilet_aksesibel", "tidak_terpenuhi", "Tidak tersedia"]),
  ),
  K3: buatPenilaian(
    81,
    "sebagian_sesuai",
    0.85,
    ganti(
      dasarK1,
      ["toilet_aksesibel", "tidak_diketahui", "Belum diketahui"],
      ["parkir_aksesibel", "sebagian", "Terbatas"],
    ),
  ),
  K5: buatPenilaian(
    85,
    "sebagian_sesuai",
    0.85,
    ganti(dasarK1, ["toilet_aksesibel", "tidak_diketahui", "Tidak tersedia", true]),
  ),
  K6: buatPenilaian(null, "belum_cukup_data", 0.46, [
    ["akses_masuk", "terpenuhi", "Tanpa undakan"],
    ["lebar_pintu", "terpenuhi", "Lebar pintu 90 cm"],
    ["ramp", "tidak_diketahui", "Belum diketahui"],
    ["jalur_bebas_tangga", "tidak_diketahui", "Belum diketahui"],
    ["toilet_aksesibel", "tidak_diketahui", "Belum diketahui"],
    ["parkir_aksesibel", "tidak_diketahui", "Belum diketahui"],
  ]),
} satisfies Record<string, HasilPenilaian>;
