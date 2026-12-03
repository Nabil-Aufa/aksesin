import type { Metadata } from "next";
import { judulHalamanTempat, namaFitur, namaTempatUntukJudul } from "@/lib/tempat/judul";
import { redirect } from "next/navigation";
import { KODE_FITUR } from "@/lib/laporan/skema";
import type { KodeFitur } from "@/types/tempat";
import { HalamanBukti } from "./HalamanBukti";

export async function generateMetadata({ params, searchParams }: PageProps<"/tempat/[id]/bukti">): Promise<Metadata> {
  const [{ id }, { fitur }] = await Promise.all([params, searchParams]);
  const nama = await namaTempatUntukJudul(decodeURIComponent(id));
  return { title: judulHalamanTempat([`Bukti ${namaFitur(fitur) ?? "fasilitas"}`, nama]) };
}

export default async function Page({ params, searchParams }: PageProps<"/tempat/[id]/bukti">) {
  const [{ id }, { fitur }] = await Promise.all([params, searchParams]);
  if (typeof fitur !== "string" || !(KODE_FITUR as readonly string[]).includes(fitur)) {
    redirect(`/tempat/${id}/bukti?fitur=akses_masuk`);
  }
  return <HalamanBukti id={decodeURIComponent(id)} kode={fitur as KodeFitur} />;
}
