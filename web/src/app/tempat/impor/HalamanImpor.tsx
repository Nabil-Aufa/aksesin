"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle, MapPinOff, WifiOff } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { AppBar } from "@/components/ui/AppBar";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import { imporTempat, TempatTidakDitemukan } from "@/lib/tempat/detail";

type Keadaan = { kunci: string; jenis: "tidak-ditemukan" | "galat" } | null;

export function HalamanImpor() {
  const router = useRouter();
  const sumber = useSearchParams().get("sumber") ?? "";
  const [percobaan, setPercobaan] = useState(0);
  const [keadaan, setKeadaan] = useState<Keadaan>(null);
  const kunci = `${sumber}|${percobaan}`;

  useEffect(() => {
    if (!sumber) return;
    const pembatal = new AbortController();
    imporTempat(sumber, pembatal.signal)
      .then((id) => router.replace(`/tempat/${encodeURIComponent(id)}`))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setKeadaan({
          kunci,
          jenis: galat instanceof TempatTidakDitemukan ? "tidak-ditemukan" : "galat",
        });
      });
    return () => pembatal.abort();
  }, [sumber, kunci, router]);

  const gagal = !sumber ? "tidak-ditemukan" : keadaan?.kunci === kunci ? keadaan.jenis : null;

  return (
    <>
      <HeaderDesktop />
      <div className="lg:hidden">
        <AppBar judul="Detail tempat" tautanKembali="/cari" />
      </div>
      <main id="konten-utama" className="flex-1 bg-permukaan">
        <div className="mx-auto flex w-full max-w-konten flex-col gap-4 px-4 py-6 lg:py-10">
          <h1 className="sr-only">Mengambil data tempat</h1>
          {gagal === "tidak-ditemukan" ? (
            <PesanKeadaan
              ikon={MapPinOff}
              judul="Tempat tidak ditemukan"
              aksi={<TautanTombol href="/cari">Cari tempat lain</TautanTombol>}
            >
              Tempat ini tidak ada di OpenStreetMap, atau tautannya salah.
            </PesanKeadaan>
          ) : gagal === "galat" ? (
            <PesanKeadaan
              ikon={WifiOff}
              nada="galat"
              judul="Data tempat gagal diambil"
              aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
            >
              OpenStreetMap atau server kami sedang sibuk. Coba lagi sebentar lagi.
            </PesanKeadaan>
          ) : (
            <div
              role="status"
              className="flex items-center gap-3 rounded-kontrol border border-garis-dekoratif bg-latar p-4"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-6 shrink-0 animate-spin text-primer motion-reduce:animate-none"
              />
              <div className="flex flex-col gap-1">
                <p className="text-isi font-bold text-tinta">Mengambil data dari OpenStreetMap...</p>
                <p className="text-kecil text-teks-sekunder">Biasanya kurang dari 5 detik</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
