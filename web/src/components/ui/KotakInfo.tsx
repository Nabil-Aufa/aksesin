import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

type JenisKotakInfo = "info" | "netral" | "peringatan" | "sukses" | "galat";

const gaya: Record<JenisKotakInfo, { latar: string; ikon: LucideIcon; warnaIkon: string }> = {
  info: { latar: "bg-primer-muda", ikon: Info, warnaIkon: "text-primer" },
  netral: { latar: "bg-permukaan", ikon: Info, warnaIkon: "text-teks-sekunder" },
  peringatan: { latar: "bg-peringatan-latar", ikon: TriangleAlert, warnaIkon: "text-peringatan" },
  sukses: { latar: "bg-sukses-latar", ikon: CircleCheck, warnaIkon: "text-sukses" },
  galat: { latar: "bg-bahaya-latar", ikon: CircleAlert, warnaIkon: "text-bahaya" },
};

type KotakInfoProps = {
  jenis?: JenisKotakInfo;
  children: ReactNode;
};

export function KotakInfo({ jenis = "info", children }: KotakInfoProps) {
  const { latar, ikon: Ikon, warnaIkon } = gaya[jenis];
  return (
    <div className={`flex items-start gap-3 rounded-kontrol p-4 text-isi text-tinta ${latar}`}>
      <Ikon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${warnaIkon}`} />
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}
