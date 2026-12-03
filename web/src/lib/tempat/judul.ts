import { adalahUuid } from "@/lib/bukti/tipe";
import { createClient } from "@/lib/supabase/server";
import { daftarFitur, detailContoh } from "./detail";

export async function namaTempatUntukJudul(id: string): Promise<string | null> {
  if (!adalahUuid(id)) return detailContoh(id)?.tempat.nama ?? null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("places").select("nama").eq("place_id", id).maybeSingle();
    return (data?.nama as string | undefined) ?? null;
  } catch {
    return null;
  }
}

export function judulHalamanTempat(bagian: (string | null | undefined)[]) {
  return bagian.filter(Boolean).join(" · ");
}

export function namaFitur(kode: unknown) {
  return daftarFitur.find((f) => f.kode === kode)?.nama ?? null;
}
