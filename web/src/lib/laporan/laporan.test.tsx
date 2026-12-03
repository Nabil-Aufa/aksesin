import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { FormulirLaporan } from "@/components/laporan/FormulirLaporan";
import { HasilLaporan } from "@/components/laporan/HasilLaporan";
import { kalimatKecocokan } from "./deteksi";
import { periksaBerkas, ukuranBaru, type PengunggahFoto } from "./foto";
import { galatPerKolom, skemaLaporan } from "./skema";

const ID_PENGGUNA = "11111111-1111-4111-8111-111111111111";
const ID_TEMPAT = "22222222-2222-4222-8222-222222222222";

const tiruan = vi.hoisted(() => ({
  pengguna: null as { id: string } | null,
  fileAda: true,
  tempatAda: true,
  sisip: vi.fn(),
  hapus: vi.fn(),
  deteksi: vi.fn(),
  statusTerkini: "aktif" as string | null,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: tiruan.pengguna } }) },
    storage: {
      from: () => ({
        exists: async () => ({ data: tiruan.fileAda, error: null }),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://contoh.supabase.co/foto-laporan/${path}` } }),
      }),
    },
    from: (tabel: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: tiruan.tempatAda ? { place_id: ID_TEMPAT } : null, error: null }),
          single: async () => ({ data: { feature_type_id: 2 }, error: null }),
        }),
      }),
      insert: (baris: unknown) => {
        tiruan.sisip(tabel, baris);
        const data =
          tabel === "reports"
            ? { report_id: "laporan-1", status_moderasi: "aktif" }
            : (baris as unknown[]).map((_, i) => ({ photo_id: `foto-${i}`, url_penyimpanan: `https://contoh.supabase.co/foto-${i}.jpg` }));
        return { select: () => (tabel === "reports" ? { single: async () => ({ data, error: null }) } : Promise.resolve({ data, error: null })) };
      },
      delete: () => ({ eq: async () => tiruan.hapus(tabel) }),
    }),
  }),
}));

vi.mock("@/lib/laporan/ai", () => ({
  deteksiFotoLaporan: async (foto: { id: string; url: string }[]) => {
    tiruan.deteksi(foto);
    return foto.map((f) => ({
      id: f.id,
      statusDeteksi: "selesai",
      deteksi: [{ label: "pintu", keyakinan: 0.9, bbox: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 } }],
    }));
  },
  statusModerasiTerkini: async () => tiruan.statusTerkini,
}));

const { POST } = await import("@/app/api/laporan/route");

function isianSah(lain: Record<string, unknown> = {}) {
  return {
    tempatId: ID_TEMPAT,
    kodeFitur: "lebar_pintu",
    status: "tersedia",
    nilaiNumerik: 90,
    catatan: "",
    foto: [{ path: `${ID_PENGGUNA}/a.jpg`, namaBerkas: "IMG_1.jpg", ukuranByte: 1000 }],
    ...lain,
  };
}

function minta(isi: unknown) {
  return new Request("http://localhost/api/laporan", { method: "POST", body: JSON.stringify(isi) });
}

describe("skemaLaporan", () => {
  test("isian lengkap lolos dan catatan kosong menjadi null", () => {
    const hasil = skemaLaporan.parse(isianSah());
    expect(hasil.catatan).toBeNull();
  });

  test("status tidak_diketahui ditolak", () => {
    expect(skemaLaporan.safeParse(isianSah({ status: "tidak_diketahui" })).success).toBe(false);
  });

  test("nilai numerik wajib untuk lebar pintu dan akses masuk", () => {
    const pintu = skemaLaporan.safeParse(isianSah({ nilaiNumerik: null }));
    expect(pintu.success || galatPerKolom(pintu.error).nilaiNumerik).toBe("Lebar pintu wajib diisi dengan angka");
    const masuk = skemaLaporan.safeParse(isianSah({ kodeFitur: "akses_masuk", nilaiNumerik: 101 }));
    expect(masuk.success || galatPerKolom(masuk.error).nilaiNumerik).toBe("Tinggi undakan tertinggi harus antara 0 dan 100 cm");
  });

  test("lebar pintu di luar 30 sampai 300 cm ditolak", () => {
    expect(skemaLaporan.safeParse(isianSah({ nilaiNumerik: 29 })).success).toBe(false);
    expect(skemaLaporan.safeParse(isianSah({ nilaiNumerik: 300 })).success).toBe(true);
    expect(skemaLaporan.safeParse(isianSah({ nilaiNumerik: 90.25 })).success).toBe(false);
  });

  test("fasilitas tanpa ukuran harus bernilai null", () => {
    expect(skemaLaporan.safeParse(isianSah({ kodeFitur: "ramp", nilaiNumerik: null })).success).toBe(true);
    expect(skemaLaporan.safeParse(isianSah({ kodeFitur: "ramp", nilaiNumerik: 10 })).success).toBe(false);
  });

  test("paling banyak 5 foto dan masing-masing paling besar 5 MB", () => {
    const foto = (n: number, ukuranByte = 1000) =>
      Array.from({ length: n }, (_, i) => ({ path: `${ID_PENGGUNA}/${i}.jpg`, namaBerkas: `${i}.jpg`, ukuranByte }));
    expect(skemaLaporan.safeParse(isianSah({ foto: foto(5) })).success).toBe(true);
    expect(skemaLaporan.safeParse(isianSah({ foto: foto(6) })).success).toBe(false);
    expect(skemaLaporan.safeParse(isianSah({ foto: foto(1, 5 * 1024 * 1024 + 1) })).success).toBe(false);
  });

  test("catatan lebih dari 500 karakter ditolak", () => {
    expect(skemaLaporan.safeParse(isianSah({ catatan: "a".repeat(501) })).success).toBe(false);
  });
});

describe("pemrosesan foto", () => {
  test("sisi terpanjang diperkecil menjadi 1600 px dengan rasio tetap", () => {
    expect(ukuranBaru(4000, 3000)).toEqual({ lebar: 1600, tinggi: 1200 });
    expect(ukuranBaru(3000, 4000)).toEqual({ lebar: 1200, tinggi: 1600 });
    expect(ukuranBaru(800, 600)).toEqual({ lebar: 800, tinggi: 600 });
  });

  test("hanya JPG, PNG, dan WebP yang diterima", () => {
    expect(periksaBerkas({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(periksaBerkas({ type: "image/webp", size: 1000 })).toBeNull();
    expect(periksaBerkas({ type: "image/gif", size: 1000 })).toBe("Format foto harus JPG, PNG, atau WebP");
    expect(periksaBerkas({ type: "image/heic", size: 1000 })).not.toBeNull();
    expect(periksaBerkas({ type: "image/jpeg", size: 31 * 1024 * 1024 })).not.toBeNull();
  });
});

describe("kalimatKecocokan", () => {
  const deteksi = (label: string, keyakinan: number) => ({ label, keyakinan, bbox: { x: 0, y: 0, w: 1, h: 1 } });

  test("ambang sama dengan fungsi kecocokan_deteksi di basis data", () => {
    expect(kalimatKecocokan("ramp", "tersedia", [deteksi("ramp", 0.6)])).toBe("Cocok dengan laporanmu.");
    expect(kalimatKecocokan("ramp", "tersedia", [deteksi("ramp", 0.5)])).toContain("tetap tersimpan dan diverifikasi");
    expect(kalimatKecocokan("lebar_pintu", "tersedia", [deteksi("pintu", 0.94)])).toBe("Cocok dengan laporanmu.");
    expect(kalimatKecocokan("jalur_bebas_tangga", "tidak_tersedia", [deteksi("tangga", 0.87)])).toBe("Cocok dengan laporanmu.");
  });

  test("ramp tidak terlihat tidak pernah dianggap bertentangan", () => {
    expect(kalimatKecocokan("ramp", "tersedia", [])).toContain("tetap tersimpan dan diverifikasi");
    expect(kalimatKecocokan("ramp", "tidak_tersedia", [deteksi("ramp", 0.8)])).toContain("Belum cocok");
  });

  test("deteksi yang bertentangan menyebut peninjauan moderator", () => {
    expect(kalimatKecocokan("jalur_bebas_tangga", "tersedia", [deteksi("tangga", 0.8)])).toContain("ditinjau moderator");
    expect(kalimatKecocokan("toilet_aksesibel", "tersedia", [])).toContain("ditinjau moderator");
    expect(kalimatKecocokan("lift", "tersedia", [deteksi("pintu", 0.9)])).toBe(
      "Laporanmu tetap tersimpan dan diverifikasi pengguna lain.",
    );
  });
});


describe("POST /api/laporan", () => {
  beforeEach(() => {
    tiruan.pengguna = { id: ID_PENGGUNA };
    tiruan.fileAda = true;
    tiruan.tempatAda = true;
    tiruan.sisip.mockReset();
    tiruan.hapus.mockReset();
  });

  test("tanpa sesi mengembalikan 401", async () => {
    tiruan.pengguna = null;
    const respons = await POST(minta(isianSah()));
    expect(respons.status).toBe(401);
    expect((await respons.json()).galat.kode).toBe("TIDAK_TERAUTENTIKASI");
  });

  test("isian tidak sah mengembalikan 400 dengan pesan per kolom", async () => {
    const respons = await POST(minta(isianSah({ status: "tidak_diketahui", nilaiNumerik: null })));
    const isi = await respons.json();
    expect(respons.status).toBe(400);
    expect(Object.keys(isi.galat.detail).sort()).toEqual(["nilaiNumerik", "status"]);
  });

  test("foto milik pengguna lain ditolak", async () => {
    const respons = await POST(
      minta(isianSah({ foto: [{ path: "orang-lain/a.jpg", namaBerkas: "a.jpg", ukuranByte: 10 }] })),
    );
    expect(respons.status).toBe(400);
    expect((await respons.json()).galat.detail.foto).toBeDefined();
    expect(tiruan.sisip).not.toHaveBeenCalled();
  });

  test("foto yang tidak ada di bucket ditolak", async () => {
    tiruan.fileAda = false;
    const respons = await POST(minta(isianSah()));
    expect(respons.status).toBe(400);
    expect(tiruan.sisip).not.toHaveBeenCalled();
  });

  test("tempat yang tidak ada mengembalikan 404", async () => {
    tiruan.tempatAda = false;
    expect((await POST(minta(isianSah()))).status).toBe(404);
  });

  test("status moderasi di respons mengikuti hasil pemeriksaan deteksi", async () => {
    tiruan.statusTerkini = "perlu_tinjau";
    const respons = await POST(minta(isianSah()));
    tiruan.statusTerkini = "aktif";
    expect((await respons.json()).statusModerasi).toBe("perlu_tinjau");
    expect(tiruan.deteksi).toHaveBeenCalledWith([{ id: "foto-0", url: "https://contoh.supabase.co/foto-0.jpg" }]);
  });

  test("isian sah menyimpan laporan dan foto lalu mengembalikan 201", async () => {
    const respons = await POST(minta(isianSah({ catatan: "  Pintu samping  " })));
    expect(respons.status).toBe(201);
    expect(await respons.json()).toEqual({
      id: "laporan-1",
      statusModerasi: "aktif",
      foto: [
        {
          id: "foto-0",
          statusDeteksi: "selesai",
          deteksi: [{ label: "pintu", keyakinan: 0.9, bbox: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 } }],
        },
      ],
    });
    expect(tiruan.sisip).toHaveBeenCalledWith("reports", {
      place_id: ID_TEMPAT,
      user_id: ID_PENGGUNA,
      feature_type_id: 2,
      status_dilaporkan: "tersedia",
      nilai_numerik: 90,
      catatan: "Pintu samping",
    });
    expect(tiruan.sisip).toHaveBeenCalledWith("photos", [
      {
        report_id: "laporan-1",
        url_penyimpanan: `https://contoh.supabase.co/foto-laporan/${ID_PENGGUNA}/a.jpg`,
        nama_berkas: "IMG_1.jpg",
        ukuran_byte: 1000,
      },
    ]);
  });
});

const pengunggahDiam: PengunggahFoto = { unggah: async () => "x", hapus: async () => {} };

function renderFormulir(fiturAwal: "lebar_pintu" | "ramp" | null) {
  return renderToStaticMarkup(
    <FormulirLaporan
      tempat={{ id: ID_TEMPAT, nama: "Perpustakaan UGM" }}
      fiturAwal={fiturAwal}
      tautanBatal="/tempat/x"
      pengunggah={pengunggahDiam}
      onKirim={async () => ({ ok: false, galat: {} })}
      onTerkirim={() => {}}
    />,
  );
}

describe("FormulirLaporan", () => {
  test("kolom ukuran hanya muncul untuk fasilitas berukuran, dengan satuan cm", () => {
    expect(renderFormulir("lebar_pintu")).toContain("Lebar pintu (cm)");
    expect(renderFormulir("lebar_pintu")).toContain("4. Foto bukti");
    expect(renderFormulir("ramp")).not.toContain('id="kolom-nilai"');
    expect(renderFormulir("ramp")).toContain("3. Foto bukti");
  });

  test("tujuh fasilitas dan tiga kondisi memakai radio di dalam fieldset", () => {
    const html = renderFormulir(null);
    expect(html.match(/name="kodeFitur"/g)).toHaveLength(7);
    expect(html.match(/name="status"/g)).toHaveLength(3);
    expect(html).not.toContain("Tidak tahu");
    expect(html).toContain("<legend");
  });

  test("tombol foto memakai kamera belakang dan hanya menerima format yang didukung", () => {
    const html = renderFormulir(null);
    expect(html).toContain('capture="environment"');
    expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
    expect(html).toContain("5 slot tersisa");
  });
});

describe("HasilLaporan", () => {
  test("foto yang gagal dideteksi menjelaskan bahwa laporan tetap tersimpan", () => {
    const html = renderToStaticMarkup(
      <HasilLaporan
        data={{
          laporan: {
            id: "l1",
            statusModerasi: "aktif",
            foto: [
              { id: "f1", statusDeteksi: "selesai", deteksi: [{ label: "pintu", keyakinan: 0.94, bbox: { x: 0, y: 0, w: 1, h: 1 } }] },
              { id: "f2", statusDeteksi: "gagal", deteksi: [] },
            ],
          },
          isian: { tempatId: ID_TEMPAT, kodeFitur: "lebar_pintu", status: "tersedia", nilaiNumerik: 90, catatan: null, foto: [] },
          foto: [],
        }}
        namaTempat="Perpustakaan UGM"
        tautanDetail="/tempat/x"
        onLaporLagi={() => {}}
        onDeteksiUlang={async () => []}
      />,
    );
    expect(html).toContain("Laporan terkirim. Terima kasih!");
    expect(html).toContain("Deteksi selesai");
    expect(html).toContain("Deteksi gagal");
    expect(html).toContain("Layanan AI sedang tidak tersedia. Fotomu tetap tersimpan bersama laporan.");
    expect(html).toContain("Coba deteksi ulang");
  });
});
