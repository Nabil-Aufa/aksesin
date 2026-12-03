"use client";

import { useState } from "react";
import { Flag, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import { ChipStatusFasilitas } from "@/components/ui/Chip";
import { GambarTempat } from "@/components/ui/GambarTempat";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { TautanTombol } from "@/components/ui/Tombol";
import type { HasilVerifikasi } from "@/lib/bukti/ambil";
import type { HasilAksi } from "@/lib/moderasi/klien";
import { DialogTandai } from "@/components/bukti/DialogTandai";
import type { JenisVerifikasi, LaporanBukti, RingkasanVerifikasiLaporan } from "@/lib/bukti/tipe";

const formatTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

type KartuLaporanProps = {
  laporan: LaporanBukti;
  namaFitur: string;
  sudahMasuk: boolean | null;
  tautanMasuk: string;
  onVerifikasi: (idLaporan: string, sebelumnya: JenisVerifikasi | null, dipilih: JenisVerifikasi) => Promise<HasilVerifikasi>;
  onTandai?: (idLaporan: string, alasan: string) => Promise<HasilAksi<unknown>>;
};

export function KartuLaporan({ laporan, namaFitur, sudahMasuk, tautanMasuk, onVerifikasi, onTandai }: KartuLaporanProps) {
  const [dialogBuka, setDialogBuka] = useState(false);
  const [sudahDitandai, setSudahDitandai] = useState(false);
  const [verifikasi, setVerifikasi] = useState<RingkasanVerifikasiLaporan>(laporan.verifikasi);
  const [memuat, setMemuat] = useState<JenisVerifikasi | null>(null);
  const [pesan, setPesan] = useState<{ teks: string; galat: boolean } | null>(null);

  async function pilih(jenis: JenisVerifikasi) {
    setMemuat(jenis);
    setPesan(null);
    const batal = verifikasi.milikSaya === jenis;
    const hasil = await onVerifikasi(laporan.id, verifikasi.milikSaya, jenis);
    setMemuat(null);
    if (hasil.ok) {
      setVerifikasi(hasil.verifikasi);
      setPesan({ teks: batal ? "Verifikasimu dibatalkan." : "Terima kasih, verifikasimu tersimpan.", galat: false });
    } else {
      setPesan({ teks: hasil.pesan, galat: true });
    }
  }

  const ukuran = laporan.nilaiNumerik !== null ? `${laporan.nilaiNumerik.toLocaleString("id-ID")} cm` : null;

  return (
    <article className="flex flex-col gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-4 sm:p-6">
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primer-muda font-judul font-extrabold text-primer max-sm:hidden"
        >
          {laporan.pelapor.nama.charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="text-isi font-bold wrap-break-word text-tinta">
            {laporan.pelapor.nama}
            {laporan.laporanSaya && <span className="font-normal text-teks-sekunder"> (kamu)</span>}
          </h3>
          <time dateTime={laporan.dibuatPada} className="font-angka text-kecil text-teks-sekunder">
            {formatTanggal.format(new Date(laporan.dibuatPada))}
          </time>
        </div>
        <ChipStatusFasilitas status={laporan.status} />
      </header>

      {laporan.statusModerasi === "perlu_tinjau" && (
        <KotakInfo jenis="peringatan">
          <p>Laporan ini sedang ditinjau moderator, misalnya karena hasil deteksi foto berbeda dengan laporannya.</p>
        </KotakInfo>
      )}

      {(laporan.catatan || ukuran) && (
        <div className="flex flex-col gap-1">
          {ukuran && (
            <p className="text-isi text-tinta">
              {namaFitur} terukur: <span className="font-angka font-semibold">{ukuran}</span>
            </p>
          )}
          {laporan.catatan && <p className="text-isi wrap-break-word text-tinta">{laporan.catatan}</p>}
        </div>
      )}

      {laporan.foto.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(0,20rem))]">
          {laporan.foto.map((f, i) => (
            <li key={f.id}>
              <GambarTempat
                src={f.url}
                alt={`Foto ${i + 1} dari ${laporan.pelapor.nama} untuk ${namaFitur.toLowerCase()}`}
                deteksi={f.statusDeteksi === "selesai" ? f.deteksi : undefined}
                kredit={f.atribusi}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3 border-t border-garis-dekoratif pt-4 sm:flex-row sm:flex-wrap sm:items-center">
        {laporan.laporanSaya ? (
          <p className="text-isi text-teks-sekunder">
            Ini laporanmu. Pengguna lain yang memverifikasinya:{" "}
            <span className="font-angka font-semibold text-tinta">
              {verifikasi.setuju} setuju · {verifikasi.sanggah} sanggah
            </span>
          </p>
        ) : (
          <>
            <p id={`tanya-${laporan.id}`} className="text-isi font-bold text-tinta">
              <span className="sm:hidden">Sesuai kondisi sekarang?</span>
              <span className="max-sm:hidden">Apakah ini sesuai kondisi sekarang?</span>
            </p>
            {sudahMasuk === false ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-angka text-kecil text-teks-sekunder">
                  {verifikasi.setuju} setuju · {verifikasi.sanggah} sanggah
                </span>
                <TautanTombol href={tautanMasuk} varian="sekunder" ukuran="ringkas">
                  Masuk untuk memverifikasi
                </TautanTombol>
              </div>
            ) : (
              <div role="group" aria-labelledby={`tanya-${laporan.id}`} className="grid grid-cols-2 gap-3 sm:flex">
                <TombolVerifikasi
                  jenis="setuju"
                  ikon={ThumbsUp}
                  jumlah={verifikasi.setuju}
                  dipilih={verifikasi.milikSaya === "setuju"}
                  memuat={memuat === "setuju"}
                  nonaktif={memuat !== null || sudahMasuk === null}
                  onClick={() => pilih("setuju")}
                />
                <TombolVerifikasi
                  jenis="sanggah"
                  ikon={ThumbsDown}
                  jumlah={verifikasi.sanggah}
                  dipilih={verifikasi.milikSaya === "sanggah"}
                  memuat={memuat === "sanggah"}
                  nonaktif={memuat !== null || sudahMasuk === null}
                  onClick={() => pilih("sanggah")}
                />
              </div>
            )}
          </>
        )}
        {onTandai && sudahMasuk === true && !laporan.laporanSaya && (
          <div className="sm:ml-auto">
            {sudahDitandai ? (
              <p className="text-kecil text-teks-sekunder">Kamu sudah menandai laporan ini.</p>
            ) : (
              <button
                type="button"
                onClick={() => setDialogBuka(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-kontrol px-2 text-isi font-bold text-teks-sekunder hover:bg-permukaan hover:text-tinta"
              >
                <Flag aria-hidden="true" className="size-5" />
                Tandai laporan
              </button>
            )}
          </div>
        )}
        <p aria-live="polite" className={`text-kecil empty:hidden sm:basis-full ${pesan?.galat ? "text-bahaya" : "text-sukses"}`}>
          {pesan?.teks}
        </p>
      </div>
      {onTandai && (
        <DialogTandai
          buka={dialogBuka}
          namaPelapor={laporan.pelapor.nama}
          onTutup={() => setDialogBuka(false)}
          onKirim={async (alasan) => {
            const hasil = await onTandai(laporan.id, alasan);
            if (hasil.ok || hasil.status === 409) {
              setSudahDitandai(true);
              setPesan({
                teks: hasil.ok
                  ? "Tanda terkirim. Moderator akan meninjau laporan ini."
                  : "Kamu sudah pernah menandai laporan ini. Moderator akan meninjaunya.",
                galat: false,
              });
              return { ok: true, data: null };
            }
            return hasil;
          }}
        />
      )}
    </article>
  );
}

type TombolVerifikasiProps = {
  jenis: JenisVerifikasi;
  ikon: LucideIcon;
  jumlah: number;
  dipilih: boolean;
  memuat: boolean;
  nonaktif: boolean;
  onClick: () => void;
};

function TombolVerifikasi({ jenis, ikon: Ikon, jumlah, dipilih, memuat, nonaktif, onClick }: TombolVerifikasiProps) {
  const label = jenis === "setuju" ? (dipilih ? "Kamu setuju" : "Setuju") : dipilih ? "Kamu sanggah" : "Sanggah";
  const warnaDipilih = jenis === "setuju" ? "border-sukses bg-sukses-latar text-sukses" : "border-bahaya bg-bahaya-latar text-bahaya";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={nonaktif}
      aria-pressed={dipilih}
      aria-busy={memuat || undefined}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-kontrol border-2 px-4 text-isi font-bold disabled:cursor-not-allowed sm:min-h-11 ${dipilih ? warnaDipilih : "border-garis-kontrol bg-latar text-tinta hover:bg-permukaan"}`}
    >
      <Ikon aria-hidden="true" className="size-5" />
      {label}
      <span className="font-angka font-semibold">
        {jumlah}
        <span className="sr-only"> orang</span>
      </span>
    </button>
  );
}
