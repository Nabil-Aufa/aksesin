import { describe, expect, test } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { KategoriKesesuaian } from "@/types/status";
import type { RingkasanTempat } from "@/types/tempat";
import { tambahKesesuaian, urutkanMenurutSkor } from "./daftar";

function tempat(nama: string, kesesuaian: { kategori: KategoriKesesuaian; skor: number | null } | null, id: string | null = nama): RingkasanTempat {
  return {
    id,
    sumberEksternalId: null,
    nama,
    kategori: null,
    alamat: null,
    latitude: 0,
    longitude: 0,
    jarakMeter: null,
    sudahDiimpor: id !== null,
    kesesuaian,
  };
}

describe("urutkanMenurutSkor", () => {
  test("tidak sesuai dan belum cukup data selalu di bawah, tempat tanpa kesesuaian paling bawah", () => {
    const hasil = urutkanMenurutSkor([
      tempat("Belum diimpor", null, null),
      tempat("Tidak sesuai", { kategori: "tidak_sesuai", skor: 95 }),
      tempat("Belum cukup data", { kategori: "belum_cukup_data", skor: null }),
      tempat("Kurang", { kategori: "kurang_sesuai", skor: 55 }),
      tempat("Sesuai 82", { kategori: "sesuai", skor: 82 }),
      tempat("Sebagian", { kategori: "sebagian_sesuai", skor: 70 }),
      tempat("Sesuai 90", { kategori: "sesuai", skor: 90 }),
    ]);
    expect(hasil.map((t) => t.nama)).toEqual([
      "Sesuai 90",
      "Sesuai 82",
      "Sebagian",
      "Kurang",
      "Tidak sesuai",
      "Belum cukup data",
      "Belum diimpor",
    ]);
  });

  test("tanpa kesesuaian sama sekali, urutan asal dipertahankan", () => {
    const awal = [tempat("A", null), tempat("B", null), tempat("C", null)];
    expect(urutkanMenurutSkor(awal).map((t) => t.nama)).toEqual(["A", "B", "C"]);
  });
});

function supabaseTiruan(profil: Record<string, unknown> | null) {
  const hasil = (data: unknown) => ({ data, error: null });
  return {
    from: (tabel: string) => ({
      select: () => {
        if (tabel === "accessibility_profiles") return { eq: () => ({ maybeSingle: async () => hasil(profil) }) };
        if (tabel === "feature_types") return Promise.resolve(hasil([{ feature_type_id: 1, kode: "akses_masuk" }, { feature_type_id: 2, kode: "lebar_pintu" }]));
        return {
          in: async () =>
            hasil([
              { place_id: "baik", feature_type_id: 1, status: "tersedia", nilai_numerik: 0, confidence_efektif: 0.9 },
              { place_id: "baik", feature_type_id: 2, status: "tersedia", nilai_numerik: 95, confidence_efektif: 0.9 },
              { place_id: "buruk", feature_type_id: 1, status: "tidak_tersedia", nilai_numerik: 20, confidence_efektif: 0.9 },
              { place_id: "buruk", feature_type_id: 2, status: "tersedia", nilai_numerik: 60, confidence_efektif: 0.9 },
            ]),
        };
      },
    }),
  } as unknown as SupabaseClient;
}

const profilKursiRoda = {
  tinggi_undakan_maks_cm: 3,
  lebar_pintu_min_cm: 80,
  butuh_ramp: false,
  butuh_jalur_bebas_tangga: false,
  butuh_toilet_aksesibel: false,
  butuh_lift: false,
  butuh_parkir_aksesibel: false,
};

describe("tambahKesesuaian", () => {
  const daftar = [tempat("buruk", null), tempat("baik", null), tempat("Dari Nominatim", null, null)];

  test("pengguna dengan profil mendapat kesesuaian untuk tempat yang sudah diimpor", async () => {
    const hasil = await tambahKesesuaian(supabaseTiruan(profilKursiRoda), "u1", daftar);
    const peta = Object.fromEntries(hasil.map((t) => [t.nama, t.kesesuaian]));
    expect(peta.baik?.kategori).toBe("sesuai");
    expect(peta.buruk?.kategori).toBe("tidak_sesuai");
    expect(peta["Dari Nominatim"]).toBeNull();
    expect(urutkanMenurutSkor(hasil).map((t) => t.nama)).toEqual(["baik", "buruk", "Dari Nominatim"]);
  });

  test("tanpa sesi atau tanpa profil, kesesuaian tetap null", async () => {
    expect((await tambahKesesuaian(supabaseTiruan(profilKursiRoda), null, daftar)).every((t) => t.kesesuaian === null)).toBe(true);
    expect((await tambahKesesuaian(supabaseTiruan(null), "u1", daftar)).every((t) => t.kesesuaian === null)).toBe(true);
  });
});
