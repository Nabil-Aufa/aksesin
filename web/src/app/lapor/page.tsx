import type { Metadata } from "next";
import { HeaderDesktop, KolomCariHeader } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { Tombol } from "@/components/ui/Tombol";

export const metadata: Metadata = { title: "Tambah laporan" };

const langkah = [
  "Cari tempat yang ingin kamu laporkan, lalu buka halamannya.",
  "Tekan Tambah laporan, lalu pilih fasilitas, kondisinya, dan unggah foto.",
  "Kirim laporan. AI memeriksa foto, dan pengguna lain dapat memverifikasinya.",
];

export default function Page() {
  return (
    <>
      <HeaderDesktop aktif="lapor" tampilkanCari={false} />
      <main id="konten-utama" className="flex-1 bg-permukaan pb-28 lg:pb-16">
        <div className="mx-auto max-w-2xl px-4 py-8 lg:py-12">
          <h1 className="font-judul text-judul-1 text-tinta">Tambah laporan</h1>
          <p className="mt-2 text-isi text-teks-sekunder">Pilih tempat terlebih dahulu. Laporan selalu terikat ke satu tempat.</p>
          <form action="/cari" role="search" className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <KolomCariHeader />
            </div>
            <Tombol type="submit">Cari tempat</Tombol>
          </form>
          <h2 className="mt-10 font-judul text-judul-3 text-tinta">Cara melapor</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-isi text-tinta">
            {langkah.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ol>
        </div>
      </main>
      <NavBawah aktif="lapor" />
    </>
  );
}
