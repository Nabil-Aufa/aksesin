"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleCheck, WifiOff } from "lucide-react";
import { HeaderDesktop } from "@/components/navigasi/HeaderDesktop";
import { PanelTinjauan } from "@/components/moderasi/PanelTinjauan";
import { TandaKecocokan, kecocokanItem } from "@/components/moderasi/TandaKecocokan";
import { AppBar } from "@/components/ui/AppBar";
import { PesanKeadaan } from "@/components/ui/PesanKeadaan";
import { Tombol } from "@/components/ui/Tombol";
import { ambilAntreanModerasi, putuskanLaporan, ubahStatusTanda, ubahTempat } from "@/lib/moderasi/klien";
import type { AntreanModerasi, ItemModerasi } from "@/lib/moderasi/tipe";
import { formatWaktuLalu } from "@/lib/tempat/detail";

type HalamanModerasiProps = { awal: AntreanModerasi | null; terpilihAwal: string | null };

function keteranganItem(item: ItemModerasi) {
  const ukuran = item.nilaiNumerik !== null ? ` · ${item.nilaiNumerik.toLocaleString("id-ID")} cm` : "";
  return `${item.fitur.nama}${ukuran}`;
}

export function HalamanModerasi({ awal, terpilihAwal }: HalamanModerasiProps) {
  const [antrean, setAntrean] = useState<ItemModerasi[]>(awal?.laporan ?? []);
  const [jumlah, setJumlah] = useState(awal?.jumlah ?? 0);
  const [galatMuat, setGalatMuat] = useState(!awal);
  const [terpilih, setTerpilih] = useState<string | null>(
    terpilihAwal && awal?.laporan.some((l) => l.id === terpilihAwal) ? terpilihAwal : null,
  );
  const [memutuskan, setMemutuskan] = useState<"disetujui" | "ditolak" | null>(null);
  const [pengumuman, setPengumuman] = useState("");
  const judulTinjauan = useRef<HTMLHeadingElement>(null);
  const daftar = useRef<HTMLUListElement>(null);

  const terpilihSaatIni = antrean.find((l) => l.id === terpilih) ?? null;
  // Di desktop, laporan pertama langsung ditinjau. Di HP, antrean tampil dulu.
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 64rem)");
    const ubah = () => setDesktop(media.matches);
    ubah();
    media.addEventListener("change", ubah);
    return () => media.removeEventListener("change", ubah);
  }, []);
  const ditinjau = terpilihSaatIni ?? (desktop ? (antrean[0] ?? null) : null);

  const pilih = useCallback((id: string | null, fokus = true) => {
    setTerpilih(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("laporan", id);
    else url.searchParams.delete("laporan");
    window.history.replaceState(null, "", url);
    if (fokus && id) requestAnimationFrame(() => judulTinjauan.current?.focus());
  }, []);

  async function muatUlang() {
    const hasil = await ambilAntreanModerasi(1);
    if (!hasil.ok) {
      setGalatMuat(true);
      return;
    }
    setGalatMuat(false);
    setAntrean(hasil.data.laporan);
    setJumlah(hasil.data.jumlah);
  }

  const putuskan = useCallback(
    async (keputusan: "disetujui" | "ditolak") => {
      if (!ditinjau || memutuskan) return;
      setMemutuskan(keputusan);
      const hasil = await putuskanLaporan(ditinjau.id, keputusan);
      setMemutuskan(null);
      if (!hasil.ok) {
        setPengumuman(hasil.pesan);
        return;
      }
      const indeks = antrean.findIndex((l) => l.id === ditinjau.id);
      const sisa = antrean.filter((l) => l.id !== ditinjau.id);
      const berikutnya = sisa[Math.min(indeks, sisa.length - 1)] ?? null;
      setAntrean(sisa);
      setJumlah((n) => Math.max(0, n - 1));
      setPengumuman(
        `${ditinjau.fitur.nama} di ${ditinjau.tempat.nama} ${keputusan === "disetujui" ? "disetujui" : "ditolak"}.` +
          (berikutnya ? ` Berikutnya: ${berikutnya.fitur.nama} di ${berikutnya.tempat.nama}.` : " Antrean kosong."),
      );
      if (desktop) pilih(berikutnya?.id ?? null);
      else pilih(null, false);
    },
    [antrean, desktop, ditinjau, memutuskan, pilih],
  );

  useEffect(() => {
    function tekan(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || !desktop || !ditinjau) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, dialog, [contenteditable]")) return;
      const kunci = e.key.toLowerCase();
      const indeks = antrean.findIndex((l) => l.id === ditinjau.id);
      if (kunci === "a") putuskan("disetujui");
      else if (kunci === "r") putuskan("ditolak");
      else if (kunci === "j" && antrean[indeks + 1]) pilih(antrean[indeks + 1].id);
      else if (kunci === "k" && antrean[indeks - 1]) pilih(antrean[indeks - 1].id);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [antrean, desktop, ditinjau, pilih, putuskan]);

  const bertentangan = antrean.filter((l) => kecocokanItem(l) === "bertentangan").length;

  const panelAntrean = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h1 className="font-judul text-judul-1 text-tinta">Antrean moderasi</h1>
        <p className="text-isi text-teks-sekunder">
          {jumlah} laporan menunggu{bertentangan > 0 ? ` · ${bertentangan} bertentangan dengan AI` : ""}
          {jumlah > antrean.length ? ` · ${antrean.length} terlama ditampilkan` : ""}
        </p>
      </div>
      {galatMuat ? (
        <PesanKeadaan ikon={WifiOff} nada="galat" judul="Antrean gagal dimuat" aksi={<Tombol onClick={muatUlang}>Coba lagi</Tombol>}>
          Koneksi terputus atau server sedang sibuk.
        </PesanKeadaan>
      ) : antrean.length === 0 ? (
        <PesanKeadaan ikon={CircleCheck} judul="Antrean kosong" aksi={<Tombol varian="sekunder" onClick={muatUlang}>Periksa lagi</Tombol>}>
          Tidak ada laporan yang perlu ditinjau saat ini.
        </PesanKeadaan>
      ) : (
        <ul ref={daftar} className="flex flex-col gap-2">
          {antrean.map((item) => {
            const aktif = ditinjau?.id === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => pilih(item.id)}
                  aria-current={aktif ? "true" : undefined}
                  className={`flex w-full flex-col gap-2 rounded-kontrol border p-4 text-left ${aktif ? "border-primer bg-primer-muda" : "border-garis-dekoratif bg-latar hover:bg-permukaan"}`}
                >
                  <span className="flex w-full items-baseline justify-between gap-3">
                    <span className="font-judul text-isi font-bold wrap-break-word text-tinta">{item.tempat.nama}</span>
                    <span className="shrink-0 font-angka text-mini text-teks-sekunder">{formatWaktuLalu(item.dibuatPada)}</span>
                  </span>
                  <span className="text-kecil text-teks-sekunder">{keteranganItem(item)}</span>
                  <TandaKecocokan item={item} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <>
      <HeaderDesktop sudahMasuk lebarPenuh />
      <div className="lg:hidden">
        <AppBar judul="Moderasi" tautanKembali="/saya" />
      </div>
      <main id="konten-utama" className="flex flex-1 flex-col bg-permukaan lg:flex-row">
        <p aria-live="polite" className="sr-only">
          {pengumuman}
        </p>
        <aside
          aria-label="Antrean"
          className={`border-garis-dekoratif bg-latar px-4 py-6 lg:h-[calc(100dvh-4.5rem)] lg:w-110 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:py-6 lg:pr-6 lg:pl-8 ${ditinjau && !desktop ? "hidden" : ""}`}
        >
          {panelAntrean}
        </aside>
        {ditinjau && (
          <section aria-label="Tinjauan" className="flex-1 px-4 py-6 lg:h-[calc(100dvh-4.5rem)] lg:overflow-y-auto lg:px-12 lg:py-8">
            {!desktop && (
              <Tombol varian="teks" ukuran="ringkas" className="mb-4 -ml-2" onClick={() => pilih(null, false)}>
                <ArrowLeft aria-hidden="true" className="size-5" />
                Kembali ke antrean
              </Tombol>
            )}
            {!desktop && <h1 className="sr-only">Tinjauan laporan</h1>}
            <PanelTinjauan
              key={ditinjau.id}
              ref={judulTinjauan}
              item={ditinjau}
              memutuskan={memutuskan}
              onPutuskan={putuskan}
              onAbaikanTanda={(idTanda) => ubahStatusTanda(idTanda, "diabaikan")}
              onUbahTempat={async (data) => {
                const hasil = await ubahTempat(ditinjau.tempat.id, data);
                if (hasil.ok) {
                  setAntrean((daftarLama) =>
                    daftarLama.map((l) => (l.tempat.id === hasil.data.id ? { ...l, tempat: { ...l.tempat, nama: hasil.data.nama } } : l)),
                  );
                }
                return hasil;
              }}
            />
          </section>
        )}
      </main>
    </>
  );
}
