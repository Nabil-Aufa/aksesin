import { KartuSkorKesesuaian } from "@/components/tempat/KartuSkorKesesuaian";
import { RincianKebutuhan } from "@/components/tempat/RincianKebutuhan";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { Tombol } from "@/components/ui/Tombol";
import { kalimatTerpenuhi, type KeadaanKesesuaian } from "@/lib/tempat/kesesuaian";

export function tautanMasuk(idTempat: string) {
  return `/masuk?kembali=${encodeURIComponent(`/tempat/${encodeURIComponent(idTempat)}`)}`;
}

type PanelKesesuaianProps = {
  kesesuaian: KeadaanKesesuaian;
  idTempat: string;
  tautanLapor: string;
  pesanKosong: string | null;
  onCobaLagi?: () => void;
  idRincian?: string;
};

export function PanelKesesuaian({
  kesesuaian,
  idTempat,
  tautanLapor,
  pesanKosong,
  onCobaLagi,
  idRincian = "rincian-kebutuhan",
}: PanelKesesuaianProps) {
  const kembali = encodeURIComponent(`/tempat/${encodeURIComponent(idTempat)}`);
  const catatanKosong = pesanKosong && (
    <KotakInfo>
      <p>{pesanKosong}</p>
    </KotakInfo>
  );

  switch (kesesuaian.jenis) {
    case "memuat":
      return (
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">Menghitung kecocokan...</span>
          <span
            aria-hidden="true"
            className="h-36 animate-pulse rounded-kontrol bg-garis-dekoratif motion-reduce:animate-none"
          />
        </div>
      );
    case "belum-login":
      return (
        <>
          <KartuSkorKesesuaian
            keadaan="belum-login"
            tautan={{ label: "Cek kecocokan", href: tautanMasuk(idTempat) }}
          />
          {catatanKosong}
        </>
      );
    case "belum-profil":
      return (
        <>
          <KartuSkorKesesuaian
            keadaan="belum-profil"
            tautan={{ label: "Isi profil kebutuhan", href: `/profil-kebutuhan?kembali=${kembali}` }}
          />
          {catatanKosong}
        </>
      );
    case "galat":
      return (
        <KotakInfo jenis="galat">
          <p>Kecocokan dengan kebutuhanmu gagal dihitung.</p>
          {onCobaLagi && (
            <Tombol varian="teks" ukuran="ringkas" onClick={onCobaLagi} className="self-start">
              Coba lagi
            </Tombol>
          )}
        </KotakInfo>
      );
    case "hasil": {
      const { hasil } = kesesuaian;
      return (
        <>
          {hasil.kategori === "belum_cukup_data" || hasil.skor === null ? (
            <KartuSkorKesesuaian
              keadaan="kurang-data"
              deskripsi={`${kalimatTerpenuhi(hasil)}. Data kebutuhan lainnya belum cukup untuk menghitung skor.`}
              tautan={{ label: "Tambah laporan", href: tautanLapor }}
            />
          ) : (
            <KartuSkorKesesuaian
              keadaan="skor"
              skor={hasil.skor}
              kategori={hasil.kategori}
              deskripsi={kalimatTerpenuhi(hasil)}
              tautan={{ label: "Lihat rincian", href: `#${idRincian}` }}
            />
          )}
          <RincianKebutuhan hasil={hasil} tautanLapor={tautanLapor} id={idRincian} />
        </>
      );
    }
  }
}
