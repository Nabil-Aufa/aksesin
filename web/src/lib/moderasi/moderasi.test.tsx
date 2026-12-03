import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PanelTinjauan } from "@/components/moderasi/PanelTinjauan";
import { TandaKecocokan } from "@/components/moderasi/TandaKecocokan";
import { keItemModerasi } from "./server";
import { alasanTinjau, kecocokanDeteksi, skemaTanda, skemaUbahTempat, susunAlasanTanda, type ItemModerasi } from "./tipe";

const UUID = "cccccccc-0000-4000-8000-000000000003";

const tiruan = vi.hoisted(() => ({
  pengguna: null as { id: string } | null,
  moderator: false,
  pemilik: "bbbbbbbb-0000-4000-8000-000000000002" as string | null,
  galatSisip: null as { code: string } | null,
  diubah: 1,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: tiruan.pengguna } }) },
    rpc: async () => ({ data: tiruan.moderator, error: null }),
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: tiruan.pemilik ? { user_id: tiruan.pemilik, status_moderasi: "aktif" } : null, error: null }),
        }),
      }),
      insert: () => ({ select: () => ({ single: async () => ({ data: { flag_id: "t1" }, error: tiruan.galatSisip }) }) }),
      update: () => ({
        eq: () => ({
          select: async () => ({ data: Array.from({ length: tiruan.diubah }, () => ({ status_moderasi: "ditolak", status: "diabaikan", place_id: UUID, nama: "Baru", kategori: null, alamat: null })), error: null }),
        }),
      }),
    }),
  }),
}));

const ruteTanda = await import("@/app/api/laporan/[id]/tanda/route");
const ruteAntrean = await import("@/app/api/moderasi/laporan/route");
const ruteKeputusan = await import("@/app/api/moderasi/laporan/[id]/route");
const ruteStatusTanda = await import("@/app/api/moderasi/tanda/[id]/route");
const ruteTempat = await import("@/app/api/moderasi/tempat/[id]/route");
const konteks = (id: string) => ({ params: Promise.resolve({ id }) }) as never;
const minta = (body: unknown) => new Request("http://x", { method: "POST", body: JSON.stringify(body) });

const foto = (label: string[], status: "selesai" | "gagal" = "selesai") => ({
  id: "f",
  url: "https://contoh.invalid/f.jpg",
  statusDeteksi: status,
  atribusi: null,
  deteksi: label.map((l) => ({ label: l, keyakinan: 0.9, bbox: { x: 0, y: 0, w: 1, h: 1 } })),
});

describe("kecocokan deteksi", () => {
  test("ramp didukung label ramp dan dibantah jika tidak ada", () => {
    expect(kecocokanDeteksi("ramp", "tersedia", [foto(["ramp"])])).toBe("cocok");
    expect(kecocokanDeteksi("ramp", "tersedia", [foto(["tangga"])])).toBe("bertentangan");
  });

  test("tangga di foto membantah jalur bebas tangga", () => {
    expect(kecocokanDeteksi("jalur_bebas_tangga", "tersedia", [foto(["tangga"])])).toBe("bertentangan");
    expect(kecocokanDeteksi("jalur_bebas_tangga", "tersedia", [foto([])])).toBe("cocok");
  });

  test("tanpa foto, belum dideteksi, dan laporan tidak tersedia dibedakan", () => {
    expect(kecocokanDeteksi("ramp", "tersedia", [])).toBe("tanpa_foto");
    expect(kecocokanDeteksi("ramp", "tersedia", [foto([], "gagal")])).toBe("belum_dideteksi");
    expect(kecocokanDeteksi("ramp", "tidak_tersedia", [foto([])])).toBe("tidak_dinilai");
    expect(kecocokanDeteksi("lift", "tersedia", [foto([])])).toBe("tidak_dinilai");
  });

  test("alasan tinjau hanya menghitung tanda yang masih terbuka", () => {
    const tanda = (status: "terbuka" | "diabaikan") => ({ id: "t", pelapor: { nama: "A" }, alasan: "x", status, dibuatPada: "2026-12-01" });
    expect(alasanTinjau("bertentangan", [tanda("terbuka")])).toEqual(["ditandai_pengguna", "deteksi_bertentangan"]);
    expect(alasanTinjau("cocok", [tanda("diabaikan")])).toEqual([]);
  });
});

describe("validasi", () => {
  test("alasan tanda disusun dari pilihan dan keterangan", () => {
    expect(susunAlasanTanda("Konten tidak pantas", "  ")).toBe("Konten tidak pantas");
    expect(susunAlasanTanda("Foto tidak sesuai dengan fasilitas", "Ini foto parkiran")).toBe(
      "Foto tidak sesuai dengan fasilitas. Ini foto parkiran",
    );
    expect(skemaTanda.safeParse({ alasan: "abc" }).success).toBe(false);
  });

  test("ubah tempat wajib mengubah minimal satu kolom", () => {
    expect(skemaUbahTempat.safeParse({}).success).toBe(false);
    expect(skemaUbahTempat.safeParse({ nama: "Perpustakaan Pusat UGM" }).success).toBe(true);
    expect(skemaUbahTempat.safeParse({ nama: "  " }).success).toBe(false);
  });
});

describe("POST /api/laporan/{id}/tanda", () => {
  beforeEach(() => {
    tiruan.pengguna = { id: "aaaaaaaa-0000-4000-8000-000000000001" };
    tiruan.pemilik = "bbbbbbbb-0000-4000-8000-000000000002";
    tiruan.galatSisip = null;
  });

  test.each([
    ["tanpa sesi", () => (tiruan.pengguna = null), 401],
    ["alasan terlalu pendek", () => {}, 400, { alasan: "ab" }],
    ["laporan tidak ada", () => (tiruan.pemilik = null), 404],
    ["laporan sendiri", () => (tiruan.pemilik = "aaaaaaaa-0000-4000-8000-000000000001"), 403],
    ["tanda kedua", () => (tiruan.galatSisip = { code: "23505" }), 409],
    ["tanda sah", () => {}, 201],
  ])("%s", async (_, siapkan, status, body = { alasan: "Ramp sudah dibongkar" }) => {
    siapkan();
    expect((await ruteTanda.POST(minta(body), konteks(UUID))).status).toBe(status);
  });
});

describe("endpoint moderasi", () => {
  beforeEach(() => {
    tiruan.pengguna = { id: "cccccccc-0000-4000-8000-000000000009" };
    tiruan.moderator = false;
    tiruan.diubah = 1;
  });

  test("pengguna biasa mendapat 403 di semua endpoint moderasi", async () => {
    const hasil = await Promise.all([
      ruteAntrean.GET(new Request("http://x/api/moderasi/laporan")),
      ruteKeputusan.PATCH(minta({ keputusan: "ditolak" }), konteks(UUID)),
      ruteStatusTanda.PATCH(minta({ status: "diabaikan" }), konteks(UUID)),
      ruteTempat.PATCH(minta({ nama: "Baru" }), konteks(UUID)),
    ]);
    expect(hasil.map((r) => r.status)).toEqual([403, 403, 403, 403]);
  });

  test("tanpa sesi mendapat 401", async () => {
    tiruan.pengguna = null;
    expect((await ruteKeputusan.PATCH(minta({ keputusan: "ditolak" }), konteks(UUID))).status).toBe(401);
  });

  test("moderator dapat memutuskan, mengubah tanda, dan mengubah tempat", async () => {
    tiruan.moderator = true;
    expect((await ruteKeputusan.PATCH(minta({ keputusan: "ditolak" }), konteks(UUID))).status).toBe(200);
    expect((await ruteStatusTanda.PATCH(minta({ status: "diabaikan" }), konteks(UUID))).status).toBe(200);
    expect((await ruteTempat.PATCH(minta({ nama: "Baru" }), konteks(UUID))).status).toBe(200);
  });

  test("moderator mendapat 400 untuk isian salah dan 404 untuk data yang tidak ada", async () => {
    tiruan.moderator = true;
    expect((await ruteKeputusan.PATCH(minta({ keputusan: "hapus" }), konteks(UUID))).status).toBe(400);
    expect((await ruteTempat.PATCH(minta({}), konteks(UUID))).status).toBe(400);
    expect((await ruteAntrean.GET(new Request("http://x/api/moderasi/laporan?status=semua"))).status).toBe(400);
    tiruan.diubah = 0;
    expect((await ruteKeputusan.PATCH(minta({ keputusan: "disetujui" }), konteks(UUID))).status).toBe(404);
  });
});

describe("tampilan tinjauan", () => {
  const item: ItemModerasi = keItemModerasi(
    {
      report_id: UUID,
      user_id: "u",
      place_id: "p",
      feature_type_id: 3,
      status_dilaporkan: "tersedia",
      nilai_numerik: null,
      catatan: "Ramp di pintu utama",
      status_moderasi: "perlu_tinjau",
      dibuat_pada: "2026-12-01T10:00:00+07:00",
      users: { nama: "Nayla T." },
      places: { place_id: "p", nama: "Perpustakaan UGM" },
      feature_types: { kode: "ramp", nama: "Ramp atau jalur landai" },
      photos: [{ photo_id: "f", url_penyimpanan: "https://contoh.invalid/f.jpg", status_deteksi: "selesai", ai_detections: [{ label_kelas: "tangga", nilai_keyakinan: 0.88, bbox_x: 0.1, bbox_y: 0.1, bbox_w: 0.5, bbox_h: 0.5 }] }],
      verifications: [],
      flags: [{ flag_id: "t1", alasan: "Foto tidak sesuai dengan fasilitas", status: "terbuka", dibuat_pada: "2026-12-02T10:00:00+07:00", users: { nama: "Rizky A." } }],
    },
    { place_id: "p", feature_type_id: 3, status: "terbatas", nilai_numerik: null, terakhir_diverifikasi: "2026-10-01T00:00:00+07:00" },
    "moderator",
  );

  test("item menggabungkan alasan tinjau, tanda, dan data saat ini", () => {
    expect(item.alasanTinjau).toEqual(["ditandai_pengguna", "deteksi_bertentangan"]);
    expect(item.fitur.nama).toBe("Ramp");
    expect(item.tanda[0].pelapor.nama).toBe("Rizky A.");
    expect(item.fasilitasSaatIni?.status).toBe("terbatas");
  });

  test("panel menampilkan alasan, tanda, perbandingan, dan tombol keputusan", () => {
    const html = renderToStaticMarkup(
      <PanelTinjauan item={item} memutuskan={null} onPutuskan={() => {}} onAbaikanTanda={async () => ({ ok: true, data: null })} onUbahTempat={async () => ({ ok: true, data: null })} />,
    );
    expect(html).toContain("Ramp · Perpustakaan UGM");
    expect(html).toContain("Deteksi bertentangan");
    expect(html).toContain("Ditandai pengguna (1)");
    expect(html).toContain("tangga 88%");
    expect(html).toContain("Abaikan tanda");
    expect(html).toContain("Tolak laporan");
    expect(html).toContain("Tetap setujui");
  });

  test("tanda antrean memakai ikon dan teks", () => {
    const html = renderToStaticMarkup(<TandaKecocokan item={item} />);
    expect(html).toContain("Bertentangan");
    expect(html).toContain("<svg");
  });
});
