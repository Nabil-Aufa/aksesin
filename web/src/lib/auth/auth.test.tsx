import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { FormulirAuth } from "@/components/auth/FormulirAuth";
import { EMAIL_TERDAFTAR, galatPerKolom, skemaDaftar, skemaMasuk, terjemahkanGalat } from "./skema";

describe("skema masuk dan daftar", () => {
  test("kata sandi minimal 8 karakter", () => {
    const hasil = skemaMasuk.safeParse({ email: "nayla@contoh.ac.id", kataSandi: "1234567" });
    expect(hasil.success || galatPerKolom(hasil.error).kataSandi).toBe("Kata sandi minimal 8 karakter");
    expect(skemaMasuk.safeParse({ email: "nayla@contoh.ac.id", kataSandi: "12345678" }).success).toBe(true);
  });

  test("email kosong dan email salah format punya pesan berbeda", () => {
    const kosong = skemaMasuk.safeParse({ email: " ", kataSandi: "12345678" });
    expect(kosong.success || galatPerKolom(kosong.error).email).toBe("Email wajib diisi");
    const salah = skemaMasuk.safeParse({ email: "nayla@", kataSandi: "12345678" });
    expect(salah.success || galatPerKolom(salah.error).email).toContain("Format email belum benar");
  });

  test("daftar mewajibkan nama tampilan", () => {
    const hasil = skemaDaftar.safeParse({ nama: "  ", email: "nayla@contoh.ac.id", kataSandi: "12345678" });
    expect(hasil.success || galatPerKolom(hasil.error).nama).toBe("Nama tampilan wajib diisi");
  });
});

describe("terjemahkanGalat", () => {
  test("email terdaftar ditampilkan di kolom email, bukan galat mentah", () => {
    expect(terjemahkanGalat({ code: "user_already_exists", message: "User already registered" })).toEqual({
      kolom: { email: EMAIL_TERDAFTAR },
    });
  });

  test("galat Supabase lain diterjemahkan ke bahasa Indonesia", () => {
    expect(terjemahkanGalat({ code: "invalid_credentials" }).pesan).toBe("Email atau kata sandi salah");
    expect(terjemahkanGalat({ code: "over_email_send_rate_limit", status: 429 }).pesan).toContain("Terlalu banyak percobaan");
    expect(terjemahkanGalat({ code: "tidak_dikenal", message: "Database error saving new user" }).pesan).toBe(
      "Terjadi gangguan. Coba lagi sebentar lagi.",
    );
  });
});

describe("FormulirAuth", () => {
  const kirim = async () => ({ ok: true as const });

  test("formulir masuk punya email dan kata sandi dengan autocomplete yang tepat", () => {
    const html = renderToStaticMarkup(<FormulirAuth mode="masuk" tautanLain="/daftar" onKirim={kirim} />);
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).not.toContain("Nama tampilan");
    expect(html).toContain('aria-pressed="false"');
  });

  test("formulir daftar punya nama tampilan, bantuan kata sandi, dan pernyataan publik", () => {
    const html = renderToStaticMarkup(<FormulirAuth mode="daftar" tautanLain="/masuk" onKirim={kirim} />);
    expect(html).toContain("Nama tampilan");
    expect(html).toContain("Minimal 8 karakter");
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain("Buat akun");
    expect(html).toContain("ditampilkan publik dengan nama tampilanmu");
  });
});
