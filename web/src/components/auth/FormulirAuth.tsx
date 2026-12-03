"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { KolomIsian } from "@/components/ui/KolomIsian";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { RingkasanGalat } from "@/components/ui/RingkasanGalat";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import {
  EMAIL_TERDAFTAR,
  galatPerKolom,
  MIN_KATA_SANDI,
  skemaDaftar,
  skemaMasuk,
  type GalatAuth,
  type KolomAuth,
} from "@/lib/auth/skema";

export type ModeAuth = "masuk" | "daftar";

export type HasilAuth =
  | { ok: true; perluKonfirmasi?: boolean }
  | { ok: false; kolom?: GalatAuth; pesan?: string };

export type IsianAuth = { nama: string; email: string; kataSandi: string };

type FormulirAuthProps = {
  mode: ModeAuth;
  tautanLain: string;
  onKirim: (isian: IsianAuth) => Promise<HasilAuth>;
};

const idKolom: Record<KolomAuth, string> = {
  nama: "kolom-nama",
  email: "kolom-email",
  kataSandi: "kolom-kata-sandi",
};

export function FormulirAuth({ mode, tautanLain, onKirim }: FormulirAuthProps) {
  const daftar = mode === "daftar";
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [tampilkan, setTampilkan] = useState(false);
  const [galat, setGalat] = useState<GalatAuth>({});
  const [pesanUmum, setPesanUmum] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [perluKonfirmasi, setPerluKonfirmasi] = useState(false);
  const ringkasan = useRef<HTMLDivElement>(null);

  function tampilkanGalat(kolom: GalatAuth, pesan: string | null) {
    setGalat(kolom);
    setPesanUmum(pesan);
    requestAnimationFrame(() => ringkasan.current?.focus());
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const hasil = (daftar ? skemaDaftar : skemaMasuk).safeParse({ nama, email, kataSandi });
    if (!hasil.success) return tampilkanGalat(galatPerKolom(hasil.error), null);

    setGalat({});
    setPesanUmum(null);
    setMemuat(true);
    const respons = await onKirim({ nama: nama.trim(), email: email.trim(), kataSandi });
    if (respons.ok) {
      if (respons.perluKonfirmasi) {
        setMemuat(false);
        setPerluKonfirmasi(true);
      }
      return;
    }
    setMemuat(false);
    tampilkanGalat(respons.kolom ?? {}, respons.pesan ?? null);
  }

  if (perluKonfirmasi) {
    return (
      <div role="status">
        <KotakInfo jenis="sukses">
          <p className="font-bold">Akun dibuat. Cek emailmu.</p>
          <p>Buka tautan konfirmasi yang kami kirim ke {email.trim()}, lalu masuk.</p>
        </KotakInfo>
      </div>
    );
  }

  const daftarGalat = (Object.entries(galat) as [KolomAuth, string][]).map(([kolom, pesan]) => ({
    kolom,
    pesan,
    href: `#${idKolom[kolom]}`,
  }));

  return (
    <form noValidate onSubmit={kirim} className="flex flex-col gap-5">
      <RingkasanGalat ref={ringkasan} galat={daftarGalat} pesanUmum={pesanUmum} />

      {daftar && (
        <KolomIsian
          id={idKolom.nama}
          label="Nama tampilan"
          keterangan="Tampil di laporan yang kamu kirim"
          autoComplete="nickname"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          galat={galat.nama}
        />
      )}
      <KolomIsian
        id={idKolom.email}
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        galat={
          galat.email === EMAIL_TERDAFTAR ? (
            <>
              Email ini sudah terdaftar.{" "}
              <Link href={tautanLain} className="font-bold underline">
                Masuk saja?
              </Link>
            </>
          ) : (
            galat.email
          )
        }
      />
      <KolomIsian
        id={idKolom.kataSandi}
        label="Kata sandi"
        keterangan={daftar ? `Minimal ${MIN_KATA_SANDI} karakter` : undefined}
        type={tampilkan ? "text" : "password"}
        autoComplete={daftar ? "new-password" : "current-password"}
        value={kataSandi}
        onChange={(e) => setKataSandi(e.target.value)}
        galat={galat.kataSandi}
        className="[&_input]:font-angka"
        akhiran={
          <button
            type="button"
            onClick={() => setTampilkan((t) => !t)}
            aria-pressed={tampilkan}
            aria-controls={idKolom.kataSandi}
            className="inline-flex min-h-11 items-center rounded-kontrol px-3 font-angka text-kecil font-semibold text-primer hover:bg-primer-muda"
          >
            {tampilkan ? "Sembunyikan" : "Tampilkan"}
            <span className="sr-only"> kata sandi</span>
          </button>
        }
      />

      <Tombol type="submit" memuat={memuat} className="w-full">
        {daftar ? "Buat akun" : "Masuk"}
      </Tombol>

      <div className="flex items-center gap-3 max-sm:hidden" aria-hidden="true">
        <span className="h-px flex-1 bg-garis-dekoratif" />
        <span className="text-kecil text-teks-sekunder">atau</span>
        <span className="h-px flex-1 bg-garis-dekoratif" />
      </div>
      <TautanTombol href="/cari" varian="sekunder" className="w-full max-sm:hidden">
        Lanjut cari tanpa akun
      </TautanTombol>
      <TautanTombol href="/cari" varian="teks" className="w-full sm:hidden">
        Lanjut cari tanpa akun
      </TautanTombol>

      {daftar && (
        <p className="text-kecil text-teks-sekunder">
          Dengan mendaftar, kamu setuju laporanmu ditampilkan publik dengan nama tampilanmu.
        </p>
      )}
    </form>
  );
}
