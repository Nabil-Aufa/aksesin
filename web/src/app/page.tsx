import Link from "next/link";
import { BadgeCheck, Ruler, ScanEye, type LucideIcon } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { BerandaInteraktif } from "./BerandaInteraktif";

const langkah: { nomor: string; ikon: LucideIcon; judul: string; isi: string }[] = [
  {
    nomor: "01",
    ikon: Ruler,
    judul: "Diukur",
    isi: "Kontributor mencatat tinggi undakan dan lebar pintu dalam cm, lengkap dengan foto.",
  },
  {
    nomor: "02",
    ikon: ScanEye,
    judul: "Dicek AI",
    isi: "Foto dianalisis untuk mendeteksi ramp, pegangan, dan toilet aksesibel.",
  },
  {
    nomor: "03",
    ikon: BadgeCheck,
    judul: "Diverifikasi",
    isi: "Pengguna lain bisa mengonfirmasi atau menyanggah. Data yang sudah lama makin rendah kepercayaannya.",
  },
];

const tautanFooter = [
  { label: "Tentang", href: "/tentang" },
  { label: "Aksesibilitas", href: "/aksesibilitas" },
  { label: "Kebijakan data", href: "/kebijakan-data" },
];

export default function Beranda() {
  return (
    <>
      <HeaderDesktop tampilkanCari={false} />
      <main id="konten-utama" className="flex-1 bg-permukaan pb-18 lg:pb-0">
        <BerandaInteraktif />

        <section
          aria-labelledby="judul-cara-menilai"
          className="mx-auto w-full max-w-360 px-4 pb-8 lg:px-8 lg:pb-14"
        >
          <div className="flex flex-col gap-8 rounded-kontrol border border-garis-dekoratif bg-latar p-6 lg:flex-row lg:gap-10 lg:p-10">
            <div className="flex flex-col gap-3 lg:w-85 lg:shrink-0">
              <h2
                id="judul-cara-menilai"
                className="font-judul text-judul-2 font-extrabold text-tinta lg:text-judul-1"
              >
                Cara Aksesin menilai tempat
              </h2>
              <p className="text-isi text-teks-sekunder">
                Setiap skor bisa dibuka. Kamu bisa lihat syaratmu dan kondisi tempat secara
                berdampingan.
              </p>
            </div>
            <ol className="grid gap-6 lg:grid-cols-3">
              {langkah.map(({ nomor, ikon: Ikon, judul, isi }) => (
                <li
                  key={nomor}
                  className="flex flex-col gap-3 border-l-2 border-garis-dekoratif pl-6"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-angka font-semibold text-kecil text-primer">
                      {nomor}
                    </span>
                    <Ikon aria-hidden="true" className="size-6 text-tinta" />
                  </span>
                  <h3 className="font-judul text-judul-3 text-tinta">{judul}</h3>
                  <p className="text-isi text-teks-sekunder">{isi}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="hidden bg-tinta text-kecil text-latar lg:block">
        <div className="mx-auto flex max-w-360 items-center justify-between px-8 py-7">
          <p>Aksesin · Proyek Senior Project 2026 · Data peta © OpenStreetMap</p>
          <ul className="flex gap-6">
            {tautanFooter.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="rounded-kontrol hover:underline">
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
      <NavBawah />
    </>
  );
}
