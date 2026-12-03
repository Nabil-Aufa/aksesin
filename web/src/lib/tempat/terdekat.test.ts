import { afterEach, describe, expect, test, vi } from "vitest";
import { jarakMeter, tempatTerdekat } from "./terdekat";

const tiruan = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: null }) },
    rpc: tiruan.rpc,
  }),
}));

const { GET } = await import("@/app/api/tempat/terdekat/route");

afterEach(() => {
  vi.unstubAllGlobals();
  tiruan.rpc.mockReset();
});

describe("jarakMeter", () => {
  test("titik yang sama berjarak 0", () => {
    expect(jarakMeter({ lat: -7.77, lon: 110.37 }, { lat: -7.77, lon: 110.37 })).toBe(0);
  });

  test("satu derajat lintang sekitar 111 km", () => {
    const jarak = jarakMeter({ lat: 0, lon: 110 }, { lat: 1, lon: 110 });
    expect(jarak).toBeGreaterThan(110_000);
    expect(jarak).toBeLessThan(112_000);
  });
});

describe("tempatTerdekat", () => {
  test("mengirim radius dan urutan lalu membatasi jumlah hasil", async () => {
    const fetchPalsu = vi.fn(async (url: string) => {
      void url;
      return Response.json({ hasil: [{ nama: "A" }, { nama: "B" }, { nama: "C" }] });
    });
    vi.stubGlobal("fetch", fetchPalsu);
    expect(await tempatTerdekat({ lat: -7.77, lon: 110.37 }, 2, { radius: 5000, urutkan: "skor" })).toHaveLength(2);
    const url = new URL(String(fetchPalsu.mock.calls[0][0]), "http://lokal");
    expect(url.pathname).toBe("/api/tempat/terdekat");
    expect(url.searchParams.get("radius")).toBe("5000");
    expect(url.searchParams.get("urutkan")).toBe("skor");
  });

  test("galat server dilempar supaya beranda menampilkan keadaan galat", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    await expect(tempatTerdekat({ lat: 0, lon: 0 }, 3)).rejects.toThrow();
  });
});

describe("GET /api/tempat/terdekat", () => {
  const minta = (q: string) => GET(new Request(`http://x/api/tempat/terdekat?${q}`));

  test.each(["radius=99", "radius=5001", "radius=abc"])("radius di luar 100 sampai 5000 (%s) mengembalikan 400", async (radius) => {
    const respons = await minta(`lat=-7.77&lon=110.37&${radius}`);
    expect(respons.status).toBe(400);
    expect((await respons.json()).galat.detail.radius).toBeDefined();
    expect(tiruan.rpc).not.toHaveBeenCalled();
  });

  test("tanpa koordinat mengembalikan 400", async () => {
    expect((await minta("radius=500")).status).toBe(400);
  });

  test("memanggil tempat_terdekat dengan radius bawaan 1000 dan mengembalikan jarak dibulatkan", async () => {
    tiruan.rpc.mockResolvedValue({
      data: [
        { place_id: "p1", sumber_eksternal_id: null, nama: "Perpustakaan UGM", kategori: "library", alamat: null, latitude: -7.77, longitude: 110.37, jarak_meter: 12.6 },
      ],
      error: null,
    });
    const respons = await minta("lat=-7.77&lon=110.37");
    expect(respons.status).toBe(200);
    expect(tiruan.rpc).toHaveBeenCalledWith("tempat_terdekat", { lat: -7.77, lon: 110.37, radius_meter: 1000, batas: 20 });
    const { hasil } = await respons.json();
    expect(hasil[0]).toMatchObject({ id: "p1", jarakMeter: 13, sudahDiimpor: true, kesesuaian: null });
  });
});
