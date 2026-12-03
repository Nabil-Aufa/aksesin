"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, LocateFixed, MapPinOff, Search, WifiOff } from "lucide-react";
import fotoHero from "../../public/foto/trotoar-sudirman.jpg";
import { Logo } from "@/components/navigasi/Logo";
import { HasilRingkas } from "@/components/tempat/HasilRingkas";
import { PratinjauPencocokan } from "@/components/tempat/PratinjauPencocokan";
import { KerangkaHasil, PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { Tombol } from "@/components/ui/Tombol";
import { kunciTempat } from "@/lib/tempat/penanda";
import { tempatTerdekat, TerdekatBelumTersedia, type Koordinat } from "@/lib/tempat/terdekat";
import type { RingkasanTempat } from "@/types/tempat";

const JUMLAH_SEKITAR = 3;

type KeadaanLokasi =
  | { jenis: "awal" }
  | { jenis: "meminta" }
  | { jenis: "ditolak" }
  | { jenis: "ada"; koordinat: Koordinat };

type Respons =
  | { kunci: string; hasil: RingkasanTempat[] }
  | { kunci: string; galat: true }
  | { kunci: string; belumTersedia: true };

export function BerandaInteraktif() {
  const [lokasi, setLokasi] = useState<KeadaanLokasi>({ jenis: "awal" });
  const kolomCari = useRef<HTMLInputElement>(null);
  const judulSekitar = useRef<HTMLHeadingElement>(null);

  function mintaLokasi() {
    if (!("geolocation" in navigator)) {
      setLokasi({ jenis: "ditolak" });
      return;
    }
    setLokasi({ jenis: "meminta" });
    navigator.geolocation.getCurrentPosition(
      (posisi) => {
        setLokasi({
          jenis: "ada",
          koordinat: { lat: posisi.coords.latitude, lon: posisi.coords.longitude },
        });
        judulSekitar.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        judulSekitar.current?.focus({ preventScroll: true });
      },
      () => {
        setLokasi({ jenis: "ditolak" });
        judulSekitar.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }

  return (
    <>
      <section
        aria-labelledby="judul-hero"
        className="relative isolate overflow-hidden bg-tinta"
      >
        <Image
          src={fotoHero}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-tinta/85 lg:bg-transparent lg:bg-linear-to-r lg:from-tinta/95 lg:via-tinta/85 lg:to-tinta/55" />
        <div className="mx-auto grid max-w-360 gap-8 px-4 pt-5 pb-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-14 lg:px-8 lg:py-12">
          <div className="flex flex-col gap-5 lg:gap-6">
            <Logo terang className="self-start lg:hidden" />
            <h1 id="judul-hero" className="font-judul text-judul-1 text-latar lg:text-tampilan">
              Temukan tempat yang bisa kamu datangi.
            </h1>
            <p className="text-isi text-latar lg:max-w-150 lg:text-judul-3 lg:font-normal">
              Cek undakan, lebar pintu, toilet, dan lift sebelum berangkat. Hasilnya dicocokkan
              dengan kebutuhanmu.
            </p>
            <div className="flex flex-col gap-3 lg:max-w-160">
              <form action="/cari" role="search" className="flex items-stretch gap-2">
                <label className="relative block flex-1">
                  <span className="sr-only">Cari tempat</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-teks-sekunder"
                  />
                  <input
                    ref={kolomCari}
                    type="search"
                    name="q"
                    required
                    minLength={3}
                    autoComplete="off"
                    placeholder="Cari tempat, alamat, atau kota"
                    className="min-h-13 w-full rounded-kontrol border border-garis-kontrol bg-latar pr-4 pl-12 text-isi text-tinta placeholder:text-teks-sekunder"
                  />
                </label>
                <Tombol type="submit" className="max-sm:hidden">
                  Cari tempat
                </Tombol>
              </form>
              <Tombol
                varian="sekunder"
                onClick={mintaLokasi}
                memuat={lokasi.jenis === "meminta"}
                className="sm:self-start"
              >
                <LocateFixed aria-hidden="true" className="size-5" />
                Gunakan lokasi saya
              </Tombol>
            </div>
            <p className="text-mini text-latar">
              Foto: trotoar dengan jalur pemandu di Jalan Sudirman, Jakarta. Pemerintah Indonesia,{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Pejalan_Kaki_di_Trotoar.jpg"
                className="rounded-kontrol underline underline-offset-2"
              >
                domain publik via Wikimedia Commons
              </a>
              .
            </p>
          </div>
          <PratinjauPencocokan />
        </div>
      </section>

      <DiSekitarmu
        lokasi={lokasi}
        judulRef={judulSekitar}
        onCariAlamat={() => kolomCari.current?.focus()}
      />
    </>
  );
}

type DiSekitarmuProps = {
  lokasi: KeadaanLokasi;
  judulRef: React.RefObject<HTMLHeadingElement | null>;
  onCariAlamat: () => void;
};

function DiSekitarmu({ lokasi, judulRef, onCariAlamat }: DiSekitarmuProps) {
  const [respons, setRespons] = useState<Respons | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const koordinat = lokasi.jenis === "ada" ? lokasi.koordinat : null;
  const lat = koordinat?.lat ?? null;
  const lon = koordinat?.lon ?? null;
  const kunci = koordinat ? `${lat},${lon}|${percobaan}` : "";

  useEffect(() => {
    if (lat === null || lon === null) return;
    const pembatal = new AbortController();
    tempatTerdekat({ lat, lon }, JUMLAH_SEKITAR, pembatal.signal)
      .then((hasil) => setRespons({ kunci, hasil }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setRespons(galat instanceof TerdekatBelumTersedia ? { kunci, belumTersedia: true } : { kunci, galat: true });
      });
    return () => pembatal.abort();
  }, [lat, lon, kunci]);

  const memuat = Boolean(koordinat) && respons?.kunci !== kunci;
  const galat = !memuat && respons !== null && "galat" in respons;
  const belumTersedia = !memuat && respons !== null && "belumTersedia" in respons;
  const hasil = koordinat && !memuat && respons && "hasil" in respons ? respons.hasil : [];

  return (
    <section
      aria-labelledby="judul-sekitar"
      className="mx-auto flex w-full max-w-360 scroll-mt-4 flex-col gap-4 px-4 py-6 lg:gap-6 lg:px-8 lg:pt-10 lg:pb-8"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="judul-sekitar"
            ref={judulRef}
            tabIndex={-1}
            className="font-judul text-judul-2 font-extrabold text-tinta lg:text-judul-1"
          >
            Di sekitarmu
          </h2>
          {koordinat && hasil.length > 0 && (
            <p className="hidden text-isi text-teks-sekunder lg:block">
              Diurutkan dari yang paling dekat dengan lokasimu
            </p>
          )}
        </div>
        <Link
          href="/cari?tampilan=peta"
          className="hidden min-h-11 items-center gap-2 rounded-kontrol px-1 text-isi font-bold text-primer hover:underline lg:inline-flex"
        >
          Lihat semua di peta
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
      </div>

      <div aria-live="polite">
        {lokasi.jenis === "ditolak" ? (
          <PesanKeadaan
            ikon={MapPinOff}
            nada="peringatan"
            judul="Kami tidak bisa membaca lokasimu"
            aksi={
              <Tombol varian="sekunder" onClick={onCariAlamat}>
                Cari dengan alamat
              </Tombol>
            }
          >
            Izin lokasi ditolak di browser. Ketik nama kota atau alamat, atau izinkan lokasi lewat
            ikon gembok di bilah alamat.
          </PesanKeadaan>
        ) : !koordinat ? (
          <PesanKeadaan
            ikon={LocateFixed}
            judul="Lihat tempat di sekitarmu"
            aksi={
              <Tombol varian="sekunder" onClick={onCariAlamat}>
                Cari dengan nama atau alamat
              </Tombol>
            }
          >
            Tekan “Gunakan lokasi saya” di atas untuk melihat tempat terdekat, atau cari tempat dengan nama.
          </PesanKeadaan>
        ) : memuat ? (
          <KerangkaHasil jumlah={JUMLAH_SEKITAR} />
        ) : belumTersedia ? (
          <PesanKeadaan
            ikon={MapPinOff}
            judul="Tempat terdekat belum bisa ditampilkan"
            aksi={
              <Tombol varian="sekunder" onClick={onCariAlamat}>
                Cari dengan nama atau alamat
              </Tombol>
            }
          >
            Pencarian berdasarkan lokasi sedang disiapkan. Sementara itu, cari tempat dengan nama atau alamat.
          </PesanKeadaan>
        ) : galat ? (
          <PesanKeadaan
            ikon={WifiOff}
            nada="galat"
            judul="Tempat terdekat gagal dimuat"
            aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
          >
            Koneksi terputus atau server sedang sibuk.
          </PesanKeadaan>
        ) : hasil.length === 0 ? (
          <PesanKeadaan ikon={Search} judul="Belum ada tempat yang dinilai di dekatmu">
            Cari tempat dengan nama, lalu buka halamannya untuk mulai menilai.
          </PesanKeadaan>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-3 lg:gap-6">
            {hasil.map((t) => (
              <li key={kunciTempat(t)}>
                <HasilRingkas tempat={t} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
