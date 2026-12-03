import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Database,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";
import { penandaKesesuaian } from "@/components/ui/Chip";
import { kelasTeksNada } from "@/components/tempat/HasilRingkas";
import type { KategoriKesesuaian } from "@/types/status";

type Tautan = { label: string; href: string };

type KeadaanAjakan = "belum-login" | "belum-profil" | "kurang-data";

type KartuSkorProps =
  | {
      keadaan: "skor";
      skor: number;
      kategori: KategoriKesesuaian;
      deskripsi: string;
      tautan: Tautan;
    }
  | {
      keadaan: KeadaanAjakan;
      deskripsi?: string;
      tautan: Tautan;
    };

const ajakan: Record<KeadaanAjakan, { ikon: LucideIcon; judul: string; deskripsi: string }> = {
  "belum-login": {
    ikon: Accessibility,
    judul: "Lihat kecocokan untukmu",
    deskripsi: "Bandingkan fasilitas dengan kebutuhan aksesibilitasmu.",
  },
  "belum-profil": {
    ikon: UserRoundCog,
    judul: "Isi profil kebutuhan",
    deskripsi: "Atur alat bantu dan ukuran minimum agar skor bisa dihitung.",
  },
  "kurang-data": {
    ikon: Database,
    judul: "Belum cukup data",
    deskripsi: "Data fasilitas tempat ini belum cukup untuk menghitung skor. Bantu lengkapi.",
  },
};

export function KartuSkorKesesuaian(props: KartuSkorProps) {
  if (props.keadaan !== "skor") {
    return <BannerAjakan keadaan={props.keadaan} deskripsi={props.deskripsi} tautan={props.tautan} />;
  }

  const { ikon: Ikon, label, nada } = penandaKesesuaian[props.kategori];
  return (
    <section className="flex items-start gap-4 rounded-kontrol border border-garis-dekoratif bg-latar p-5">
      <p className="flex size-14 shrink-0 items-center justify-center rounded-kontrol bg-sinyal font-judul text-judul-1 text-tinta">
        {props.skor}
        <span className="sr-only"> dari 100</span>
      </p>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className={`flex items-center gap-1 font-judul text-judul-3 ${kelasTeksNada[nada]}`}>
          <Ikon aria-hidden="true" className="size-5 shrink-0" />
          {label}
        </h2>
        <p className="text-isi text-tinta">{props.deskripsi}</p>
        <p className="text-kecil text-teks-sekunder">Skor kesesuaian dari 100</p>
        <TautanAksi tautan={props.tautan} />
      </div>
    </section>
  );
}

type BannerAjakanProps = {
  keadaan: KeadaanAjakan;
  deskripsi?: string;
  tautan: Tautan;
};

function BannerAjakan({ keadaan, deskripsi, tautan }: BannerAjakanProps) {
  const { ikon: Ikon, judul, deskripsi: deskripsiBawaan } = ajakan[keadaan];
  return (
    <section className="flex items-start gap-4 rounded-kontrol border border-garis-dekoratif bg-latar p-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-kontrol bg-primer-muda text-primer">
        <Ikon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="font-judul text-judul-3 text-tinta">{judul}</h2>
        <p className="text-isi text-teks-sekunder">{deskripsi ?? deskripsiBawaan}</p>
        <TautanAksi tautan={tautan} />
      </div>
    </section>
  );
}

function TautanAksi({ tautan }: { tautan: Tautan }) {
  return (
    <Link
      href={tautan.href}
      className="inline-flex min-h-11 items-center gap-1 self-start rounded-kontrol text-isi font-bold text-primer hover:underline"
    >
      {tautan.label}
      <ArrowRight aria-hidden="true" className="size-5" />
    </Link>
  );
}
