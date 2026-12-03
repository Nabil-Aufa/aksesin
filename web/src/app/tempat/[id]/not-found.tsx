import { MapPinOff } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol } from "@/components/ui/Tombol";

export default function TempatTidakDitemukan() {
  return (
    <>
      <HeaderDesktop />
      <main id="konten-utama" className="flex-1 bg-permukaan pb-24 lg:pb-16">
        <div className="mx-auto w-full max-w-360 px-4 py-8 lg:px-8">
          <h1 className="sr-only">Tempat tidak ditemukan</h1>
          <PesanKeadaan
            ikon={MapPinOff}
            judul="Tempat tidak ditemukan"
            aksi={<TautanTombol href="/cari">Cari tempat lain</TautanTombol>}
          >
            Tautannya mungkin salah, atau tempat ini sudah dihapus.
          </PesanKeadaan>
        </div>
      </main>
      <NavBawah />
    </>
  );
}
