import { penandaKesesuaian } from "@/components/ui/Chip";
import { formatJarak } from "@/lib/tempat/cari";
import type { RingkasanTempat } from "@/types/tempat";
import { labelKategori } from "@/lib/tempat/kategori";

export function kunciTempat(tempat: RingkasanTempat) {
  return tempat.id ?? tempat.sumberEksternalId ?? tempat.nama;
}

export function ringkasanPenanda(tempat: RingkasanTempat) {
  const bagian: string[] = [];
  if (tempat.kesesuaian) {
    bagian.push(penandaKesesuaian[tempat.kesesuaian.kategori].label);
    if (tempat.kesesuaian.skor !== null) bagian.push(String(tempat.kesesuaian.skor));
  } else if (tempat.kategori) {
    bagian.push(labelKategori(tempat.kategori)!);
  }
  const jarak = formatJarak(tempat.jarakMeter);
  if (jarak) bagian.push(jarak);
  return bagian.join(" · ");
}
