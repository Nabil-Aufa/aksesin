import type { Metadata } from "next";
import { HalamanAuth } from "@/components/auth/HalamanAuth";
import { siapkanHalamanAuth } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Buat akun" };

export default async function Page({ searchParams }: PageProps<"/daftar">) {
  const { kembali } = await searchParams;
  const { tujuan, statistik } = await siapkanHalamanAuth(kembali);
  return <HalamanAuth mode="daftar" kembali={tujuan} statistik={statistik} />;
}
