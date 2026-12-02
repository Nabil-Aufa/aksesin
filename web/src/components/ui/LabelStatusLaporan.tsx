import { BadgeCheck, CircleAlert, CircleX, Clock3, ShieldAlert, type LucideIcon } from "lucide-react";
import { Chip, type NadaChip } from "@/components/ui/Chip";
import type { RingkasanVerifikasi, StatusModerasi } from "@/lib/riwayat/ambil";

type PenandaLaporan = { label: string; labelPendek: string; nada: NadaChip; ikon: LucideIcon };

// Keputusan moderator lebih kuat daripada hasil verifikasi pengguna.
export function penandaLaporan(statusModerasi: StatusModerasi, verifikasi: RingkasanVerifikasi): PenandaLaporan {
  if (statusModerasi === "ditolak") return { label: "Ditolak", labelPendek: "Ditolak", nada: "bahaya", ikon: CircleX };
  if (statusModerasi === "perlu_tinjau") {
    return { label: "Ditinjau moderator", labelPendek: "Ditinjau", nada: "netral", ikon: ShieldAlert };
  }
  if (statusModerasi === "disetujui" || verifikasi === "terverifikasi") {
    return { label: "Terverifikasi", labelPendek: "Terverifikasi", nada: "sukses", ikon: BadgeCheck };
  }
  if (verifikasi === "disanggah") return { label: "Disanggah", labelPendek: "Disanggah", nada: "bahaya", ikon: CircleAlert };
  return { label: "Menunggu verifikasi", labelPendek: "Menunggu", nada: "peringatan", ikon: Clock3 };
}

type LabelStatusLaporanProps = { statusModerasi: StatusModerasi; verifikasi: RingkasanVerifikasi };

export function LabelStatusLaporan({ statusModerasi, verifikasi }: LabelStatusLaporanProps) {
  const { label, labelPendek, nada, ikon } = penandaLaporan(statusModerasi, verifikasi);
  return (
    <Chip nada={nada} ikon={ikon}>
      {labelPendek === label ? (
        label
      ) : (
        <>
          <span className="sm:hidden">{labelPendek}</span>
          <span className="max-sm:hidden">{label}</span>
        </>
      )}
    </Chip>
  );
}
