"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import fotoMerek from "../../../public/foto/trotoar-sudirman.jpg";
import { Logo } from "@/components/navigasi/Logo";
import { FormulirAuth, type HasilAuth, type IsianAuth, type ModeAuth } from "@/components/auth/FormulirAuth";
import { terjemahkanGalat } from "@/lib/auth/skema";
import { createClient } from "@/lib/supabase/client";

const salinan: Record<ModeAuth, { judul: string; pesan: string; isi: string; ajakan: string; tautan: string }> = {
  masuk: {
    judul: "Masuk",
    pesan: "Skor yang dihitung untuk tubuhmu, bukan rata‑rata.",
    isi: "Masuk untuk menyimpan profil kebutuhan, melihat skor kesesuaian, dan menambah laporan.",
    ajakan: "Belum punya akun?",
    tautan: "Daftar",
  },
  daftar: {
    judul: "Buat akun",
    pesan: "Bantu orang lain tahu sebelum berangkat.",
    isi: "Akun gratis. Simpan profil kebutuhanmu, tambah laporan, dan verifikasi data dari kontributor lain.",
    ajakan: "Sudah punya akun?",
    tautan: "Masuk",
  },
};

export type Statistik = { tempat: number; laporan: number; verifikasi: number } | null;

type HalamanAuthProps = {
  mode: ModeAuth;
  kembali: string | null;
  statistik: Statistik;
};

export function HalamanAuth({ mode, kembali, statistik }: HalamanAuthProps) {
  const router = useRouter();
  const teks = salinan[mode];
  const parameter = kembali ? `?kembali=${encodeURIComponent(kembali)}` : "";
  const tautanLain = `${mode === "masuk" ? "/daftar" : "/masuk"}${parameter}`;

  async function kirim({ nama, email, kataSandi }: IsianAuth): Promise<HasilAuth> {
    const supabase = createClient();
    const { data, error } =
      mode === "masuk"
        ? await supabase.auth.signInWithPassword({ email, password: kataSandi })
        : await supabase.auth.signUp({ email, password: kataSandi, options: { data: { nama } } });
    if (error) return { ok: false, ...terjemahkanGalat(error) };
    // Supabase menyamarkan email yang sudah terdaftar jika konfirmasi email aktif.
    if (mode === "daftar" && data.user && data.user.identities?.length === 0) {
      return { ok: false, ...terjemahkanGalat({ code: "user_already_exists" }) };
    }
    if (!data.session) return { ok: true, perluKonfirmasi: true };
    router.replace(kembali ?? "/");
    router.refresh();
    return { ok: true };
  }

  return (
    <main id="konten-utama" className="flex flex-1 flex-col bg-latar sm:bg-permukaan lg:flex-row lg:gap-6 lg:p-6">
      <section className="relative isolate overflow-hidden bg-primer-tua px-4 py-6 lg:flex lg:w-2/5 lg:shrink-0 lg:flex-col lg:justify-between lg:rounded-kartu lg:p-14">
        <Image
          src={fotoMerek}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="(min-width: 64rem) 40vw, 1px"
          className="-z-10 object-cover max-lg:hidden"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-primer-tua to-primer lg:from-tinta/90 lg:via-tinta/60 lg:to-tinta/90" />
        <Logo terang />
        <div className="mt-3 flex flex-col gap-4 lg:mt-0">
          <p className="font-judul text-judul-2 font-extrabold text-latar lg:text-judul-besar">{teks.pesan}</p>
          <p className="text-judul-3 font-normal text-latar max-lg:hidden">{teks.isi}</p>
        </div>
        <div className="flex flex-col gap-6 max-lg:hidden">
          {statistik && (
            <dl className="flex gap-8">
              {[
                ["tempat terdata", statistik.tempat],
                ["laporan", statistik.laporan],
                ["verifikasi", statistik.verifikasi],
              ].map(([label, nilai]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-kecil text-latar">{label}</dt>
                  <dd className="font-angka text-judul-2 font-semibold text-latar">
                    {nilai.toLocaleString("id-ID")}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-mini text-latar">
            Foto: trotoar di Jalan Sudirman, Jakarta. Pemerintah Indonesia,{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Pejalan_Kaki_di_Trotoar.jpg"
              className="rounded-kontrol underline underline-offset-2"
            >
              domain publik via Wikimedia Commons
            </a>
            .
          </p>
        </div>
      </section>

      <section className="flex flex-1 justify-center px-4 pt-6 pb-8 sm:py-12 lg:pt-24">
        <div className="flex w-full max-w-110 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h1 className="font-judul text-judul-1 text-tinta sm:text-judul-besar">{teks.judul}</h1>
            <p className="text-isi text-tinta">
              {teks.ajakan}{" "}
              <Link href={tautanLain} className="rounded-kontrol font-bold text-primer underline-offset-4 hover:underline">
                {teks.tautan}
              </Link>
            </p>
          </div>
          <FormulirAuth mode={mode} tautanLain={tautanLain} onKirim={kirim} />
        </div>
      </section>
    </main>
  );
}
