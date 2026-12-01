import { CircleAlert, CircleCheck, Info, type LucideIcon } from "lucide-react";
import { Chip, penandaKesesuaian } from "@/components/ui/Chip";

type HasilKebutuhan = "terpenuhi" | "sebagian";

const tampilanHasil: Record<HasilKebutuhan, { label: string; ikon: LucideIcon; warna: string }> = {
  terpenuhi: { label: "Terpenuhi", ikon: CircleCheck, warna: "text-sukses" },
  sebagian: { label: "Sebagian", ikon: CircleAlert, warna: "text-peringatan" },
};

type BarisContoh = {
  kebutuhan: string;
  syarat: string;
  kondisi: string;
  terukur: boolean;
  hasil: HasilKebutuhan;
};

const barisContoh: BarisContoh[] = [
  { kebutuhan: "Tinggi undakan", syarat: "maks. 3 cm", kondisi: "0 cm", terukur: true, hasil: "terpenuhi" },
  { kebutuhan: "Lebar pintu", syarat: "min. 80 cm", kondisi: "90 cm", terukur: true, hasil: "terpenuhi" },
  { kebutuhan: "Toilet aksesibel", syarat: "Wajib ada", kondisi: "Terbatas", terukur: false, hasil: "sebagian" },
];

const SKOR_CONTOH = 88;
const kategoriContoh = penandaKesesuaian.sesuai;

export function PratinjauPencocokan() {
  const IkonKategori = kategoriContoh.ikon;

  return (
    <section
      aria-labelledby="judul-pratinjau"
      className="flex flex-col rounded-kontrol border border-garis-dekoratif bg-latar text-tinta"
    >
      <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="flex flex-col gap-1">
          <h2 id="judul-pratinjau" className="font-judul text-judul-3">
            Contoh pencocokan
          </h2>
          <p className="text-kecil text-teks-sekunder">
            Profil kursi roda manual dibandingkan dengan sebuah tempat
          </p>
        </div>
        <Chip nada="netral" ikon={Info}>
          Ilustrasi
        </Chip>
      </div>

      <table className="w-full border-y border-garis-dekoratif text-left">
        <caption className="sr-only">
          Ilustrasi: syarat profil kursi roda manual dibandingkan kondisi sebuah tempat
        </caption>
        <thead>
          <tr className="text-kecil text-teks-sekunder">
            <th scope="col" className="px-5 pt-3 pb-1 font-bold">
              Kebutuhan
            </th>
            <th scope="col" className="px-2 pt-3 pb-1 font-bold">
              Syaratmu
            </th>
            <th scope="col" className="pt-3 pr-5 pb-1 pl-2 font-bold">
              Di tempat ini
            </th>
          </tr>
        </thead>
        <tbody>
          {barisContoh.map((b) => {
            const { label, ikon: Ikon, warna } = tampilanHasil[b.hasil];
            return (
              <tr key={b.kebutuhan} className="border-t border-garis-dekoratif first:border-t-0">
                <th scope="row" className="px-5 py-3 text-isi font-bold">
                  {b.kebutuhan}
                </th>
                <td className={`px-2 py-3 text-kecil text-teks-sekunder ${b.terukur ? "font-angka" : ""}`}>
                  {b.syarat}
                </td>
                <td className="py-3 pr-5 pl-2">
                  <span className={`block text-isi ${b.terukur ? "font-angka font-semibold" : "font-bold"}`}>
                    {b.kondisi}
                  </span>
                  <span className={`flex items-center gap-1 text-kecil font-bold ${warna}`}>
                    <Ikon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="flex items-center gap-4 px-5 py-4">
        <p className="flex size-14 shrink-0 items-center justify-center rounded-kontrol bg-sinyal font-judul text-judul-1">
          {SKOR_CONTOH}
          <span className="sr-only"> dari 100</span>
        </p>
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-1 text-isi font-bold text-sukses">
            <IkonKategori aria-hidden="true" className="size-5 shrink-0" />
            {kategoriContoh.label} untuk profil ini
          </p>
          <p className="text-kecil text-teks-sekunder">
            2 dari 3 kebutuhan terpenuhi, 1 sebagian
          </p>
        </div>
      </div>
    </section>
  );
}
