import Link from "next/link";
import { ArrowRight, Database, LogIn, UserRoundCog, type LucideIcon } from "lucide-react";
import { penandaKesesuaian } from "@/components/ui/Chip";
import type { KategoriKesesuaian } from "@/types/status";

type Tautan = { label: string; href: string };

type KartuSkorProps =
  | {
      keadaan: "skor";
      skor: number;
      kategori: KategoriKesesuaian;
      deskripsi: string;
      tautan: Tautan;
    }
  | {
      keadaan: "belum-login" | "belum-profil" | "kurang-data";
      deskripsi?: string;
      tautan: Tautan;
    };

const ajakan: Record<
  "belum-login" | "belum-profil" | "kurang-data",
  { ikon: LucideIcon; judul: string; deskripsi: string }
> = {
  "belum-login": {
    ikon: LogIn,
    judul: "Lihat kecocokan untukmu",
    deskripsi: "Masuk untuk membandingkan tempat ini dengan kebutuhanmu.",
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
  return (
    <section className="flex flex-col overflow-hidden rounded-kartu border border-garis-dekoratif bg-latar">
      {props.keadaan === "skor" ? (
        <KepalaSkor skor={props.skor} kategori={props.kategori} />
      ) : (
        <KepalaAjakan keadaan={props.keadaan} />
      )}
      <div className="flex flex-col gap-3 p-5">
        <p className={`text-isi text-tinta ${props.keadaan === "skor" ? "font-bold" : ""}`}>
          {props.deskripsi ?? (props.keadaan !== "skor" ? ajakan[props.keadaan].deskripsi : "")}
        </p>
        <Link
          href={props.tautan.href}
          className="inline-flex min-h-11 items-center gap-1 self-start rounded-kontrol text-isi font-bold text-primer hover:underline"
        >
          {props.tautan.label}
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
      </div>
    </section>
  );
}

function KepalaSkor({ skor, kategori }: { skor: number; kategori: KategoriKesesuaian }) {
  const { ikon: Ikon, label } = penandaKesesuaian[kategori];
  return (
    <div className="flex items-center gap-4 bg-sinyal p-5 text-tinta">
      <p className="font-judul text-skor">
        {skor}
        <span className="sr-only"> dari 100</span>
      </p>
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-1 font-judul text-judul-3">
          <Ikon aria-hidden="true" className="size-5" />
          {label}
        </h2>
        <p aria-hidden="true" className="text-kecil">
          dari 100 · skor kesesuaian
        </p>
      </div>
    </div>
  );
}

function KepalaAjakan({ keadaan }: { keadaan: keyof typeof ajakan }) {
  const { ikon: Ikon, judul } = ajakan[keadaan];
  return (
    <div className="flex items-center gap-4 bg-primer-muda p-5">
      <Ikon aria-hidden="true" className="size-8 shrink-0 text-primer" />
      <h2 className="font-judul text-judul-3 text-tinta">{judul}</h2>
    </div>
  );
}
