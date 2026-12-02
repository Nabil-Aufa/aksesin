import type { HasilSimpan } from "@/components/profil/FormulirProfil";
import type { GalatPerKolom, ProfilKebutuhan } from "@/lib/profil/skema";

export const PESAN_TERSIMPAN = "Profil tersimpan. Skor di semua tempat sudah diperbarui.";

export async function simpanProfil(profil: ProfilKebutuhan): Promise<HasilSimpan> {
  const respons = await fetch("/api/saya/profil-kebutuhan", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profil),
  }).catch(() => null);
  if (!respons) {
    return { ok: false, galat: {}, pesan: "Koneksi terputus. Isianmu tidak hilang, coba simpan lagi." };
  }
  if (respons.ok) return { ok: true };
  const isi = await respons.json().catch(() => null);
  if (respons.status === 400 && isi?.galat?.detail) {
    return { ok: false, galat: isi.galat.detail as GalatPerKolom };
  }
  if (respons.status === 401) {
    return { ok: false, galat: {}, pesan: "Sesimu sudah berakhir. Masuk lagi, lalu simpan ulang." };
  }
  return {
    ok: false,
    galat: {},
    pesan: isi?.galat?.pesan ?? "Profil gagal disimpan. Coba lagi sebentar lagi.",
  };
}
