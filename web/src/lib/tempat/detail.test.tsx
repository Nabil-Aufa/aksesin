import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { BarisFasilitas } from "@/components/tempat/BarisFasilitas";
import {
  ambilDetailTempat,
  daftarNama,
  detailContoh,
  formatUkuran,
  formatWaktuLalu,
  imporTempat,
  pesanDataKosong,
  ukuranBerlabel,
  TempatTidakDitemukan,
} from "./detail";

afterEach(() => {
  vi.unstubAllGlobals();
});

const HARI = 24 * 60 * 60 * 1000;

describe("detailContoh", () => {
  test("selalu berisi tujuh fasilitas sesuai urutan feature_types", () => {
    const detail = detailContoh("contoh-perpustakaan-ugm")!;
    expect(detail.fasilitas.map((f) => f.kode)).toEqual([
      "akses_masuk",
      "lebar_pintu",
      "ramp",
      "jalur_bebas_tangga",
      "toilet_aksesibel",
      "lift",
      "parkir_aksesibel",
    ]);
  });

  test("fasilitas tanpa data berstatus tidak_diketahui tanpa laporan", () => {
    const lift = detailContoh("contoh-taman-pintar")!.fasilitas.find((f) => f.kode === "lift")!;
    expect(lift.status).toBe("tidak_diketahui");
    expect(lift.jumlahLaporan).toBe(0);
    expect(lift.terakhirDiverifikasi).toBeNull();
  });

  test("id tempat yang tidak dikenal menghasilkan null", () => {
    expect(detailContoh("tidak-ada")).toBeNull();
  });
});

describe("ambilDetailTempat", () => {
  test("memakai data contoh selama endpoint belum ada", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 404 })));
    const detail = await ambilDetailTempat("contoh-perpustakaan-ugm");
    expect(detail.tempat.nama).toBe("Perpustakaan UGM");
  });

  test("404 dengan galat JSON dari API berarti tempat tidak ditemukan", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ galat: { kode: "TEMPAT_TIDAK_DITEMUKAN" } }, { status: 404 }),
      ),
    );
    await expect(ambilDetailTempat("contoh-perpustakaan-ugm")).rejects.toBeInstanceOf(
      TempatTidakDitemukan,
    );
  });

  test("galat server dilempar sebagai galat biasa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    await expect(ambilDetailTempat("x")).rejects.not.toBeInstanceOf(TempatTidakDitemukan);
  });
});

describe("imporTempat", () => {
  test("tempat contoh yang belum diimpor mendapat id contoh yang bisa dibuka", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 404 })));
    const id = await imporTempat("osm:node/1008");
    const detail = detailContoh(id)!;
    expect(detail.tempat.nama).toBe("Perpustakaan Kolese St. Ignatius");
    expect(detail.fasilitas.every((f) => f.status === "tidak_diketahui")).toBe(true);
  });

  test("memakai id dari API jika endpoint tersedia", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ id: "abc" }, { status: 201 })));
    expect(await imporTempat("osm:node/1")).toBe("abc");
  });
});

describe("format", () => {
  test("ukuran memakai satuan dan koma desimal", () => {
    const pintu = detailContoh("contoh-perpustakaan-ugm")!.fasilitas[1];
    expect(formatUkuran(pintu)).toBe("90 cm");
    expect(formatUkuran({ ...pintu, nilaiNumerik: 82.5 })).toBe("82,5 cm");
    expect(formatUkuran({ ...pintu, nilaiNumerik: null })).toBeNull();
  });

  test("ukuran diberi keterangan arti pengukurannya", () => {
    const [akses, pintu, ramp] = detailContoh("contoh-perpustakaan-ugm")!.fasilitas;
    expect(ukuranBerlabel(akses)).toEqual({ label: "Undakan tertinggi", nilai: "0 cm" });
    expect(ukuranBerlabel(pintu)).toEqual({ label: "Lebar tersempit", nilai: "90 cm" });
    expect(ukuranBerlabel(ramp)).toBeNull();
  });

  test("waktu lalu ditulis relatif dalam bahasa Indonesia", () => {
    const sekarang = Date.parse("2026-12-02T12:00:00Z");
    expect(formatWaktuLalu(new Date(sekarang - 5 * HARI).toISOString(), sekarang)).toBe(
      "5 hari yang lalu",
    );
  });

  test("daftar nama digabung dengan koma dan kata dan", () => {
    expect(daftarNama(["lift"])).toBe("lift");
    expect(daftarNama(["lift", "parkir"])).toBe("lift dan parkir");
    expect(daftarNama(["ramp", "lift", "parkir"])).toBe("ramp, lift, dan parkir");
  });
});

describe("pesanDataKosong", () => {
  test("semua fasilitas kosong memakai ajakan menjadi pelapor pertama", () => {
    expect(pesanDataKosong(Array(7).fill("x"), 7)).toContain("jadilah yang pertama melaporkan");
  });

  test("satu atau dua fasilitas kosong disebut namanya", () => {
    expect(pesanDataKosong(["Lift", "Parkir aksesibel"], 7)).toBe(
      "Data lift dan parkir aksesibel belum ada. Kalau kamu pernah ke sini, bantu lengkapi.",
    );
  });

  test("tiga fasilitas kosong atau lebih cukup disebut jumlahnya", () => {
    expect(pesanDataKosong(["A", "B", "C", "D"], 7)).toBe(
      "Data 4 fasilitas belum ada. Kalau kamu pernah ke sini, bantu lengkapi.",
    );
  });

  test("tanpa fasilitas kosong tidak ada pesan", () => {
    expect(pesanDataKosong([], 7)).toBeNull();
  });
});

describe("BarisFasilitas", () => {
  function render(kode: string, idTempat = "contoh-perpustakaan-ugm") {
    const fasilitas = detailContoh(idTempat)!.fasilitas.find((f) => f.kode === kode)!;
    const wadah = document.createElement("div");
    wadah.innerHTML = renderToStaticMarkup(
      <BarisFasilitas fasilitas={fasilitas} href={`/bukti?fitur=${kode}`} />,
    );
    return wadah;
  }

  test("menautkan ke halaman bukti dan menampilkan status sebagai teks", () => {
    const wadah = render("lebar_pintu");
    expect(wadah.querySelector("a")?.getAttribute("href")).toBe("/bukti?fitur=lebar_pintu");
    expect(wadah.textContent).toContain("Tersedia");
    expect(wadah.textContent).toContain("Kepercayaan tinggi · 3 laporan");
    expect(wadah.textContent).toContain("Lebar tersempit 90 cm");
    expect(wadah.textContent).toContain("Status: Tersedia");
    expect(wadah.textContent).toContain("lihat bukti");
  });

  test("fasilitas tanpa data menampilkan belum ada laporan", () => {
    const teks = render("lift", "contoh-taman-pintar").textContent;
    expect(teks).toContain("Belum ada laporan");
    expect(teks).toContain("Belum ada data");
  });
});
