"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MapPin } from "lucide-react";
import { penandaKesesuaian } from "@/components/ui/Chip";
import type { RingkasanTempat } from "@/types/tempat";
import { kunciTempat, ringkasanPenanda } from "@/lib/tempat/penanda";

const PUSAT_AWAL: L.LatLngExpression = [-7.7829, 110.3671];
const ZOOM_AWAL = 13;

const kelasIkonPenanda: Record<string, string> = {
  sukses: "text-sukses",
  peringatan: "text-peringatan",
  bahaya: "text-bahaya",
  netral: "text-teks-sekunder",
  primer: "text-primer",
};

function htmlPenanda(tempat: RingkasanTempat, terpilih: boolean) {
  const kesesuaian = tempat.kesesuaian;
  const penanda = kesesuaian ? penandaKesesuaian[kesesuaian.kategori] : null;
  const Ikon = penanda?.ikon ?? MapPin;
  const latar = kesesuaian?.kategori === "sesuai" ? "bg-sinyal" : "bg-latar";
  const ukuran = terpilih ? "min-h-12 px-4 text-judul-3" : "min-h-10 px-3 text-isi";
  const garis = terpilih ? "border-2 border-tinta" : "border border-garis-kontrol";
  const warnaIkon = kesesuaian?.kategori === "sesuai" ? "text-tinta" : kelasIkonPenanda[penanda?.nada ?? "primer"];
  const ikon = renderToStaticMarkup(
    <Ikon aria-hidden="true" className={`size-4 shrink-0 ${warnaIkon}`} />,
  );
  const skor = kesesuaian?.skor ?? null;
  return `<span class="inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full font-judul font-extrabold text-tinta ${latar} ${ukuran} ${garis}">${ikon}${skor === null ? "" : skor}</span>`;
}

type PetaLeafletProps = {
  tempat: RingkasanTempat[];
  idTerpilih: string | null;
  onPilih: (id: string | null) => void;
};

export default function PetaLeaflet({ tempat, idTerpilih, onPilih }: PetaLeafletProps) {
  const wadah = useRef<HTMLDivElement>(null);
  const peta = useRef<L.Map | null>(null);
  const lapisan = useRef<L.LayerGroup | null>(null);
  const pilih = useRef(onPilih);
  const daftarPenanda = useRef(new Map<string, { penanda: L.Marker; tempat: RingkasanTempat }>());

  useEffect(() => {
    pilih.current = onPilih;
  }, [onPilih]);

  useEffect(() => {
    if (!wadah.current) return;
    const instans = L.map(wadah.current, { zoomControl: false }).setView(PUSAT_AWAL, ZOOM_AWAL);
    L.control.zoom({ position: "topright", zoomInTitle: "Perbesar", zoomOutTitle: "Perkecil" }).addTo(instans);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(instans);
    instans.attributionControl.setPrefix(false);
    lapisan.current = L.layerGroup().addTo(instans);
    peta.current = instans;
    return () => {
      instans.remove();
      peta.current = null;
      lapisan.current = null;
    };
  }, []);

  useEffect(() => {
    const grup = lapisan.current;
    if (!peta.current || !grup) return;
    grup.clearLayers();
    const baru = new Map<string, { penanda: L.Marker; tempat: RingkasanTempat }>();
    for (const t of tempat) {
      const kunci = kunciTempat(t);
      const penanda = L.marker([t.latitude, t.longitude], {
        icon: L.divIcon({
          html: htmlPenanda(t, false),
          className: "",
          iconSize: null as unknown as L.PointExpression,
        }),
        title: `${t.nama}, ${ringkasanPenanda(t)}`,
        alt: `${t.nama}, ${ringkasanPenanda(t)}`,
        keyboard: true,
      })
        .on("click", () => pilih.current(kunci))
        .on("keypress", (e: L.LeafletKeyboardEvent) => {
          const tombol = e.originalEvent.key;
          if (tombol === "Enter" || tombol === " ") {
            e.originalEvent.preventDefault();
            pilih.current(kunci);
          }
        })
        .addTo(grup);
      baru.set(kunci, { penanda, tempat: t });
    }
    daftarPenanda.current = baru;
  }, [tempat]);

  useEffect(() => {
    for (const [kunci, { penanda, tempat: t }] of daftarPenanda.current) {
      const terpilih = kunci === idTerpilih;
      const elemen = penanda.getElement();
      if (elemen) elemen.innerHTML = htmlPenanda(t, terpilih);
      penanda.setZIndexOffset(terpilih ? 1000 : 0);
    }
  }, [tempat, idTerpilih]);

  useEffect(() => {
    const instans = peta.current;
    if (!instans || tempat.length === 0) return;
    const batas = L.latLngBounds(tempat.map((t) => [t.latitude, t.longitude] as L.LatLngTuple));
    instans.fitBounds(batas, { padding: [48, 48], maxZoom: 16 });
  }, [tempat]);

  return (
    <div
      ref={wadah}
      role="group"
      aria-label="Peta. Pakai Tab untuk berpindah antarpenanda tempat dan Enter untuk membuka ringkasannya."
      className="absolute inset-0 z-0"
    />
  );
}
