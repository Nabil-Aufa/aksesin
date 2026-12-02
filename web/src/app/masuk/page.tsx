import type { Metadata } from "next";
import { HalamanAuth } from "@/components/auth/HalamanAuth";
import { siapkanHalamanAuth } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Masuk" };

export default async function Page({ searchParams }: PageProps<"/masuk">) {
  const { kembali } = await searchParams;
  const { tujuan, statistik } = await siapkanHalamanAuth(kembali);
  return <HalamanAuth mode="masuk" kembali={tujuan} statistik={statistik} />;
}
