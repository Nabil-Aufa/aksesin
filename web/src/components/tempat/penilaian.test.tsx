import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { PanelKesesuaian } from "./PanelKesesuaian";
import { ambilKesesuaian, kalimatTerpenuhi, penilaianContoh } from "@/lib/tempat/kesesuaian";
import type { KeadaanKesesuaian } from "@/lib/tempat/kesesuaian";

afterEach(() => {
  vi.unstubAllGlobals();
});

function render(kesesuaian: KeadaanKesesuaian) {
  const wadah = document.createElement("div");
  wadah.innerHTML = renderToStaticMarkup(
    <PanelKesesuaian
      kesesuaian={kesesuaian}
      idTempat="contoh-perpustakaan-ugm"
      tautanLapor="/tempat/contoh-perpustakaan-ugm/lapor"
      pesanKosong={null}
    />,
  );
  return wadah;
}

describe("kartu skor", () => {
  test("menampilkan skor, kategori, dan kalimat jumlah kebutuhan terpenuhi", () => {
    const teks = render({ jenis: "hasil", hasil: penilaianContoh.K3 }).textContent;
    expect(teks).toContain("81 dari 100");
    expect(teks).toContain("Sebagian sesuai");
    expect(teks).toContain("4 dari 6 kebutuhan terpenuhi, 1 sebagian");
  });

  test("kategori belum cukup data tidak menampilkan angka skor", () => {
    const wadah = render({ jenis: "hasil", hasil: penilaianContoh.K6 });
    expect(wadah.textContent).toContain("Belum cukup data");
    expect(wadah.querySelector(".bg-sinyal")).toBeNull();
    expect(wadah.textContent).not.toMatch(/\d+ dari 100/);
  });

  test("kalimat terpenuhi tidak menyebut sebagian jika tidak ada", () => {
    expect(kalimatTerpenuhi(penilaianContoh.K2)).toBe("5 dari 6 kebutuhan terpenuhi");
  });
});

describe("rincian kebutuhan", () => {
  test("menampilkan syarat dan kondisi tempat berdampingan per kebutuhan", () => {
    const wadah = render({ jenis: "hasil", hasil: penilaianContoh.K2 });
    const baris = [...wadah.querySelectorAll("tbody tr")];
    expect(baris).toHaveLength(6);
    const toilet = baris.find((b) => b.querySelector("th")?.textContent === "Toilet aksesibel")!;
    const sel = [...toilet.querySelectorAll("td")].map((td) => td.textContent);
    expect(sel[0]).toBe("Wajib tersedia");
    expect(sel[1]).toContain("Tidak tersedia");
    expect(sel[1]).toContain("Tidak terpenuhi");
  });

  test("judul mengikuti kategori", () => {
    expect(render({ jenis: "hasil", hasil: penilaianContoh.K2 }).textContent).toContain(
      "Kenapa tidak sesuai untukmu",
    );
  });

  test("kebutuhan berkepercayaan rendah diberi keterangan diabaikan", () => {
    const teks = render({ jenis: "hasil", hasil: penilaianContoh.K5 }).textContent;
    expect(teks).toContain("Laporan “Tidak tersedia” diabaikan karena kepercayaannya rendah.");
    expect(teks).toContain("Belum diketahui");
  });

  test("kelengkapan kurang dari 1 menampilkan keterangan dan ajakan menambah laporan", () => {
    const wadah = render({ jenis: "hasil", hasil: penilaianContoh.K3 });
    expect(wadah.textContent).toContain("Data 1 kebutuhanmu belum tersedia");
    const lapor = [...wadah.querySelectorAll("a")].find((a) => a.textContent === "Tambah laporan");
    expect(lapor?.getAttribute("href")).toBe("/tempat/contoh-perpustakaan-ugm/lapor");
  });

  test("kondisi yang sama dengan label hasil tidak ditulis dua kali", () => {
    const wadah = render({ jenis: "hasil", hasil: penilaianContoh.K6 });
    const ramp = [...wadah.querySelectorAll("tbody tr")].find((b) => b.querySelector("th")?.textContent === "Ramp")!;
    expect(ramp.querySelectorAll("td")[1].textContent).toBe("Belum diketahui");
  });

  test("belum cukup data tidak mengulang keterangan data belum tersedia di bawah tabel", () => {
    expect(render({ jenis: "hasil", hasil: penilaianContoh.K6 }).textContent).not.toContain("kebutuhanmu belum tersedia");
  });

  test("kelengkapan penuh tidak menampilkan keterangan data belum tersedia", () => {
    expect(render({ jenis: "hasil", hasil: penilaianContoh.K2 }).textContent).not.toContain(
      "belum tersedia",
    );
  });
});

describe("keadaan sebelum ada hasil", () => {
  test("belum masuk menampilkan ajakan cek kecocokan", () => {
    expect(render({ jenis: "belum-login" }).textContent).toContain("Cek kecocokan");
  });

  test("belum punya profil mengarah ke profil kebutuhan dan kembali ke tempat ini", () => {
    const tautan = render({ jenis: "belum-profil" }).querySelector("a")!;
    expect(tautan.getAttribute("href")).toBe(
      `/profil-kebutuhan?kembali=${encodeURIComponent("/tempat/contoh-perpustakaan-ugm")}`,
    );
  });
});

describe("ambilKesesuaian", () => {
  test.each([
    [401, "belum-login"],
    [409, "belum-profil"],
  ])("status %i menjadi keadaan %s", async (status, jenis) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ galat: { kode: "X" } }, { status })),
    );
    expect((await ambilKesesuaian("a")).jenis).toBe(jenis);
  });

  test.each([
    [401, "belum-login"],
    [404, "belum-profil"],
    [200, "hasil"],
  ])("selama endpoint belum ada, status profil %i menjadi keadaan %s", async (status, jenis) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.endsWith("/kesesuaian")
          ? new Response("<html>", { status: 404 })
          : Response.json(status === 200 ? {} : { galat: { kode: "X" } }, { status }),
      ),
    );
    expect((await ambilKesesuaian("a")).jenis).toBe(jenis);
  });

  test("respons 200 menjadi hasil penilaian", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(penilaianContoh.K3)));
    const keadaan = await ambilKesesuaian("a");
    expect(keadaan.jenis === "hasil" && keadaan.hasil.skor).toBe(81);
  });
});

describe("penilaianContoh", () => {
  test("cocok dengan tabel kasus uji di dokumen 05", () => {
    const ringkas = Object.fromEntries(
      Object.entries(penilaianContoh).map(([k, h]) => [
        k,
        [h.skor, h.kategori, h.kelengkapan, h.jumlahTerpenuhi, h.jumlahKebutuhan],
      ]),
    );
    expect(ringkas).toEqual({
      K2: [39, "tidak_sesuai", 1, 5, 6],
      K3: [81, "sebagian_sesuai", 0.85, 4, 6],
      K5: [85, "sebagian_sesuai", 0.85, 5, 6],
      K6: [null, "belum_cukup_data", 0.46, 2, 6],
    });
  });
});
