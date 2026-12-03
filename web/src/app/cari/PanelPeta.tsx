"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { tautanTempat } from "@/components/tempat/HasilRingkas";
import { kunciTempat, ringkasanPenanda } from "@/lib/tempat/penanda";
import type { RingkasanTempat } from "@/types/tempat";

const PetaLeaflet = dynamic(() => import("./PetaLeaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-permukaan">
      <p role="status" className="text-isi font-bold text-teks-sekunder">
        Memuat peta...
      </p>
    </div>
  ),
});

type PanelPetaProps = {
  tempat: RingkasanTempat[];
  idTerpilih: string | null;
  onPilih: (id: string | null) => void;
  className?: string;
};

export function PanelPeta({ tempat, idTerpilih, onPilih, className = "" }: PanelPetaProps) {
  const terpilih = tempat.find((t) => kunciTempat(t) === idTerpilih) ?? null;

  return (
    <section
      aria-label="Peta hasil pencarian"
      className={`relative min-h-[calc(100vh-17rem)] lg:min-h-0 ${className}`}
    >
      <PetaLeaflet tempat={tempat} idTerpilih={idTerpilih} onPilih={onPilih} />
      {terpilih && (
        <div
          aria-live="polite"
          className="absolute bottom-4 left-4 z-500 flex w-[min(19rem,calc(100%-2rem))] flex-col gap-2 rounded-kartu border border-garis-dekoratif bg-latar p-4"
        >
          <p className="font-judul text-judul-3 text-tinta">{terpilih.nama}</p>
          <p className="text-kecil text-teks-sekunder">{ringkasanPenanda(terpilih)}</p>
          <Link
            href={tautanTempat(terpilih)}
            className="inline-flex min-h-11 items-center gap-1 self-start rounded-kontrol text-isi font-bold text-primer hover:underline"
          >
            Buka detail
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

