"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleCheck, X } from "lucide-react";
import { PESAN_TERSIMPAN } from "@/lib/profil/simpan";

export function PengumumanProfil() {
  const parameter = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ada = parameter.get("profil") === "tersimpan";
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    if (!ada) return;
    const pengatur = setTimeout(() => setPesan(PESAN_TERSIMPAN), 100);
    return () => clearTimeout(pengatur);
  }, [ada]);

  function tutup() {
    setPesan(null);
    const sisa = new URLSearchParams(parameter.toString());
    sisa.delete("profil");
    const query = sisa.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center">
      {ada && pesan && (
        <div className="pointer-events-auto flex max-w-xl items-center gap-3 rounded-kontrol border border-sukses bg-sukses-latar py-2 pr-2 pl-4 text-isi font-bold text-sukses">
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
          <p>{pesan}</p>
          <button
            type="button"
            onClick={tutup}
            aria-label="Tutup pesan"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-kontrol hover:bg-latar"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
