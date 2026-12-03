begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

insert into auth.users (id, email, raw_user_meta_data)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'a@contoh.ac.id', '{"nama": "Pengguna A"}');
insert into places (place_id, nama, latitude, longitude)
values ('dddddddd-0000-4000-8000-000000000004', 'Perpustakaan UGM', -7.7713, 110.3775);
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan)
values ('eeeeeeee-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000001', 3, 'tersedia');

select lives_ok(
  $$ insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'https://contoh.invalid/sendiri.jpg', 'sendiri.jpg', 100) $$,
  'Foto sendiri boleh tanpa atribusi'
);
select lives_ok(
  $$ insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte, atribusi_pembuat, atribusi_lisensi, atribusi_url)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'https://contoh.invalid/commons.jpg', 'commons.jpg', 100,
             'Budi Santoso', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Ramp.jpg') $$,
  'Foto berlisensi terbuka tersimpan dengan pembuat, lisensi, dan URL sumber'
);
select throws_ok(
  $$ insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte, atribusi_pembuat)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'https://contoh.invalid/tanpa-lisensi.jpg', 'x.jpg', 100, 'Budi') $$,
  '23514', null, 'Atribusi tanpa lisensi ditolak'
);
select throws_ok(
  $$ insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte, atribusi_url)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'https://contoh.invalid/hanya-url.jpg', 'x.jpg', 100, 'https://commons.wikimedia.org/') $$,
  '23514', null, 'URL sumber tanpa pembuat dan lisensi ditolak'
);
select throws_ok(
  $$ insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte, atribusi_pembuat, atribusi_lisensi, atribusi_url)
     values ('eeeeeeee-0000-4000-8000-00000000000a', 'https://contoh.invalid/http.jpg', 'x.jpg', 100, 'Budi', 'CC BY 4.0', 'javascript:alert(1)') $$,
  '23514', null, 'URL sumber selain https ditolak'
);

select * from finish();
rollback;
