create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create type peran_pengguna as enum ('pengguna', 'moderator');
create type jenis_alat_bantu as enum ('kursi_roda_manual', 'kursi_roda_elektrik', 'kruk_alat_bantu_jalan', 'tanpa_alat_bantu');
create type status_fasilitas as enum ('tersedia', 'terbatas', 'tidak_tersedia', 'tidak_diketahui');
create type sumber_data as enum ('osm', 'laporan_pengguna', 'moderator');
create type status_moderasi as enum ('aktif', 'perlu_tinjau', 'disetujui', 'ditolak');
create type status_deteksi as enum ('menunggu', 'selesai', 'gagal');
create type jenis_verifikasi as enum ('setuju', 'sanggah');
create type status_tanda as enum ('terbuka', 'ditindaklanjuti', 'diabaikan');

create table users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  nama text not null,
  peran peran_pengguna not null default 'pengguna',
  tanggal_daftar timestamptz not null default now()
);

create table accessibility_profiles (
  profil_id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users (user_id) on delete cascade,
  jenis_alat_bantu jenis_alat_bantu not null,
  tinggi_undakan_maks_cm numeric(5,1) not null check (tinggi_undakan_maks_cm >= 0),
  lebar_pintu_min_cm numeric(5,1) not null check (lebar_pintu_min_cm > 0),
  butuh_ramp boolean not null default false,
  butuh_jalur_bebas_tangga boolean not null default false,
  butuh_toilet_aksesibel boolean not null default false,
  butuh_lift boolean not null default false,
  butuh_parkir_aksesibel boolean not null default false,
  terakhir_diperbarui timestamptz not null default now()
);

create table places (
  place_id uuid primary key default gen_random_uuid(),
  sumber_eksternal_id text unique,
  nama text not null,
  kategori text,
  alamat text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  lokasi extensions.geography(point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  dibuat_pada timestamptz not null default now()
);

create index places_lokasi_idx on places using gist (lokasi);
create index places_nama_trgm_idx on places using gin (nama extensions.gin_trgm_ops);

create table feature_types (
  feature_type_id smallint primary key generated always as identity,
  kode text not null unique,
  nama text not null,
  kategori text not null,
  satuan text
);

insert into feature_types (kode, nama, kategori, satuan) values
  ('akses_masuk', 'Akses masuk tanpa undakan', 'akses', 'cm'),
  ('lebar_pintu', 'Lebar pintu', 'akses', 'cm'),
  ('ramp', 'Ramp atau jalur landai', 'akses', null),
  ('jalur_bebas_tangga', 'Jalur bebas tangga', 'akses', null),
  ('toilet_aksesibel', 'Toilet aksesibel', 'fasilitas', null),
  ('lift', 'Lift', 'fasilitas', null),
  ('parkir_aksesibel', 'Area parkir aksesibel', 'fasilitas', null);

create table place_features (
  place_feature_id uuid primary key default gen_random_uuid(),
  place_id uuid not null references places (place_id) on delete cascade,
  feature_type_id smallint not null references feature_types (feature_type_id),
  status status_fasilitas not null default 'tidak_diketahui',
  nilai_numerik numeric(6,1),
  sumber_data sumber_data not null,
  nilai_confidence numeric(3,2) not null default 0 check (nilai_confidence between 0 and 1),
  terakhir_diverifikasi timestamptz not null default now(),
  unique (place_id, feature_type_id)
);

create table reports (
  report_id uuid primary key default gen_random_uuid(),
  place_id uuid not null references places (place_id) on delete cascade,
  user_id uuid not null references users (user_id) on delete cascade,
  feature_type_id smallint not null references feature_types (feature_type_id),
  status_dilaporkan status_fasilitas not null check (status_dilaporkan <> 'tidak_diketahui'),
  nilai_numerik numeric(6,1),
  catatan text check (char_length(catatan) <= 500),
  status_moderasi status_moderasi not null default 'aktif',
  dibuat_pada timestamptz not null default now()
);

create index reports_tempat_fitur_idx on reports (place_id, feature_type_id);
create index reports_pengguna_idx on reports (user_id, dibuat_pada desc);

create table photos (
  photo_id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (report_id) on delete cascade,
  url_penyimpanan text not null unique,
  nama_berkas text not null,
  ukuran_byte integer not null check (ukuran_byte between 1 and 5242880),
  status_deteksi status_deteksi not null default 'menunggu',
  diunggah_pada timestamptz not null default now()
);

create index photos_laporan_idx on photos (report_id);

create table ai_detections (
  detection_id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references photos (photo_id) on delete cascade,
  label_kelas text not null check (label_kelas in ('ramp', 'tangga', 'pintu', 'toilet_aksesibel')),
  nilai_keyakinan numeric(4,3) not null check (nilai_keyakinan between 0 and 1),
  bbox_x real not null check (bbox_x between 0 and 1),
  bbox_y real not null check (bbox_y between 0 and 1),
  bbox_w real not null check (bbox_w > 0 and bbox_w <= 1),
  bbox_h real not null check (bbox_h > 0 and bbox_h <= 1),
  versi_model text not null,
  diproses_pada timestamptz not null default now()
);

create index ai_detections_foto_idx on ai_detections (photo_id);

create table verifications (
  verification_id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (report_id) on delete cascade,
  user_id uuid not null references users (user_id) on delete cascade,
  jenis_verifikasi jenis_verifikasi not null,
  dibuat_pada timestamptz not null default now(),
  unique (report_id, user_id)
);

create table flags (
  flag_id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports (report_id) on delete cascade,
  user_id uuid not null references users (user_id) on delete cascade,
  alasan text not null check (char_length(alasan) between 5 and 500),
  status status_tanda not null default 'terbuka',
  dibuat_pada timestamptz not null default now(),
  unique (report_id, user_id)
);

create table compatibility_assessments (
  assessment_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (user_id) on delete cascade,
  place_id uuid not null references places (place_id) on delete cascade,
  skor smallint check (skor between 0 and 100),
  kategori text not null,
  rincian_penilaian jsonb not null,
  dihitung_pada timestamptz not null default now(),
  unique (user_id, place_id)
);

create view v_place_features with (security_invoker = true) as
select
  pf.*,
  round((pf.nilai_confidence * case
    when now() - pf.terakhir_diverifikasi <= interval '180 days' then 1
    else greatest(0.5, 1 - (extract(epoch from now() - pf.terakhir_diverifikasi) / 86400 - 180) / 365)
  end)::numeric, 2) as confidence_efektif
from place_features pf;

create function buat_pengguna_baru() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.users (user_id, email, nama)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nama', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger saat_pengguna_mendaftar
after insert on auth.users
for each row execute function buat_pengguna_baru();

create function adalah_moderator() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.users where user_id = auth.uid() and peran = 'moderator');
$$;

alter table users enable row level security;
alter table accessibility_profiles enable row level security;
alter table places enable row level security;
alter table feature_types enable row level security;
alter table place_features enable row level security;
alter table reports enable row level security;
alter table photos enable row level security;
alter table ai_detections enable row level security;
alter table verifications enable row level security;
alter table flags enable row level security;
alter table compatibility_assessments enable row level security;
