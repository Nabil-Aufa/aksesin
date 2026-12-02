import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { alamatKembaliAman, dariBaris, profilBawaan } from "@/lib/profil/skema";
import { HalamanProfil } from "./HalamanProfil";

export const metadata: Metadata = {
  title: "Profil kebutuhan",
};

export default async function Page({ searchParams }: PageProps<"/profil-kebutuhan">) {
  const { kembali } = await searchParams;
  const tujuan = alamatKembaliAman(typeof kembali === "string" ? kembali : null);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const halamanIni = tujuan
      ? `/profil-kebutuhan?kembali=${encodeURIComponent(tujuan)}`
      : "/profil-kebutuhan";
    redirect(`/masuk?kembali=${encodeURIComponent(halamanIni)}`);
  }

  const { data } = await supabase
    .from("accessibility_profiles")
    .select(
      "jenis_alat_bantu, tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  return <HalamanProfil nilaiAwal={data ? dariBaris(data) : profilBawaan} kembali={tujuan} />;
}
