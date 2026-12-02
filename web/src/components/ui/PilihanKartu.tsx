import type { InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";

type PilihanKartuProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  jenis: "radio" | "checkbox";
  label: string;
  keterangan?: string;
  ikon?: LucideIcon;
};

export function PilihanKartu({ jenis, label, keterangan, ikon: Ikon, ...props }: PilihanKartuProps) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-kontrol border border-garis-kontrol bg-latar px-4 py-3 has-checked:border-2 has-checked:border-primer has-checked:bg-primer-muda has-checked:font-bold has-disabled:cursor-not-allowed has-disabled:bg-permukaan">
      <input type={jenis} className="size-5 shrink-0 accent-primer" {...props} />
      {Ikon && <Ikon aria-hidden="true" className="hidden size-5 shrink-0 text-tinta sm:block" />}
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
