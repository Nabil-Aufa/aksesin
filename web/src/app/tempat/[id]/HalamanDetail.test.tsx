import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { detailContoh } from "@/lib/tempat/detail";
import { IsiDetail } from "./HalamanDetail";

function render(idTempat: string) {
  const wadah = document.createElement("div");
  wadah.innerHTML = renderToStaticMarkup(<IsiDetail data={detailContoh(idTempat)!} kesesuaian={{ jenis: "belum-login" }} />);
  return wadah;
}

describe("IsiDetail", () => {
  test("tempat dengan data menampilkan ajakan cek kecocokan menuju alur masuk", () => {
    const wadah = render("contoh-perpustakaan-ugm");
    expect(wadah.textContent).toContain("Lihat kecocokan untukmu");
    const cek = [...wadah.querySelectorAll("a")].find((a) => a.textContent === "Cek kecocokan");
    expect(cek?.getAttribute("href")).toBe(
      `/masuk?kembali=${encodeURIComponent("/tempat/contoh-perpustakaan-ugm")}`,
    );
    expect(wadah.textContent).not.toContain("Belum ada informasi aksesibilitas");
  });

  test("tempat tanpa data menyembunyikan ajakan kecocokan dan menampilkan keadaan kosong", () => {
    const teks = render(`contoh-impor-${encodeURIComponent("osm:node/1008")}`).textContent;
    expect(teks).not.toContain("Lihat kecocokan untukmu");
    expect(teks).toContain("Belum ada informasi aksesibilitas");
    expect(teks).toContain(
      "Kecocokan tempat ini belum dapat dihitung. Pernah berkunjung ke sini? Bantu lengkapi informasinya.",
    );
    expect(teks).toContain("Tambah laporan");
  });
});
