import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { FormulirProfil } from "@/components/profil/FormulirProfil";
import {
  alamatKembaliAman,
  dariBaris,
  galatPerKolom,
  keBaris,
  profilBawaan,
  ringkasProfil,
  skemaProfilKebutuhan,
} from "./skema";
import { simpanProfil } from "./simpan";

const supabaseTiruan = vi.hoisted(() => ({
  pengguna: null as { id: string } | null,
  baris: null as Record<string, unknown> | null,
  galatUpsert: null as unknown,
  galatHapus: null as unknown,
  upsert: vi.fn(),
  hapusUntuk: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: supabaseTiruan.pengguna } }) },
    from: (tabel: string) => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: supabaseTiruan.baris, error: null }) }),
      }),
      upsert: async (baris: unknown, opsi: unknown) => {
        supabaseTiruan.upsert(tabel, baris, opsi);
        return { error: supabaseTiruan.galatUpsert };
      },
      delete: () => ({
        eq: async (kolom: string, nilai: string) => {
          supabaseTiruan.hapusUntuk(tabel, kolom, nilai);
          return { error: supabaseTiruan.galatHapus };
        },
      }),
    }),
  }),
}));

const { GET, PUT } = await import("@/app/api/saya/profil-kebutuhan/route");

const profilSah = {
  jenisAlatBantu: "kursi_roda_manual",
  tinggiUndakanMaksCm: 3,
  lebarPintuMinCm: 80,
  butuhRamp: true,
  butuhJalurBebasTangga: true,
  butuhToiletAksesibel: true,
  butuhLift: false,
  butuhParkirAksesibel: true,
};

function permintaanPut(isi: unknown) {
  return new Request("http://lokal/api/saya/profil-kebutuhan", {
    method: "PUT",
    body: JSON.stringify(isi),
  });
}

beforeEach(() => {
  supabaseTiruan.pengguna = { id: "pengguna-1" };
  supabaseTiruan.baris = null;
  supabaseTiruan.galatUpsert = null;
  supabaseTiruan.galatHapus = null;
  supabaseTiruan.upsert.mockReset();
  supabaseTiruan.hapusUntuk.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("skemaProfilKebutuhan", () => {
  test("menerima profil sesuai contoh kontrak", () => {
    expect(skemaProfilKebutuhan.safeParse(profilSah).success).toBe(true);
  });

  test.each([
    ["tinggiUndakanMaksCm", -1, "paling kecil 0 cm"],
    ["tinggiUndakanMaksCm", 31, "paling besar 30 cm"],
    ["lebarPintuMinCm", 49, "paling kecil 50 cm"],
    ["lebarPintuMinCm", 151, "paling besar 150 cm"],
    ["lebarPintuMinCm", 80.25, "satu angka desimal"],
    ["tinggiUndakanMaksCm", Number.NaN, "wajib diisi dengan angka"],
  ])("menolak %s = %s", (kolom, nilai, pesan) => {
    const hasil = skemaProfilKebutuhan.safeParse({ ...profilSah, [kolom]: nilai });
    expect(hasil.success).toBe(false);
    expect(galatPerKolom(hasil.error!)[kolom as "lebarPintuMinCm"]).toContain(pesan);
  });

  test("batas 0, 30, 50, 150, dan satu desimal diterima", () => {
    for (const ubahan of [
      { tinggiUndakanMaksCm: 0 },
      { tinggiUndakanMaksCm: 30 },
      { lebarPintuMinCm: 50 },
      { lebarPintuMinCm: 150 },
      { lebarPintuMinCm: 82.5 },
    ]) {
      expect(skemaProfilKebutuhan.safeParse({ ...profilSah, ...ubahan }).success).toBe(true);
    }
  });

  test("hanya menerima jenis alat bantu yang ada di enum basis data", () => {
    expect(skemaProfilKebutuhan.safeParse({ ...profilSah, jenisAlatBantu: "kereta_bayi" }).success).toBe(false);
    expect(skemaProfilKebutuhan.safeParse({ ...profilSah, jenisAlatBantu: "tanpa_alat_bantu" }).success).toBe(true);
  });
});

describe("pemetaan dan alamat kembali", () => {
  test("baris basis data dan profil saling bolak-balik tanpa kehilangan nilai", () => {
    const baris = keBaris(profilSah as typeof profilBawaan, "pengguna-1");
    expect(baris.user_id).toBe("pengguna-1");
    expect(dariBaris({ ...baris, tinggi_undakan_maks_cm: "3.0", lebar_pintu_min_cm: "80.0" })).toEqual(profilSah);
  });

  test.each([
    ["/tempat/abc", "/tempat/abc"],
    ["//situs-lain.com", null],
    ["/\\situs-lain.com", null],
    ["https://situs-lain.com", null],
    ["", null],
    [null, null],
  ])("alamat kembali %s menjadi %s", (masukan, hasil) => {
    expect(alamatKembaliAman(masukan)).toBe(hasil);
  });
});

describe("GET /api/saya/profil-kebutuhan", () => {
  test("tanpa sesi mengembalikan 401 TIDAK_TERAUTENTIKASI", async () => {
    supabaseTiruan.pengguna = null;
    const respons = await GET();
    expect(respons.status).toBe(401);
    expect((await respons.json()).galat.kode).toBe("TIDAK_TERAUTENTIKASI");
  });

  test("profil belum ada mengembalikan 404 TIDAK_DITEMUKAN", async () => {
    const respons = await GET();
    expect(respons.status).toBe(404);
    expect((await respons.json()).galat.kode).toBe("TIDAK_DITEMUKAN");
  });

  test("profil yang ada dikembalikan dalam bentuk kontrak", async () => {
    supabaseTiruan.baris = keBaris(profilSah as typeof profilBawaan, "pengguna-1");
    const respons = await GET();
    expect(respons.status).toBe(200);
    expect(await respons.json()).toEqual(profilSah);
  });
});

describe("PUT /api/saya/profil-kebutuhan", () => {
  test("isian tidak sah ditolak 400 VALIDASI_GAGAL dengan pesan per kolom", async () => {
    const respons = await PUT(permintaanPut({ ...profilSah, lebarPintuMinCm: 200 }));
    expect(respons.status).toBe(400);
    const isi = await respons.json();
    expect(isi.galat.kode).toBe("VALIDASI_GAGAL");
    expect(isi.galat.detail.lebarPintuMinCm).toContain("150 cm");
    expect(supabaseTiruan.upsert).not.toHaveBeenCalled();
  });

  test("profil sah disimpan untuk pengguna itu sendiri dan cache skornya dihapus", async () => {
    const respons = await PUT(permintaanPut(profilSah));
    expect(respons.status).toBe(200);
    const [tabel, baris, opsi] = supabaseTiruan.upsert.mock.calls[0];
    expect(tabel).toBe("accessibility_profiles");
    expect(baris).toMatchObject({ user_id: "pengguna-1", lebar_pintu_min_cm: 80 });
    expect(opsi).toEqual({ onConflict: "user_id" });
    expect(supabaseTiruan.hapusUntuk).toHaveBeenCalledWith("compatibility_assessments", "user_id", "pengguna-1");
  });

  test("tanpa sesi ditolak 401 sebelum menyentuh basis data", async () => {
    supabaseTiruan.pengguna = null;
    expect((await PUT(permintaanPut(profilSah))).status).toBe(401);
    expect(supabaseTiruan.upsert).not.toHaveBeenCalled();
  });

  test("kegagalan menghapus cache skor tidak disembunyikan", async () => {
    supabaseTiruan.galatHapus = { message: "rls" };
    const respons = await PUT(permintaanPut(profilSah));
    expect(respons.status).toBe(500);
  });
});

describe("simpanProfil", () => {
  test("galat validasi dari server diteruskan per kolom", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { galat: { kode: "VALIDASI_GAGAL", detail: { lebarPintuMinCm: "Terlalu besar" } } },
          { status: 400 },
        ),
      ),
    );
    expect(await simpanProfil(profilBawaan)).toEqual({ ok: false, galat: { lebarPintuMinCm: "Terlalu besar" } });
  });

  test("koneksi putus memberi pesan bahwa isian tidak hilang", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("gagal"); }));
    const hasil = await simpanProfil(profilBawaan);
    expect(hasil.ok).toBe(false);
    expect(!hasil.ok && hasil.pesan).toContain("tidak hilang");
  });
});

describe("FormulirProfil", () => {
  function render() {
    const wadah = document.createElement("div");
    wadah.innerHTML = renderToStaticMarkup(
      <FormulirProfil nilaiAwal={profilBawaan} tautanBatal="/" onSimpan={async () => ({ ok: true })} />,
    );
    return wadah;
  }

  test("dikelompokkan dengan fieldset dan legend", () => {
    const legend = [...render().querySelectorAll("fieldset > legend")].map((l) => l.textContent);
    expect(legend).toEqual(["Alat bantu mobilitas utama", "Batas ukuran", "Fasilitas yang wajib ada"]);
  });

  test("empat radio alat bantu satu grup dan lima checkbox fasilitas", () => {
    const wadah = render();
    const radio = [...wadah.querySelectorAll<HTMLInputElement>("input[type=radio]")];
    expect(radio).toHaveLength(4);
    expect(new Set(radio.map((r) => r.name)).size).toBe(1);
    expect(radio.find((r) => r.checked)?.value).toBe("kursi_roda_manual");
    expect(wadah.querySelectorAll("input[type=checkbox]")).toHaveLength(5);
  });

  test("kolom ukuran punya label dan nilai bawaan 3 dan 80", () => {
    const wadah = render();
    const undakan = wadah.querySelector<HTMLInputElement>("#kolom-undakan")!;
    const pintu = wadah.querySelector<HTMLInputElement>("#kolom-pintu")!;
    expect(wadah.querySelector("label[for=kolom-undakan]")?.textContent).toBe("Tinggi undakan maksimum (cm)");
    expect(undakan.value).toBe("3");
    expect(pintu.value).toBe("80");
  });
});

describe("ringkasProfil", () => {
  test("menampilkan label alat bantu, ukuran dengan satuan, dan fasilitas wajib", () => {
    expect(
      ringkasProfil({ ...profilBawaan, tinggiUndakanMaksCm: 2.5, butuhRamp: true, butuhLift: true }),
    ).toEqual({ alatBantu: "Kursi roda manual", undakanMaks: "2,5 cm", pintuMin: "80 cm", wajib: "Ramp, Lift" });
  });

  test("tanpa fasilitas wajib menulis Tidak ada", () => {
    expect(ringkasProfil(profilBawaan).wajib).toBe("Tidak ada");
  });
});
