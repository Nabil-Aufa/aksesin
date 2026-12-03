import { describe, expect, test } from "vitest";
import nominatim from "./fixture/nominatim-perpustakaan.json";
import overpassLengkap from "./fixture/overpass-perpustakaan.json";
import overpassTanpaTag from "./fixture/overpass-tanpa-tag.json";
import {
  CONFIDENCE_OSM,
  dariElemenOverpass,
  dariHasilNominatim,
  dariLookupNominatim,
  petakanTagOsm,
  uraiSumberEksternalId,
  type ElemenOverpass,
  type HasilNominatim,
} from "./osm";

function fitur(tags: Record<string, string>, kode: string) {
  return petakanTagOsm(tags).find((f) => f.kode === kode)!;
}

describe("uraiSumberEksternalId", () => {
  test("menerima node, way, dan relation", () => {
    expect(uraiSumberEksternalId("osm:node/123")).toEqual({ tipe: "node", id: 123 });
    expect(uraiSumberEksternalId("osm:relation/9")).toEqual({ tipe: "relation", id: 9 });
  });

  test("menolak format lain", () => {
    expect(uraiSumberEksternalId("osm:area/1")).toBeNull();
    expect(uraiSumberEksternalId("node/1")).toBeNull();
    expect(uraiSumberEksternalId("osm:node/1; out;")).toBeNull();
  });
});

describe("petakanTagOsm", () => {
  test("selalu menghasilkan tujuh fitur", () => {
    expect(petakanTagOsm({})).toHaveLength(7);
    expect(petakanTagOsm({}).every((f) => f.status === "tidak_diketahui" && f.nilaiConfidence === 0)).toBe(true);
  });

  test("wheelchair memetakan akses masuk", () => {
    expect(fitur({ wheelchair: "yes" }, "akses_masuk")).toMatchObject({ status: "tersedia", nilaiNumerik: 0 });
    expect(fitur({ wheelchair: "limited" }, "akses_masuk")).toMatchObject({ status: "terbatas", nilaiNumerik: null });
    expect(fitur({ wheelchair: "no" }, "akses_masuk").status).toBe("tidak_tersedia");
  });

  test("step_count lebih dari nol berarti jalur tidak bebas tangga", () => {
    expect(fitur({ step_count: "3" }, "jalur_bebas_tangga").status).toBe("tidak_tersedia");
    expect(fitur({ step_count: "0" }, "jalur_bebas_tangga").status).toBe("tidak_diketahui");
  });

  test("door:width dalam meter dikonversi ke cm", () => {
    expect(fitur({ "door:width": "0.9" }, "lebar_pintu")).toMatchObject({ status: "tersedia", nilaiNumerik: 90 });
    expect(fitur({ "door:width": "85 cm" }, "lebar_pintu").nilaiNumerik).toBe(85);
    expect(fitur({ "door:width": "lebar" }, "lebar_pintu").status).toBe("tidak_diketahui");
  });

  test("ramp, toilet, dan parkir memakai yes atau no", () => {
    expect(fitur({ "ramp:wheelchair": "no" }, "ramp").status).toBe("tidak_tersedia");
    expect(fitur({ "toilets:wheelchair": "yes" }, "toilet_aksesibel").status).toBe("tersedia");
    expect(fitur({ "capacity:disabled": "2" }, "parkir_aksesibel").status).toBe("tersedia");
    expect(fitur({ "capacity:disabled": "no" }, "parkir_aksesibel").status).toBe("tidak_tersedia");
  });

  test("fitur yang diketahui mendapat confidence awal OSM", () => {
    expect(fitur({ wheelchair: "yes" }, "akses_masuk").nilaiConfidence).toBe(CONFIDENCE_OSM);
    expect(fitur({ wheelchair: "yes" }, "lift").nilaiConfidence).toBe(0);
  });
});

describe("dariElemenOverpass", () => {
  test("memetakan way beserta titik tengah dan alamat", () => {
    const tempat = dariElemenOverpass(overpassLengkap.elements[0] as ElemenOverpass)!;
    expect(tempat).toMatchObject({
      sumberEksternalId: "osm:way/123456789",
      nama: "Perpustakaan UGM",
      kategori: "library",
      alamat: "Jalan Tri Dharma, Sleman",
      latitude: -7.7713,
      longitude: 110.3775,
    });
    const status = Object.fromEntries(tempat.fitur.map((f) => [f.kode, f.status]));
    expect(status).toEqual({
      akses_masuk: "tersedia",
      lebar_pintu: "tersedia",
      ramp: "tersedia",
      jalur_bebas_tangga: "tidak_diketahui",
      toilet_aksesibel: "tidak_tersedia",
      lift: "tidak_diketahui",
      parkir_aksesibel: "tersedia",
    });
  });

  test("memetakan node dengan akses terbatas dan anak tangga", () => {
    const tempat = dariElemenOverpass(overpassTanpaTag.elements[0] as ElemenOverpass)!;
    expect(tempat.sumberEksternalId).toBe("osm:node/987654321");
    expect(tempat.alamat).toBeNull();
    expect(tempat.fitur.find((f) => f.kode === "akses_masuk")!.status).toBe("terbatas");
    expect(tempat.fitur.find((f) => f.kode === "jalur_bebas_tangga")!.status).toBe("tidak_tersedia");
  });

  test("elemen tanpa nama tidak diimpor", () => {
    expect(dariElemenOverpass({ type: "node", id: 1, lat: 0, lon: 0, tags: {} })).toBeNull();
  });
});

describe("dariHasilNominatim", () => {
  test("memetakan ke ringkasan tempat yang belum diimpor", () => {
    const [pertama, kedua] = (nominatim as HasilNominatim[]).map(dariHasilNominatim);
    expect(pertama).toMatchObject({
      id: null,
      sumberEksternalId: "osm:way/123456789",
      nama: "Perpustakaan UGM",
      kategori: "library",
      alamat: "Jalan Tri Dharma, Bulaksumur, Sleman",
      sudahDiimpor: false,
      kesesuaian: null,
    });
    expect(kedua).toMatchObject({ nama: "Perpustakaan Kota", kategori: null, alamat: "Kotabaru, Yogyakarta, Indonesia" });
  });
});

describe("dariLookupNominatim", () => {
  test("extratags dan kategori dipakai sebagai tag", () => {
    const elemen = dariLookupNominatim({
      osm_type: "way",
      osm_id: 121883365,
      lat: "-7.7658945",
      lon: "110.3724387",
      category: "amenity",
      type: "library",
      name: "Perpustakaan Fakultas Teknik UGM",
      display_name: "Perpustakaan Fakultas Teknik UGM, Jalan Teknika, Sleman",
      extratags: { building: "university", wheelchair: "yes" },
    })!;
    const tempat = dariElemenOverpass(elemen)!;
    expect(tempat).toMatchObject({
      sumberEksternalId: "osm:way/121883365",
      nama: "Perpustakaan Fakultas Teknik UGM",
      kategori: "library",
      alamat: "Jalan Teknika, Sleman",
      latitude: -7.7658945,
    });
    expect(tempat.fitur.find((f) => f.kode === "akses_masuk")!.status).toBe("tersedia");
  });
});
