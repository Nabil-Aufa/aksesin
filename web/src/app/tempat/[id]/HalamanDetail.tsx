"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Clock3,
  FileText,
  MapPin,
  MapPinOff,
  Plus,
  Route,
  WifiOff,
} from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { AppBar } from "@/components/ui/AppBar";
import { BarisFasilitas } from "@/components/tempat/BarisFasilitas";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import {
  ambilDetailTempat,
  pesanDataKosong,
  formatWaktuLalu,
  TempatTidakDitemukan,
  type DetailTempat,
} from "@/lib/tempat/detail";
import { PanelKesesuaian, tautanMasuk } from "@/components/tempat/PanelKesesuaian";
import { ambilKesesuaian, type KeadaanKesesuaian } from "@/lib/tempat/kesesuaian";
import { useSudahMasuk } from "@/lib/auth/sesi";
import { labelKategori } from "@/lib/tempat/kategori";

const JUMLAH_AWAL_HP = 4;

type Respons =
  | { kunci: string; jenis: "data"; data: DetailTempat }
  | { kunci: string; jenis: "tidak-ditemukan" }
  | { kunci: string; jenis: "galat" };

export function HalamanDetail({ id }: { id: string }) {
  const [percobaan, setPercobaan] = useState(0);
  const [respons, setRespons] = useState<Respons | null>(null);
  const kunci = `${id}|${percobaan}`;

  useEffect(() => {
    const pembatal = new AbortController();
    ambilDetailTempat(id, pembatal.signal)
      .then((data) => setRespons({ kunci, jenis: "data", data }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setRespons({
          kunci,
          jenis: galat instanceof TempatTidakDitemukan ? "tidak-ditemukan" : "galat",
        });
      });
    return () => pembatal.abort();
  }, [id, kunci]);

  const [percobaanKesesuaian, setPercobaanKesesuaian] = useState(0);
  const [kesesuaian, setKesesuaian] = useState<{
    kunci: string;
    keadaan: KeadaanKesesuaian;
  } | null>(null);
  const kunciKesesuaian = `${id}|${percobaanKesesuaian}`;

  useEffect(() => {
    const pembatal = new AbortController();
    ambilKesesuaian(id, pembatal.signal)
      .then((keadaan) => setKesesuaian({ kunci: kunciKesesuaian, keadaan }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setKesesuaian({ kunci: kunciKesesuaian, keadaan: { jenis: "galat" } });
      });
    return () => pembatal.abort();
  }, [id, kunciKesesuaian]);

  const memuat = respons?.kunci !== kunci;
  const sudahMasuk = useSudahMasuk();

  return (
    <>
      <HeaderDesktop />
      <div className="lg:hidden">
        <AppBar
          judul={respons?.jenis === "data" ? respons.data.tempat.nama : "Detail tempat"}
          tautanKembali="/cari"
          aksi={
            sudahMasuk === false ? (
              <TautanTombol href={tautanMasuk(id)} varian="teks" ukuran="ringkas">
                Masuk
              </TautanTombol>
            ) : undefined
          }
        />
      </div>
      <main id="konten-utama" className="flex-1 bg-permukaan pb-24 lg:pb-16">
        <div className="mx-auto flex w-full max-w-360 flex-col gap-4 px-4 py-4 lg:gap-6 lg:px-8 lg:py-6">
          <Link
            href="/cari"
            className="hidden min-h-11 items-center gap-2 self-start rounded-kontrol text-isi font-bold text-primer hover:underline lg:inline-flex"
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
            Kembali ke pencarian
          </Link>

          {!respons || memuat ? (
            <KerangkaDetail />
          ) : respons.jenis === "tidak-ditemukan" ? (
            <PesanKeadaan
              ikon={MapPinOff}
              judul="Tempat tidak ditemukan"
              aksi={<TautanTombol href="/cari">Cari tempat lain</TautanTombol>}
            >
              Tautannya mungkin salah, atau tempat ini sudah dihapus.
            </PesanKeadaan>
          ) : respons.jenis === "galat" ? (
            <PesanKeadaan
              ikon={WifiOff}
              nada="galat"
              judul="Detail tempat gagal dimuat"
              aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
            >
              Koneksi terputus atau server sedang sibuk.
            </PesanKeadaan>
          ) : (
            <IsiDetail
              data={respons.data}
              kesesuaian={kesesuaian?.kunci === kunciKesesuaian ? kesesuaian.keadaan : { jenis: "memuat" }}
              onCobaLagiKesesuaian={() => setPercobaanKesesuaian((n) => n + 1)}
            />
          )}
        </div>
      </main>
    </>
  );
}

type IsiDetailProps = {
  data: DetailTempat;
  kesesuaian: KeadaanKesesuaian;
  onCobaLagiKesesuaian?: () => void;
};

export function IsiDetail({ data, kesesuaian, onCobaLagiKesesuaian }: IsiDetailProps) {
  const [semuaTerlihat, setSemuaTerlihat] = useState(false);
  const { tempat, fasilitas } = data;
  const tersedia = fasilitas.filter((f) => f.status !== "tidak_diketahui");
  const belumAda = fasilitas.filter((f) => f.status === "tidak_diketahui");
  const jumlahLaporan = fasilitas.reduce((total, f) => total + f.jumlahLaporan, 0);
  const terbaru = fasilitas
    .map((f) => f.terakhirDiverifikasi)
    .filter((t): t is string => t !== null)
    .sort()
    .at(-1);
  const tautanLapor = `/tempat/${encodeURIComponent(tempat.id)}/lapor`;
  const tautanRute = `https://www.openstreetmap.org/directions?to=${tempat.latitude}%2C${tempat.longitude}`;
  const sisa = fasilitas.length - JUMLAH_AWAL_HP;

  return (
    <>
      <title>{`${tempat.nama} | Aksesin`}</title>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_27.5rem] lg:gap-x-10 lg:gap-y-6">
        <div className="flex flex-col gap-2 lg:col-start-1 lg:row-start-1">
          {tempat.kategori && (
            <p className="text-kecil font-bold text-teks-sekunder">{labelKategori(tempat.kategori)}</p>
          )}
          <h1 className="font-judul text-judul-1 text-tinta lg:text-judul-besar">{tempat.nama}</h1>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-kecil text-teks-sekunder">
            {tempat.alamat && (
              <li className="flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-4 shrink-0" />
                {tempat.alamat}
              </li>
            )}
            {terbaru && (
              <li className="flex items-center gap-1">
                <Clock3 aria-hidden="true" className="size-4 shrink-0" />
                Diperbarui {formatWaktuLalu(terbaru)}
              </li>
            )}
            <li className="flex items-center gap-1">
              <FileText aria-hidden="true" className="size-4 shrink-0" />
              {jumlahLaporan > 0 ? `${jumlahLaporan} laporan` : "Belum ada laporan"}
            </li>
          </ul>
        </div>

        <aside
          aria-label="Kesesuaian dan aksi"
          className="flex flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          {tersedia.length === 0 ? (
            <KotakInfo>
              <p className="font-bold">Belum ada informasi aksesibilitas</p>
              <p>
                Kecocokan tempat ini belum dapat dihitung. Pernah berkunjung ke sini? Bantu
                lengkapi informasinya.
              </p>
            </KotakInfo>
          ) : (
            <PanelKesesuaian
              kesesuaian={kesesuaian}
              idTempat={tempat.id}
              tautanLapor={tautanLapor}
              pesanKosong={pesanDataKosong(belumAda.map((f) => f.nama))}
              onCobaLagi={onCobaLagiKesesuaian}
            />
          )}
          <div className="hidden gap-3 lg:flex">
            <TautanTombol href={tautanLapor} className="flex-1">
              <Plus aria-hidden="true" className="size-5" />
              Tambah laporan
            </TautanTombol>
            <TautanTombol href={tautanRute} varian="sekunder">
              <Route aria-hidden="true" className="size-5" />
              Rute
            </TautanTombol>
          </div>
        </aside>

        <section
          aria-labelledby="judul-rincian"
          className="flex flex-col rounded-kontrol border border-garis-dekoratif bg-latar px-4 py-2 lg:col-start-1 lg:row-start-2 lg:px-6"
        >
          <div className="flex items-baseline justify-between gap-4 py-3">
            <h2 id="judul-rincian" className="font-judul text-judul-2 text-tinta">
              Rincian fasilitas
            </h2>
            <p className="text-kecil text-teks-sekunder">
              Data tersedia untuk {tersedia.length} dari {fasilitas.length} fasilitas
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-garis-dekoratif">
            {fasilitas.map((f, i) => (
              <li
                key={f.kode}
                className={i >= JUMLAH_AWAL_HP && !semuaTerlihat ? "hidden lg:block" : ""}
              >
                <BarisFasilitas
                  fasilitas={f}
                  href={`/tempat/${encodeURIComponent(tempat.id)}/bukti?fitur=${f.kode}`}
                />
              </li>
            ))}
          </ul>
          {sisa > 0 && (
            <button
              type="button"
              aria-expanded={semuaTerlihat}
              onClick={() => setSemuaTerlihat((v) => !v)}
              className="inline-flex min-h-11 items-center gap-1 self-start rounded-kontrol py-2 text-isi font-bold text-primer lg:hidden"
            >
              {semuaTerlihat ? "Tampilkan lebih sedikit" : `Lihat ${sisa} fasilitas lain`}
              <ChevronDown
                aria-hidden="true"
                className={`size-5 ${semuaTerlihat ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-garis-dekoratif bg-latar px-4 py-3 lg:hidden">
        <TautanTombol href={tautanLapor} className="flex-1">
          <Plus aria-hidden="true" className="size-5" />
          Tambah laporan
        </TautanTombol>
        <TautanTombol href={tautanRute} varian="sekunder" aria-label="Rute ke tempat ini">
          <Route aria-hidden="true" className="size-5" />
        </TautanTombol>
      </div>
    </>
  );
}


function KerangkaDetail() {
  const balok = "animate-pulse rounded-kontrol bg-garis-dekoratif motion-reduce:animate-none";
  return (
    <div role="status" className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_27.5rem] lg:gap-10">
      <span className="sr-only">Memuat detail tempat...</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <span className={`h-4 w-32 ${balok}`} />
        <span className={`h-10 w-3/4 ${balok}`} />
        <span className={`h-4 w-1/2 ${balok}`} />
        <span className={`mt-4 h-96 ${balok}`} />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <span className={`h-52 ${balok}`} />
        <span className={`h-13 ${balok}`} />
      </div>
    </div>
  );
}
