import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { KartuLaporan } from "@/components/bukti/KartuLaporan";
import { GambarTempat } from "@/components/ui/GambarTempat";
import { buktiContoh, ubahVerifikasi, ubahVerifikasiContoh } from "./ambil";
import { keFasilitas, keLaporanBukti } from "./server";
import { hitungVerifikasi, tingkatKepercayaan, type LaporanBukti } from "./tipe";

const SAYA = "aaaaaaaa-0000-4000-8000-000000000001";
const ORANG_LAIN = "bbbbbbbb-0000-4000-8000-000000000002";
const LAPORAN = "cccccccc-0000-4000-8000-000000000003";

const tiruan = vi.hoisted(() => ({
  pengguna: null as { id: string } | null,
  pemilik: "bbbbbbbb-0000-4000-8000-000000000002" as string | null,
  galatSisip: null as { code: string } | null,
  verifikasi: [] as { user_id: string; jenis_verifikasi: string }[],
  terhapus: 1,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: tiruan.pengguna } }),
      getClaims: async () => ({ data: tiruan.pengguna ? { claims: { sub: tiruan.pengguna.id } } : null }),
    },
    from: (tabel: string) => ({
      select: () => ({
        eq: () =>
          tabel === "verifications"
            ? Promise.resolve({ data: tiruan.verifikasi, error: null })
            : {
                maybeSingle: async () => ({
                  data: tiruan.pemilik ? { user_id: tiruan.pemilik, status_moderasi: "aktif" } : null,
                  error: null,
                }),
              },
      }),
      insert: async () => ({ error: tiruan.galatSisip }),
      delete: () => ({
        eq: () => ({
          eq: () => ({ select: async () => ({ data: Array.from({ length: tiruan.terhapus }, () => ({})), error: null }) }),
        }),
      }),
    }),
  }),
}));

const rute = await import("@/app/api/laporan/[id]/verifikasi/route");
const ruteBukti = await import("@/app/api/tempat/[id]/bukti/route");
const konteks = (id: string) => ({ params: Promise.resolve({ id }) }) as never;
const kirim = (body: unknown) =>
  new Request("http://localhost/api/laporan/x/verifikasi", { method: "POST", body: JSON.stringify(body) });

describe("hitungVerifikasi dan tingkat kepercayaan", () => {
  test("menghitung setuju, sanggah, dan pilihan pengguna", () => {
    const baris = [
      { user_id: SAYA, jenis_verifikasi: "sanggah" },
      { user_id: ORANG_LAIN, jenis_verifikasi: "setuju" },
      { user_id: "c", jenis_verifikasi: "setuju" },
    ];
    expect(hitungVerifikasi(baris, SAYA)).toEqual({ setuju: 2, sanggah: 1, milikSaya: "sanggah" });
    expect(hitungVerifikasi(baris, null).milikSaya).toBeNull();
  });

  test("batas tingkat kepercayaan sesuai dokumen 05", () => {
    expect(tingkatKepercayaan(0.7)).toBe("tinggi");
    expect(tingkatKepercayaan(0.69)).toBe("sedang");
    expect(tingkatKepercayaan(0.4)).toBe("sedang");
    expect(tingkatKepercayaan(0.39)).toBe("rendah");
  });
});

describe("pemetaan baris basis data", () => {
  const baris = {
    report_id: LAPORAN,
    user_id: SAYA,
    status_dilaporkan: "terbatas" as const,
    nilai_numerik: null,
    catatan: "Agak curam",
    status_moderasi: "aktif" as const,
    dibuat_pada: "2026-11-20T10:00:00+07:00",
    users: { nama: "Nayla" },
    photos: [
      {
        photo_id: "f1",
        url_penyimpanan: "https://contoh.invalid/f1.jpg",
        status_deteksi: "selesai" as const,
        ai_detections: [{ label_kelas: "ramp", nilai_keyakinan: "0.920", bbox_x: 0.2, bbox_y: 0.4, bbox_w: 0.3, bbox_h: 0.3 }],
      },
    ],
    verifications: [{ user_id: ORANG_LAIN, jenis_verifikasi: "setuju" }],
  };

  test("laporan memuat pelapor, foto dengan deteksi, dan penanda milik sendiri", () => {
    const hasil = keLaporanBukti(baris, SAYA);
    expect(hasil.pelapor.nama).toBe("Nayla");
    expect(hasil.laporanSaya).toBe(true);
    expect(hasil.foto[0].deteksi[0]).toEqual({ label: "ramp", keyakinan: 0.92, bbox: { x: 0.2, y: 0.4, w: 0.3, h: 0.3 } });
    expect(keLaporanBukti(baris, ORANG_LAIN).laporanSaya).toBe(false);
  });

  test("ringkasan fasilitas menghitung laporan dan foto yang tampil", () => {
    const laporan = [keLaporanBukti(baris, null)];
    const fasilitas = keFasilitas(
      "ramp",
      { status: "terbatas", nilai_numerik: null, sumber_data: "laporan_pengguna", confidence_efektif: "0.58", terakhir_diverifikasi: "2026-11-20" },
      laporan,
    );
    expect(fasilitas).toMatchObject({ status: "terbatas", jumlahLaporan: 1, jumlahFoto: 1, kepercayaan: { nilai: 0.58, tingkat: "sedang" } });
    expect(keFasilitas("lift", null, []).status).toBe("tidak_diketahui");
  });
});

describe("POST dan DELETE /api/laporan/{id}/verifikasi", () => {
  beforeEach(() => {
    tiruan.pengguna = { id: SAYA };
    tiruan.pemilik = ORANG_LAIN;
    tiruan.galatSisip = null;
    tiruan.verifikasi = [{ user_id: SAYA, jenis_verifikasi: "setuju" }];
    tiruan.terhapus = 1;
  });

  test("tanpa sesi mengembalikan 401", async () => {
    tiruan.pengguna = null;
    expect((await rute.POST(kirim({ jenis: "setuju" }), konteks(LAPORAN))).status).toBe(401);
    expect((await rute.DELETE(new Request("http://x"), konteks(LAPORAN))).status).toBe(401);
  });

  test("jenis yang tidak dikenal mengembalikan 400", async () => {
    expect((await rute.POST(kirim({ jenis: "suka" }), konteks(LAPORAN))).status).toBe(400);
  });

  test("laporan yang tidak ada mengembalikan 404", async () => {
    tiruan.pemilik = null;
    expect((await rute.POST(kirim({ jenis: "setuju" }), konteks(LAPORAN))).status).toBe(404);
    expect((await rute.POST(kirim({ jenis: "setuju" }), konteks("bukan-uuid"))).status).toBe(404);
  });

  test("memverifikasi laporan sendiri mengembalikan 403", async () => {
    tiruan.pemilik = SAYA;
    const respons = await rute.POST(kirim({ jenis: "setuju" }), konteks(LAPORAN));
    expect(respons.status).toBe(403);
    expect((await respons.json()).galat.kode).toBe("TIDAK_DIIZINKAN");
  });

  test("verifikasi kedua mengembalikan 409", async () => {
    tiruan.galatSisip = { code: "23505" };
    const respons = await rute.POST(kirim({ jenis: "sanggah" }), konteks(LAPORAN));
    expect(respons.status).toBe(409);
    expect((await respons.json()).galat.kode).toBe("KONFLIK");
  });

  test("verifikasi sah mengembalikan 201 dengan jumlah dan milikSaya", async () => {
    const respons = await rute.POST(kirim({ jenis: "setuju" }), konteks(LAPORAN));
    expect(respons.status).toBe(201);
    expect(await respons.json()).toEqual({ verifikasi: { setuju: 1, sanggah: 0, milikSaya: "setuju" } });
  });

  test("DELETE mengembalikan 200, atau 404 jika belum pernah memverifikasi", async () => {
    tiruan.verifikasi = [];
    const respons = await rute.DELETE(new Request("http://x"), konteks(LAPORAN));
    expect(respons.status).toBe(200);
    expect(await respons.json()).toEqual({ verifikasi: { setuju: 0, sanggah: 0, milikSaya: null } });
    tiruan.terhapus = 0;
    expect((await rute.DELETE(new Request("http://x"), konteks(LAPORAN))).status).toBe(404);
  });
});

describe("GET /api/tempat/{id}/bukti", () => {
  test("fitur tidak dikenal mengembalikan 400 dan tempat bukan UUID mengembalikan 404", async () => {
    expect((await ruteBukti.GET(new Request("http://x/bukti?fitur=kolam"), konteks(LAPORAN))).status).toBe(400);
    expect((await ruteBukti.GET(new Request("http://x/bukti?fitur=ramp"), konteks("contoh-a"))).status).toBe(404);
  });
});

describe("verifikasi dari browser", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("mengganti pilihan berarti DELETE lalu POST, dan memilih ulang yang sama hanya DELETE", async () => {
    const panggilan: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_: string, opsi: RequestInit) => {
        panggilan.push(opsi.method!);
        return Response.json({ verifikasi: { setuju: 0, sanggah: 1, milikSaya: "sanggah" } }, { status: opsi.method === "POST" ? 201 : 200 });
      }),
    );
    await ubahVerifikasi(LAPORAN, "setuju", "sanggah");
    expect(panggilan).toEqual(["DELETE", "POST"]);
    panggilan.length = 0;
    await ubahVerifikasi(LAPORAN, "setuju", "setuju");
    expect(panggilan).toEqual(["DELETE"]);
  });

  test("tanpa sesi memberi alasan belum-login", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ galat: { kode: "TIDAK_TERAUTENTIKASI" } }, { status: 401 })));
    expect(await ubahVerifikasi(LAPORAN, null, "setuju")).toMatchObject({ ok: false, alasan: "belum-login" });
  });

  test("simulasi verifikasi untuk tempat contoh", () => {
    expect(ubahVerifikasiContoh({ setuju: 3, sanggah: 0, milikSaya: null }, "setuju")).toEqual({ setuju: 4, sanggah: 0, milikSaya: "setuju" });
    expect(ubahVerifikasiContoh({ setuju: 4, sanggah: 0, milikSaya: "setuju" }, "sanggah")).toEqual({ setuju: 3, sanggah: 1, milikSaya: "sanggah" });
    expect(ubahVerifikasiContoh({ setuju: 3, sanggah: 1, milikSaya: "sanggah" }, "sanggah")).toEqual({ setuju: 3, sanggah: 0, milikSaya: null });
  });

  test("tempat contoh punya laporan contoh hanya untuk fasilitas yang ada datanya", () => {
    expect(buktiContoh("contoh-perpustakaan-ugm", "ramp").length).toBeGreaterThan(0);
    expect(buktiContoh("contoh-tidak-ada", "ramp")).toEqual([]);
  });
});

describe("KartuLaporan", () => {
  const laporan: LaporanBukti = {
    id: LAPORAN,
    pelapor: { nama: "Rizky A." },
    status: "terbatas",
    nilaiNumerik: null,
    catatan: "Ramp agak curam",
    statusModerasi: "aktif",
    dibuatPada: "2026-11-20T10:00:00+07:00",
    laporanSaya: false,
    verifikasi: { setuju: 4, sanggah: 1, milikSaya: "setuju" },
    foto: [],
  };
  const render = (l: LaporanBukti, sudahMasuk: boolean | null) =>
    renderToStaticMarkup(
      <KartuLaporan laporan={l} namaFitur="Ramp" sudahMasuk={sudahMasuk} tautanMasuk="/masuk" onVerifikasi={async () => ({ ok: true, verifikasi: l.verifikasi })} />,
    );

  test("pilihan pengguna ditandai aria-pressed dan teks Kamu setuju", () => {
    const html = render(laporan, true);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Kamu setuju");
    expect(html).toContain('role="group"');
  });

  test("pengunjung tanpa login diajak masuk, bukan diberi tombol", () => {
    const html = render(laporan, false);
    expect(html).toContain("Masuk untuk memverifikasi");
    expect(html).not.toContain("aria-pressed");
  });

  test("laporan sendiri tidak punya tombol verifikasi", () => {
    const html = render({ ...laporan, laporanSaya: true }, true);
    expect(html).toContain("Ini laporanmu");
    expect(html).not.toContain("aria-pressed");
  });

  test("laporan yang ditinjau moderator diberi keterangan", () => {
    expect(render({ ...laporan, statusModerasi: "perlu_tinjau" }, true)).toContain("sedang ditinjau moderator");
  });
});

describe("atribusi foto", () => {
  test("foto berlisensi terbuka membawa pembuat, lisensi, dan sumber", () => {
    const foto = (atribusi: Record<string, string | null>) =>
      keLaporanBukti(
        {
          report_id: LAPORAN,
          user_id: ORANG_LAIN,
          status_dilaporkan: "tersedia",
          nilai_numerik: null,
          catatan: null,
          status_moderasi: "aktif",
          dibuat_pada: "2026-12-01T10:00:00+07:00",
          users: { nama: "Nabil" },
          photos: [{ photo_id: "f", url_penyimpanan: "https://contoh.invalid/f.jpg", status_deteksi: "menunggu", ai_detections: [], ...atribusi }],
          verifications: [],
        },
        null,
      ).foto[0].atribusi;
    expect(foto({ atribusi_pembuat: "Budi", atribusi_lisensi: "CC BY-SA 4.0", atribusi_url: "https://commons.wikimedia.org/wiki/File:A.jpg" })).toEqual({
      pembuat: "Budi",
      lisensi: "CC BY-SA 4.0",
      url: "https://commons.wikimedia.org/wiki/File:A.jpg",
    });
    expect(foto({ atribusi_pembuat: null, atribusi_lisensi: null, atribusi_url: null })).toBeNull();
  });

  test("kredit tampil di bawah foto dengan tautan sumber yang terbuka di tab baru", () => {
    const html = renderToStaticMarkup(
      <GambarTempat src="/a.jpg" alt="Ramp" kredit={{ pembuat: "Budi", lisensi: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/" }} />,
    );
    expect(html).toContain("Foto: Budi, CC BY-SA 4.0");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(renderToStaticMarkup(<GambarTempat src="/a.jpg" alt="Ramp" />)).not.toContain("figcaption");
  });
});
