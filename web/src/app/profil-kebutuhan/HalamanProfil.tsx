"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { FormulirProfil } from "@/components/profil/FormulirProfil";
import { AppBar } from "@/components/ui/AppBar";
import { KotakInfo } from "@/components/ui/KotakInfo";
import type { ProfilKebutuhan } from "@/lib/profil/skema";
import { PESAN_TERSIMPAN, simpanProfil } from "@/lib/profil/simpan";

type HalamanProfilProps = {
  nilaiAwal: ProfilKebutuhan;
  kembali: string | null;
};

export function HalamanProfil({ nilaiAwal, kembali }: HalamanProfilProps) {
  const router = useRouter();
  const [tersimpan, setTersimpan] = useState(false);
  const pesan = useRef<HTMLDivElement>(null);

  async function simpan(profil: ProfilKebutuhan) {
    const hasil = await simpanProfil(profil);
    if (!hasil.ok) return hasil;
    if (kembali) {
      const pemisah = kembali.includes("?") ? "&" : "?";
      router.push(`${kembali}${pemisah}profil=tersimpan`);
    } else {
      setTersimpan(true);
      requestAnimationFrame(() => pesan.current?.focus());
    }
    return hasil;
  }

  return (
    <>
      <HeaderDesktop sudahMasuk />
      <div className="lg:hidden">
        <AppBar judul="Profil kebutuhan" tautanKembali={kembali ?? "/"} />
      </div>
      <main id="konten-utama" className="flex-1 bg-latar sm:bg-permukaan">
        <div className="mx-auto flex w-full max-w-190 flex-col gap-6 px-4 py-6 sm:py-10">
          <div ref={pesan} tabIndex={-1} role="status">
            {tersimpan && (
              <KotakInfo jenis="sukses">
                <p className="font-bold text-sukses">{PESAN_TERSIMPAN}</p>
              </KotakInfo>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="font-judul text-judul-1 text-tinta lg:text-judul-besar">
              Profil kebutuhan aksesibilitas
            </h1>
            <p className="text-isi text-teks-sekunder">
              Kami memakai ini untuk menghitung skor kesesuaian. Hanya kamu yang bisa melihatnya.
            </p>
          </div>
          <FormulirProfil nilaiAwal={nilaiAwal} tautanBatal={kembali ?? "/"} onSimpan={simpan} />
        </div>
      </main>
    </>
  );
}
