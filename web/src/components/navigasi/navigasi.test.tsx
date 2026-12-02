import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { HeaderDesktop } from "./HeaderDesktop";
import { NavBawah } from "./NavBawah";
import { PratinjauPencocokan } from "@/components/tempat/PratinjauPencocokan";

function render(elemen: React.ReactElement) {
  const wadah = document.createElement("div");
  wadah.innerHTML = renderToStaticMarkup(elemen);
  return wadah;
}

function teksTautan(wadah: HTMLElement) {
  return [...wadah.querySelectorAll("a")].map((a) => a.textContent?.trim());
}

describe("HeaderDesktop", () => {
  test("pengguna belum masuk tidak melihat menu Saya, tetapi melihat tombol Masuk", () => {
    const tautan = teksTautan(render(<HeaderDesktop />));
    expect(tautan).not.toContain("Saya");
    expect(tautan).toContain("Masuk");
  });

  test("pengguna yang sudah masuk melihat menu Saya tanpa tombol Masuk", () => {
    const tautan = teksTautan(render(<HeaderDesktop sudahMasuk />));
    expect(tautan).toContain("Saya");
    expect(tautan).not.toContain("Masuk");
  });

  test("kolom cari bisa disembunyikan untuk halaman yang sudah punya kolom cari utama", () => {
    expect(render(<HeaderDesktop />).querySelector("input[type=search]")).not.toBeNull();
    expect(render(<HeaderDesktop tampilkanCari={false} />).querySelector("input")).toBeNull();
  });

  test("menu aktif ditandai aria-current", () => {
    const aktif = render(<HeaderDesktop aktif="cari" />).querySelector("[aria-current=page]");
    expect(aktif?.textContent).toBe("Cari");
  });
});

describe("NavBawah", () => {
  test("item terakhir menjadi Masuk untuk pengguna yang belum masuk", () => {
    expect(teksTautan(render(<NavBawah />)).at(-1)).toBe("Masuk");
    expect(teksTautan(render(<NavBawah sudahMasuk />)).at(-1)).toBe("Saya");
  });
});

describe("PratinjauPencocokan", () => {
  test("ditandai sebagai ilustrasi dan memakai tabel dengan judul baris", () => {
    const wadah = render(<PratinjauPencocokan />);
    expect(wadah.textContent).toContain("Ilustrasi");
    expect(wadah.querySelector("caption")?.textContent).toContain("Ilustrasi");
    expect(wadah.querySelectorAll("tbody th[scope=row]")).toHaveLength(3);
  });

  test("setiap hasil kebutuhan ditulis sebagai teks, tidak hanya warna", () => {
    const teks = render(<PratinjauPencocokan />).textContent ?? "";
    expect(teks.match(/Terpenuhi/g)).toHaveLength(2);
    expect(teks).toContain("Sebagian");
    expect(teks).toContain("2 dari 3 kebutuhan terpenuhi, 1 sebagian");
  });
});
