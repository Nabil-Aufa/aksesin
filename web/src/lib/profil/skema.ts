import { z } from "zod";

export const JENIS_ALAT_BANTU = [
  "kursi_roda_manual",
  "kursi_roda_elektrik",
  "kruk_alat_bantu_jalan",
  "tanpa_alat_bantu",
] as const;

export type JenisAlatBantu = (typeof JENIS_ALAT_BANTU)[number];

export const BATAS_UNDAKAN = { min: 0, maks: 30 } as const;
export const BATAS_PINTU = { min: 50, maks: 150 } as const;

function angkaCm(label: string, batas: { min: number; maks: number }) {
  return z
    .number({ error: `${label} wajib diisi dengan angka` })
    .refine(Number.isFinite, `${label} wajib diisi dengan angka`)
    .min(batas.min, `${label} paling kecil ${batas.min} cm`)
    .max(batas.maks, `${label} paling besar ${batas.maks} cm`)
    .refine((n) => Math.round(n * 10) === n * 10, `${label} paling banyak satu angka desimal`);
}

export const skemaProfilKebutuhan = z.object({
  jenisAlatBantu: z.enum(JENIS_ALAT_BANTU, { error: "Pilih alat bantu mobilitas utama" }),
  tinggiUndakanMaksCm: angkaCm("Tinggi undakan maksimum", BATAS_UNDAKAN),
  lebarPintuMinCm: angkaCm("Lebar pintu minimum", BATAS_PINTU),
  butuhRamp: z.boolean(),
  butuhJalurBebasTangga: z.boolean(),
  butuhToiletAksesibel: z.boolean(),
  butuhLift: z.boolean(),
  butuhParkirAksesibel: z.boolean(),
});

export type ProfilKebutuhan = z.infer<typeof skemaProfilKebutuhan>;

export const profilBawaan: ProfilKebutuhan = {
  jenisAlatBantu: "kursi_roda_manual",
  tinggiUndakanMaksCm: 3,
  lebarPintuMinCm: 80,
  butuhRamp: false,
  butuhJalurBebasTangga: false,
  butuhToiletAksesibel: false,
  butuhLift: false,
  butuhParkirAksesibel: false,
};

export type GalatPerKolom = Partial<Record<keyof ProfilKebutuhan, string>>;

export function galatPerKolom(galat: z.ZodError): GalatPerKolom {
  const hasil: GalatPerKolom = {};
  for (const isu of galat.issues) {
    const kolom = isu.path[0] as keyof ProfilKebutuhan | undefined;
    if (kolom && !hasil[kolom]) hasil[kolom] = isu.message;
  }
  return hasil;
}

type BarisProfil = {
  jenis_alat_bantu: JenisAlatBantu;
  tinggi_undakan_maks_cm: number | string;
  lebar_pintu_min_cm: number | string;
  butuh_ramp: boolean;
  butuh_jalur_bebas_tangga: boolean;
  butuh_toilet_aksesibel: boolean;
  butuh_lift: boolean;
  butuh_parkir_aksesibel: boolean;
};

export function dariBaris(baris: BarisProfil): ProfilKebutuhan {
  return {
    jenisAlatBantu: baris.jenis_alat_bantu,
    tinggiUndakanMaksCm: Number(baris.tinggi_undakan_maks_cm),
    lebarPintuMinCm: Number(baris.lebar_pintu_min_cm),
    butuhRamp: baris.butuh_ramp,
    butuhJalurBebasTangga: baris.butuh_jalur_bebas_tangga,
    butuhToiletAksesibel: baris.butuh_toilet_aksesibel,
    butuhLift: baris.butuh_lift,
    butuhParkirAksesibel: baris.butuh_parkir_aksesibel,
  };
}

export function keBaris(profil: ProfilKebutuhan, userId: string) {
  return {
    user_id: userId,
    jenis_alat_bantu: profil.jenisAlatBantu,
    tinggi_undakan_maks_cm: profil.tinggiUndakanMaksCm,
    lebar_pintu_min_cm: profil.lebarPintuMinCm,
    butuh_ramp: profil.butuhRamp,
    butuh_jalur_bebas_tangga: profil.butuhJalurBebasTangga,
    butuh_toilet_aksesibel: profil.butuhToiletAksesibel,
    butuh_lift: profil.butuhLift,
    butuh_parkir_aksesibel: profil.butuhParkirAksesibel,
    terakhir_diperbarui: new Date().toISOString(),
  };
}

export function alamatKembaliAman(kembali: string | null | undefined) {
  if (!kembali) return null;
  if (!kembali.startsWith("/") || kembali.startsWith("//") || kembali.startsWith("/\\")) return null;
  return kembali;
}

export const LABEL_ALAT_BANTU: Record<JenisAlatBantu, string> = {
  kursi_roda_manual: "Kursi roda manual",
  kursi_roda_elektrik: "Kursi roda elektrik",
  kruk_alat_bantu_jalan: "Tongkat atau kruk",
  tanpa_alat_bantu: "Tanpa alat bantu",
};

export type KunciFasilitas = "butuhRamp" | "butuhJalurBebasTangga" | "butuhToiletAksesibel" | "butuhLift" | "butuhParkirAksesibel";

export const FASILITAS_WAJIB: { kunci: KunciFasilitas; label: string }[] = [
  { kunci: "butuhRamp", label: "Ramp" },
  { kunci: "butuhJalurBebasTangga", label: "Jalur bebas tangga" },
  { kunci: "butuhToiletAksesibel", label: "Toilet aksesibel" },
  { kunci: "butuhLift", label: "Lift" },
  { kunci: "butuhParkirAksesibel", label: "Parkir aksesibel" },
];

function angkaCmTeks(n: number) {
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })} cm`;
}

export function ringkasProfil(profil: ProfilKebutuhan) {
  const wajib = FASILITAS_WAJIB.filter((f) => profil[f.kunci]).map((f) => f.label);
  return {
    alatBantu: LABEL_ALAT_BANTU[profil.jenisAlatBantu],
    undakanMaks: angkaCmTeks(profil.tinggiUndakanMaksCm),
    pintuMin: angkaCmTeks(profil.lebarPintuMinCm),
    wajib: wajib.length > 0 ? wajib.join(", ") : "Tidak ada",
  };
}
