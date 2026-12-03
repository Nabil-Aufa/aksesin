import type { Metadata } from "next";
import { namaTempatUntukJudul } from "@/lib/tempat/judul";
import { HalamanDetail } from "./HalamanDetail";

export async function generateMetadata({ params }: PageProps<"/tempat/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await namaTempatUntukJudul(decodeURIComponent(id))) ?? "Detail tempat" };
}

export default async function Page({ params }: PageProps<"/tempat/[id]">) {
  const { id } = await params;
  return <HalamanDetail id={decodeURIComponent(id)} />;
}
