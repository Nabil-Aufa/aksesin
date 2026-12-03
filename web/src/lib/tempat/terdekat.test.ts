import { afterEach, describe, expect, test, vi } from "vitest";
import { jarakMeter, tempatTerdekat, TerdekatBelumTersedia } from "./terdekat";

afterEach(() => {
  vi.unstubAllGlobals();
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
  test("endpoint yang belum ada menjadi keadaan belum tersedia, bukan data contoh", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    await expect(tempatTerdekat({ lat: -7.7713, lon: 110.3775 }, 2)).rejects.toBeInstanceOf(TerdekatBelumTersedia);
  });

  test("hasil dari endpoint dibatasi sesuai jumlah", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ hasil: [{ nama: "A" }, { nama: "B" }, { nama: "C" }] })));
    expect(await tempatTerdekat({ lat: 0, lon: 0 }, 2)).toHaveLength(2);
  });
});
