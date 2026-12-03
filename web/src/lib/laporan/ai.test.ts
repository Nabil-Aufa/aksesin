import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const tiruan = vi.hoisted(() => ({
  sisip: [] as unknown[],
  status: [] as { status: string; id: unknown }[],
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (tabel: string) => ({
      insert: async (baris: unknown) => {
        tiruan.sisip.push({ tabel, baris });
        return { error: null };
      },
      update: (nilai: { status_deteksi: string }) => ({
        eq: async (_kolom: string, id: unknown) => {
          tiruan.status.push({ status: nilai.status_deteksi, id });
          return { error: null };
        },
        in: async (_kolom: string, id: unknown) => {
          tiruan.status.push({ status: nilai.status_deteksi, id });
          return { error: null };
        },
      }),
    }),
  }),
}));

const { deteksiFotoLaporan } = await import("./ai");
const foto = [{ id: "foto-1", url: "https://contoh.supabase.co/a.jpg" }];

describe("deteksiFotoLaporan", () => {
  beforeEach(() => {
    tiruan.sisip = [];
    tiruan.status = [];
    vi.stubEnv("AI_SERVICE_URL", "https://ai.contoh.test/");
    vi.stubEnv("AI_SERVICE_API_KEY", "kunci-uji");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("menyimpan deteksi lalu menandai foto selesai", async () => {
    const ambil = vi.fn(async () =>
      Response.json({
        versiModel: "uji-v1",
        deteksi: [{ label: "ramp", keyakinan: 0.8, bbox: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 } }],
      }),
    );
    vi.stubGlobal("fetch", ambil);

    const hasil = await deteksiFotoLaporan(foto);

    expect(ambil).toHaveBeenCalledWith(
      "https://ai.contoh.test/deteksi",
      expect.objectContaining({ headers: expect.objectContaining({ "X-Api-Key": "kunci-uji" }) }),
    );
    expect(hasil[0].statusDeteksi).toBe("selesai");
    expect(tiruan.sisip).toEqual([
      {
        tabel: "ai_detections",
        baris: [
          {
            photo_id: "foto-1",
            label_kelas: "ramp",
            nilai_keyakinan: 0.8,
            bbox_x: 0.1,
            bbox_y: 0.2,
            bbox_w: 0.3,
            bbox_h: 0.4,
            versi_model: "uji-v1",
          },
        ],
      },
    ]);
    expect(tiruan.status).toEqual([{ status: "selesai", id: "foto-1" }]);
  });

  test("layanan AI mati membuat foto gagal tanpa melempar galat", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("ECONNREFUSED"))));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const hasil = await deteksiFotoLaporan(foto);

    expect(hasil).toEqual([{ id: "foto-1", statusDeteksi: "gagal", deteksi: [] }]);
    expect(tiruan.status).toEqual([{ status: "gagal", id: "foto-1" }]);
  });

  test("tanpa konfigurasi layanan AI semua foto langsung gagal", async () => {
    vi.stubEnv("AI_SERVICE_URL", "");
    const ambil = vi.fn();
    vi.stubGlobal("fetch", ambil);

    const hasil = await deteksiFotoLaporan(foto);

    expect(ambil).not.toHaveBeenCalled();
    expect(hasil[0].statusDeteksi).toBe("gagal");
  });
});
