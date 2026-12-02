import { createClient } from "@/lib/supabase/client";
import { MAKS_BYTE_FOTO } from "@/lib/laporan/skema";

export const BUCKET_FOTO = "foto-laporan";
export const SISI_TERPANJANG = 1600;
export const KUALITAS_JPEG = 0.8;
export const JENIS_DITERIMA = ["image/jpeg", "image/png", "image/webp"] as const;
// Batas berkas mentah sebelum diperkecil, supaya ponsel tidak kehabisan memori.
export const MAKS_BYTE_MENTAH = 30 * 1024 * 1024;

export function periksaBerkas(berkas: { type: string; size: number }): string | null {
  if (!(JENIS_DITERIMA as readonly string[]).includes(berkas.type)) {
    return "Format foto harus JPG, PNG, atau WebP";
  }
  if (berkas.size > MAKS_BYTE_MENTAH) return "Ukuran foto terlalu besar, paling besar 30 MB";
  return null;
}

export function ukuranBaru(lebar: number, tinggi: number, maks = SISI_TERPANJANG) {
  const terpanjang = Math.max(lebar, tinggi);
  if (terpanjang <= maks) return { lebar, tinggi };
  const skala = maks / terpanjang;
  return { lebar: Math.round(lebar * skala), tinggi: Math.round(tinggi * skala) };
}

export async function perkecilFoto(berkas: Blob): Promise<Blob> {
  const gambar = await createImageBitmap(berkas, { imageOrientation: "from-image" });
  const { lebar, tinggi } = ukuranBaru(gambar.width, gambar.height);
  const kanvas = document.createElement("canvas");
  kanvas.width = lebar;
  kanvas.height = tinggi;
  const konteks = kanvas.getContext("2d");
  if (!konteks) throw new Error("Browser tidak bisa memproses foto");
  konteks.drawImage(gambar, 0, 0, lebar, tinggi);
  gambar.close();
  const hasil = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/jpeg", KUALITAS_JPEG));
  if (!hasil) throw new Error("Browser tidak bisa memproses foto");
  if (hasil.size > MAKS_BYTE_FOTO) throw new Error("Foto masih lebih dari 5 MB setelah diperkecil");
  return hasil;
}

export type PengunggahFoto = {
  unggah: (foto: Blob, onKemajuan: (persen: number) => void, signal: AbortSignal) => Promise<string>;
  hapus: (path: string) => Promise<void>;
};

export const pengunggahSupabase: PengunggahFoto = {
  async unggah(foto, onKemajuan, signal) {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const sesi = data.session;
    if (!sesi) throw new Error("Sesimu sudah berakhir. Masuk lagi untuk mengunggah foto.");
    const path = `${sesi.user.id}/${crypto.randomUUID()}.jpg`;

    await new Promise<void>((selesai, gagal) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${BUCKET_FOTO}/${path}`);
      xhr.setRequestHeader("Authorization", `Bearer ${sesi.access_token}`);
      xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      xhr.setRequestHeader("Content-Type", "image/jpeg");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onKemajuan(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? selesai() : gagal(new Error("Foto gagal diunggah"));
      xhr.onerror = () => gagal(new Error("Koneksi terputus saat mengunggah"));
      xhr.onabort = () => gagal(new DOMException("Dibatalkan", "AbortError"));
      signal.addEventListener("abort", () => xhr.abort());
      xhr.send(foto);
    });
    return path;
  },
  async hapus(path) {
    await createClient().storage.from(BUCKET_FOTO).remove([path]);
  },
};
