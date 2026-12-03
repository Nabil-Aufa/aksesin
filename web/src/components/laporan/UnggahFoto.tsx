"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Camera, Check, CircleAlert, RotateCcw, Trash2 } from "lucide-react";
import { Tombol } from "@/components/ui/Tombol";
import { JENIS_DITERIMA, perkecilFoto, periksaBerkas, type PengunggahFoto } from "@/lib/laporan/foto";
import { MAKS_FOTO } from "@/lib/laporan/skema";

export type FotoLokal = {
  idLokal: string;
  pratinjau: string;
  namaBerkas: string;
  keadaan: "memproses" | "mengunggah" | "terunggah" | "gagal";
  kemajuan: number;
  path: string | null;
  ukuranByte: number;
  pesan: string | null;
};

type Internal = { blob: Blob | null; batal: AbortController };

export function useDaftarFoto(pengunggah: PengunggahFoto) {
  const [daftar, setDaftar] = useState<FotoLokal[]>([]);
  const [pengumuman, setPengumuman] = useState("");
  const internal = useRef(new Map<string, Internal>());

  function ubah(idLokal: string, perubahan: Partial<FotoLokal>) {
    setDaftar((d) => d.map((f) => (f.idLokal === idLokal ? { ...f, ...perubahan } : f)));
  }

  async function unggah(idLokal: string, blob: Blob) {
    const data = internal.current.get(idLokal);
    if (!data) return;
    data.batal = new AbortController();
    ubah(idLokal, { keadaan: "mengunggah", kemajuan: 0, pesan: null, ukuranByte: blob.size });
    try {
      const path = await pengunggah.unggah(blob, (kemajuan) => ubah(idLokal, { kemajuan }), data.batal.signal);
      if (!internal.current.has(idLokal)) {
        void pengunggah.hapus(path);
        return;
      }
      ubah(idLokal, { keadaan: "terunggah", kemajuan: 100, path });
      setPengumuman("Foto terunggah");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      const pesan = e instanceof Error ? e.message : "Foto gagal diunggah";
      ubah(idLokal, { keadaan: "gagal", pesan });
      setPengumuman(`Foto gagal diunggah. ${pesan}`);
    }
  }

  async function tambah(berkas: File[]) {
    const sisa = MAKS_FOTO - daftar.length;
    const ditolak: string[] = [];
    if (berkas.length > sisa) ditolak.push(`Hanya ${sisa} foto lagi yang bisa ditambahkan`);
    const diterima: { idLokal: string; berkas: File }[] = [];
    for (const b of berkas.slice(0, Math.max(sisa, 0))) {
      const masalah = periksaBerkas(b);
      if (masalah) {
        ditolak.push(`${b.name}: ${masalah}`);
        continue;
      }
      diterima.push({ idLokal: crypto.randomUUID(), berkas: b });
    }
    setPengumuman(ditolak.join(". "));
    if (diterima.length === 0) return;

    for (const { idLokal } of diterima) internal.current.set(idLokal, { blob: null, batal: new AbortController() });
    setDaftar((d) => [
      ...d,
      ...diterima.map(({ idLokal, berkas: b }) => ({
        idLokal,
        pratinjau: URL.createObjectURL(b),
        namaBerkas: b.name,
        keadaan: "memproses" as const,
        kemajuan: 0,
        path: null,
        ukuranByte: b.size,
        pesan: null,
      })),
    ]);

    await Promise.all(
      diterima.map(async ({ idLokal, berkas: b }) => {
        try {
          const kecil = await perkecilFoto(b);
          const data = internal.current.get(idLokal);
          if (!data) return;
          data.blob = kecil;
          await unggah(idLokal, kecil);
        } catch (e) {
          ubah(idLokal, { keadaan: "gagal", pesan: e instanceof Error ? e.message : "Foto gagal diproses" });
        }
      }),
    );
  }

  function ulangi(idLokal: string) {
    const blob = internal.current.get(idLokal)?.blob;
    if (blob) void unggah(idLokal, blob);
  }

  function hapus(idLokal: string) {
    const foto = daftar.find((f) => f.idLokal === idLokal);
    internal.current.get(idLokal)?.batal.abort();
    internal.current.delete(idLokal);
    if (foto?.path) void pengunggah.hapus(foto.path);
    if (foto) URL.revokeObjectURL(foto.pratinjau);
    setDaftar((d) => d.filter((f) => f.idLokal !== idLokal));
    setPengumuman("Foto dihapus");
  }

  return { daftar, pengumuman, tambah, ulangi, hapus };
}

type UnggahFotoProps = ReturnType<typeof useDaftarFoto> & {
  idTombol: string;
  galat?: string;
};

export function UnggahFoto({ daftar, pengumuman, tambah, ulangi, hapus, idTombol, galat }: UnggahFotoProps) {
  const galeri = useRef<HTMLInputElement>(null);
  const kamera = useRef<HTMLInputElement>(null);
  const sisa = MAKS_FOTO - daftar.length;

  function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const berkas = [...(e.target.files ?? [])];
    e.target.value = "";
    if (berkas.length > 0) void tambah(berkas);
  }

  function bukaPemilih() {
    const layarLebar = window.matchMedia("(min-width: 40rem)").matches;
    (layarLebar ? galeri : kamera).current?.click();
  }

  return (
    <div className="flex flex-col gap-3">
      <input ref={galeri} type="file" accept={JENIS_DITERIMA.join(",")} multiple hidden onChange={pilih} />
      <input ref={kamera} type="file" accept={JENIS_DITERIMA.join(",")} capture="environment" hidden onChange={pilih} />

      <ul className="flex flex-wrap gap-3">
        {daftar.map((foto, i) => (
          <li key={foto.idLokal} className="relative size-37.5 overflow-hidden rounded-kontrol bg-permukaan">
            <Image src={foto.pratinjau} alt={`Foto ${i + 1}: ${foto.namaBerkas}`} fill unoptimized className="object-cover" />
            <button
              type="button"
              onClick={() => hapus(foto.idLokal)}
              aria-label={`Hapus foto ${i + 1}`}
              className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-full border border-garis-dekoratif bg-latar text-bahaya hover:bg-bahaya-latar"
            >
              <Trash2 aria-hidden="true" className="size-5" />
            </button>
            <PenandaFoto foto={foto} urutan={i + 1} onUlangi={() => ulangi(foto.idLokal)} />
          </li>
        ))}
        {sisa > 0 && (
          <li className="flex min-w-37.5 flex-1">
            <button
              id={idTombol}
              type="button"
              onClick={bukaPemilih}
              aria-describedby={galat ? `${idTombol}-galat` : undefined}
              className="flex min-h-37.5 w-full flex-col items-center justify-center gap-2 rounded-kontrol border-2 border-dashed border-garis-kontrol bg-permukaan px-4 py-3 text-center hover:border-primer hover:bg-primer-muda"
            >
              <Camera aria-hidden="true" className="size-8 text-primer" />
              <span className="text-isi font-bold text-primer">
                <span className="sm:hidden">Ambil foto</span>
                <span className="max-sm:hidden">Ambil atau pilih foto</span>
              </span>
              <span className="font-angka text-kecil text-teks-sekunder">{sisa} slot tersisa</span>
            </button>
          </li>
        )}
      </ul>

      {sisa > 0 ? (
        <Tombol varian="sekunder" ukuran="ringkas" onClick={() => galeri.current?.click()} className="sm:hidden">
          Pilih dari galeri
        </Tombol>
      ) : (
        <p className="text-kecil text-teks-sekunder">Batas {MAKS_FOTO} foto tercapai. Hapus foto untuk menggantinya.</p>
      )}

      {galat && (
        <p id={`${idTombol}-galat`} className="flex items-start gap-1 text-kecil text-bahaya">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {galat}
        </p>
      )}
      <p aria-live="polite" className="text-kecil text-teks-sekunder empty:hidden">
        {pengumuman}
      </p>
    </div>
  );
}

function PenandaFoto({ foto, urutan, onUlangi }: { foto: FotoLokal; urutan: number; onUlangi: () => void }) {
  if (foto.keadaan === "terunggah") {
    return (
      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-latar px-2 py-0.5 text-mini font-bold text-sukses">
        <Check aria-hidden="true" className="size-3.5" />
        Terunggah
      </span>
    );
  }
  if (foto.keadaan === "gagal") {
    return (
      <div className="absolute inset-x-1.5 bottom-1.5 flex flex-col gap-1 rounded-kontrol bg-latar p-2">
        <p className="text-mini font-bold text-bahaya">Gagal: {foto.pesan}</p>
        <button
          type="button"
          onClick={onUlangi}
          className="inline-flex min-h-11 items-center justify-center gap-1 rounded-kontrol text-kecil font-bold text-primer hover:bg-primer-muda"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Ulangi<span className="sr-only"> unggah foto {urutan}</span>
        </button>
      </div>
    );
  }
  const memproses = foto.keadaan === "memproses";
  return (
    <div className="absolute inset-x-1.5 bottom-1.5 flex flex-col gap-1 rounded-kontrol bg-latar p-2">
      <p className="font-angka text-mini text-tinta">{memproses ? "Memperkecil" : `Mengunggah ${foto.kemajuan}%`}</p>
      <div
        role="progressbar"
        aria-label={`Unggahan foto ${urutan}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={foto.kemajuan}
        className="h-1.5 overflow-hidden rounded-full bg-garis-dekoratif"
      >
        <div className="h-full bg-primer transition-[width]" style={{ width: `${foto.kemajuan}%` }} />
      </div>
    </div>
  );
}
