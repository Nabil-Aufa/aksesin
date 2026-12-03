import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldX } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { AppBar } from "@/components/ui/AppBar";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { TautanTombol } from "@/components/ui/Tombol";
import { ambilAntrean } from "@/lib/moderasi/server";
import { createClient } from "@/lib/supabase/server";
import { HalamanModerasi } from "./HalamanModerasi";

export const metadata: Metadata = { title: "Antrean moderasi" };

export default async function Page({ searchParams }: PageProps<"/moderasi">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/masuk?kembali=${encodeURIComponent("/moderasi")}`);

  const { data: moderator } = await supabase.rpc("adalah_moderator");
  if (!moderator) {
    return (
      <>
        <HeaderDesktop sudahMasuk />
        <div className="lg:hidden">
          <AppBar judul="Moderasi" tautanKembali="/saya" />
        </div>
        <main id="konten-utama" className="flex-1 bg-permukaan px-4 py-10">
          <h1 className="sr-only">Antrean moderasi</h1>
          <div className="mx-auto max-w-190">
            <PesanKeadaan ikon={ShieldX} judul="Halaman ini khusus moderator" aksi={<TautanTombol href="/saya">Ke akun saya</TautanTombol>}>
              Akunmu belum berperan moderator. Hubungi tim Aksesin jika kamu perlu akses.
            </PesanKeadaan>
          </div>
        </main>
      </>
    );
  }

  const { laporan } = await searchParams;
  const awal = await ambilAntrean(supabase, user.id, "perlu_tinjau", 1).catch(() => null);
  return <HalamanModerasi awal={awal} terpilihAwal={typeof laporan === "string" ? laporan : null} />;
}
