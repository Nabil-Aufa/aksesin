import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { redirect } from "next/navigation";
import { ChevronRight, ClipboardList, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { TombolKeluar } from "@/components/auth/TombolKeluar";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { NavBawah } from "@/components/navigasi/NavBawah";
import { TautanTombol } from "@/components/ui/Tombol";
import { dariBaris, ringkasProfil } from "@/lib/profil/skema";
import { ambilRiwayat, PER_HALAMAN, skemaHalaman } from "@/lib/riwayat/ambil";
import { DaftarRiwayat } from "@/components/riwayat/DaftarRiwayat";
import { Paginasi } from "@/components/ui/Paginasi";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Akun saya" };

const KOLOM_PROFIL =
  "jenis_alat_bantu, tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel";

function inisial(nama: string) {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  return (kata.length > 1 ? kata[0][0] + kata[1][0] : (kata[0] ?? "?").slice(0, 1)).toUpperCase();
}

function tautanHalaman(halaman: number) {
  return halaman > 1 ? `/saya?halaman=${halaman}#judul-riwayat` : "/saya#judul-riwayat";
}

// Email panjang dipenggal setelah titik, @, atau tanda hubung, bukan di tengah kata.
function emailBisaDipenggal(email: string) {
  return email.split(/(?<=[.@-])/).map((bagian, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {bagian}
    </Fragment>
  ));
}

export default async function Page({ searchParams }: PageProps<"/saya">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/masuk?kembali=${encodeURIComponent("/saya")}`);

  const parameter = (await searchParams).halaman;
  const halaman = skemaHalaman.catch(1).parse(typeof parameter === "string" ? parameter : undefined);

  const [pengguna, profil, riwayat] = await Promise.all([
    supabase.from("users").select("nama, tanggal_daftar, peran").eq("user_id", user.id).maybeSingle(),
    supabase.from("accessibility_profiles").select(KOLOM_PROFIL).eq("user_id", user.id).maybeSingle(),
    ambilRiwayat(supabase, user.id, halaman).catch(() => null),
  ]);
  if (riwayat && halaman > riwayat.totalHalaman) redirect(tautanHalaman(riwayat.totalHalaman));

  const nama = pengguna.data?.nama ?? user.email ?? "Pengguna";
  const bergabung = pengguna.data?.tanggal_daftar
    ? new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(pengguna.data.tanggal_daftar))
    : null;
  const ringkasan = profil.data ? ringkasProfil(dariBaris(profil.data)) : null;
  const statistik = riwayat?.statistik;
  const awal = riwayat ? (riwayat.halaman - 1) * PER_HALAMAN + 1 : 0;
  const akhir = riwayat ? awal + riwayat.riwayat.length - 1 : 0;

  return (
    <>
      <HeaderDesktop aktif="saya" sudahMasuk />
      <main id="konten-utama" className="flex-1 bg-permukaan pb-28 lg:pb-16">
        <div className="mx-auto flex w-full max-w-270 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <h1 className="font-judul text-judul-1 text-tinta">Akun saya</h1>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:items-start lg:gap-8">
            <div className="flex flex-col gap-4">
              <section
                aria-label="Identitas akun"
                className="flex items-center gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5 sm:p-6"
              >
                <span
                  aria-hidden="true"
                  className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primer font-judul text-judul-3 font-extrabold text-latar"
                >
                  {inisial(nama)}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="font-judul text-judul-3 wrap-break-word text-tinta">{nama}</p>
                  <p className="text-kecil wrap-anywhere text-teks-sekunder">{emailBisaDipenggal(user.email ?? "")}</p>
                  {bergabung && <p className="text-kecil text-teks-sekunder">Bergabung sejak {bergabung}</p>}
                  {statistik && (
                    <p className="mt-1 flex flex-wrap gap-x-4 font-angka text-kecil text-teks-sekunder">
                      <span className="whitespace-nowrap">{statistik.laporan} laporan</span>
                      <span className="whitespace-nowrap">{statistik.verifikasi} verifikasi</span>
                      <span className="whitespace-nowrap">{statistik.foto} foto</span>
                    </p>
                  )}
                </div>
              </section>

              <section
                aria-labelledby="judul-profil"
                className="flex flex-col gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 id="judul-profil" className="font-judul text-judul-3 text-tinta">
                    Profil kebutuhan
                  </h2>
                  {ringkasan && (
                    <Link
                      href="/profil-kebutuhan?kembali=%2Fsaya"
                      className="inline-flex min-h-11 items-center rounded-kontrol px-2 text-isi font-bold text-primer underline-offset-4 hover:underline"
                    >
                      Ubah<span className="sr-only"> profil kebutuhan</span>
                    </Link>
                  )}
                </div>
                {ringkasan ? (
                  <dl className="flex flex-col divide-y divide-garis-dekoratif">
                    {[
                      ["Alat bantu", ringkasan.alatBantu, false],
                      ["Undakan maks", ringkasan.undakanMaks, true],
                      ["Pintu min", ringkasan.pintuMin, true],
                      ["Wajib ada", ringkasan.wajib, false],
                    ].map(([kunci, nilai, angka]) => (
                      <div key={String(kunci)} className="flex items-baseline justify-between gap-4 py-2.5">
                        <dt className="shrink-0 text-kecil text-teks-sekunder">{kunci}</dt>
                        <dd className={`text-right text-kecil font-bold text-tinta ${angka ? "font-angka" : ""}`}>{nilai}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <SlidersHorizontal aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primer" />
                      <p className="text-isi text-tinta">
                        Belum diisi. Isi alat bantu dan batas ukuranmu supaya skor kesesuaian di setiap tempat
                        dihitung untukmu.
                      </p>
                    </div>
                    <TautanTombol href="/profil-kebutuhan?kembali=%2Fsaya" ukuran="ringkas" className="self-start">
                      Isi profil kebutuhan
                    </TautanTombol>
                  </div>
                )}
              </section>
            </div>

            <section
              aria-labelledby="judul-riwayat"
              className="flex flex-col gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="judul-riwayat" className="font-judul text-judul-3 text-tinta lg:text-judul-2">
                  Riwayat kontribusi
                </h2>
                {riwayat && riwayat.statistik.laporan > 0 && (
                  <p className="font-angka text-kecil text-teks-sekunder">
                    {awal}–{akhir} dari {riwayat.statistik.laporan} laporan
                  </p>
                )}
              </div>
              {!riwayat ? (
                <p role="alert" className="text-isi text-teks-sekunder">
                  Riwayat kontribusi gagal dimuat. Muat ulang halaman ini.
                </p>
              ) : riwayat.statistik.laporan === 0 ? (
                <div className="flex flex-col items-start gap-4">
                  <div className="flex items-start gap-3">
                    <ClipboardList aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-teks-sekunder" />
                    <div className="flex flex-col gap-1">
                      <p className="text-isi font-bold text-tinta">Belum ada laporan</p>
                      <p className="text-isi text-teks-sekunder">
                        Laporan tentang undakan, pintu, atau toilet di tempat yang kamu kunjungi membantu orang lain
                        tahu sebelum berangkat.
                      </p>
                    </div>
                  </div>
                  <TautanTombol href="/cari" varian="sekunder" ukuran="ringkas">
                    Cari tempat untuk dilaporkan
                  </TautanTombol>
                </div>
              ) : (
                <>
                  <DaftarRiwayat riwayat={riwayat.riwayat} />
                  <Paginasi
                    label="Halaman riwayat"
                    halaman={riwayat.halaman}
                    totalHalaman={riwayat.totalHalaman}
                    tautan={tautanHalaman}
                  />
                </>
              )}
            </section>
          </div>

          {pengguna.data?.peran === "moderator" && (
            <Link
              href="/moderasi"
              className="flex min-h-16 items-center gap-4 rounded-kartu border border-garis-dekoratif bg-latar p-5 hover:bg-primer-muda"
            >
              <ShieldCheck aria-hidden="true" className="size-6 shrink-0 text-primer" />
              <span className="flex flex-1 flex-col">
                <span className="text-isi font-bold text-tinta">Antrean moderasi</span>
                <span className="text-kecil text-teks-sekunder">Tinjau laporan yang ditandai pengguna atau bertentangan dengan deteksi AI</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-teks-sekunder" />
            </Link>
          )}

          <TombolKeluar className="self-start lg:hidden" />
        </div>
      </main>
      <NavBawah aktif="saya" sudahMasuk />
    </>
  );
}
