import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { namaTempatUntukJudul, tempatTidakAda } from "@/lib/tempat/judul";
import { HalamanDetail } from "./HalamanDetail";

export async function generateMetadata({ params }: PageProps<"/tempat/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await namaTempatUntukJudul(decodeURIComponent(id))) ?? "Detail tempat" };
}

export default async function Page({ params }: PageProps<"/tempat/[id]">) {
  const { id } = await params;
  if (await tempatTidakAda(decodeURIComponent(id))) notFound();
  return <HalamanDetail id={decodeURIComponent(id)} />;
}
