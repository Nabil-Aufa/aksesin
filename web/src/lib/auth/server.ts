import { redirect } from "next/navigation";
import type { Statistik } from "@/components/auth/HalamanAuth";
import { alamatKembaliAman } from "@/lib/profil/skema";
import { createClient } from "@/lib/supabase/server";

// Pengguna yang sudah masuk langsung diteruskan, sehingga /masuk dan /daftar tidak tampil lagi.
export async function siapkanHalamanAuth(kembali: string | string[] | undefined) {
  const tujuan = alamatKembaliAman(typeof kembali === "string" ? kembali : null);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect(tujuan ?? "/");

  const [tempat, laporan, verifikasi] = await Promise.all([
    supabase.from("places").select("*", { count: "exact", head: true }),
    supabase.from("reports").select("*", { count: "exact", head: true }),
    supabase.from("verifications").select("*", { count: "exact", head: true }),
  ]);
  // Statistik disembunyikan selama data tempat belum ada, supaya panel tidak memamerkan angka nol.
  const statistik: Statistik =
    tempat.error || laporan.error || verifikasi.error || !tempat.count
      ? null
      : { tempat: tempat.count, laporan: laporan.count ?? 0, verifikasi: verifikasi.count ?? 0 };

  return { tujuan, statistik };
}
