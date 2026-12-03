import { describe, expect, test, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { judulHalamanTempat, namaFitur } from "./judul";

describe("judul halaman tempat", () => {
  test("menggabungkan bagian dan melewati nama tempat yang kosong", () => {
    expect(judulHalamanTempat(["Bukti Ramp", "Perpustakaan UGM"])).toBe("Bukti Ramp · Perpustakaan UGM");
    expect(judulHalamanTempat(["Tambah laporan", null])).toBe("Tambah laporan");
  });

  test("nama fitur dari kode dan null untuk kode tidak dikenal", () => {
    expect(namaFitur("toilet_aksesibel")).toBe("Toilet aksesibel");
    expect(namaFitur("kolam")).toBeNull();
  });
});
