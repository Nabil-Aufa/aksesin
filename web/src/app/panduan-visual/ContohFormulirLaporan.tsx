"use client";

import { useState } from "react";
import { FormulirLaporan, type DataTerkirim } from "@/components/laporan/FormulirLaporan";
import { HasilLaporan } from "@/components/laporan/HasilLaporan";
import type { PengunggahFoto } from "@/lib/laporan/foto";
import type { HasilFoto } from "@/lib/laporan/skema";

const pengunggahContoh: PengunggahFoto = {
  unggah: (foto, onKemajuan, signal) =>
    new Promise((selesai, gagal) => {
      let persen = 0;
      const jeda = setInterval(() => {
        persen = Math.min(100, persen + 8);
        onKemajuan(persen);
        if (persen === 100) {
          clearInterval(jeda);
          selesai(`contoh/${crypto.randomUUID()}.jpg`);
        }
      }, 120);
      signal.addEventListener("abort", () => {
        clearInterval(jeda);
        gagal(new DOMException("Dibatalkan", "AbortError"));
      });
    }),
  hapus: async () => {},
};

function hasilContoh(jumlah: number): HasilFoto[] {
  return Array.from({ length: jumlah }, (_, i) =>
    i === 0
      ? {
          id: `foto-contoh-${i}`,
          statusDeteksi: "selesai",
          deteksi: [{ label: "pintu", keyakinan: 0.94, bbox: { x: 0.28, y: 0.12, w: 0.4, h: 0.8 } }],
        }
      : { id: `foto-contoh-${i}`, statusDeteksi: "gagal", deteksi: [] },
  );
}

export function ContohFormulirLaporan() {
  const [terkirim, setTerkirim] = useState<DataTerkirim | null>(null);
  const [putaran, setPutaran] = useState(0);

  if (terkirim) {
    return (
      <HasilLaporan
        data={terkirim}
        namaTempat="Perpustakaan UGM"
        tautanDetail="/tempat/contoh-perpustakaan-ugm"
        onLaporLagi={() => {
          setTerkirim(null);
          setPutaran((n) => n + 1);
        }}
        tingkatJudul={2}
        onDeteksiUlang={async () => {
          throw new Error("Contoh di panduan visual tidak menjalankan deteksi ulang.");
        }}
      />
    );
  }

  return (
    <FormulirLaporan
      key={putaran}
      tempat={{ id: "00000000-0000-4000-8000-000000000001", nama: "Perpustakaan UGM" }}
      fiturAwal={null}
      tautanBatal="/panduan-visual"
      pengunggah={pengunggahContoh}
      onKirim={async (laporan) => ({
        ok: true,
        laporan: { id: "laporan-contoh", statusModerasi: "aktif", foto: hasilContoh(laporan.foto.length) },
      })}
      onTerkirim={setTerkirim}
      tingkatJudul={2}
    />
  );
}
