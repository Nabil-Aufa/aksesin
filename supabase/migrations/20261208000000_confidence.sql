-- Accessibility Confidence (#30). Aturan lengkap ada di docs/plans/05-algoritma-penilaian.md.

-- Data impor OpenStreetMap disimpan terpisah supaya bisa dipulihkan saat laporan pengguna ditolak.
alter table place_features
  add column status_osm status_fasilitas,
  add column nilai_osm numeric(6,1);

update place_features
set status_osm = status, nilai_osm = nilai_numerik
where sumber_data = 'osm';

create function simpan_data_osm() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.sumber_data = 'osm' and new.status_osm is null then
    new.status_osm := new.status;
    new.nilai_osm := new.nilai_numerik;
  end if;
  return new;
end;
$$;

create trigger saat_fitur_osm_disimpan
before insert on place_features
for each row execute function simpan_data_osm();

-- 1 mendukung, -1 bertentangan, 0 netral.
create function kecocokan_deteksi(p_report_id uuid) returns smallint
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_kode text;
  v_status public.status_fasilitas;
  v_ada_foto boolean;
  v_ramp numeric;
  v_tangga numeric;
  v_pintu numeric;
  v_toilet numeric;
begin
  select ft.kode, r.status_dilaporkan into v_kode, v_status
  from public.reports r join public.feature_types ft using (feature_type_id)
  where r.report_id = p_report_id;

  select exists (select 1 from public.photos where report_id = p_report_id and status_deteksi = 'selesai')
  into v_ada_foto;
  if not v_ada_foto then
    return 0;
  end if;

  select
    coalesce(max(d.nilai_keyakinan) filter (where d.label_kelas = 'ramp'), 0),
    coalesce(max(d.nilai_keyakinan) filter (where d.label_kelas = 'tangga'), 0),
    coalesce(max(d.nilai_keyakinan) filter (where d.label_kelas = 'pintu'), 0),
    coalesce(max(d.nilai_keyakinan) filter (where d.label_kelas = 'toilet_aksesibel'), 0)
  into v_ramp, v_tangga, v_pintu, v_toilet
  from public.ai_detections d join public.photos p using (photo_id)
  where p.report_id = p_report_id and p.status_deteksi = 'selesai';

  return case
    when v_kode = 'ramp' and v_status in ('tersedia', 'terbatas') then case when v_ramp >= 0.60 then 1 else 0 end
    when v_kode = 'ramp' then case when v_ramp >= 0.70 then -1 else 0 end
    when v_kode = 'toilet_aksesibel' and v_status in ('tersedia', 'terbatas') then
      case when v_toilet >= 0.60 then 1 when v_toilet < 0.50 then -1 else 0 end
    when v_kode = 'toilet_aksesibel' then case when v_toilet >= 0.70 then -1 else 0 end
    when v_kode = 'jalur_bebas_tangga' and v_status = 'tersedia' then case when v_tangga >= 0.70 then -1 else 0 end
    when v_kode = 'jalur_bebas_tangga' then case when v_tangga >= 0.60 then 1 else 0 end
    when v_kode in ('akses_masuk', 'lebar_pintu') then case when v_pintu >= 0.60 then 1 else 0 end
    else 0
  end;
end;
$$;

create function skor_laporan(p_report_id uuid) returns numeric
language sql stable security definer set search_path = ''
as $$
  select greatest(0, least(1,
    case when r.status_moderasi = 'disetujui' then 0.70 else 0.40 end
    + 0.10 * least(3, (select count(*) from public.verifications v where v.report_id = r.report_id and v.jenis_verifikasi = 'setuju'))
    - 0.15 * (select count(*) from public.verifications v where v.report_id = r.report_id and v.jenis_verifikasi = 'sanggah')
    + case when exists (select 1 from public.photos p where p.report_id = r.report_id) then 0.10 else 0 end
    + 0.10 * public.kecocokan_deteksi(r.report_id)
  ))
  from public.reports r
  where r.report_id = p_report_id;
$$;

create function sinkronkan_place_feature(p_place_id uuid, p_feature_type_id smallint) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_status_osm public.status_fasilitas;
  v_nilai_osm numeric;
  v_acuan record;
  v_sepakat integer;
  v_waktu timestamptz;
begin
  -- Saat tempat dihapus, laporan ikut terhapus lewat cascade dan tidak ada yang perlu disinkronkan.
  if not exists (select 1 from public.places where place_id = p_place_id) then
    return;
  end if;

  select status_osm, nilai_osm into v_status_osm, v_nilai_osm
  from public.place_features
  where place_id = p_place_id and feature_type_id = p_feature_type_id;

  select r.report_id, r.status_dilaporkan, r.nilai_numerik, r.status_moderasi, r.dibuat_pada,
         public.skor_laporan(r.report_id) as skor
  into v_acuan
  from public.reports r
  where r.place_id = p_place_id and r.feature_type_id = p_feature_type_id and r.status_moderasi <> 'ditolak'
  order by skor desc, r.dibuat_pada desc
  limit 1;

  if not found then
    insert into public.place_features (place_id, feature_type_id, status, nilai_numerik, sumber_data, nilai_confidence)
    values (
      p_place_id, p_feature_type_id,
      coalesce(v_status_osm, 'tidak_diketahui'),
      v_nilai_osm,
      case when v_status_osm is null then 'laporan_pengguna' else 'osm' end::public.sumber_data,
      case when coalesce(v_status_osm, 'tidak_diketahui') = 'tidak_diketahui' then 0 else 0.40 end
    )
    on conflict (place_id, feature_type_id) do update
    set status = excluded.status,
        nilai_numerik = excluded.nilai_numerik,
        sumber_data = excluded.sumber_data,
        nilai_confidence = excluded.nilai_confidence;
  else
    select count(*) into v_sepakat
    from public.reports r
    where r.place_id = p_place_id and r.feature_type_id = p_feature_type_id
      and r.status_moderasi <> 'ditolak'
      and r.report_id <> v_acuan.report_id
      and r.status_dilaporkan = v_acuan.status_dilaporkan;
    if v_status_osm = v_acuan.status_dilaporkan then
      v_sepakat := v_sepakat + 1;
    end if;

    select greatest(v_acuan.dibuat_pada, coalesce(max(v.dibuat_pada), v_acuan.dibuat_pada)) into v_waktu
    from public.verifications v
    where v.report_id = v_acuan.report_id and v.jenis_verifikasi = 'setuju';

    insert into public.place_features (place_id, feature_type_id, status, nilai_numerik, sumber_data, nilai_confidence, terakhir_diverifikasi)
    values (
      p_place_id, p_feature_type_id,
      v_acuan.status_dilaporkan,
      v_acuan.nilai_numerik,
      case when v_acuan.status_moderasi = 'disetujui' then 'moderator' else 'laporan_pengguna' end::public.sumber_data,
      round(least(1, v_acuan.skor + 0.05 * least(3, v_sepakat)), 2),
      v_waktu
    )
    on conflict (place_id, feature_type_id) do update
    set status = excluded.status,
        nilai_numerik = excluded.nilai_numerik,
        sumber_data = excluded.sumber_data,
        nilai_confidence = excluded.nilai_confidence,
        terakhir_diverifikasi = excluded.terakhir_diverifikasi;
  end if;

  -- Mengubah status memicu sinkronisasi lagi. Laporan yang sudah perlu_tinjau tidak diubah, jadi berhenti di putaran kedua.
  update public.reports r
  set status_moderasi = 'perlu_tinjau'
  where r.place_id = p_place_id and r.feature_type_id = p_feature_type_id
    and r.status_moderasi = 'aktif'
    and public.kecocokan_deteksi(r.report_id) = -1;
end;
$$;

create function sinkronkan_dari_laporan() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.sinkronkan_place_feature(old.place_id, old.feature_type_id);
    return old;
  end if;
  perform public.sinkronkan_place_feature(new.place_id, new.feature_type_id);
  return new;
end;
$$;

create function sinkronkan_dari_anak_laporan() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_report_id uuid;
  v_place_id uuid;
  v_feature_type_id smallint;
begin
  if tg_table_name = 'ai_detections' then
    select report_id into v_report_id from public.photos where photo_id = new.photo_id;
  elsif tg_op = 'DELETE' then
    v_report_id := old.report_id;
  else
    v_report_id := new.report_id;
  end if;

  select place_id, feature_type_id into v_place_id, v_feature_type_id
  from public.reports where report_id = v_report_id;
  if v_place_id is not null then
    perform public.sinkronkan_place_feature(v_place_id, v_feature_type_id);
  end if;
  return null;
end;
$$;

create trigger saat_laporan_berubah
after insert or delete or update of status_moderasi, status_dilaporkan, nilai_numerik on reports
for each row execute function sinkronkan_dari_laporan();

create trigger saat_verifikasi_berubah
after insert or delete on verifications
for each row execute function sinkronkan_dari_anak_laporan();

create trigger saat_foto_berubah
after insert or update of status_deteksi on photos
for each row execute function sinkronkan_dari_anak_laporan();

create trigger saat_deteksi_disimpan
after insert on ai_detections
for each row execute function sinkronkan_dari_anak_laporan();

-- Menyelaraskan laporan yang sudah ada sebelum migrasi ini.
select sinkronkan_place_feature(place_id, feature_type_id)
from (select distinct place_id, feature_type_id from reports) laporan;
