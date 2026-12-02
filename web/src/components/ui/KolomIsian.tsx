import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";

type KolomIsianProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  keterangan?: string;
  galat?: ReactNode;
  akhiran?: ReactNode;
};

export function KolomIsian({
  id: idLuar,
  label,
  keterangan,
  galat,
  akhiran,
  className = "",
  ...props
}: KolomIsianProps) {
  const idBawaan = useId();
  const id = idLuar ?? idBawaan;
  const idKeterangan = keterangan ? `${id}-keterangan` : undefined;
  const idGalat = galat ? `${id}-galat` : undefined;
  const dijelaskanOleh =
    [idKeterangan, idGalat].filter(Boolean).join(" ") || undefined;

  const input = (
    <input
      id={id}
      aria-invalid={galat ? true : undefined}
      aria-describedby={dijelaskanOleh}
      className={`min-h-12 w-full rounded-kontrol border border-garis-kontrol bg-latar px-4 py-2 text-isi text-tinta placeholder:text-teks-sekunder aria-invalid:border-2 aria-invalid:border-bahaya disabled:cursor-not-allowed disabled:bg-permukaan disabled:text-teks-sekunder ${akhiran ? "pr-32" : ""}`}
      {...props}
    />
  );

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-kecil font-bold text-tinta">
        {label}
      </label>
      {keterangan && (
        <p id={idKeterangan} className="-mt-1 text-kecil text-teks-sekunder">
          {keterangan}
        </p>
      )}
      {akhiran ? (
        <div className="relative">
          {input}
          <div className="absolute inset-y-0 right-1 flex items-center">{akhiran}</div>
        </div>
      ) : (
        input
      )}
      {galat && (
        <p id={idGalat} className="flex items-start gap-1 text-kecil text-bahaya">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{galat}</span>
        </p>
      )}
    </div>
  );
}
