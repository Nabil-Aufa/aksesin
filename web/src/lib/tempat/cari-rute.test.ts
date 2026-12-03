import { beforeEach, describe, expect, test, vi } from "vitest";

const cariNominatim = vi.fn();
const cariTempatLokal = vi.fn();
vi.mock("@/lib/tempat/layanan-osm", () => ({ cariNominatim: (...a: unknown[]) => cariNominatim(...a) }));
vi.mock("@/lib/tempat/server", () => ({ cariTempatLokal: (...a: unknown[]) => cariTempatLokal(...a) }));
vi.mock("@/lib/penilaian/daftar", () => ({
  tambahKesesuaian: async (_s: unknown, _i: unknown, hasil: unknown) => hasil,
  urutkanMenurutSkor: (hasil: unknown) => hasil,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

import { GET } from "@/app/api/tempat/cari/route";

const tempatLokal = { id: "a", nama: "Museum Lokal", sumberEksternalId: "node/1", latitude: 0, longitude: 0 };

describe("GET /api/tempat/cari saat Nominatim gagal", () => {
  beforeEach(() => {
    cariNominatim.mockReset().mockRejectedValue(new Error("timeout"));
    cariTempatLokal.mockReset();
  });

  test("tanpa hasil lokal mengembalikan 502 LAYANAN_LUAR_GAGAL", async () => {
    cariTempatLokal.mockResolvedValue([]);
    const respons = await GET(new Request("http://uji/api/tempat/cari?q=museum"));
    expect(respons.status).toBe(502);
    expect((await respons.json()).galat.kode).toBe("LAYANAN_LUAR_GAGAL");
  });

  test("hasil lokal tetap dikirim walau Nominatim gagal", async () => {
    cariTempatLokal.mockResolvedValue([tempatLokal]);
    const respons = await GET(new Request("http://uji/api/tempat/cari?q=museum"));
    expect(respons.status).toBe(200);
    expect((await respons.json()).hasil).toHaveLength(1);
  });
});
