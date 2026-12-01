begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

select has_extension('postgis', 'PostGIS terpasang');
select has_extension('pg_trgm', 'pg_trgm terpasang');

select has_table('public', t, format('Tabel %s ada', t))
from unnest(array[
  'users', 'accessibility_profiles', 'places', 'feature_types', 'place_features', 'reports',
  'photos', 'ai_detections', 'verifications', 'flags', 'compatibility_assessments'
]) as t;

select has_view('public', 'v_place_features', 'View v_place_features ada');

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'Row level security aktif di semua tabel public'
);

select results_eq(
  'select kode from feature_types order by feature_type_id',
  array['akses_masuk', 'lebar_pintu', 'ramp', 'jalur_bebas_tangga', 'toilet_aksesibel', 'lift', 'parkir_aksesibel'],
  'feature_types berisi tepat tujuh jenis fasilitas sesuai isi awal'
);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'nayla@contoh.ac.id', '{"nama": "Nayla"}'),
  ('22222222-2222-2222-2222-222222222222', 'tanpa.nama@contoh.ac.id', '{}');

select results_eq(
  $$ select nama, peran::text from users where user_id = '11111111-1111-1111-1111-111111111111' $$,
  $$ values ('Nayla', 'pengguna') $$,
  'Akun baru di Supabase Auth otomatis membuat baris users dengan peran pengguna'
);

select is(
  (select nama from users where user_id = '22222222-2222-2222-2222-222222222222'),
  'tanpa.nama',
  'Nama pengguna diambil dari email jika metadata nama kosong'
);

insert into places (place_id, nama, latitude, longitude)
values ('33333333-3333-3333-3333-333333333333', 'Perpustakaan UGM', -7.7713, 110.3775);

select ok(
  (select abs(st_y(lokasi::geometry) - -7.7713) < 1e-9 and abs(st_x(lokasi::geometry) - 110.3775) < 1e-9
   from places where place_id = '33333333-3333-3333-3333-333333333333'),
  'Kolom lokasi dihitung otomatis dari latitude dan longitude'
);

insert into place_features (place_id, feature_type_id, sumber_data, nilai_confidence, terakhir_diverifikasi)
select '33333333-3333-3333-3333-333333333333', feature_type_id, 'laporan_pengguna', 0.80, now() - umur * interval '1 day'
from (values ('akses_masuk', 100), ('lebar_pintu', 270), ('ramp', 365), ('lift', 600)) as u (kode, umur)
join feature_types using (kode);

select results_eq(
  $$ select ft.kode, v.confidence_efektif from v_place_features v
     join feature_types ft using (feature_type_id) order by ft.feature_type_id $$,
  $$ values ('akses_masuk', 0.80), ('lebar_pintu', 0.60), ('ramp', 0.40), ('lift', 0.40) $$,
  'confidence_efektif turun sesuai umur data: 100, 270, 365, dan 600 hari'
);

select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'foto-laporan' $$,
  $$ values (true, 5242880::bigint, array['image/jpeg', 'image/png', 'image/webp']) $$,
  'Bucket foto-laporan publik, maksimal 5 MB, hanya JPEG, PNG, dan WebP'
);

select throws_ok(
  $$ insert into reports (place_id, user_id, feature_type_id, status_dilaporkan)
     values ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 1, 'tidak_diketahui') $$,
  '23514',
  null,
  'Laporan tidak boleh berstatus tidak_diketahui'
);

select * from finish();
rollback;
