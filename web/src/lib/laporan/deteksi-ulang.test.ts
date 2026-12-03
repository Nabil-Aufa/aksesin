import { beforeEach, describe, expect, test, vi } from "vitest";

const LAPORAN = "c0000000-0000-4000-8000-000000000001";
const PELAPOR = "a0000000-0000-4000-8000-000000000001";
const ORANG_LAIN = "a0000000-0000-4000-8000-000000000002";

const tiruan = vi.hoisted(() => ({
  pengguna: null as string | null,
  moderator: false,
  pemilik: null as string | null,
  foto: [] as { photo_id: string; url_penyimpanan: string }[],
  diproses: vi.fn(),
}));

function kueri(hasil: () => unknown) {
  const rantai = {
    eq: () => rantai,
    in: async () => ({ data: hasil(), error: null }),
    maybeSingle: async () => ({ data: hasil(), error: null }),
  };
  return rantai;
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: tiruan.pengguna ? { id: tiruan.pengguna } : null } }) },
    rpc: async () => ({ data: tiruan.moderator, error: null }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (tabel: string) => ({
      select: () =>
        tabel === "reports"
          ? kueri(() => (tiruan.pemilik ? { user_id: tiruan.pemilik } : null))
          : kueri(() => tiruan.foto),
    }),
  }),
}));

vi.mock("@/lib/laporan/ai", () => ({
  deteksiFotoLaporan: async (foto: { id: string; url: string }[]) => {
    tiruan.diproses(foto);
    return foto.map((f) => ({ id: f.id, statusDeteksi: "selesai", deteksi: [] }));
  },
}));

const { POST } = await import("@/app/api/laporan/[id]/deteksi-ulang/route");
const panggil = (id = LAPORAN) =>
  POST(new Request(`http://localhost/api/laporan/${id}/deteksi-ulang`, { method: "POST" }), {
    params: Promise.resolve({ id }),
  } as never);

describe("POST /api/laporan/[id]/deteksi-ulang", () => {
  beforeEach(() => {
    tiruan.pengguna = PELAPOR;
    tiruan.moderator = false;
    tiruan.pemilik = PELAPOR;
    tiruan.foto = [{ photo_id: "foto-1", url_penyimpanan: "https://contoh.supabase.co/a.jpg" }];
    tiruan.diproses.mockClear();
  });

  test("menolak pengguna yang belum masuk", async () => {
    tiruan.pengguna = null;
    expect((await panggil()).status).toBe(401);
  });

  test("mengembalikan 404 untuk id bukan uuid atau laporan yang tidak ada", async () => {
    expect((await panggil("bukan-uuid")).status).toBe(404);
    tiruan.pemilik = null;
    expect((await panggil()).status).toBe(404);
  });

  test("menolak pengguna yang bukan pelapor dan bukan moderator", async () => {
    tiruan.pengguna = ORANG_LAIN;
    const respons = await panggil();
    expect(respons.status).toBe(403);
    expect((await respons.json()).galat.kode).toBe("TIDAK_DIIZINKAN");
    expect(tiruan.diproses).not.toHaveBeenCalled();
  });

  test("pelapor menjalankan ulang deteksi foto yang gagal atau menunggu", async () => {
    const respons = await panggil();
    expect(respons.status).toBe(200);
    expect(await respons.json()).toEqual({ foto: [{ id: "foto-1", statusDeteksi: "selesai", deteksi: [] }] });
    expect(tiruan.diproses).toHaveBeenCalledWith([{ id: "foto-1", url: "https://contoh.supabase.co/a.jpg" }]);
  });

  test("moderator dapat menjalankan deteksi ulang laporan orang lain", async () => {
    tiruan.pengguna = ORANG_LAIN;
    tiruan.moderator = true;
    expect((await panggil()).status).toBe(200);
  });
});
