import { describe, expect, test } from "vitest";
import { labelKategori } from "./kategori";

describe("labelKategori", () => {
  test("tag OpenStreetMap yang dikenal diterjemahkan", () => {
    expect(labelKategori("library")).toBe("Perpustakaan");
    expect(labelKategori("conference_centre")).toBe("Gedung pertemuan");
  });

  test("tag yang belum dipetakan tetap terbaca", () => {
    expect(labelKategori("bicycle_rental")).toBe("Bicycle rental");
  });

  test("kategori kosong tidak ditampilkan", () => {
    expect(labelKategori(null)).toBeNull();
    expect(labelKategori("")).toBeNull();
  });
});
