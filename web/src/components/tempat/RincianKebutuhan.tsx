import Link from "next/link";
import { CircleAlert, CircleCheck, CircleHelp, CircleX, type LucideIcon } from "lucide-react";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { jumlahBelumDiketahui } from "@/lib/tempat/kesesuaian";
import type { KategoriKesesuaian } from "@/types/status";
import type { HasilKriteria, HasilPenilaian } from "@/types/penilaian";

const tampilanHasil: Record<HasilKriteria, { label: string; ikon: LucideIcon; warna: string }> = {
  terpenuhi: { label: "Terpenuhi", ikon: CircleCheck, warna: "text-sukses" },
  sebagian: { label: "Sebagian", ikon: CircleAlert, warna: "text-peringatan" },
  tidak_terpenuhi: { label: "Tidak terpenuhi", ikon: CircleX, warna: "text-bahaya" },
  tidak_diketahui: { label: "Belum diketahui", ikon: CircleHelp, warna: "text-teks-sekunder" },
};

const judulRincian: Record<KategoriKesesuaian, string> = {
  sesuai: "Kenapa sesuai untukmu",
  sebagian_sesuai: "Kenapa sebagian sesuai",
  kurang_sesuai: "Kenapa kurang sesuai",
  tidak_sesuai: "Kenapa tidak sesuai untukmu",
  belum_cukup_data: "Kebutuhanmu di tempat ini",
};

type RincianKebutuhanProps = {
  hasil: HasilPenilaian;
  tautanLapor: string;
  id?: string;
};

export function RincianKebutuhan({
  hasil,
  tautanLapor,
  id = "rincian-kebutuhan",
}: RincianKebutuhanProps) {
  const belumDiketahui = jumlahBelumDiketahui(hasil);

  return (
    <section
      id={id}
      aria-labelledby={`judul-${id}`}
      className="flex scroll-mt-4 flex-col gap-4 rounded-kontrol border border-garis-dekoratif bg-latar p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`judul-${id}`} className="font-judul text-judul-3 text-tinta">
          {judulRincian[hasil.kategori]}
        </h2>
        <p className="text-kecil text-teks-sekunder">Syaratmu dibandingkan kondisi tempat</p>
      </div>

      <table className="w-full text-left">
        <caption className="sr-only">
          Syarat kebutuhanmu dibandingkan kondisi tempat ini
        </caption>
        <thead>
          <tr className="text-kecil text-teks-sekunder">
            <th scope="col" className="pb-2 font-bold">
              Kebutuhan
            </th>
            <th scope="col" className="px-2 pb-2 font-bold">
              Syaratmu
            </th>
            <th scope="col" className="pb-2 font-bold">
              Di tempat ini
            </th>
          </tr>
        </thead>
        <tbody>
          {hasil.kriteria.map((k) => {
            const { label, ikon: Ikon, warna } = tampilanHasil[k.hasil];
            const tampilkanKondisi = !k.kepercayaanRendah && k.kondisiTempat !== label;
            return (
              <tr key={k.kode} className="border-t border-garis-dekoratif align-top">
                <th scope="row" className="py-3 pr-2 text-isi font-bold text-tinta">
                  {k.nama}
                </th>
                <td className="px-2 py-3 text-kecil text-teks-sekunder">{k.syarat}</td>
                <td className="py-3">
                  {tampilkanKondisi && (
                    <span className="block text-kecil font-bold text-tinta">{k.kondisiTempat}</span>
                  )}
                  <span className={`flex items-center gap-1 text-kecil font-bold ${warna}`}>
                    <Ikon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </span>
                  {k.kepercayaanRendah && (
                    <span className="mt-1 block text-kecil text-teks-sekunder">
                      Laporan “{k.kondisiTempat}” diabaikan karena kepercayaannya rendah.
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {hasil.kategori !== "belum_cukup_data" && hasil.kelengkapan < 1 && belumDiketahui > 0 && (
        <KotakInfo>
          <p>
            Data {belumDiketahui} kebutuhanmu belum tersedia di tempat ini, jadi hasilnya belum
            menggambarkan kondisi lengkap.
          </p>
          <Link
            href={tautanLapor}
            className="inline-flex min-h-11 items-center self-start rounded-kontrol font-bold text-primer underline underline-offset-2"
          >
            Tambah laporan
          </Link>
        </KotakInfo>
      )}
    </section>
  );
}
