import { Flag, GitCompare, ImageOff, ScanEye, type LucideIcon } from "lucide-react";
import { kecocokanDeteksi, type ItemModerasi, type KecocokanDeteksi } from "@/lib/moderasi/tipe";

const penanda: Record<KecocokanDeteksi, { label: string; ikon: LucideIcon; kelas: string } | null> = {
  cocok: { label: "AI cocok", ikon: ScanEye, kelas: "text-sukses" },
  bertentangan: { label: "Bertentangan", ikon: GitCompare, kelas: "text-bahaya" },
  tanpa_foto: { label: "Tanpa foto", ikon: ImageOff, kelas: "text-peringatan" },
  belum_dideteksi: { label: "Belum dideteksi", ikon: ScanEye, kelas: "text-teks-sekunder" },
  tidak_dinilai: null,
};

export function kecocokanItem(item: ItemModerasi) {
  return kecocokanDeteksi(item.fitur.kode, item.status, item.foto);
}

export function TandaKecocokan({ item }: { item: ItemModerasi }) {
  const tanda = penanda[kecocokanItem(item)];
  const ditandai = item.tanda.filter((t) => t.status === "terbuka").length;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {tanda && (
        <span className={`inline-flex items-center gap-1 text-kecil font-bold ${tanda.kelas}`}>
          <tanda.ikon aria-hidden="true" className="size-4 shrink-0" />
          {tanda.label}
        </span>
      )}
      {ditandai > 0 && (
        <span className="inline-flex items-center gap-1 text-kecil font-bold text-bahaya">
          <Flag aria-hidden="true" className="size-4 shrink-0" />
          Ditandai pengguna ({ditandai})
        </span>
      )}
    </span>
  );
}
