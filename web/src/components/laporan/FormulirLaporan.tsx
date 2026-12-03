"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { ikonFitur } from "@/components/tempat/BarisFasilitas";
import { KolomIsian } from "@/components/ui/KolomIsian";
import { PilihanKartu, type NadaPilihan } from "@/components/ui/PilihanKartu";
import { RingkasanGalat } from "@/components/ui/RingkasanGalat";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import { UnggahFoto, useDaftarFoto, type FotoLokal } from "@/components/laporan/UnggahFoto";
import type { PengunggahFoto } from "@/lib/laporan/foto";
import type { HasilKirim } from "@/lib/laporan/kirim";
import {
  BATAS_NILAI,
  butuhUkuran,
  galatPerKolom,
  keAngka,
  MAKS_CATATAN,
  skemaLaporan,
  type GalatLaporan,
  type KolomLaporan,
  type Laporan,
  type LaporanTerkirim,
  type StatusLaporan,
} from "@/lib/laporan/skema";
import { daftarFitur } from "@/lib/tempat/detail";
import type { KodeFitur } from "@/types/tempat";

export const pilihanStatus: { nilai: StatusLaporan; label: string; ikon: LucideIcon; nada: NadaPilihan }[] = [
  { nilai: "tersedia", label: "Tersedia", ikon: Check, nada: "sukses" },
  { nilai: "terbatas", label: "Terbatas", ikon: TriangleAlert, nada: "peringatan" },
  { nilai: "tidak_tersedia", label: "Tidak tersedia", ikon: X, nada: "bahaya" },
];

const LANGKAH = ["Fasilitas", "Kondisi", "Foto", "Periksa dan kirim"] as const;

const kolomLangkah: Record<number, KolomLaporan[]> = {
  1: ["kodeFitur"],
  2: ["status", "nilaiNumerik"],
  3: ["foto", "catatan"],
};

const idKolom: Record<KolomLaporan, string | null> = {
  tempatId: null,
  kodeFitur: "fitur-akses_masuk",
  status: "status-tersedia",
  nilaiNumerik: "kolom-nilai",
  catatan: "kolom-catatan",
  foto: "unggah-foto",
};

export type DataTerkirim = {
  laporan: LaporanTerkirim;
  isian: Laporan;
  foto: FotoLokal[];
};

type FormulirLaporanProps = {
  tempat: { id: string; nama: string };
  fiturAwal: KodeFitur | null;
  tautanBatal: string;
  pengunggah: PengunggahFoto;
  onKirim: (laporan: Laporan) => Promise<HasilKirim>;
  onTerkirim: (data: DataTerkirim) => void;
  tingkatJudul?: 1 | 2;
};

export function namaFitur(kode: KodeFitur) {
  return daftarFitur.find((f) => f.kode === kode)?.nama ?? kode;
}

export function FormulirLaporan({
  tempat,
  fiturAwal,
  tautanBatal,
  pengunggah,
  onKirim,
  onTerkirim,
  tingkatJudul = 1,
}: FormulirLaporanProps) {
  const Judul = tingkatJudul === 1 ? "h1" : "h2";
  const [kodeFitur, setKodeFitur] = useState<KodeFitur | null>(fiturAwal);
  const [status, setStatus] = useState<StatusLaporan | null>(null);
  const [nilai, setNilai] = useState("");
  const [catatan, setCatatan] = useState("");
  const [langkah, setLangkah] = useState(1);
  const [galat, setGalat] = useState<GalatLaporan>({});
  const [pesanUmum, setPesanUmum] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const foto = useDaftarFoto(pengunggah);
  const ringkasan = useRef<HTMLDivElement>(null);
  const judulLangkah = useRef<HTMLHeadingElement>(null);

  const berukuran = butuhUkuran(kodeFitur);
  const batas = kodeFitur ? BATAS_NILAI[kodeFitur] : undefined;
  const nomorFoto = berukuran ? 4 : 3;
  const namaTempat = tempat.nama;

  function isian() {
    return {
      tempatId: tempat.id,
      kodeFitur,
      status,
      nilaiNumerik: berukuran ? keAngka(nilai) : null,
      catatan,
      foto: foto.daftar
        .filter((f) => f.path)
        .map((f) => ({ path: f.path!, namaBerkas: f.namaBerkas, ukuranByte: f.ukuranByte })),
    };
  }

  function periksa(kolom: KolomLaporan[] | null) {
    const hasil = skemaLaporan.safeParse(isian());
    const semua: GalatLaporan = hasil.success ? {} : galatPerKolom(hasil.error);
    if (foto.daftar.some((f) => f.keadaan === "memproses" || f.keadaan === "mengunggah")) {
      semua.foto = "Tunggu semua foto selesai diunggah";
    } else if (foto.daftar.some((f) => f.keadaan === "gagal")) {
      semua.foto = "Ada foto yang gagal diunggah. Ulangi atau hapus foto itu.";
    }
    const terpilih = kolom
      ? (Object.fromEntries(Object.entries(semua).filter(([k]) => kolom.includes(k as KolomLaporan))) as GalatLaporan)
      : semua;
    return { galat: terpilih, data: hasil.success ? hasil.data : null };
  }

  function tampilkanGalat(baru: GalatLaporan, pesan: string | null = null) {
    const { tempatId, ...lain } = baru;
    const langkahGalat = [1, 2, 3].find((n) => kolomLangkah[n].some((k) => k in lain));
    if (langkah === 4 && langkahGalat && !window.matchMedia("(min-width: 40rem)").matches) setLangkah(langkahGalat);
    setGalat(lain);
    setPesanUmum(tempatId ?? pesan);
    requestAnimationFrame(() => ringkasan.current?.focus());
  }

  function pindahLangkah(ke: number) {
    setGalat({});
    setPesanUmum(null);
    setLangkah(ke);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      judulLangkah.current?.focus();
    });
  }

  function lanjut() {
    const { galat: baru } = periksa(kolomLangkah[langkah]);
    if (Object.keys(baru).length > 0) return tampilkanGalat(baru);
    pindahLangkah(langkah + 1);
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (langkah < 4 && !window.matchMedia("(min-width: 40rem)").matches) return lanjut();

    const { galat: baru, data } = periksa(null);
    if (Object.keys(baru).length > 0 || !data) return tampilkanGalat(baru);

    setGalat({});
    setPesanUmum(null);
    setMengirim(true);
    const hasil = await onKirim(data);
    setMengirim(false);
    if (hasil.ok) {
      onTerkirim({ laporan: hasil.laporan, isian: data, foto: foto.daftar });
      return;
    }
    tampilkanGalat(hasil.galat, hasil.pesan ?? null);
  }

  const terlihat = (n: number) => (langkah === n ? "" : "max-sm:hidden");
  const daftarGalat = (Object.entries(galat) as [KolomLaporan, string][]).map(([kolom, pesan]) => ({
    kolom,
    pesan,
    href: `#${idKolom[kolom] ?? ""}`,
  }));

  const judulHp = [
    `Fasilitas apa yang kamu laporkan di ${namaTempat}?`,
    `Bagaimana kondisi ${kodeFitur ? namaFitur(kodeFitur).toLowerCase() : "fasilitas ini"} di ${namaTempat}?`,
    "Tambahkan foto bukti",
    "Periksa laporanmu",
  ][langkah - 1];

  return (
    <form
      noValidate
      onSubmit={kirim}
      className="flex flex-col gap-7 sm:rounded-kartu sm:border sm:border-garis-dekoratif sm:bg-latar sm:p-10"
    >
      <div className="flex flex-col gap-2 max-sm:hidden">
        <p className="text-kecil font-bold text-teks-sekunder uppercase">{namaTempat}</p>
        <Judul className="font-judul text-judul-1 text-tinta">Tambah laporan fasilitas</Judul>
        <p className="text-isi text-teks-sekunder">
          Satu laporan untuk satu fasilitas. Ukuran dan foto membuat laporanmu lebih dipercaya.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:hidden">
        <div className="flex flex-col gap-2">
          <p className="font-angka text-kecil font-semibold text-teks-sekunder">
            Langkah {langkah} dari {LANGKAH.length} · {LANGKAH[langkah - 1]}
          </p>
          <div aria-hidden="true" className="grid grid-cols-4 gap-1">
            {LANGKAH.map((l, i) => (
              <span key={l} className={`h-1.5 rounded-full ${i < langkah ? "bg-primer" : "bg-garis-dekoratif"}`} />
            ))}
          </div>
        </div>
        <Judul ref={judulLangkah} tabIndex={-1} className="font-judul text-judul-2 font-extrabold text-tinta">
          {judulHp}
        </Judul>
      </div>

      <RingkasanGalat ref={ringkasan} galat={daftarGalat} pesanUmum={pesanUmum} />

      <fieldset className={`flex flex-col gap-3 ${terlihat(1)}`}>
        <legend className="mb-3 font-judul text-judul-3 text-tinta max-sm:sr-only">
          1. Fasilitas apa yang kamu laporkan?
        </legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {daftarFitur.map((f) => (
            <PilihanKartu
              key={f.kode}
              id={`fitur-${f.kode}`}
              jenis="radio"
              name="kodeFitur"
              value={f.kode}
              checked={kodeFitur === f.kode}
              onChange={() => setKodeFitur(f.kode)}
              label={f.nama}
              ikon={ikonFitur[f.kode]}
              ikonDiHp
            />
          ))}
        </div>
        {galat.kodeFitur && <PesanGalat>{galat.kodeFitur}</PesanGalat>}
      </fieldset>

      <fieldset className={`flex flex-col gap-3 ${terlihat(2)}`}>
        <legend className="mb-3 font-judul text-judul-3 text-tinta max-sm:sr-only">2. Bagaimana kondisinya?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {pilihanStatus.map((s) => (
            <PilihanKartu
              key={s.nilai}
              id={`status-${s.nilai}`}
              jenis="radio"
              name="status"
              value={s.nilai}
              checked={status === s.nilai}
              onChange={() => setStatus(s.nilai)}
              label={s.label}
              ikon={s.ikon}
              nada={s.nada}
              ikonDiHp
            />
          ))}
        </div>
        {galat.status && <PesanGalat>{galat.status}</PesanGalat>}
      </fieldset>

      {batas && (
        <fieldset className={`flex flex-col gap-3 ${terlihat(2)}`}>
          <legend className="mb-1 font-judul text-judul-3 text-tinta max-sm:sr-only">3. Ukuran</legend>
          <KolomIsian
            id="kolom-nilai"
            label={batas.label}
            keterangan={`${batas.bantuan} Antara ${batas.min} dan ${batas.maks} cm.`}
            inputMode="decimal"
            value={nilai}
            onChange={(e) => setNilai(e.target.value)}
            galat={galat.nilaiNumerik}
            className="sm:max-w-90 [&_input]:font-angka"
          />
        </fieldset>
      )}

      <fieldset className={`flex flex-col gap-3 ${terlihat(3)}`} aria-describedby="bantuan-foto">
        <legend className="mb-1 font-judul text-judul-3 text-tinta max-sm:sr-only">{nomorFoto}. Foto bukti</legend>
        <p id="bantuan-foto" className="-mt-1 text-isi text-teks-sekunder">
          Opsional, paling banyak 5 foto. Foto diperkecil otomatis sebelum diunggah.
        </p>
        <UnggahFoto {...foto} idTombol="unggah-foto" galat={galat.foto} />
      </fieldset>

      <div className={`flex flex-col gap-2 ${terlihat(3)}`}>
        <label htmlFor="kolom-catatan" className="text-kecil font-bold text-tinta">
          Catatan (opsional)
        </label>
        <p id="kolom-catatan-keterangan" className="-mt-1 text-kecil text-teks-sekunder">
          Misalnya letak fasilitas atau hal yang perlu diketahui orang lain.
        </p>
        <textarea
          id="kolom-catatan"
          rows={3}
          maxLength={MAKS_CATATAN}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          aria-invalid={galat.catatan ? true : undefined}
          aria-describedby="kolom-catatan-keterangan kolom-catatan-jumlah"
          className="rounded-kontrol border border-garis-kontrol bg-latar px-4 py-3 text-isi text-tinta aria-invalid:border-2 aria-invalid:border-bahaya"
        />
        <p id="kolom-catatan-jumlah" className="self-end font-angka text-kecil text-teks-sekunder">
          {catatan.length}/{MAKS_CATATAN}
        </p>
      </div>

      {langkah === 4 && (
        <RingkasanIsian
          className="sm:hidden"
          baris={[
            { kunci: "Fasilitas", nilai: kodeFitur ? namaFitur(kodeFitur) : "-", langkah: 1 },
            { kunci: "Kondisi", nilai: pilihanStatus.find((s) => s.nilai === status)?.label ?? "-", langkah: 2 },
            ...(batas
              ? [{ kunci: batas.label.replace(" (cm)", ""), nilai: `${nilai.replace(",", ".")} cm`, langkah: 2 }]
              : []),
            { kunci: "Foto", nilai: `${foto.daftar.length} foto`, langkah: 3 },
            { kunci: "Catatan", nilai: catatan.trim() || "Tidak ada", langkah: 3 },
          ]}
          onUbah={pindahLangkah}
        />
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-garis-dekoratif pt-5 max-sm:hidden sm:flex-row sm:justify-end">
        <TautanTombol href={tautanBatal} varian="teks">
          Batal
        </TautanTombol>
        <Tombol type="submit" memuat={mengirim}>
          Kirim laporan
        </Tombol>
      </div>

      <div className="sticky bottom-0 -mx-4 flex gap-3 border-t border-garis-dekoratif bg-latar px-4 py-3 sm:hidden">
        {langkah === 1 ? (
          <TautanTombol href={tautanBatal} varian="sekunder">
            Batal
          </TautanTombol>
        ) : (
          <Tombol varian="sekunder" onClick={() => pindahLangkah(langkah - 1)}>
            Kembali
          </Tombol>
        )}
        {langkah < 4 ? (
          // key berbeda supaya tombol kirim tidak memakai ulang elemen tombol lanjut yang sedang diklik.
          <Tombol key="lanjut" onClick={lanjut} className="flex-1">
            {["Lanjut ke kondisi", "Lanjut ke foto", "Periksa laporan"][langkah - 1]}
          </Tombol>
        ) : (
          <Tombol key="kirim" type="submit" memuat={mengirim} className="flex-1">
            Kirim laporan
          </Tombol>
        )}
      </div>
    </form>
  );
}

function PesanGalat({ children }: { children: string }) {
  return <p className="text-kecil font-bold text-bahaya">{children}</p>;
}

function RingkasanIsian({
  baris,
  onUbah,
  className,
}: {
  baris: { kunci: string; nilai: string; langkah: number }[];
  onUbah: (langkah: number) => void;
  className: string;
}) {
  return (
    <dl className={`flex flex-col divide-y divide-garis-dekoratif rounded-kartu border border-garis-dekoratif ${className}`}>
      {baris.map(({ kunci, nilai, langkah }) => (
        <div key={kunci} className="flex items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <dt className="text-kecil text-teks-sekunder">{kunci}</dt>
            <dd className="text-isi font-bold wrap-break-word text-tinta">{nilai}</dd>
          </div>
          <Tombol varian="teks" ukuran="ringkas" onClick={() => onUbah(langkah)}>
            Ubah<span className="sr-only"> {kunci.toLowerCase()}</span>
          </Tombol>
        </div>
      ))}
    </dl>
  );
}
