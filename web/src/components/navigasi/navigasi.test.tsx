import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { HeaderDesktop } from "./HeaderDesktop";
import { NavBawah } from "./NavBawah";
import { PratinjauPencocokan } from "@/components/tempat/PratinjauPencocokan";
import { KartuSkorKesesuaian } from "@/components/tempat/KartuSkorKesesuaian";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));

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

  test("pengguna yang sudah masuk melihat tombol Keluar", () => {
    const tombol = [...render(<HeaderDesktop sudahMasuk />).querySelectorAll("button")].map((b) => b.textContent);
    expect(tombol).toContain("Keluar");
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

describe("KartuSkorKesesuaian sebagai banner ajakan", () => {
  test("pengunjung belum masuk melihat ajakan cek kecocokan yang menuju alur masuk", () => {
    const wadah = render(
      <KartuSkorKesesuaian
        keadaan="belum-login"
        tautan={{ label: "Cek kecocokan", href: "/masuk?kembali=%2Ftempat%2Fa" }}
      />,
    );
    expect(wadah.querySelector("h2")?.textContent).toBe("Lihat kecocokan untukmu");
    expect(wadah.textContent).toContain("Bandingkan fasilitas dengan kebutuhan aksesibilitasmu.");
    const tautan = wadah.querySelector("a")!;
    expect(tautan.textContent).toBe("Cek kecocokan");
    expect(tautan.getAttribute("href")).toBe("/masuk?kembali=%2Ftempat%2Fa");
  });

  test("keadaan lain memakai judul dan deskripsinya sendiri", () => {
    const wadah = render(
      <KartuSkorKesesuaian keadaan="belum-profil" tautan={{ label: "Buat profil", href: "/p" }} />,
    );
    expect(wadah.querySelector("h2")?.textContent).toBe("Isi profil kebutuhan");
  });
});
