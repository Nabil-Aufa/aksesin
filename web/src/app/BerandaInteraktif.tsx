"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, LocateFixed, MapPinOff, Search, WifiOff } from "lucide-react";
import fotoHero from "../../public/foto/hero.jpg";
import { Logo } from "@/components/navigasi/Logo";
import { HasilRingkas } from "@/components/tempat/HasilRingkas";
import { KartuSkorKesesuaian } from "@/components/tempat/KartuSkorKesesuaian";
import { KerangkaHasil, PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { Tombol } from "@/components/ui/Tombol";
import { kunciTempat } from "@/lib/tempat/penanda";
import { tempatTerdekat, terdekatDataContoh, type Koordinat } from "@/lib/tempat/terdekat";
import type { RingkasanTempat } from "@/types/tempat";

const JUMLAH_SEKITAR = 3;

type KeadaanLokasi =
  | { jenis: "awal" }
  | { jenis: "meminta" }
  | { jenis: "ditolak" }
  | { jenis: "ada"; koordinat: Koordinat };

type Respons = { kunci: string; hasil: RingkasanTempat[] } | { kunci: string; galat: true };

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
      <section className="lg:px-8 lg:pt-6">
        <div className="relative overflow-hidden rounded-b-kartu lg:rounded-kartu">
          <Image
            src={fotoHero}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-b from-tinta/95 via-tinta/85 to-tinta/25 lg:bg-linear-to-r" />
          <div className="relative flex flex-col gap-14 px-4 pt-5 pb-6 lg:flex-row lg:items-center lg:p-18">
            <div className="flex flex-col gap-4 lg:max-w-170 lg:gap-7">
              <Logo terang className="lg:hidden" />
              <p className="hidden items-center gap-2 self-start rounded-full bg-latar/12 px-4 py-2 text-kecil font-bold text-latar lg:inline-flex">
                <BadgeCheck aria-hidden="true" className="size-4" />
                Data diukur & diverifikasi komunitas
              </p>
              <h1 className="font-judul text-judul-1 text-latar lg:text-tampilan">
                Temukan tempat yang bisa kamu datangi.
              </h1>
              <p className="hidden text-judul-3 font-normal text-latar lg:block">
                Cek undakan, lebar pintu, toilet, dan lift sebelum berangkat. Hasilnya dicocokkan
                dengan kebutuhanmu.
              </p>
              <form
                action="/cari"
                role="search"
                className="flex items-center gap-2 rounded-kontrol bg-latar p-1 lg:max-w-160 lg:p-2"
              >
                <label className="flex min-h-12 flex-1 items-center gap-3 px-3 lg:min-h-14 lg:px-4">
                  <Search aria-hidden="true" className="size-5 shrink-0 text-teks-sekunder" />
                  <span className="sr-only">Cari tempat</span>
                  <input
                    ref={kolomCari}
                    type="search"
                    name="q"
                    required
                    minLength={3}
                    autoComplete="off"
                    placeholder="Cari tempat, alamat, atau kota"
                    className="min-h-11 w-full rounded-kontrol bg-transparent text-isi text-tinta placeholder:text-teks-sekunder"
                  />
                </label>
                <Tombol type="submit" className="hidden lg:inline-flex">
                  Cari tempat
                </Tombol>
              </form>
              <button
                type="button"
                onClick={mintaLokasi}
                aria-busy={lokasi.jenis === "meminta" || undefined}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-kontrol px-4 text-isi font-bold text-latar hover:bg-latar/12 lg:self-start"
              >
                <LocateFixed aria-hidden="true" className="size-5" />
                {lokasi.jenis === "meminta" ? "Membaca lokasi..." : "Gunakan lokasi saya"}
              </button>
            </div>
            <div className="hidden w-105 shrink-0 lg:block">
              <KartuSkorKesesuaian
                keadaan="belum-login"
                deskripsi="Masuk dan isi profil kebutuhanmu supaya setiap tempat dinilai sesuai alat bantu dan ukuran yang kamu butuhkan."
                tautan={{ label: "Masuk", href: "/masuk" }}
              />
            </div>
          </div>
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
        setRespons({ kunci, galat: true });
      });
    return () => pembatal.abort();
  }, [lat, lon, kunci]);

  const memuat = Boolean(koordinat) && respons?.kunci !== kunci;
  const galat = !memuat && respons !== null && "galat" in respons;
  const hasil =
    koordinat && !memuat && respons && "hasil" in respons
      ? respons.hasil
      : terdekatDataContoh(null, JUMLAH_SEKITAR);

  return (
    <section
      aria-labelledby="judul-sekitar"
      className="flex scroll-mt-4 flex-col gap-3 px-4 py-5 lg:gap-6 lg:px-26 lg:pt-14 lg:pb-6"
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
          <p className="hidden text-isi text-teks-sekunder lg:block">
            {koordinat ? "Diurutkan dari yang paling dekat dengan lokasimu" : "Tempat yang sudah dinilai di Yogyakarta"}
          </p>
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
        ) : memuat ? (
          <KerangkaHasil jumlah={JUMLAH_SEKITAR} />
        ) : galat ? (
          <PesanKeadaan
            ikon={WifiOff}
            nada="galat"
            judul="Tempat terdekat gagal dimuat"
            aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
          >
            Koneksi terputus atau server sedang sibuk.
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
