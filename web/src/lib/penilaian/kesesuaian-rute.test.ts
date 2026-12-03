import { beforeEach, describe, expect, test, vi } from "vitest";

const TEMPAT = "7b1e0000-0000-4000-8000-000000000001";
const SAYA = "aaaaaaaa-0000-4000-8000-000000000001";

const tiruan = vi.hoisted(() => ({
  pengguna: null as string | null,
  tempatAda: true,
  profil: null as Record<string, unknown> | null,
  fitur: [] as Record<string, unknown>[],
  disimpan: [] as Record<string, unknown>[],
}));

function kueri(hasil: () => { data: unknown; error: null }) {
  const rantai = {
    eq: () => rantai,
    maybeSingle: async () => hasil(),
    then: (selesai: (nilai: unknown) => unknown) => Promise.resolve(hasil()).then(selesai),
  };
  return rantai;
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getClaims: async () => ({ data: tiruan.pengguna ? { claims: { sub: tiruan.pengguna } } : null }),
    },
    from: (tabel: string) => ({
      select: () => {
        if (tabel === "places") {
          return kueri(() => ({ data: tiruan.tempatAda ? { place_id: TEMPAT } : null, error: null }));
        }
        if (tabel === "accessibility_profiles") return kueri(() => ({ data: tiruan.profil, error: null }));
        if (tabel === "feature_types") {
          return kueri(() => ({
            data: [
              { feature_type_id: 1, kode: "akses_masuk" },
              { feature_type_id: 2, kode: "lebar_pintu" },
              { feature_type_id: 3, kode: "ramp" },
            ],
            error: null,
          }));
        }
        return kueri(() => ({ data: tiruan.fitur, error: null }));
      },
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      upsert: async (baris: Record<string, unknown>) => {
        tiruan.disimpan.push(baris);
        return { error: null };
      },
    }),
  }),
}));

const rute = await import("@/app/api/tempat/[id]/kesesuaian/route");
const panggil = (id = TEMPAT) =>
  rute.GET(new Request(`http://localhost/api/tempat/${id}/kesesuaian`), {
    params: Promise.resolve({ id }),
  } as never);

const profilKursiRoda = {
  tinggi_undakan_maks_cm: "3.0",
  lebar_pintu_min_cm: "80.0",
  butuh_ramp: true,
  butuh_jalur_bebas_tangga: false,
  butuh_toilet_aksesibel: false,
  butuh_lift: false,
  butuh_parkir_aksesibel: false,
};

describe("GET /api/tempat/[id]/kesesuaian", () => {
  beforeEach(() => {
    tiruan.pengguna = SAYA;
    tiruan.tempatAda = true;
    tiruan.profil = profilKursiRoda;
    tiruan.fitur = [];
    tiruan.disimpan = [];
  });

  test("menolak pengguna yang belum masuk", async () => {
    tiruan.pengguna = null;
    const respons = await panggil();
    expect(respons.status).toBe(401);
    expect((await respons.json()).galat.kode).toBe("TIDAK_TERAUTENTIKASI");
  });

  test("mengembalikan 404 untuk id bukan uuid atau tempat yang tidak ada", async () => {
    expect((await panggil("bukan-uuid")).status).toBe(404);
    tiruan.tempatAda = false;
    expect((await panggil()).status).toBe(404);
  });

  test("mengembalikan 409 jika profil kebutuhan belum diisi", async () => {
    tiruan.profil = null;
    const respons = await panggil();
    expect(respons.status).toBe(409);
    expect((await respons.json()).galat.kode).toBe("PROFIL_BELUM_ADA");
  });

  test("menghitung skor dari fasilitas dan menyimpan hasilnya", async () => {
    tiruan.fitur = [
      { feature_type_id: 1, status: "tersedia", nilai_numerik: null, confidence_efektif: "0.90" },
      { feature_type_id: 2, status: "tersedia", nilai_numerik: "90.0", confidence_efektif: "0.80" },
      { feature_type_id: 3, status: "tersedia", nilai_numerik: null, confidence_efektif: "0.75" },
    ];
    const respons = await panggil();
    const hasil = await respons.json();

    expect(respons.status).toBe(200);
    expect(hasil.kategori).toBe("sesuai");
    expect(hasil.kriteria.map((k: { kode: string }) => k.kode)).toEqual(
      expect.arrayContaining(["akses_masuk", "lebar_pintu", "ramp"]),
    );
    expect(tiruan.disimpan).toHaveLength(1);
    expect(tiruan.disimpan[0]).toMatchObject({ user_id: SAYA, place_id: TEMPAT, kategori: "sesuai" });
  });

  test("tempat tanpa data fasilitas belum cukup data", async () => {
    const hasil = await (await panggil()).json();
    expect(hasil.kategori).toBe("belum_cukup_data");
    expect(hasil.skor).toBeNull();
  });
});
