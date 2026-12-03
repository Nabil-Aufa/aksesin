"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  List,
  Map as IkonPeta,
  Search,
  SearchX,
  WifiOff,
} from "lucide-react";
import { HeaderDesktop, KolomCariHeader } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { HasilRingkas } from "@/components/tempat/HasilRingkas";
import { KerangkaHasil, PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { Tombol } from "@/components/ui/Tombol";
import { cariTempat, JEDA_KETIK_MS, LayananLuarGagal, MINIMAL_KARAKTER } from "@/lib/tempat/cari";
import { kunciTempat } from "@/lib/tempat/penanda";
import type { KodeFitur, RingkasanTempat } from "@/types/tempat";
import { PanelPeta } from "./PanelPeta";
import { useSudahMasuk } from "@/lib/auth/sesi";

type Tampilan = "daftar" | "peta";
type Urutan = "relevansi" | "skor";

const pilihanFilter: { kode: KodeFitur; label: string }[] = [
  { kode: "ramp", label: "Ramp" },
  { kode: "toilet_aksesibel", label: "Toilet aksesibel" },
  { kode: "lift", label: "Lift" },
  { kode: "parkir_aksesibel", label: "Parkir aksesibel" },
];

const kodeFilter = new Set<string>(pilihanFilter.map((f) => f.kode));

type Respons =
  | { kunci: string; jenis: "hasil"; hasil: RingkasanTempat[] }
  | { kunci: string; jenis: "galat"; layananLuar: boolean };

function kataKunciSah(teks: string | null) {
  const bersih = (teks ?? "").trim();
  return bersih.length >= MINIMAL_KARAKTER ? bersih : "";
}

export function HalamanCari() {
  const router = useRouter();
  const parameter = useSearchParams();

  const [teks, setTeks] = useState(parameter.get("q") ?? "");
  const [kataKunci, setKataKunci] = useState(() => kataKunciSah(parameter.get("q")));
  // Datang dengan q di URL berarti pencarian sudah dikirim (Enter di beranda atau header), jadi boleh mencari di OpenStreetMap.
  const [luas, setLuas] = useState(() => Boolean(kataKunciSah(parameter.get("q"))));
  const [filter, setFilter] = useState<KodeFitur[]>(() =>
    (parameter.get("kategori") ?? "")
      .split(",")
      .filter((k): k is KodeFitur => kodeFilter.has(k)),
  );
  const [tampilan, setTampilan] = useState<Tampilan>(
    parameter.get("tampilan") === "peta" ? "peta" : "daftar",
  );
  const [percobaan, setPercobaan] = useState(0);
  const [respons, setRespons] = useState<Respons | null>(null);
  const [idTerpilih, setIdTerpilih] = useState<string | null>(null);
  const sudahMasuk = useSudahMasuk();
  const [urutanDipilih, setUrutanDipilih] = useState<Urutan | null>(() => {
    const nilai = parameter.get("urutkan");
    return nilai === "skor" || nilai === "relevansi" ? nilai : null;
  });
  // Pengguna yang masuk melihat urutan kesesuaian lebih dulu, sesuai rancangan halaman hasil.
  const urutan: Urutan = urutanDipilih ?? (sudahMasuk ? "skor" : "relevansi");

  const kunci = `${kataKunci}|${filter.join(",")}|${luas}|${urutan}|${percobaan}`;

  useEffect(() => {
    const pengatur = setTimeout(() => setKataKunci(kataKunciSah(teks)), JEDA_KETIK_MS);
    return () => clearTimeout(pengatur);
  }, [teks]);

  useEffect(() => {
    const url = new URLSearchParams();
    if (kataKunci) url.set("q", kataKunci);
    if (filter.length > 0) url.set("kategori", filter.join(","));
    if (tampilan === "peta") url.set("tampilan", "peta");
    if (urutanDipilih) url.set("urutkan", urutanDipilih);
    const query = url.toString();
    router.replace(query ? `/cari?${query}` : "/cari", { scroll: false });
  }, [kataKunci, filter, tampilan, urutanDipilih, router]);

  useEffect(() => {
    if (!kataKunci) return;
    // Tunggu status sesi supaya pengguna yang masuk tidak memicu dua pencarian berturut-turut.
    if (sudahMasuk === null && !urutanDipilih) return;
    const pembatal = new AbortController();
    cariTempat({ kataKunci, kategori: filter, hanyaLokal: !luas, urutkan: urutan, signal: pembatal.signal })
      .then((hasil) => setRespons({ kunci, jenis: "hasil", hasil }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setRespons({ kunci, jenis: "galat", layananLuar: galat instanceof LayananLuarGagal });
      });
    return () => pembatal.abort();
  }, [kataKunci, filter, luas, urutan, urutanDipilih, sudahMasuk, kunci]);

  const memuat = Boolean(kataKunci) && respons?.kunci !== kunci;
  const hasil = !memuat && respons?.jenis === "hasil" ? respons.hasil : [];
  const galat = !memuat && respons?.jenis === "galat";
  // Filter fasilitas hanya berlaku untuk tempat yang sudah diimpor, jadi OpenStreetMap tidak membantu di situ.
  const bisaCariLuas = Boolean(kataKunci) && !luas && filter.length === 0;

  function ubahTeks(nilai: string) {
    setTeks(nilai);
    setLuas(false);
  }

  function cariLuas(e?: FormEvent) {
    e?.preventDefault();
    const kata = kataKunciSah(teks);
    if (!kata) return;
    setKataKunci(kata);
    setLuas(true);
  }

  function ubahFilter(kode: KodeFitur) {
    setFilter((sekarang) =>
      sekarang.includes(kode) ? sekarang.filter((k) => k !== kode) : [...sekarang, kode],
    );
  }

  let pengumuman = "";
  if (memuat) pengumuman = "Mencari tempat...";
  else if (galat) pengumuman = "Pencarian gagal dimuat.";
  else if (kataKunci) pengumuman = `${hasil.length} tempat ditemukan.`;

  return (
    <>
      <HeaderDesktop
        aktif="cari"
        lebarPenuh
        kolomCari={
          <form role="search" onSubmit={cariLuas}>
            <KolomCariHeader nilai={teks} onUbah={ubahTeks} />
          </form>
        }
      />
      <main
        id="konten-utama"
        className="flex flex-1 flex-col bg-permukaan pb-18 lg:h-[calc(100vh-4.5rem)] lg:flex-row lg:pb-0"
      >
        <section className="flex flex-col gap-4 bg-latar px-4 py-3 lg:w-150 lg:shrink-0 lg:overflow-y-auto lg:px-8 lg:py-6">
          <form role="search" onSubmit={cariLuas} className="flex items-center gap-2 lg:hidden">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-kontrol text-tinta hover:bg-permukaan"
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
            </Link>
            <KolomCariHeader nilai={teks} onUbah={ubahTeks} />
          </form>

          <div className="flex flex-col gap-1">
            <h1 className="font-judul text-judul-1 text-tinta">
              {kataKunci ? `Hasil untuk “${kataKunci}”` : "Cari tempat"}
            </h1>
            {kataKunci && !memuat && !galat && (
              <p className="text-isi text-teks-sekunder">
                {hasil.length} tempat ditemukan
                {urutan === "skor" && hasil.some((t) => t.kesesuaian) ? " · diurutkan menurut kesesuaian" : ""}
              </p>
            )}
          </div>
          <p role="status" className="sr-only">
            {pengumuman}
          </p>

          <div
            role="group"
            aria-label="Tampilan hasil"
            className="grid grid-cols-2 gap-1 rounded-kontrol bg-permukaan p-1 lg:hidden"
          >
            <TombolTampilan
              aktif={tampilan === "daftar"}
              onClick={() => setTampilan("daftar")}
              ikon={List}
              label="Daftar"
            />
            <TombolTampilan
              aktif={tampilan === "peta"}
              onClick={() => setTampilan("peta")}
              ikon={IkonPeta}
              label="Peta"
            />
          </div>

          <div role="group" aria-label="Filter fasilitas wajib" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <ul className="flex gap-2 lg:flex-wrap">
              {pilihanFilter.map(({ kode, label }) => {
                const aktif = filter.includes(kode);
                return (
                  <li key={kode} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => ubahFilter(kode)}
                      className={`inline-flex min-h-11 items-center gap-1 rounded-full border px-4 text-kecil font-bold ${aktif ? "border-tinta bg-tinta text-latar" : "border-garis-kontrol bg-latar text-tinta hover:bg-permukaan"}`}
                    >
                      {aktif && <Check aria-hidden="true" className="size-4" />}
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {sudahMasuk === true && (
            <div className="flex items-center gap-3">
              <label htmlFor="pilihan-urutan" className="text-kecil font-bold text-tinta">
                Urutkan
              </label>
              <select
                id="pilihan-urutan"
                value={urutan}
                onChange={(e) => setUrutanDipilih(e.target.value as Urutan)}
                className="min-h-11 rounded-kontrol border border-garis-kontrol bg-latar px-3 text-kecil text-tinta"
              >
                <option value="skor">Paling sesuai untukmu</option>
                <option value="relevansi">Nama paling cocok</option>
              </select>
            </div>
          )}

          <div className={tampilan === "peta" ? "hidden lg:block" : ""}>
            {!kataKunci ? (
              <PesanKeadaan ikon={Search} judul="Mulai mencari">
                Ketik minimal {MINIMAL_KARAKTER} karakter nama tempat, alamat, atau kota.
              </PesanKeadaan>
            ) : memuat ? (
              <div className="flex flex-col gap-3">
                <p className="text-isi font-bold text-teks-sekunder">Mencari tempat...</p>
                <KerangkaHasil />
              </div>
            ) : galat ? (
              <PesanKeadaan
                ikon={WifiOff}
                nada="galat"
                judul={respons?.jenis === "galat" && respons.layananLuar ? "OpenStreetMap sedang tidak bisa dihubungi" : "Pencarian gagal dimuat"}
                aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
              >
                Koneksi terputus atau server sedang sibuk. Data yang sudah kamu ketik tidak hilang.
              </PesanKeadaan>
            ) : hasil.length === 0 && bisaCariLuas ? (
              <PesanKeadaan
                ikon={SearchX}
                judul={`Belum ada “${kataKunci}” di Aksesin`}
                aksi={<Tombol onClick={() => cariLuas()}>Cari di OpenStreetMap</Tombol>}
              >
                Tempat yang belum pernah dinilai bisa dicari di OpenStreetMap. Tekan Enter di kolom cari atau tombol di bawah.
              </PesanKeadaan>
            ) : hasil.length === 0 ? (
              <PesanKeadaan
                ikon={SearchX}
                judul={`Tidak ada tempat untuk “${kataKunci}”`}
                aksi={
                  filter.length > 0 ? (
                    <Tombol varian="sekunder" onClick={() => setFilter([])}>
                      Hapus filter
                    </Tombol>
                  ) : undefined
                }
              >
                {filter.length > 0
                  ? "Coba kata kunci lain, atau matikan filter fasilitas."
                  : "Coba kata kunci lain, misalnya nama kota atau jenis tempat."}
              </PesanKeadaan>
            ) : (
              <div className="flex flex-col gap-4">
                <ul className="flex flex-col gap-3 lg:gap-4">
                  {hasil.map((t) => (
                    <li key={t.id ?? t.sumberEksternalId}>
                      <HasilRingkas tempat={t} terpilih={kunciTempat(t) === idTerpilih} />
                    </li>
                  ))}
                </ul>
                {bisaCariLuas && (
                  <div className="flex flex-col items-start gap-2 rounded-kontrol bg-permukaan p-4">
                    <p className="text-isi text-tinta">Tempat yang kamu cari belum ada? Tekan Enter untuk mencari juga di OpenStreetMap.</p>
                    <Tombol varian="sekunder" ukuran="ringkas" onClick={() => cariLuas()}>
                      Cari juga di OpenStreetMap
                    </Tombol>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <PanelPeta
          tempat={hasil}
          idTerpilih={idTerpilih}
          onPilih={setIdTerpilih}
          className={tampilan === "peta" ? "flex-1" : "hidden flex-1 lg:block"}
        />
      </main>
      <NavBawah aktif={tampilan === "peta" ? "peta" : "cari"} />
    </>
  );
}

type TombolTampilanProps = {
  aktif: boolean;
  onClick: () => void;
  ikon: typeof List;
  label: string;
};

function TombolTampilan({ aktif, onClick, ikon: Ikon, label }: TombolTampilanProps) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-kontrol text-isi font-bold ${aktif ? "bg-latar text-tinta" : "text-teks-sekunder"}`}
    >
      <Ikon aria-hidden="true" className="size-5" />
      {label}
    </button>
  );
}
