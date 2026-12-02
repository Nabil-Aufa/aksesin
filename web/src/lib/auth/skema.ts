import { z } from "zod";

export const MIN_KATA_SANDI = 8;

const email = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .pipe(z.email({ error: "Format email belum benar, contoh nama@contoh.com" }));

const kataSandi = z.string().min(MIN_KATA_SANDI, `Kata sandi minimal ${MIN_KATA_SANDI} karakter`);

export const skemaMasuk = z.object({ email, kataSandi });

export const skemaDaftar = z.object({
  nama: z.string().trim().min(1, "Nama tampilan wajib diisi").max(50, "Nama tampilan paling banyak 50 karakter"),
  email,
  kataSandi,
});

export type KolomAuth = "nama" | "email" | "kataSandi";
export type GalatAuth = Partial<Record<KolomAuth, string>>;

export function galatPerKolom(galat: z.ZodError): GalatAuth {
  const hasil: GalatAuth = {};
  for (const isu of galat.issues) {
    const kolom = isu.path[0] as KolomAuth | undefined;
    if (kolom && !hasil[kolom]) hasil[kolom] = isu.message;
  }
  return hasil;
}

export const EMAIL_TERDAFTAR = "Email ini sudah terdaftar";

type GalatSupabase = { code?: string; message?: string; status?: number } | null;

// Menerjemahkan galat Supabase Auth supaya pesan mentah berbahasa Inggris tidak tampil ke pengguna.
export function terjemahkanGalat(galat: GalatSupabase): { kolom?: GalatAuth; pesan?: string } {
  const kode = galat?.code ?? "";
  if (kode === "user_already_exists" || kode === "email_exists") return { kolom: { email: EMAIL_TERDAFTAR } };
  if (kode === "invalid_credentials") return { pesan: "Email atau kata sandi salah" };
  if (kode === "email_not_confirmed") return { pesan: "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk emailmu." };
  if (kode === "weak_password") return { kolom: { kataSandi: "Kata sandi terlalu lemah. Pakai kombinasi huruf dan angka." } };
  if (kode === "email_address_invalid") return { kolom: { email: "Email ini tidak bisa dipakai. Coba email lain." } };
  if (kode.startsWith("over_") || galat?.status === 429) {
    return { pesan: "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi." };
  }
  return { pesan: "Terjadi gangguan. Coba lagi sebentar lagi." };
}
