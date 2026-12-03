"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { KolomIsian } from "@/components/ui/KolomIsian";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { PilihanKartu } from "@/components/ui/PilihanKartu";
import { Tombol } from "@/components/ui/Tombol";
import type { HasilAksi } from "@/lib/moderasi/klien";
import { ALASAN_TANDA, susunAlasanTanda } from "@/lib/moderasi/tipe";

type DialogTandaiProps = {
  buka: boolean;
  namaPelapor: string;
  onTutup: () => void;
  onKirim: (alasan: string) => Promise<HasilAksi<unknown>>;
};

export function DialogTandai({ buka, namaPelapor, onTutup, onKirim }: DialogTandaiProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [pilihan, setPilihan] = useState<string | null>(null);
  const [keterangan, setKeterangan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (buka && !el.open) el.showModal();
    if (!buka && el.open) el.close();
  }, [buka]);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!pilihan) {
      setGalat("Pilih alasan menandai laporan ini");
      return;
    }
    setGalat(null);
    setMengirim(true);
    const hasil = await onKirim(susunAlasanTanda(pilihan, keterangan));
    setMengirim(false);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setPilihan(null);
    setKeterangan("");
    onTutup();
  }

  return (
    <dialog
      ref={dialog}
      onClose={onTutup}
      aria-labelledby={`${id}-judul`}
      aria-describedby={`${id}-sub`}
      className="m-auto w-[min(35rem,calc(100%-2rem))] rounded-kartu bg-latar p-0 text-tinta backdrop:bg-tinta/70"
    >
      <form method="dialog" noValidate onSubmit={kirim} className="flex flex-col gap-5 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex flex-1 flex-col gap-1">
            <h2 id={`${id}-judul`} className="font-judul text-judul-2 font-extrabold">
              Tandai laporan ini?
            </h2>
            <p id={`${id}-sub`} className="text-isi text-teks-sekunder">
              Laporan dari {namaPelapor} akan ditinjau moderator. Laporan tetap tampil sampai ada keputusan.
            </p>
          </div>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-kontrol hover:bg-permukaan"
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>

        {galat && (
          <div role="alert">
            <KotakInfo jenis="galat">
              <p className="font-bold text-bahaya">{galat}</p>
            </KotakInfo>
          </div>
        )}

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-isi font-bold">Alasan</legend>
          {ALASAN_TANDA.map((a) => (
            <PilihanKartu
              key={a}
              jenis="radio"
              name={`${id}-alasan`}
              value={a}
              checked={pilihan === a}
              onChange={() => setPilihan(a)}
              label={a}
            />
          ))}
        </fieldset>

        <KolomIsian
          label="Keterangan (opsional)"
          value={keterangan}
          maxLength={400}
          onChange={(e) => setKeterangan(e.target.value)}
          placeholder="Contoh: ramp dibongkar sejak renovasi bulan lalu"
        />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Tombol varian="sekunder" onClick={onTutup}>
            Batal
          </Tombol>
          <Tombol type="submit" memuat={mengirim}>
            Kirim tanda
          </Tombol>
        </div>
      </form>
    </dialog>
  );
}
