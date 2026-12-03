import { createAdminClient } from "@/lib/supabase/admin";
import type { Deteksi } from "@/types/status";
import type { HasilFoto, LaporanTerkirim } from "./skema";

const BATAS_WAKTU_MS = 20_000;

type FotoTersimpan = { id: string; url: string };
type ResponsDeteksi = { versiModel: string; deteksi: Deteksi[] };

async function panggilLayananAi(urlFoto: string): Promise<ResponsDeteksi> {
  const respons = await fetch(`${process.env.AI_SERVICE_URL!.replace(/\/$/, "")}/deteksi`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Api-Key": process.env.AI_SERVICE_API_KEY! },
    body: JSON.stringify({ urlFoto }),
    signal: AbortSignal.timeout(BATAS_WAKTU_MS),
    cache: "no-store",
  });
  if (!respons.ok) throw new Error(`Layanan AI merespons ${respons.status}`);
  return respons.json();
}

async function deteksiSatuFoto(foto: FotoTersimpan): Promise<HasilFoto> {
  const admin = createAdminClient();
  try {
    const hasil = await panggilLayananAi(foto.url);
    // Deteksi disimpan dulu, baru status selesai, supaya pemicu menilai kecocokan dengan deteksi lengkap.
    if (hasil.deteksi.length > 0) {
      const { error } = await admin.from("ai_detections").insert(
        hasil.deteksi.map((d) => ({
          photo_id: foto.id,
          label_kelas: d.label,
          nilai_keyakinan: d.keyakinan,
          bbox_x: d.bbox.x,
          bbox_y: d.bbox.y,
          bbox_w: d.bbox.w,
          bbox_h: d.bbox.h,
          versi_model: hasil.versiModel,
        })),
      );
      if (error) throw error;
    }
    await admin.from("photos").update({ status_deteksi: "selesai" }).eq("photo_id", foto.id);
    return { id: foto.id, statusDeteksi: "selesai", deteksi: hasil.deteksi };
  } catch (galat) {
    console.error("Deteksi foto gagal:", galat instanceof Error ? galat.message : galat);
    await admin.from("photos").update({ status_deteksi: "gagal" }).eq("photo_id", foto.id);
    return { id: foto.id, statusDeteksi: "gagal", deteksi: [] };
  }
}

export async function deteksiFotoLaporan(foto: FotoTersimpan[]): Promise<HasilFoto[]> {
  if (!process.env.AI_SERVICE_URL || !process.env.AI_SERVICE_API_KEY) {
    await createAdminClient()
      .from("photos")
      .update({ status_deteksi: "gagal" })
      .in("photo_id", foto.map((f) => f.id));
    return foto.map((f) => ({ id: f.id, statusDeteksi: "gagal", deteksi: [] }));
  }
  return Promise.all(foto.map(deteksiSatuFoto));
}

export async function statusModerasiTerkini(idLaporan: string): Promise<LaporanTerkirim["statusModerasi"] | null> {
  const { data } = await createAdminClient()
    .from("reports")
    .select("status_moderasi")
    .eq("report_id", idLaporan)
    .maybeSingle();
  return data?.status_moderasi ?? null;
}
