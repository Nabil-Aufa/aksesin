import type { InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

export type NadaPilihan = "primer" | "sukses" | "peringatan" | "bahaya";

const kelasTerpilih: Record<NadaPilihan, string> = {
  primer: "has-checked:border-primer has-checked:bg-primer-muda",
  sukses: "has-checked:border-sukses has-checked:bg-sukses-latar",
  peringatan: "has-checked:border-peringatan has-checked:bg-peringatan-latar",
  bahaya: "has-checked:border-bahaya has-checked:bg-bahaya-latar",
};

const kelasIkon: Record<NadaPilihan, string> = {
  primer: "text-tinta",
  sukses: "text-sukses",
  peringatan: "text-peringatan",
  bahaya: "text-bahaya",
};

type PilihanKartuProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  jenis: "radio" | "checkbox";
  label: string;
  keterangan?: string;
  ikon?: LucideIcon;
  nada?: NadaPilihan;
  ikonDiHp?: boolean;
};

export function PilihanKartu({
  jenis,
  label,
  keterangan,
  ikon: Ikon,
  nada = "primer",
  ikonDiHp = false,
  ...props
}: PilihanKartuProps) {
  return (
    <label
      className={`flex min-h-13 cursor-pointer items-center gap-3 rounded-kontrol border border-garis-kontrol bg-latar px-4 py-3 has-checked:border-2 has-checked:font-bold has-disabled:cursor-not-allowed has-disabled:bg-permukaan ${kelasTerpilih[nada]}`}
    >
      <input type={jenis} className="size-5 shrink-0 accent-primer" {...props} />
      {Ikon && (
        <Ikon
          aria-hidden="true"
          className={`size-5 shrink-0 ${kelasIkon[nada]} ${ikonDiHp ? "" : "hidden sm:block"}`}
        />
      )}
      <span className="flex flex-col">
        <span className="text-isi text-tinta">{label}</span>
        {keterangan && (
          <span className="hidden text-kecil font-normal text-teks-sekunder sm:block">
            {keterangan}
          </span>
        )}
      </span>
    </label>
  );
}
