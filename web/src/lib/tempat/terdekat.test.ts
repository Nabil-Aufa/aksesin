import { afterEach, describe, expect, test, vi } from "vitest";
import { jarakMeter, tempatTerdekat, terdekatDataContoh } from "./terdekat";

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

describe("terdekatDataContoh", () => {
  test("mengurutkan dari yang terdekat dan membatasi jumlah", () => {
    const hasil = terdekatDataContoh({ lat: -7.7713, lon: 110.3775 }, 3);
    expect(hasil).toHaveLength(3);
    expect(hasil[0].nama).toBe("Perpustakaan UGM");
    expect(hasil[0].jarakMeter).toBe(0);
    const jarak = hasil.map((t) => t.jarakMeter ?? 0);
    expect([...jarak].sort((a, b) => a - b)).toEqual(jarak);
  });

  test("hanya berisi tempat yang sudah diimpor", () => {
    expect(terdekatDataContoh(null, 20).every((t) => t.sudahDiimpor)).toBe(true);
  });
});

describe("tempatTerdekat", () => {
  test("memakai data contoh selama endpoint masih 404", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const hasil = await tempatTerdekat({ lat: -7.7713, lon: 110.3775 }, 2);
    expect(hasil.map((t) => t.nama)).toEqual(["Perpustakaan UGM", "Perpustakaan UNY"]);
  });
});
