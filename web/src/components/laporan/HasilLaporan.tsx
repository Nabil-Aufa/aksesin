"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, CircleHelp, LoaderCircle } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { GambarTempat } from "@/components/ui/GambarTempat";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import { namaFitur, type DataTerkirim } from "@/components/laporan/FormulirLaporan";
import { kalimatKecocokan } from "@/lib/laporan/deteksi";
import type { HasilFoto } from "@/lib/laporan/skema";

type HasilLaporanProps = {
  data: DataTerkirim;
  namaTempat: string;
  tautanDetail: string;
  onLaporLagi: () => void;
  onDeteksiUlang: (idLaporan: string) => Promise<HasilFoto[]>;
  tingkatJudul?: 1 | 2;
};

export function HasilLaporan({
  data,
  namaTempat,
  tautanDetail,
  onLaporLagi,
  onDeteksiUlang,
  tingkatJudul = 1,
}: HasilLaporanProps) {
  const Judul = tingkatJudul === 1 ? "h1" : "h2";
  const [hasilFoto, setHasilFoto] = useState(data.laporan.foto);
  const [mendeteksi, setMendeteksi] = useState(false);
  const [pesanUlang, setPesanUlang] = useState<string | null>(null);
  const judul = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    judul.current?.focus();
  }, []);

  const { isian } = data;
  const perluTinjau = data.laporan.statusModerasi === "perlu_tinjau";

  async function ulangi() {
    setMendeteksi(true);
    setPesanUlang(null);
    try {
      const baru = await onDeteksiUlang(data.laporan.id);
      setHasilFoto((lama) => lama.map((f) => baru.find((b) => b.id === f.id) ?? f));
      setPesanUlang("Deteksi ulang selesai.");
    } catch (e) {
      setPesanUlang(e instanceof Error ? e.message : "Deteksi ulang gagal. Coba lagi nanti.");
    }
    setMendeteksi(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-kartu border-2 border-sukses bg-latar p-5 sm:flex-row sm:items-center sm:p-7">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-sukses-latar">
          <CircleCheck aria-hidden="true" className="size-8 text-sukses" />
        </span>
        <div className="flex flex-col gap-1">
          <Judul ref={judul} tabIndex={-1} className="font-judul text-judul-1 text-tinta">
            Laporan terkirim. Terima kasih!
          </Judul>
          <p className="text-isi text-teks-sekunder">
            {namaFitur(isian.kodeFitur)} · {namaTempat}
            {isian.nilaiNumerik !== null && (
              <>
                {" · "}
                <span className="font-angka">{isian.nilaiNumerik} cm</span>
              </>
            )}
            .{" "}
            {perluTinjau
              ? "Laporanmu akan ditinjau moderator karena hasil deteksi foto berbeda dengan laporanmu."
              : "Laporanmu langsung tampil dan menunggu verifikasi pengguna lain."}
          </p>
        </div>
      </section>

      {hasilFoto.length > 0 && (
        <section aria-labelledby="judul-hasil-foto" className="flex flex-col gap-4">
          <h2 id="judul-hasil-foto" className="sr-only">
            Hasil deteksi AI per foto
          </h2>
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {hasilFoto.map((f, i) => (
              <li key={f.id}>
                <KartuFoto
                  urutan={i + 1}
                  hasil={f}
                  pratinjau={data.foto[i]?.pratinjau}
                  kodeFitur={isian.kodeFitur}
                  status={isian.status}
                  mendeteksi={mendeteksi}
                  onUlangi={ulangi}
                />
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="text-kecil text-teks-sekunder empty:hidden">
            {pesanUlang}
          </p>
        </section>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Tombol varian="sekunder" onClick={onLaporLagi}>
          Laporkan fasilitas lain
        </Tombol>
        <TautanTombol href={tautanDetail}>Kembali ke detail tempat</TautanTombol>
      </div>
    </div>
  );
}

type KartuFotoProps = {
  urutan: number;
  hasil: HasilFoto;
  pratinjau: string | undefined;
  kodeFitur: DataTerkirim["isian"]["kodeFitur"];
  status: DataTerkirim["isian"]["status"];
  mendeteksi: boolean;
  onUlangi: () => void;
};

function KartuFoto({ urutan, hasil, pratinjau, kodeFitur, status, mendeteksi, onUlangi }: KartuFotoProps) {
  const selesai = hasil.statusDeteksi === "selesai";
  return (
    <article className="flex h-full flex-col gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-judul text-judul-3 text-tinta">Foto {urutan}</h3>
        {selesai ? (
          <Chip nada="sukses" ikon={Check}>
            Deteksi selesai
          </Chip>
        ) : hasil.statusDeteksi === "gagal" ? (
          <Chip nada="netral" ikon={CircleHelp}>
            Deteksi gagal
          </Chip>
        ) : (
          <Chip nada="netral" ikon={LoaderCircle}>
            Belum dideteksi
          </Chip>
        )}
      </div>
      {pratinjau && (
        <GambarTempat src={pratinjau} alt={`Foto ${urutan} yang kamu unggah`} deteksi={selesai ? hasil.deteksi : undefined} />
      )}
      {selesai ? (
        <p className="text-isi text-tinta">{kalimatKecocokan(kodeFitur, status, hasil.deteksi)}</p>
      ) : (
        <>
          <KotakInfo jenis="peringatan">
            <p>
              {hasil.statusDeteksi === "gagal"
                ? "Layanan AI sedang tidak tersedia. Fotomu tetap tersimpan bersama laporan."
                : "Deteksi AI belum berjalan untuk foto ini. Fotomu tetap tersimpan bersama laporan."}
            </p>
          </KotakInfo>
          <Tombol varian="sekunder" memuat={mendeteksi} onClick={onUlangi} className="self-start">
            Coba deteksi ulang
          </Tombol>
        </>
      )}
    </article>
  );
}
