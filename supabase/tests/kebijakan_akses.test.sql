begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(28);

-- Data awal dibuat sebagai pemilik basis data, sebelum berganti peran.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@contoh.ac.id', '{"nama": "Pengguna A"}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'b@contoh.ac.id', '{"nama": "Pengguna B"}'),
  ('cccccccc-0000-4000-8000-000000000003', 'm@contoh.ac.id', '{"nama": "Moderator"}');
update users set peran = 'moderator' where user_id = 'cccccccc-0000-4000-8000-000000000003';

insert into accessibility_profiles (user_id, jenis_alat_bantu, tinggi_undakan_maks_cm, lebar_pintu_min_cm) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'kursi_roda_manual', 3, 80),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'kursi_roda_elektrik', 2, 90);

insert into places (place_id, nama, latitude, longitude)
values ('dddddddd-0000-4000-8000-000000000004', 'Perpustakaan UGM', -7.7713, 110.3775);

insert into place_features (place_id, feature_type_id, sumber_data)
select 'dddddddd-0000-4000-8000-000000000004', feature_type_id, 'osm' from feature_types;

insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, status_moderasi) values
  ('eeeeeeee-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 3, 'tersedia', 'aktif'),
  ('eeeeeeee-0000-4000-8000-00000000000b', 'dddddddd-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000002', 3, 'terbatas', 'aktif'),
  ('eeeeeeee-0000-4000-8000-00000000000c', 'dddddddd-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000002', 6, 'tersedia', 'ditolak');

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'Row level security aktif di semua tabel public'
);

-- Pengunjung tanpa login
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select isnt_empty('select 1 from places', 'Pengunjung dapat membaca places');
select is((select count(*)::int from v_place_features), 7, 'Pengunjung dapat membaca v_place_features');
select results_eq(
  'select report_id::text from reports order by report_id',
  array['eeeeeeee-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-00000000000b'],
  'Pengunjung hanya melihat laporan yang tidak ditolak'
);
select throws_ok(
  $$ insert into reports (place_id, user_id, feature_type_id, status_dilaporkan)
     values ('dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 3, 'tersedia') $$,
  '42501', null, 'Pengunjung gagal menambah laporan'
);
select is(
  (select nama from users where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'Pengguna A',
  'Pengunjung dapat membaca nama pelapor'
);
select throws_ok('select email from users', '42501', null, 'Pengunjung gagal membaca email pengguna');

-- Pengguna A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}', true);

select results_eq(
  'select user_id::text from accessibility_profiles',
  array['aaaaaaaa-0000-4000-8000-000000000001'],
  'Pengguna A hanya dapat membaca profil kebutuhannya sendiri'
);
update accessibility_profiles set lebar_pintu_min_cm = 150 where user_id = 'bbbbbbbb-0000-4000-8000-000000000002';
select throws_ok(
  $$ insert into accessibility_profiles (user_id, jenis_alat_bantu, tinggi_undakan_maks_cm, lebar_pintu_min_cm)
     values ('bbbbbbbb-0000-4000-8000-000000000002', 'kursi_roda_manual', 1, 70) $$,
  '42501', null, 'Pengguna A gagal membuat profil kebutuhan atas nama pengguna B'
);

select lives_ok(
  $$ insert into reports (place_id, user_id, feature_type_id, status_dilaporkan, nilai_numerik)
     values ('dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 2, 'tersedia', 90) $$,
  'Pengguna A dapat menambah laporan untuk dirinya sendiri'
);
select throws_ok(
  $$ insert into reports (place_id, user_id, feature_type_id, status_dilaporkan)
     values ('dddddddd-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000002', 2, 'tersedia') $$,
  '42501', null, 'Pengguna A gagal menambah laporan atas nama pengguna B'
);
select throws_ok(
  $$ insert into reports (place_id, user_id, feature_type_id, status_dilaporkan, status_moderasi)
     values ('dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 2, 'tersedia', 'disetujui') $$,
  '42501', null, 'Pengguna A gagal menambah laporan yang langsung berstatus disetujui'
);

select throws_ok(
  $$ insert into verifications (report_id, user_id, jenis_verifikasi)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'setuju') $$,
  '42501', null, 'Pengguna gagal memverifikasi laporan miliknya sendiri'
);
select lives_ok(
  $$ insert into verifications (report_id, user_id, jenis_verifikasi)
     values ('eeeeeeee-0000-4000-8000-00000000000b', 'aaaaaaaa-0000-4000-8000-000000000001', 'setuju') $$,
  'Pengguna dapat memverifikasi laporan milik orang lain'
);
select throws_ok(
  $$ insert into verifications (report_id, user_id, jenis_verifikasi)
     values ('eeeeeeee-0000-4000-8000-00000000000b', 'aaaaaaaa-0000-4000-8000-000000000001', 'sanggah') $$,
  '23505', null, 'Pengguna gagal memverifikasi laporan yang sama dua kali'
);

update reports set status_moderasi = 'disetujui' where report_id = 'eeeeeeee-0000-4000-8000-00000000000b';
select throws_ok(
  $$ update users set peran = 'moderator' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '42501', null, 'Pengguna gagal mengubah kolom peran miliknya sendiri'
);
select lives_ok(
  $$ update users set nama = 'Nayla' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'Pengguna dapat mengubah nama tampilannya sendiri'
);
select throws_ok('select email from users', '42501', null, 'Pengguna gagal membaca email pengguna lain');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('foto-laporan', 'bbbbbbbb-0000-4000-8000-000000000002/curian.jpg') $$,
  '42501', null, 'Pengguna gagal mengunggah foto ke folder milik pengguna lain'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('foto-laporan', 'aaaaaaaa-0000-4000-8000-000000000001/pintu.jpg') $$,
  'Pengguna dapat mengunggah foto ke foldernya sendiri'
);

-- Pengguna B, pemilik laporan yang ditolak
select set_config('request.jwt.claims', '{"sub": "bbbbbbbb-0000-4000-8000-000000000002", "role": "authenticated"}', true);

select ok(
  exists (select 1 from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000c'),
  'Pemilik dapat melihat laporannya sendiri yang ditolak'
);

select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select ok(
  not exists (select 1 from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000c'),
  'Pengguna lain tetap tidak melihat laporan yang ditolak'
);

-- Moderator
select set_config('request.jwt.claims', '{"sub": "cccccccc-0000-4000-8000-000000000003", "role": "authenticated"}', true);

select ok(
  exists (select 1 from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000c'),
  'Moderator dapat melihat laporan berstatus ditolak'
);
select lives_ok(
  $$ update reports set status_moderasi = 'perlu_tinjau' where report_id = 'eeeeeeee-0000-4000-8000-00000000000a' $$,
  'Moderator dapat mengubah status_moderasi'
);
select throws_ok(
  $$ update reports set catatan = 'diubah' where report_id = 'eeeeeeee-0000-4000-8000-00000000000a' $$,
  '42501', null, 'Moderator gagal mengubah kolom laporan selain status_moderasi'
);

-- Periksa hasil akhir sebagai pemilik basis data.
reset role;

select is(
  (select lebar_pintu_min_cm from accessibility_profiles where user_id = 'bbbbbbbb-0000-4000-8000-000000000002'),
  90.0,
  'Pengguna A gagal mengubah profil kebutuhan pengguna B'
);
select is(
  (select status_moderasi::text from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000b'),
  'aktif',
  'Pengguna biasa gagal mengubah status_moderasi'
);
select is(
  (select status_moderasi::text from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000a'),
  'perlu_tinjau',
  'Perubahan status_moderasi oleh moderator tersimpan'
);

select * from finish();
rollback;
