"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, FileSearch, MapPinOff, Plus, WifiOff } from "lucide-react";
import { KartuLaporan } from "@/components/bukti/KartuLaporan";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { AppBar } from "@/components/ui/AppBar";
import { ChipStatusFasilitas, penandaKepercayaan } from "@/components/ui/Chip";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import { useSudahMasuk } from "@/lib/auth/sesi";
import { adalahTempatContoh, ambilBukti, ubahVerifikasi, ubahVerifikasiContoh, type HasilVerifikasi } from "@/lib/bukti/ambil";
import { kirimTanda, type HasilAksi } from "@/lib/moderasi/klien";
import type { BuktiFasilitas, JenisVerifikasi } from "@/lib/bukti/tipe";
import { daftarFitur, TempatTidakDitemukan, ukuranBerlabel } from "@/lib/tempat/detail";
import type { KodeFitur } from "@/types/tempat";

type Keadaan =
  | { kunci: string; jenis: "data"; data: BuktiFasilitas }
  | { kunci: string; jenis: "tidak-ditemukan" }
  | { kunci: string; jenis: "galat" };

type HalamanBuktiProps = { id: string; kode: KodeFitur };

export function HalamanBukti({ id, kode }: HalamanBuktiProps) {
  const [percobaan, setPercobaan] = useState(0);
  const [keadaan, setKeadaan] = useState<Keadaan | null>(null);
  const sudahMasuk = useSudahMasuk();
  const kunci = `${id}|${kode}|${percobaan}|${sudahMasuk}`;
  const namaFitur = daftarFitur.find((f) => f.kode === kode)?.nama ?? kode;
  const tautanTempat = `/tempat/${encodeURIComponent(id)}`;
  const tautanIni = `${tautanTempat}/bukti?fitur=${kode}`;

  useEffect(() => {
    if (sudahMasuk === null) return;
    const pembatal = new AbortController();
    ambilBukti(id, kode, pembatal.signal)
      .then((data) => setKeadaan({ kunci, jenis: "data", data }))
      .catch((galat: unknown) => {
        if (galat instanceof DOMException && galat.name === "AbortError") return;
        setKeadaan({ kunci, jenis: galat instanceof TempatTidakDitemukan ? "tidak-ditemukan" : "galat" });
      });
    return () => pembatal.abort();
  }, [id, kode, kunci, sudahMasuk]);

  async function verifikasi(idLaporan: string, sebelumnya: JenisVerifikasi | null, dipilih: JenisVerifikasi): Promise<HasilVerifikasi> {
    if (adalahTempatContoh(id)) {
      const laporan = keadaan?.jenis === "data" ? keadaan.data.laporan.find((l) => l.id === idLaporan) : undefined;
      const dasar = laporan ? { ...laporan.verifikasi, milikSaya: sebelumnya } : { setuju: 0, sanggah: 0, milikSaya: sebelumnya };
      return { ok: true, verifikasi: ubahVerifikasiContoh(dasar, dipilih) };
    }
    return ubahVerifikasi(idLaporan, sebelumnya, dipilih);
  }

  async function tandai(idLaporan: string, alasan: string): Promise<HasilAksi<unknown>> {
    if (adalahTempatContoh(id)) return { ok: true, data: null };
    return kirimTanda(idLaporan, alasan);
  }

  const data = keadaan?.kunci === kunci && keadaan.jenis === "data" ? keadaan.data : null;
  const memuat = !keadaan || keadaan.kunci !== kunci;

  return (
    <>
      <title>{data ? `Bukti ${namaFitur} · ${data.tempat.nama} | Aksesin` : `Bukti ${namaFitur} | Aksesin`}</title>
      <HeaderDesktop />
      <div className="lg:hidden">
        <AppBar judul={`Bukti · ${namaFitur}`} tautanKembali={tautanTempat} />
      </div>
      <main id="konten-utama" className="flex-1 bg-permukaan pb-28 lg:pb-16">
        <div className="mx-auto flex w-full max-w-360 flex-col gap-5 px-4 py-4 lg:gap-6 lg:px-26 lg:py-6">
          <Link
            href={tautanTempat}
            className="hidden min-h-11 items-center gap-2 self-start rounded-kontrol text-isi font-bold text-primer hover:underline lg:inline-flex"
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
            {data ? `Kembali ke ${data.tempat.nama}` : "Kembali ke detail tempat"}
          </Link>

          {memuat ? (
            <div role="status" className="flex flex-col gap-4">
              <span className="sr-only">Memuat bukti fasilitas</span>
              <div className="h-12 w-1/2 animate-pulse rounded-kontrol bg-garis-dekoratif motion-reduce:animate-none" />
              <div className="h-28 animate-pulse rounded-kartu bg-garis-dekoratif motion-reduce:animate-none" />
              <div className="h-64 animate-pulse rounded-kartu bg-garis-dekoratif motion-reduce:animate-none" />
            </div>
          ) : keadaan.jenis === "tidak-ditemukan" ? (
            <>
              <h1 className="sr-only">Bukti {namaFitur}</h1>
              <PesanKeadaan ikon={MapPinOff} judul="Tempat tidak ditemukan" aksi={<TautanTombol href="/cari">Cari tempat lain</TautanTombol>}>
                Tautannya mungkin salah, atau tempat ini sudah dihapus.
              </PesanKeadaan>
            </>
          ) : keadaan.jenis === "galat" ? (
            <>
              <h1 className="sr-only">Bukti {namaFitur}</h1>
              <PesanKeadaan
                ikon={WifiOff}
                nada="galat"
                judul="Bukti fasilitas gagal dimuat"
                aksi={<Tombol onClick={() => setPercobaan((n) => n + 1)}>Coba lagi</Tombol>}
              >
                Koneksi terputus atau server sedang sibuk.
              </PesanKeadaan>
            </>
          ) : (
            <IsiBukti
              data={keadaan.data}
              kode={kode}
              namaFitur={namaFitur}
              sudahMasuk={sudahMasuk}
              tautanMasuk={`/masuk?kembali=${encodeURIComponent(tautanIni)}`}
              onVerifikasi={verifikasi}
              onTandai={tandai}
            />
          )}
        </div>
      </main>
    </>
  );
}

type IsiBuktiProps = {
  data: BuktiFasilitas;
  kode: KodeFitur;
  namaFitur: string;
  sudahMasuk: boolean | null;
  tautanMasuk: string;
  onVerifikasi: (idLaporan: string, sebelumnya: JenisVerifikasi | null, dipilih: JenisVerifikasi) => Promise<HasilVerifikasi>;
  onTandai: (idLaporan: string, alasan: string) => Promise<HasilAksi<unknown>>;
};

function IsiBukti({ data, kode, namaFitur, sudahMasuk, tautanMasuk, onVerifikasi, onTandai }: IsiBuktiProps) {
  const { tempat, fasilitas, laporan } = data;
  const tautanTempat = `/tempat/${encodeURIComponent(tempat.id)}`;
  const tautanLapor = `${tautanTempat}/lapor?fitur=${kode}`;
  const adaData = fasilitas.status !== "tidak_diketahui";
  const kepercayaan = penandaKepercayaan[fasilitas.kepercayaan.tingkat];
  const IkonKepercayaan = kepercayaan.ikon;
  const ukuran = ukuranBerlabel(fasilitas);
  const ringkasLaporan = `${laporan.length} laporan · ${fasilitas.jumlahFoto} foto`;
  const teksKepercayaan = kepercayaan.label.replace("Kepercayaan ", "").replace(/^./, (h) => h.toUpperCase());
  const nilaiKepercayaan = fasilitas.kepercayaan.nilai.toLocaleString("id-ID", { minimumFractionDigits: 2 });

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-kecil font-bold wrap-break-word text-teks-sekunder uppercase">
            Bukti fasilitas · {tempat.nama}
          </p>
          <h1 className="font-judul text-judul-1 text-tinta lg:text-judul-besar">{namaFitur}</h1>
        </div>
        <TautanTombol href={tautanLapor} className="max-lg:hidden">
          <Plus aria-hidden="true" className="size-5" />
          Tambah laporan {namaFitur.toLowerCase()}
        </TautanTombol>
      </div>

      <nav aria-label="Fasilitas lain di tempat ini" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <ul className="flex gap-2 lg:flex-wrap">
          {daftarFitur.map((f) => (
            <li key={f.kode} className="shrink-0">
              <Link
                href={`${tautanTempat}/bukti?fitur=${f.kode}`}
                aria-current={f.kode === kode ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-isi font-bold whitespace-nowrap ${f.kode === kode ? "border-tinta bg-tinta text-latar" : "border-garis-kontrol bg-latar text-tinta hover:bg-permukaan"}`}
              >
                {f.nama}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 rounded-kartu border border-garis-dekoratif bg-latar p-4 lg:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ChipStatusFasilitas status={fasilitas.status} />
          <span className="font-angka text-kecil font-semibold text-tinta">
            {ukuran ? `${ukuran.nilai} · ` : ""}
            {ringkasLaporan}
          </span>
        </div>
        {adaData && (
          <p className="text-kecil text-teks-sekunder">
            Kepercayaan {teksKepercayaan.toLowerCase()} ({nilaiKepercayaan})
          </p>
        )}
      </div>

      <dl
        className={`grid overflow-hidden rounded-kartu border border-garis-dekoratif bg-latar max-lg:hidden ${fasilitas.satuan ? "grid-cols-4" : "grid-cols-3"}`}
      >
        <SelRingkasan label="Status saat ini">
          <ChipStatusFasilitas status={fasilitas.status} />
        </SelRingkasan>
        <SelRingkasan label="Kepercayaan">
          {adaData ? (
            <span className="inline-flex items-center gap-2 font-angka text-judul-3 font-semibold text-tinta">
              <IkonKepercayaan aria-hidden="true" className="size-5 shrink-0" />
              {teksKepercayaan} · {nilaiKepercayaan}
            </span>
          ) : (
            <span className="text-isi text-teks-sekunder">Belum ada data</span>
          )}
        </SelRingkasan>
        {fasilitas.satuan && (
          <SelRingkasan label={ukuran ? `${ukuran.label} terukur` : "Ukuran terukur"}>
            {ukuran ? (
              <span className="font-angka text-judul-2 font-semibold text-tinta">{ukuran.nilai}</span>
            ) : (
              <span className="text-isi text-teks-sekunder">Belum diukur</span>
            )}
          </SelRingkasan>
        )}
        <SelRingkasan label="Laporan aktif">
          <span className="font-angka text-judul-3 font-semibold text-tinta">{ringkasLaporan}</span>
        </SelRingkasan>
      </dl>

      <section aria-labelledby="judul-laporan" className="flex flex-col gap-4">
        <h2 id="judul-laporan" className="font-judul text-judul-2 text-tinta">
          Laporan, terbaru dulu
        </h2>
        {laporan.length === 0 ? (
          <PesanKeadaan
            ikon={FileSearch}
            judul={`Belum ada laporan ${namaFitur.toLowerCase()}`}
            aksi={<TautanTombol href={tautanLapor}>Tambah laporan</TautanTombol>}
          >
            Jadilah yang pertama melaporkan kondisi {namaFitur.toLowerCase()} di {tempat.nama}.
          </PesanKeadaan>
        ) : (
          <ul className="flex flex-col gap-4">
            {laporan.map((l) => (
              <li key={l.id}>
                <KartuLaporan
                  laporan={l}
                  namaFitur={namaFitur}
                  sudahMasuk={sudahMasuk}
                  tautanMasuk={tautanMasuk}
                  onVerifikasi={onVerifikasi}
                  onTandai={onTandai}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-garis-dekoratif bg-latar px-4 py-3 lg:hidden">
        <TautanTombol href={tautanLapor} className="w-full">
          <Plus aria-hidden="true" className="size-5" />
          Tambah laporan {namaFitur.toLowerCase()}
        </TautanTombol>
      </div>
    </>
  );
}

function SelRingkasan({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-garis-dekoratif p-6 not-last:border-r">
      <dt className="text-mini font-bold text-teks-sekunder uppercase">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
