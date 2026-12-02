"use client";

import { useRef, useState, type FormEvent } from "react";
import { Accessibility, Footprints, PersonStanding, Zap, type LucideIcon } from "lucide-react";
import { KolomIsian } from "@/components/ui/KolomIsian";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { PilihanKartu } from "@/components/ui/PilihanKartu";
import { TautanTombol, Tombol } from "@/components/ui/Tombol";
import {
  BATAS_PINTU,
  BATAS_UNDAKAN,
  galatPerKolom,
  skemaProfilKebutuhan,
  type GalatPerKolom,
  type JenisAlatBantu,
  type ProfilKebutuhan,
} from "@/lib/profil/skema";

const pilihanAlatBantu: { nilai: JenisAlatBantu; label: string; keterangan: string; ikon: LucideIcon }[] = [
  { nilai: "kursi_roda_manual", label: "Kursi roda manual", keterangan: "Didorong sendiri atau pendamping", ikon: Accessibility },
  { nilai: "kursi_roda_elektrik", label: "Kursi roda elektrik", keterangan: "Lebih berat, butuh pintu lebih lebar", ikon: Zap },
  { nilai: "kruk_alat_bantu_jalan", label: "Tongkat atau kruk", keterangan: "Bisa melewati beberapa anak tangga", ikon: PersonStanding },
  { nilai: "tanpa_alat_bantu", label: "Tanpa alat bantu", keterangan: "Berjalan sendiri, tetapi butuh jalur yang aman", ikon: Footprints },
];

type KunciFasilitas = "butuhRamp" | "butuhJalurBebasTangga" | "butuhToiletAksesibel" | "butuhLift" | "butuhParkirAksesibel";

const pilihanFasilitas: { kunci: KunciFasilitas; label: string }[] = [
  { kunci: "butuhRamp", label: "Ramp" },
  { kunci: "butuhJalurBebasTangga", label: "Jalur bebas tangga" },
  { kunci: "butuhToiletAksesibel", label: "Toilet aksesibel" },
  { kunci: "butuhLift", label: "Lift" },
  { kunci: "butuhParkirAksesibel", label: "Parkir aksesibel" },
];

const idKolom: Partial<Record<keyof ProfilKebutuhan, string>> = {
  jenisAlatBantu: "alat-bantu-kursi_roda_manual",
  tinggiUndakanMaksCm: "kolom-undakan",
  lebarPintuMinCm: "kolom-pintu",
};

export type HasilSimpan = { ok: true } | { ok: false; galat: GalatPerKolom; pesan?: string };

type FormulirProfilProps = {
  nilaiAwal: ProfilKebutuhan;
  tautanBatal: string;
  onSimpan: (profil: ProfilKebutuhan) => Promise<HasilSimpan>;
};

function keAngka(teks: string) {
  return teks.trim() === "" ? Number.NaN : Number(teks.replace(",", "."));
}

export function FormulirProfil({ nilaiAwal, tautanBatal, onSimpan }: FormulirProfilProps) {
  const [jenisAlatBantu, setJenisAlatBantu] = useState(nilaiAwal.jenisAlatBantu);
  const [undakan, setUndakan] = useState(String(nilaiAwal.tinggiUndakanMaksCm));
  const [pintu, setPintu] = useState(String(nilaiAwal.lebarPintuMinCm));
  const [fasilitas, setFasilitas] = useState<Record<KunciFasilitas, boolean>>({
    butuhRamp: nilaiAwal.butuhRamp,
    butuhJalurBebasTangga: nilaiAwal.butuhJalurBebasTangga,
    butuhToiletAksesibel: nilaiAwal.butuhToiletAksesibel,
    butuhLift: nilaiAwal.butuhLift,
    butuhParkirAksesibel: nilaiAwal.butuhParkirAksesibel,
  });
  const [galat, setGalat] = useState<GalatPerKolom>({});
  const [pesanUmum, setPesanUmum] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const ringkasan = useRef<HTMLDivElement>(null);

  const daftarGalat = Object.entries(galat) as [keyof ProfilKebutuhan, string][];

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setPesanUmum(null);
    const hasil = skemaProfilKebutuhan.safeParse({
      jenisAlatBantu,
      tinggiUndakanMaksCm: keAngka(undakan),
      lebarPintuMinCm: keAngka(pintu),
      ...fasilitas,
    });
    if (!hasil.success) {
      setGalat(galatPerKolom(hasil.error));
      requestAnimationFrame(() => ringkasan.current?.focus());
      return;
    }
    setGalat({});
    setMenyimpan(true);
    const simpan = await onSimpan(hasil.data);
    setMenyimpan(false);
    if (!simpan.ok) {
      setGalat(simpan.galat);
      setPesanUmum(simpan.pesan ?? null);
      requestAnimationFrame(() => ringkasan.current?.focus());
    }
  }

  return (
    <form
      noValidate
      onSubmit={kirim}
      className="flex flex-col gap-8 sm:rounded-kontrol sm:border sm:border-garis-dekoratif sm:bg-latar sm:p-10"
    >
      {(daftarGalat.length > 0 || pesanUmum) && (
        <div ref={ringkasan} tabIndex={-1} role="alert">
          <KotakInfo jenis="galat">
            <p className="font-bold text-bahaya">
              {daftarGalat.length > 0 ? `Ada ${daftarGalat.length} isian yang perlu diperbaiki` : pesanUmum}
            </p>
            {daftarGalat.length > 0 && (
              <ul className="flex flex-col gap-1">
                {daftarGalat.map(([kolom, pesan]) => (
                  <li key={kolom}>
                    <a href={`#${idKolom[kolom] ?? ""}`} className="rounded-kontrol text-bahaya underline">
                      {pesan}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </KotakInfo>
        </div>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-judul text-judul-3 text-tinta">Alat bantu mobilitas utama</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {pilihanAlatBantu.map((p) => (
            <PilihanKartu
              key={p.nilai}
              id={`alat-bantu-${p.nilai}`}
              jenis="radio"
              name="jenisAlatBantu"
              value={p.nilai}
              checked={jenisAlatBantu === p.nilai}
              onChange={() => setJenisAlatBantu(p.nilai)}
              label={p.label}
              keterangan={p.keterangan}
              ikon={p.ikon}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3" aria-describedby="bantuan-ukuran">
        <legend className="mb-1 font-judul text-judul-3 text-tinta">Batas ukuran</legend>
        <p id="bantuan-ukuran" className="-mt-1 text-isi text-teks-sekunder">
          Isi sesuai alat bantumu. Belum tahu? Biarkan nilai bawaan.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <KolomIsian
            id="kolom-undakan"
            label="Tinggi undakan maksimum (cm)"
            keterangan={`Antara ${BATAS_UNDAKAN.min} dan ${BATAS_UNDAKAN.maks} cm`}
            inputMode="decimal"
            value={undakan}
            onChange={(e) => setUndakan(e.target.value)}
            galat={galat.tinggiUndakanMaksCm}
            className="[&_input]:font-angka"
          />
          <KolomIsian
            id="kolom-pintu"
            label="Lebar pintu minimum (cm)"
            keterangan={`Antara ${BATAS_PINTU.min} dan ${BATAS_PINTU.maks} cm`}
            inputMode="decimal"
            value={pintu}
            onChange={(e) => setPintu(e.target.value)}
            galat={galat.lebarPintuMinCm}
            className="[&_input]:font-angka"
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3" aria-describedby="bantuan-fasilitas">
        <legend className="mb-1 font-judul text-judul-3 text-tinta">Fasilitas yang wajib ada</legend>
        <p id="bantuan-fasilitas" className="-mt-1 text-isi text-teks-sekunder">
          Akses masuk dan lebar pintu selalu dinilai.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pilihanFasilitas.map((f) => (
            <PilihanKartu
              key={f.kunci}
              jenis="checkbox"
              name={f.kunci}
              checked={fasilitas[f.kunci]}
              onChange={(e) => setFasilitas((s) => ({ ...s, [f.kunci]: e.target.checked }))}
              label={f.label}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <TautanTombol href={tautanBatal} varian="teks">
          Batal
        </TautanTombol>
        <Tombol type="submit" memuat={menyimpan}>
          Simpan profil
        </Tombol>
      </div>
    </form>
  );
}
