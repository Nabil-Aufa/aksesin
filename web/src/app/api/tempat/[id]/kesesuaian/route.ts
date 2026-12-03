import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { adalahUuid } from "@/lib/bukti/tipe";
import { hitungKesesuaian, type DataFasilitasTempat, type KodeFitur, type ProfilPengguna, type StatusFasilitas } from "@/lib/penilaian/skor-kesesuaian";
import type { HasilPenilaian } from "@/types/penilaian";

function galat(status: number, kode: string, pesan: string) {
    return Response.json({ galat: { kode, pesan } }, { status });
}

export async function GET(
    _request: Request,
    { params }: RouteContext<"/api/tempat/[id]/kesesuaian">,
) {
    const { id } = await params;
    if (!adalahUuid(id)) {
        return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
    }

    const supabase = await createClient();
    const { data: sesi } = await supabase.auth.getClaims();
    const idPengguna = typeof sesi?.claims?.sub === "string" ? sesi.claims.sub : null;

    if (!idPengguna) {
        return galat(401, "TIDAK_TERAUTENTIKASI", "Silakan masuk terlebih dahulu");
    }

    try {
        const { data: tempat, error: errTempat } = await supabase
        .from("places")
        .select("place_id")
        .eq("place_id", id)
        .maybeSingle();

        if (errTempat) throw errTempat;
        if (!tempat) {
        return galat(404, "TIDAK_DITEMUKAN", "Tempat tidak ditemukan");
        }

        const { data: profilDb, error: errProfil } = await supabase
        .from("accessibility_profiles")
        .select(
            "tinggi_undakan_maks_cm, lebar_pintu_min_cm, butuh_ramp, butuh_jalur_bebas_tangga, butuh_toilet_aksesibel, butuh_lift, butuh_parkir_aksesibel",
        )
        .eq("user_id", idPengguna)
        .maybeSingle();

        if (errProfil) throw errProfil;
        if (!profilDb) {
        return galat(409, "PROFIL_BELUM_ADA", "Lengkapi profil kebutuhan aksesibilitas terlebih dahulu");
        }

        const { data: cache, error: errCache } = await supabase
        .from("compatibility_assessments")
        .select("rincian_penilaian")
        .eq("user_id", idPengguna)
        .eq("place_id", id)
        .maybeSingle();

        if (errCache) throw errCache;
        if (cache?.rincian_penilaian) {
        return Response.json(cache.rincian_penilaian as HasilPenilaian);
        }

        const { data: fiturRows, error: errFitur } = await supabase
        .from("v_place_features")
        .select("status, nilai_numerik, confidence_efektif, feature_types!inner(kode)")
        .eq("place_id", id);

        if (errFitur) throw errFitur;

        const fasilitas: DataFasilitasTempat = {};
        for (const row of fiturRows ?? []) {
        const ft = Array.isArray(row.feature_types) ? row.feature_types[0] : row.feature_types;
        const kode = ft?.kode as KodeFitur | undefined;
        if (!kode) continue;

        fasilitas[kode] = {
            status: row.status as StatusFasilitas,
            nilaiNumerik: row.nilai_numerik !== null ? Number(row.nilai_numerik) : null,
            confidenceEfektif: Number(row.confidence_efektif ?? 0),
        };
    }

    const profil: ProfilPengguna = {
        tinggiUndakanMaksCm: Number(profilDb.tinggi_undakan_maks_cm),
        lebarPintuMinCm: Number(profilDb.lebar_pintu_min_cm),
        butuhRamp: Boolean(profilDb.butuh_ramp),
        butuhJalurBebasTangga: Boolean(profilDb.butuh_jalur_bebas_tangga),
        butuhToiletAksesibel: Boolean(profilDb.butuh_toilet_aksesibel),
        butuhLift: Boolean(profilDb.butuh_lift),
        butuhParkirAksesibel: Boolean(profilDb.butuh_parkir_aksesibel),
    };

    const dihitungPada = new Date().toISOString();
    const hasil = hitungKesesuaian(profil, fasilitas, dihitungPada);

    const admin = createAdminClient();
    const { error: errSimpan } = await admin.from("compatibility_assessments").upsert(
        {
            user_id: idPengguna,
            place_id: id,
            skor: hasil.skor,
            kategori: hasil.kategori,
            rincian_penilaian: hasil,
            dihitung_pada: dihitungPada,
        },
        { onConflict: "user_id,place_id" },
    );

    if (errSimpan) {
        console.error("Gagal menyimpan cache kesesuaian:", errSimpan);
    }

    return Response.json(hasil);
    } catch {
        return galat(500, "GALAT_SERVER", "Skor kesesuaian gagal dihitung");
    }
}
