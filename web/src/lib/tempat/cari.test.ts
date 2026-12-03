import { afterEach, describe, expect, test, vi } from "vitest";
import { cariTempat, formatJarak } from "./cari";
import { cariDataContoh } from "./data-contoh";
import { ringkasanPenanda } from "./penanda";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("formatJarak", () => {
  test("di bawah 1 km ditulis dalam meter, dibulatkan ke puluhan", () => {
    expect(formatJarak(648)).toBe("650 m");
  });

  test("mulai 1 km ditulis dalam km dengan koma desimal", () => {
    expect(formatJarak(1200)).toBe("1,2 km");
    expect(formatJarak(3000)).toBe("3 km");
  });

  test("jarak kosong tidak ditampilkan", () => {
    expect(formatJarak(null)).toBeNull();
  });
});

describe("cariDataContoh", () => {
  test("mencocokkan nama atau kategori tanpa memedulikan huruf besar", () => {
    const nama = cariDataContoh("PERPUSTAKAAN").map((t) => t.nama);
    expect(nama).toContain("Perpustakaan UGM");
    expect(nama).toContain("Grhatama Pustaka");
    expect(nama).not.toContain("Kopi Ruang Teduh");
  });

  test("semua kata harus cocok", () => {
    expect(cariDataContoh("perpustakaan ugm").map((t) => t.nama)).toEqual(["Perpustakaan UGM"]);
  });

  test("filter fasilitas hanya menyisakan tempat terimpor yang punya semua fasilitas", () => {
    const hasil = cariDataContoh("perpustakaan", ["lift", "toilet_aksesibel"]);
    expect(hasil.map((t) => t.nama)).toEqual(["Perpustakaan UGM", "Grhatama Pustaka"]);
  });

  test("hasil sesuai bentuk RingkasanTempat tanpa kolom tambahan", () => {
    const [tempat] = cariDataContoh("taman pintar");
    expect(Object.keys(tempat)).not.toContain("fiturTersedia");
  });
});

describe("cariTempat", () => {
  test("mengirim kata kunci, kategori, dan lokasi sebagai parameter", async () => {
    const fetchPalsu = vi.fn(async (url: string) => {
      void url;
      return Response.json({ hasil: [] });
    });
    vi.stubGlobal("fetch", fetchPalsu);
    await cariTempat({
      kataKunci: " perpus ",
      kategori: ["ramp", "lift"],
      lokasi: { lat: -7.77, lon: 110.37 },
    });
    const url = new URL(String(fetchPalsu.mock.calls[0][0]), "http://lokal");
    expect(url.pathname).toBe("/api/tempat/cari");
    expect(url.searchParams.get("q")).toBe("perpus");
    expect(url.searchParams.get("kategori")).toBe("ramp,lift");
    expect(url.searchParams.get("lat")).toBe("-7.77");
  });

  test("saat mengetik hanya mencari data lokal tanpa OpenStreetMap", async () => {
    const fetchPalsu = vi.fn(async (url: string) => {
      void url;
      return Response.json({ hasil: [] });
    });
    vi.stubGlobal("fetch", fetchPalsu);
    await cariTempat({ kataKunci: "perpus", hanyaLokal: true });
    expect(new URL(String(fetchPalsu.mock.calls[0][0]), "http://lokal").searchParams.get("lokal")).toBe("1");
  });

  test("galat server dilempar supaya halaman menampilkan keadaan galat", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    await expect(cariTempat({ kataKunci: "perpus" })).rejects.toThrow();
  });
});

describe("ringkasanPenanda", () => {
  test("menggabungkan kategori kesesuaian, skor, dan jarak", () => {
    const [tempat] = cariDataContoh("perpustakaan ugm");
    expect(ringkasanPenanda(tempat)).toBe("Sesuai · 92 · 650 m");
  });
});
