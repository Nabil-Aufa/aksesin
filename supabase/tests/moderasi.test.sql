begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@contoh.ac.id', '{"nama": "Pengguna A"}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'b@contoh.ac.id', '{"nama": "Pengguna B"}'),
  ('cccccccc-0000-4000-8000-000000000003', 'm@contoh.ac.id', '{"nama": "Moderator"}');
update users set peran = 'moderator' where user_id = 'cccccccc-0000-4000-8000-000000000003';

insert into places (place_id, nama, latitude, longitude)
values ('dddddddd-0000-4000-8000-000000000004', 'Perpustakaan UGM', -7.7713, 110.3775);

insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('eeeeeeee-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 3, 'tersedia'),
  ('eeeeeeee-0000-4000-8000-00000000000b', 'dddddddd-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000002', 3, 'terbatas');

-- Pengguna A menandai laporan milik B.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into flags (flag_id, report_id, user_id, alasan)
     values ('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-00000000000b', 'aaaaaaaa-0000-4000-8000-000000000001', 'Ramp sudah dibongkar') $$,
  'Pengguna dapat menandai laporan milik orang lain'
);
select throws_ok(
  $$ insert into flags (report_id, user_id, alasan)
     values ('eeeeeeee-0000-4000-8000-00000000000b', 'aaaaaaaa-0000-4000-8000-000000000001', 'Tanda kedua') $$,
  '23505', null, 'Pengguna gagal menandai laporan yang sama dua kali'
);
select throws_ok(
  $$ insert into flags (report_id, user_id, alasan)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Laporan sendiri') $$,
  '42501', null, 'Pengguna gagal menandai laporannya sendiri'
);
update flags set status = 'diabaikan' where flag_id = 'ffffffff-0000-4000-8000-00000000000a';
update places set nama = 'Diubah pengguna biasa' where place_id = 'dddddddd-0000-4000-8000-000000000004';

-- Pengguna B tidak melihat tanda milik A.
select set_config('request.jwt.claims', '{"sub": "bbbbbbbb-0000-4000-8000-000000000002", "role": "authenticated"}', true);
select is_empty('select 1 from flags', 'Pengguna gagal membaca tanda milik orang lain');

reset role;
select is(
  (select status_moderasi::text from reports where report_id = 'eeeeeeee-0000-4000-8000-00000000000b'),
  'perlu_tinjau',
  'Laporan yang ditandai otomatis menjadi perlu_tinjau'
);
select is(
  (select status::text from flags where flag_id = 'ffffffff-0000-4000-8000-00000000000a'),
  'terbuka',
  'Pengguna biasa gagal mengubah status tanda'
);
select is(
  (select nama from places where place_id = 'dddddddd-0000-4000-8000-000000000004'),
  'Perpustakaan UGM',
  'Pengguna biasa gagal mengubah data tempat'
);

-- Moderator
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "cccccccc-0000-4000-8000-000000000003", "role": "authenticated"}', true);

select is((select count(*)::int from flags), 1, 'Moderator dapat membaca semua tanda');
select lives_ok(
  $$ update reports set status_moderasi = 'ditolak' where report_id = 'eeeeeeee-0000-4000-8000-00000000000b' $$,
  'Moderator dapat menolak laporan'
);
select lives_ok(
  $$ update places set nama = 'Perpustakaan Pusat UGM' where place_id = 'dddddddd-0000-4000-8000-000000000004' $$,
  'Moderator dapat mengubah data tempat'
);

reset role;
select is(
  (select status::text from flags where flag_id = 'ffffffff-0000-4000-8000-00000000000a'),
  'ditindaklanjuti',
  'Keputusan moderator menindaklanjuti tanda yang terbuka'
);
select is(
  (select nama from places where place_id = 'dddddddd-0000-4000-8000-000000000004'),
  'Perpustakaan Pusat UGM',
  'Perubahan data tempat oleh moderator tersimpan'
);

select * from finish();
rollback;
