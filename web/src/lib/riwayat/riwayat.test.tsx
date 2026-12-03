import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { DaftarRiwayat, keteranganLaporan } from "@/components/riwayat/DaftarRiwayat";
import { penandaLaporan } from "@/components/ui/LabelStatusLaporan";
import { nomorTampil, Paginasi } from "@/components/ui/Paginasi";
import { keItemRiwayat, ringkasVerifikasi, skemaHalaman, type ItemRiwayat } from "./ambil";

const tiruan = vi.hoisted(() => ({ pengguna: null as { id: string } | null }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: tiruan.pengguna } }) },
  }),
}));

const { GET } = await import("@/app/api/saya/riwayat/route");

const item: ItemRiwayat = {
  laporanId: "l1",
  tempat: { id: "t1", nama: "Perpustakaan UGM" },
  fitur: { kode: "lebar_pintu", nama: "Lebar pintu" },
  status: "tersedia",
  nilaiNumerik: 90,
  statusModerasi: "aktif",
  ringkasanVerifikasi: "menunggu_verifikasi",
  dibuatPada: "2026-11-26T10:15:00+07:00",
};

describe("ringkasVerifikasi", () => {
  test.each([
    [[], "menunggu_verifikasi"],
    [["setuju"], "menunggu_verifikasi"],
    [["setuju", "setuju"], "terverifikasi"],
    [["setuju", "setuju", "sanggah", "sanggah"], "menunggu_verifikasi"],
    [["setuju", "setuju", "setuju", "sanggah"], "terverifikasi"],
    [["sanggah"], "disanggah"],
    [["setuju", "sanggah", "sanggah"], "disanggah"],
  ])("%j menjadi %s", (jenis, hasil) => {
    expect(ringkasVerifikasi(jenis)).toBe(hasil);
  });
});

describe("keItemRiwayat", () => {
  test("memetakan baris basis data ke bentuk kontrak", () => {
    expect(
      keItemRiwayat({
        report_id: "l1",
        status_dilaporkan: "tersedia",
        nilai_numerik: "90.0",
        status_moderasi: "aktif",
        dibuat_pada: item.dibuatPada,
        places: { place_id: "t1", nama: "Perpustakaan UGM" },
        feature_types: { kode: "lebar_pintu", nama: "Lebar pintu" },
        verifications: [{ jenis_verifikasi: "setuju" }, { jenis_verifikasi: "setuju" }],
      }),
    ).toEqual({ ...item, ringkasanVerifikasi: "terverifikasi" });
  });
});

describe("label status laporan", () => {
  test("keputusan moderator mengalahkan hasil verifikasi", () => {
    expect(penandaLaporan("ditolak", "terverifikasi").label).toBe("Ditolak");
    expect(penandaLaporan("perlu_tinjau", "menunggu_verifikasi").label).toBe("Ditinjau moderator");
    expect(penandaLaporan("disetujui", "menunggu_verifikasi").label).toBe("Terverifikasi");
  });

  test("laporan aktif mengikuti hasil verifikasi", () => {
    expect(penandaLaporan("aktif", "terverifikasi").label).toBe("Terverifikasi");
    expect(penandaLaporan("aktif", "disanggah").label).toBe("Disanggah");
    expect(penandaLaporan("aktif", "menunggu_verifikasi")).toMatchObject({ label: "Menunggu verifikasi", labelPendek: "Menunggu" });
  });
});

describe("DaftarRiwayat", () => {
  test("keterangan memuat fasilitas, status, dan ukuran", () => {
    expect(keteranganLaporan(item)).toBe("Lebar pintu · tersedia · 90 cm");
    expect(keteranganLaporan({ ...item, fitur: { kode: "ramp", nama: "Ramp" }, status: "terbatas", nilaiNumerik: null })).toBe(
      "Ramp · terbatas",
    );
  });

  test("setiap baris menuju halaman tempat dan menampilkan status dengan ikon dan teks", () => {
    const html = renderToStaticMarkup(<DaftarRiwayat riwayat={[item]} />);
    expect(html).toContain('href="/tempat/t1"');
    expect(html).toContain("Menunggu verifikasi");
    expect(html).toContain("<svg");
    expect(html).toContain('dateTime="2026-11-26T10:15:00+07:00"');
  });
});

describe("Paginasi", () => {
  test("nomor halaman diringkas jika lebih dari tujuh", () => {
    expect(nomorTampil(1, 3)).toEqual([1, 2, 3]);
    expect(nomorTampil(5, 12)).toEqual([1, "…", 4, 5, 6, "…", 12]);
    expect(nomorTampil(1, 12)).toEqual([1, 2, "…", 12]);
  });

  test("halaman aktif ditandai aria-current dan satu halaman tidak menampilkan paginasi", () => {
    const html = renderToStaticMarkup(<Paginasi label="Halaman riwayat" halaman={2} totalHalaman={3} tautan={(n) => `/saya?halaman=${n}`} />);
    expect(html).toContain('aria-label="Halaman riwayat"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Sebelumnya");
    expect(html).toContain("Berikutnya");
    expect(renderToStaticMarkup(<Paginasi label="x" halaman={1} totalHalaman={1} tautan={() => "/"} />)).toBe("");
  });
});

describe("GET /api/saya/riwayat", () => {
  test("tanpa sesi mengembalikan 401", async () => {
    tiruan.pengguna = null;
    const respons = await GET(new Request("http://localhost/api/saya/riwayat"));
    expect(respons.status).toBe(401);
  });

  test("halaman tidak valid mengembalikan 400", async () => {
    tiruan.pengguna = { id: "u1" };
    const respons = await GET(new Request("http://localhost/api/saya/riwayat?halaman=0"));
    expect(respons.status).toBe(400);
    expect((await respons.json()).galat.kode).toBe("VALIDASI_GAGAL");
  });

  test("halaman bawaan adalah 1", () => {
    expect(skemaHalaman.parse(undefined)).toBe(1);
    expect(skemaHalaman.parse("3")).toBe(3);
  });
});
