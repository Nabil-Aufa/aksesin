"use client";

import { useState, type FormEvent, type Ref } from "react";
import { Check, EyeOff, Flag, GitCompare, Pencil, X } from "lucide-react";
import { penandaStatusFasilitas } from "@/components/ui/Chip";
import { GambarTempat, namaLabel, persentase } from "@/components/ui/GambarTempat";
import { KolomIsian } from "@/components/ui/KolomIsian";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { Tombol } from "@/components/ui/Tombol";
import { kecocokanItem } from "@/components/moderasi/TandaKecocokan";
import type { HasilAksi } from "@/lib/moderasi/klien";
import type { ItemModerasi } from "@/lib/moderasi/tipe";
import { formatWaktuLalu } from "@/lib/tempat/detail";

type PanelTinjauanProps = {
  ref?: Ref<HTMLHeadingElement>;
  item: ItemModerasi;
  memutuskan: "disetujui" | "ditolak" | null;
  onPutuskan: (keputusan: "disetujui" | "ditolak") => void;
  onAbaikanTanda: (idTanda: string) => Promise<HasilAksi<unknown>>;
  onUbahTempat: (data: { nama?: string; kategori?: string; alamat?: string }) => Promise<HasilAksi<unknown>>;
};

function teksStatus(status: ItemModerasi["status"] | "tidak_diketahui", nilai: number | null) {
  const label = penandaStatusFasilitas[status].label;
  return nilai !== null ? `${label} · ${nilai.toLocaleString("id-ID")} cm` : label;
}

export function PanelTinjauan({ ref, item, memutuskan, onPutuskan, onAbaikanTanda, onUbahTempat }: PanelTinjauanProps) {
  const [ubahTempat, setUbahTempat] = useState(false);
  const tandaTerbuka = item.tanda.filter((t) => t.status === "terbuka");
  const kecocokan = kecocokanItem(item);
  const deteksi = item.foto.flatMap((f) => (f.statusDeteksi === "selesai" ? f.deteksi : []));
  const teksDeteksi =
    item.foto.length === 0
      ? "Tanpa foto"
      : deteksi.length > 0
        ? deteksi.map((d) => `${namaLabel(d.label)} ${persentase(d.keyakinan)}`).join(", ")
        : item.foto.some((f) => f.statusDeteksi === "selesai")
          ? "Tidak ada objek terdeteksi"
          : "Belum dideteksi";

  return (
    <div className="@container flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 ref={ref} tabIndex={-1} className="font-judul text-judul-2 wrap-break-word text-tinta lg:text-judul-1">
          {item.fitur.nama} · {item.tempat.nama}
        </h2>
        <p className="text-isi text-teks-sekunder">
          oleh {item.pelapor.nama} · dikirim {formatWaktuLalu(item.dibuatPada)}
        </p>
      </div>

      {item.alasanTinjau.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Alasan ditinjau">
          {item.alasanTinjau.includes("ditandai_pengguna") && (
            <li className="inline-flex min-h-8 items-center gap-1 rounded-full bg-bahaya-latar px-3 text-kecil font-bold text-bahaya">
              <Flag aria-hidden="true" className="size-4" />
              Ditandai pengguna ({tandaTerbuka.length})
            </li>
          )}
          {item.alasanTinjau.includes("deteksi_bertentangan") && (
            <li className="inline-flex min-h-8 items-center gap-1 rounded-full bg-bahaya-latar px-3 text-kecil font-bold text-bahaya">
              <GitCompare aria-hidden="true" className="size-4" />
              Deteksi bertentangan
            </li>
          )}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-6 @min-[52rem]:grid-cols-[minmax(0,29rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          {item.foto.length > 0 ? (
            item.foto.map((f, i) => (
              <GambarTempat
                key={f.id}
                src={f.url}
                alt={`Foto ${i + 1} dari ${item.pelapor.nama} untuk ${item.fitur.nama.toLowerCase()}`}
                deteksi={f.statusDeteksi === "selesai" ? f.deteksi : undefined}
                kredit={f.atribusi}
              />
            ))
          ) : (
            <KotakInfo jenis="peringatan">
              <p>Laporan ini tanpa foto. Nilai berdasarkan catatan, data sebelumnya, dan verifikasi pengguna.</p>
            </KotakInfo>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <dl className="flex flex-col divide-y divide-garis-dekoratif rounded-kartu border border-garis-dekoratif bg-latar px-5 py-2">
            <BarisPerbandingan kunci="Dilaporkan" nilai={teksStatus(item.status, item.nilaiNumerik)} />
            <BarisPerbandingan
              kunci="Data saat ini"
              nilai={
                item.fasilitasSaatIni
                  ? `${teksStatus(item.fasilitasSaatIni.status, item.fasilitasSaatIni.nilaiNumerik)} (${formatWaktuLalu(item.fasilitasSaatIni.terakhirDiverifikasi)})`
                  : "Belum ada data"
              }
              redup
            />
            <BarisPerbandingan
              kunci="Deteksi AI"
              nilai={teksDeteksi}
              nada={kecocokan === "cocok" ? "sukses" : kecocokan === "bertentangan" ? "bahaya" : undefined}
            />
            <BarisPerbandingan kunci="Verifikasi" nilai={`${item.verifikasi.setuju} setuju · ${item.verifikasi.sanggah} sanggah`} />
          </dl>
          {item.catatan && (
            <div className="flex flex-col gap-1">
              <p className="text-kecil font-bold text-teks-sekunder">Catatan pelapor</p>
              <p className="text-isi wrap-break-word text-tinta">{item.catatan}</p>
            </div>
          )}

          {item.tanda.length > 0 && (
            <section aria-labelledby={`tanda-${item.id}`} className="flex flex-col gap-2">
              <h3 id={`tanda-${item.id}`} className="text-isi font-bold text-tinta">
                Tanda dari pengguna
              </h3>
              <ul className="flex flex-col divide-y divide-garis-dekoratif rounded-kartu border border-garis-dekoratif bg-latar">
                {item.tanda.map((t) => (
                  <ItemTanda key={t.id} tanda={t} onAbaikan={() => onAbaikanTanda(t.id)} />
                ))}
              </ul>
            </section>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Tombol varian="bahaya" memuat={memutuskan === "ditolak"} disabled={memutuskan !== null} onClick={() => onPutuskan("ditolak")}>
              <X aria-hidden="true" className="size-5" />
              {tandaTerbuka.length > 0 ? "Tolak laporan" : "Tolak"}
            </Tombol>
            <Tombol
              varian={tandaTerbuka.length > 0 ? "sekunder" : "primer"}
              memuat={memutuskan === "disetujui"}
              disabled={memutuskan !== null}
              onClick={() => onPutuskan("disetujui")}
            >
              <Check aria-hidden="true" className="size-5" />
              {tandaTerbuka.length > 0 ? "Tetap setujui" : "Setujui"}
            </Tombol>
          </div>
          <p className="font-angka text-mini text-teks-sekunder max-lg:hidden">
            Pintasan keyboard: A setujui · R tolak · J/K pindah laporan
          </p>

          {ubahTempat ? (
            <FormulirUbahTempat namaAwal={item.tempat.nama} onBatal={() => setUbahTempat(false)} onSimpan={onUbahTempat} />
          ) : (
            <Tombol varian="teks" ukuran="ringkas" className="self-start" onClick={() => setUbahTempat(true)}>
              <Pencil aria-hidden="true" className="size-4" />
              Ubah data tempat
            </Tombol>
          )}
        </div>
      </div>
    </div>
  );
}

function BarisPerbandingan({ kunci, nilai, nada, redup }: { kunci: string; nilai: string; nada?: "sukses" | "bahaya"; redup?: boolean }) {
  const warna = nada === "sukses" ? "text-sukses" : nada === "bahaya" ? "text-bahaya" : redup ? "text-teks-sekunder" : "text-tinta";
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-kecil text-teks-sekunder">{kunci}</dt>
      <dd className={`text-right font-angka text-kecil font-semibold ${warna}`}>{nilai}</dd>
    </div>
  );
}

function ItemTanda({ tanda, onAbaikan }: { tanda: ItemModerasi["tanda"][number]; onAbaikan: () => Promise<HasilAksi<unknown>> }) {
  const [status, setStatus] = useState(tanda.status);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  return (
    <li className="flex flex-col gap-1 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-isi font-bold text-tinta">{tanda.pelapor.nama}</span>
        <span className="font-angka text-kecil text-teks-sekunder">{formatWaktuLalu(tanda.dibuatPada)}</span>
        <span className="ml-auto">
          {status === "terbuka" ? (
            <Tombol
              varian="teks"
              ukuran="ringkas"
              memuat={memuat}
              onClick={async () => {
                setMemuat(true);
                const hasil = await onAbaikan();
                setMemuat(false);
                if (hasil.ok) setStatus("diabaikan");
                else setGalat(hasil.pesan);
              }}
            >
              <EyeOff aria-hidden="true" className="size-4" />
              Abaikan tanda
            </Tombol>
          ) : (
            <span className="text-kecil text-teks-sekunder">{status === "diabaikan" ? "Diabaikan" : "Ditindaklanjuti"}</span>
          )}
        </span>
      </div>
      <p className="text-isi wrap-break-word text-tinta">{tanda.alasan}</p>
      {galat && <p role="alert" className="text-kecil text-bahaya">{galat}</p>}
    </li>
  );
}

type FormulirUbahTempatProps = {
  namaAwal: string;
  onBatal: () => void;
  onSimpan: (data: { nama?: string; kategori?: string; alamat?: string }) => Promise<HasilAksi<unknown>>;
};

function FormulirUbahTempat({ namaAwal, onBatal, onSimpan }: FormulirUbahTempatProps) {
  const [nama, setNama] = useState(namaAwal);
  const [kategori, setKategori] = useState("");
  const [alamat, setAlamat] = useState("");
  const [pesan, setPesan] = useState<{ teks: string; galat: boolean } | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    const data = {
      ...(nama.trim() && nama.trim() !== namaAwal ? { nama: nama.trim() } : {}),
      ...(kategori.trim() ? { kategori: kategori.trim() } : {}),
      ...(alamat.trim() ? { alamat: alamat.trim() } : {}),
    };
    if (Object.keys(data).length === 0) {
      setPesan({ teks: "Ubah minimal satu kolom.", galat: true });
      return;
    }
    setMenyimpan(true);
    const hasil = await onSimpan(data);
    setMenyimpan(false);
    setPesan(hasil.ok ? { teks: "Data tempat tersimpan.", galat: false } : { teks: hasil.pesan, galat: true });
  }

  return (
    <form noValidate onSubmit={simpan} className="flex flex-col gap-4 rounded-kartu bg-permukaan p-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-judul text-judul-3 text-tinta">Ubah data tempat</h3>
        <p className="text-kecil text-teks-sekunder">
          Perbaiki nama atau alamat dari OpenStreetMap yang keliru. Kolom yang dikosongkan tidak diubah.
        </p>
      </div>
      <KolomIsian label="Nama tempat" value={nama} onChange={(e) => setNama(e.target.value)} />
      <KolomIsian label="Kategori" value={kategori} onChange={(e) => setKategori(e.target.value)} placeholder="Contoh: perpustakaan" />
      <KolomIsian label="Alamat" value={alamat} onChange={(e) => setAlamat(e.target.value)} />
      <p aria-live="polite" className={`text-kecil empty:hidden ${pesan?.galat ? "text-bahaya" : "text-sukses"}`}>
        {pesan?.teks}
      </p>
      <div className="flex justify-end gap-3">
        <Tombol varian="teks" onClick={onBatal}>
          Batal
        </Tombol>
        <Tombol type="submit" memuat={menyimpan}>
          Simpan perubahan
        </Tombol>
      </div>
    </form>
  );
}
