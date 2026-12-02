"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

// null berarti status sesi belum diketahui, dipakai supaya tombol Masuk tidak berkedip.
const KonteksSesi = createContext<boolean | null>(false);

export function PenyediaSesi({ children }: { children: ReactNode }) {
  const [sudahMasuk, setSudahMasuk] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSudahMasuk(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_, sesi) => setSudahMasuk(Boolean(sesi)));
    return () => data.subscription.unsubscribe();
  }, []);

  return <KonteksSesi value={sudahMasuk}>{children}</KonteksSesi>;
}

export function useSudahMasuk(paksa?: boolean) {
  const dariKonteks = useContext(KonteksSesi);
  return paksa ?? dariKonteks;
}
