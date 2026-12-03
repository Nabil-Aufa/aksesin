"use client";

import { useState } from "react";
import { FormulirProfil } from "@/components/profil/FormulirProfil";
import { KotakInfo } from "@/components/ui/KotakInfo";
import { profilBawaan } from "@/lib/profil/skema";

export function ContohFormulirProfil() {
  const [terkirim, setTerkirim] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        {terkirim && (
          <KotakInfo jenis="sukses">
            <p>Isian lolos validasi. Contoh di panduan visual tidak menyimpan data.</p>
          </KotakInfo>
        )}
      </div>
      <FormulirProfil
        nilaiAwal={profilBawaan}
        tautanBatal="/panduan-visual"
        onSimpan={async () => {
          setTerkirim(true);
          return { ok: true };
        }}
      />
    </div>
  );
}
