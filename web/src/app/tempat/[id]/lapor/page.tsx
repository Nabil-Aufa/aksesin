import type { Metadata } from "next";
import { judulHalamanTempat, namaTempatUntukJudul } from "@/lib/tempat/judul";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { KODE_FITUR } from "@/lib/laporan/skema";
import type { KodeFitur } from "@/types/tempat";
import { HalamanLapor } from "./HalamanLapor";

export async function generateMetadata({ params }: PageProps<"/tempat/[id]/lapor">): Promise<Metadata> {
  const { id } = await params;
  return { title: judulHalamanTempat(["Tambah laporan", await namaTempatUntukJudul(decodeURIComponent(id))]) };
}

export default async function Page({ params, searchParams }: PageProps<"/tempat/[id]/lapor">) {
  const [{ id }, { fitur }] = await Promise.all([params, searchParams]);
  const idTempat = decodeURIComponent(id);
  const fiturAwal = (KODE_FITUR as readonly string[]).includes(String(fitur)) ? (fitur as KodeFitur) : null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const halamanIni = `/tempat/${encodeURIComponent(idTempat)}/lapor${fiturAwal ? `?fitur=${fiturAwal}` : ""}`;
    redirect(`/masuk?kembali=${encodeURIComponent(halamanIni)}`);
  }

  return <HalamanLapor id={idTempat} fiturAwal={fiturAwal} />;
}
