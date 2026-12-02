import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { TombolKeluar } from "@/components/auth/TombolKeluar";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { AppBar } from "@/components/ui/AppBar";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saya" };

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/masuk?kembali=${encodeURIComponent("/saya")}`);

  const [pengguna, profil] = await Promise.all([
    supabase.from("users").select("nama").eq("user_id", user.id).maybeSingle(),
    supabase.from("accessibility_profiles").select("profil_id").eq("user_id", user.id).maybeSingle(),
  ]);
  const nama = pengguna.data?.nama ?? user.email ?? "Pengguna";
  const adaProfil = Boolean(profil.data);

  return (
    <>
      <HeaderDesktop aktif="saya" sudahMasuk />
      <div className="lg:hidden">
        <AppBar judul="Saya" />
      </div>
      <main id="konten-utama" className="flex-1 bg-permukaan pb-28 lg:pb-16">
        <div className="mx-auto flex w-full max-w-190 flex-col gap-6 px-4 py-6 sm:py-10">
          <section className="flex items-center gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-6">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primer font-judul text-judul-3 font-extrabold text-latar"
            >
              {nama.charAt(0).toUpperCase()}
            </span>
            <div className="flex min-w-0 flex-col">
              <h1 className="font-judul text-judul-2 wrap-break-word text-tinta">{nama}</h1>
              <p className="text-kecil wrap-break-word text-teks-sekunder">{user.email}</p>
            </div>
          </section>

          <Link
            href="/profil-kebutuhan?kembali=%2Fsaya"
            className="flex min-h-16 items-center gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5 hover:bg-primer-muda"
          >
            <SlidersHorizontal aria-hidden="true" className="size-6 shrink-0 text-primer" />
            <span className="flex flex-1 flex-col">
              <span className="text-isi font-bold text-tinta">Profil kebutuhan</span>
              <span className="text-kecil text-teks-sekunder">
                {adaProfil ? "Ubah alat bantu dan batas ukuranmu" : "Belum diisi. Isi supaya skor kesesuaian bisa dihitung."}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-teks-sekunder" />
          </Link>

          <KotakInfo jenis="netral">
            <p>Riwayat laporan dan verifikasimu akan tampil di sini.</p>
          </KotakInfo>

          <TombolKeluar className="self-start" />
        </div>
      </main>
      <NavBawah aktif="saya" sudahMasuk />
    </>
  );
}
