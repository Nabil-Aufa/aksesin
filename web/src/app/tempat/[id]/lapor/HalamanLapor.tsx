"use client";

import { useEffect, useState } from "react";
import { MapPinOff, WifiOff } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { FormulirLaporan, type DataTerkirim } from "@/components/laporan/FormulirLaporan";
import { HasilLaporan } from "@/components/laporan/HasilLaporan";
import { AppBar } from "@/components/ui/AppBar";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import { pengunggahSupabase } from "@/lib/laporan/foto";
import { deteksiUlang, kirimLaporan } from "@/lib/laporan/kirim";
import { ambilDetailTempat, TempatTidakDitemukan } from "@/lib/tempat/detail";
import type { KodeFitur } from "@/types/tempat";

type Keadaan =
  | { kunci: string; jenis: "data"; nama: string }
  | { kunci: string; jenis: "tidak-ditemukan" }
  | { kunci: string; jenis: "galat" };

type HalamanLaporProps = { id: string; fiturAwal: KodeFitur | null };

export function HalamanLapor({ id, fiturAwal }: HalamanLaporProps) {
  const [percobaan, setPercobaan] = useState(0);
  const [keadaan, setKeadaan] = useState<Keadaan | null>(null);
  const [terkirim, setTerkirim] = useState<DataTerkirim | null>(null);
  const [putaran, setPutaran] = useState(0);
  const kunci = `${id}|${percobaan}`;
  const tautanDetail = `/tempat/${encodeURIComponent(id)}`;

  useEffect(() => {
    const pembatal = new AbortController();
    ambilDetailTempat(id, pembatal.signal)
      .then((data) => setKeadaan({ kunci, jenis: "data", nama: data.tempat.nama }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setKeadaan({ kunci, jenis: galat instanceof TempatTidakDitemukan ? "tidak-ditemukan" : "galat" });
      });
    return () => pembatal.abort();
  }, [id, kunci]);

  const memuat = !keadaan || keadaan.kunci !== kunci;
  const nama = keadaan?.jenis === "data" ? keadaan.nama : null;

  function laporLagi() {
    setTerkirim(null);
    setPutaran((n) => n + 1);
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <title>{nama ? `Tambah laporan · ${nama} | Aksesin` : "Tambah laporan | Aksesin"}</title>
      <HeaderDesktop aktif="lapor" sudahMasuk />
      <div className="lg:hidden">
        <AppBar judul={terkirim ? "Laporan terkirim" : "Tambah laporan"} tautanKembali={tautanDetail} />
      </div>
      <main id="konten-utama" className="flex-1 bg-latar sm:bg-permukaan">
        <div
          className={`mx-auto flex w-full flex-col gap-6 px-4 pt-6 sm:pb-16 sm:pt-8 ${terkirim ? "max-w-220" : "max-w-195"}`}
        >
          {memuat ? (
            <div role="status" className="flex flex-col gap-4">
              <span className="sr-only">Memuat formulir laporan</span>
              <div className="h-8 w-2/3 animate-pulse rounded-kontrol bg-garis-dekoratif motion-reduce:animate-none" />
              <div className="h-64 animate-pulse rounded-kartu bg-garis-dekoratif motion-reduce:animate-none" />
            </div>
          ) : keadaan.jenis === "tidak-ditemukan" ? (
            <>
              <h1 className="sr-only">Tambah laporan</h1>
              <PesanKeadaan
                ikon={MapPinOff}
                judul="Tempat tidak ditemukan"
                aksi={<TautanTombol href="/cari">Cari tempat lain</TautanTombol>}
              >
                Laporan hanya bisa dikirim untuk tempat yang ada di Aksesin.
              </PesanKeadaan>
            </>
          ) : keadaan.jenis === "galat" ? (
            <>
              <h1 className="sr-only">Tambah laporan</h1>
              <PesanKeadaan
                ikon={WifiOff}
                nada="galat"
                judul="Formulir laporan gagal dimuat"
                aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
              >
                Koneksi terputus atau server sedang sibuk.
              </PesanKeadaan>
            </>
          ) : terkirim ? (
            <HasilLaporan
              data={terkirim}
              namaTempat={keadaan.nama}
              tautanDetail={tautanDetail}
              onLaporLagi={laporLagi}
              onDeteksiUlang={deteksiUlang}
            />
          ) : (
            <FormulirLaporan
              key={putaran}
              tempat={{ id, nama: keadaan.nama }}
              fiturAwal={putaran === 0 ? fiturAwal : null}
              tautanBatal={tautanDetail}
              pengunggah={pengunggahSupabase}
              onKirim={kirimLaporan}
              onTerkirim={(data) => {
                setTerkirim(data);
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </div>
      </main>
    </>
  );
}
