begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(17);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'u1@contoh.ac.id'),
  ('a0000000-0000-4000-8000-000000000002', 'u2@contoh.ac.id'),
  ('a0000000-0000-4000-8000-000000000003', 'u3@contoh.ac.id'),
  ('a0000000-0000-4000-8000-000000000004', 'u4@contoh.ac.id'),
  ('a0000000-0000-4000-8000-000000000005', 'u5@contoh.ac.id'),
  ('a0000000-0000-4000-8000-000000000006', 'u6@contoh.ac.id');

insert into places (place_id, nama, latitude, longitude) values
  ('b0000000-0000-4000-8000-000000000001', 'Tempat satu', -7.77, 110.37),
  ('b0000000-0000-4000-8000-000000000002', 'Tempat dua', -7.77, 110.37),
  ('b0000000-0000-4000-8000-000000000003', 'Tempat tiga', -7.77, 110.37),
  ('b0000000-0000-4000-8000-000000000004', 'Tempat empat', -7.77, 110.37);

create function pg_temp.confidence(p_place uuid, p_fitur smallint) returns numeric
language sql as $$
  select nilai_confidence from place_features where place_id = p_place and feature_type_id = p_fitur;
$$;

create function pg_temp.foto_terdeteksi(p_report uuid, p_label text, p_keyakinan numeric) returns void
language sql as $$
  insert into photos (photo_id, report_id, url_penyimpanan, nama_berkas, ukuran_byte)
  values (gen_random_uuid(), p_report, 'https://contoh.test/' || gen_random_uuid() || '.jpg', 'foto.jpg', 1000);
  insert into ai_detections (photo_id, label_kelas, nilai_keyakinan, bbox_x, bbox_y, bbox_w, bbox_h, versi_model)
  select photo_id, p_label, p_keyakinan, 0.1, 0.1, 0.5, 0.5, 'uji-v1' from photos where report_id = p_report;
  update photos set status_deteksi = 'selesai' where report_id = p_report;
$$;

create function pg_temp.verifikasi(p_report uuid, p_jenis text, p_jumlah int) returns void
language sql as $$
  insert into verifications (report_id, user_id, jenis_verifikasi)
  select p_report, ('a0000000-0000-4000-8000-00000000000' || (i + 1))::uuid, p_jenis::jenis_verifikasi
  from generate_series(1, p_jumlah) i;
$$;

-- C1: ramp, laporan tunggal tanpa foto dan verifikasi.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 3, 'tersedia');
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 3::smallint), 0.40, 'C1 laporan tunggal tanpa foto bernilai 0,40');
select is(
  (select status::text from place_features where place_id = 'b0000000-0000-4000-8000-000000000001' and feature_type_id = 3),
  'tersedia', 'Status fasilitas mengikuti laporan acuan'
);

-- C2: toilet aksesibel, foto didukung AI, 3 setuju.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 5, 'tersedia');
select pg_temp.foto_terdeteksi('c0000000-0000-4000-8000-000000000002', 'toilet_aksesibel', 0.90);
select pg_temp.verifikasi('c0000000-0000-4000-8000-000000000002', 'setuju', 3);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 5::smallint), 0.90, 'C2 foto didukung AI dan 3 setuju bernilai 0,90');

-- C3: jalur bebas tangga, foto menunjukkan tangga, 1 sanggah.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 4, 'tersedia');
select pg_temp.foto_terdeteksi('c0000000-0000-4000-8000-000000000003', 'tangga', 0.80);
select pg_temp.verifikasi('c0000000-0000-4000-8000-000000000003', 'sanggah', 1);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 4::smallint), 0.25, 'C3 AI bertentangan dan 1 sanggah bernilai 0,25');
select is(
  (select status_moderasi::text from reports where report_id = 'c0000000-0000-4000-8000-000000000003'),
  'perlu_tinjau', 'Laporan aktif yang bertentangan dengan AI menjadi perlu_tinjau'
);

-- C4: lift, tanpa foto, 2 sanggah.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 6, 'tersedia');
select pg_temp.verifikasi('c0000000-0000-4000-8000-000000000004', 'sanggah', 2);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 6::smallint), 0.10, 'C4 tanpa foto dan 2 sanggah bernilai 0,10');

-- C5: akses masuk, foto didukung AI, 2 laporan lain sepakat.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, nilai_numerik) values
  ('c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 1, 'tersedia', 0),
  ('c0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 1, 'tersedia', 0),
  ('c0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 1, 'tersedia', 0);
select pg_temp.foto_terdeteksi('c0000000-0000-4000-8000-000000000005', 'pintu', 0.80);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000002', 1::smallint), 0.70, 'C5 foto didukung AI dan 2 laporan sepakat bernilai 0,70');

-- C6: parkir, disetujui moderator, dengan foto.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, status_moderasi) values
  ('c0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 7, 'tersedia', 'disetujui');
insert into photos (report_id, url_penyimpanan, nama_berkas, ukuran_byte)
values ('c0000000-0000-4000-8000-000000000008', 'https://contoh.test/c6.jpg', 'c6.jpg', 1000);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 7::smallint), 0.80, 'C6 disetujui moderator dengan foto bernilai 0,80');
select is(
  (select sumber_data::text from place_features where place_id = 'b0000000-0000-4000-8000-000000000001' and feature_type_id = 7),
  'moderator', 'Sumber data menjadi moderator untuk laporan acuan yang disetujui'
);

-- C7: lebar pintu, tanpa foto, 5 setuju.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, nilai_numerik) values
  ('c0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 2, 'tersedia', 90);
select pg_temp.verifikasi('c0000000-0000-4000-8000-000000000009', 'setuju', 5);
select is(pg_temp.confidence('b0000000-0000-4000-8000-000000000001', 2::smallint), 0.70, 'C7 hanya tiga verifikasi setuju yang dihitung');

-- Laporan ditolak tidak lagi berpengaruh, dan data OpenStreetMap dipulihkan.
insert into place_features (place_id, feature_type_id, status, sumber_data, nilai_confidence) values
  ('b0000000-0000-4000-8000-000000000003', 3, 'tersedia', 'osm', 0.40);
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan) values
  ('c0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 3, 'tidak_tersedia');
select is(
  (select status::text from place_features where place_id = 'b0000000-0000-4000-8000-000000000003' and feature_type_id = 3),
  'tidak_tersedia', 'Laporan pengguna menggantikan data OpenStreetMap'
);
update reports set status_moderasi = 'ditolak' where report_id = 'c0000000-0000-4000-8000-00000000000a';
select results_eq(
  $$ select status::text, sumber_data::text, nilai_confidence from place_features
     where place_id = 'b0000000-0000-4000-8000-000000000003' and feature_type_id = 3 $$,
  $$ values ('tersedia', 'osm', 0.40::numeric) $$,
  'Setelah laporan ditolak, data OpenStreetMap kembali dengan confidence 0,40'
);
update reports set status_moderasi = 'ditolak' where report_id = 'c0000000-0000-4000-8000-000000000001';
select results_eq(
  $$ select status::text, nilai_confidence from place_features
     where place_id = 'b0000000-0000-4000-8000-000000000001' and feature_type_id = 3 $$,
  $$ values ('tidak_diketahui', 0::numeric) $$,
  'Tanpa laporan aktif dan tanpa data OpenStreetMap, status menjadi tidak_diketahui'
);

-- Laporan yang disetujui tidak diubah oleh deteksi AI.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, status_moderasi) values
  ('c0000000-0000-4000-8000-00000000000b', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 5, 'tersedia', 'disetujui');
select pg_temp.foto_terdeteksi('c0000000-0000-4000-8000-00000000000b', 'toilet_aksesibel', 0.10);
select is(
  (select status_moderasi::text from reports where report_id = 'c0000000-0000-4000-8000-00000000000b'),
  'disetujui', 'Deteksi AI tidak mengubah laporan yang sudah disetujui'
);

-- Verifikasi dapat mengganti laporan acuan.
insert into reports (report_id, place_id, user_id, feature_type_id, status_dilaporkan, dibuat_pada) values
  ('c0000000-0000-4000-8000-00000000000c', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 3, 'tersedia', now() - interval '1 day'),
  ('c0000000-0000-4000-8000-00000000000d', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 3, 'tidak_tersedia', now());
select is(
  (select status::text from place_features where place_id = 'b0000000-0000-4000-8000-000000000002' and feature_type_id = 3),
  'tidak_tersedia', 'Saat skor seri, laporan terbaru menjadi acuan'
);
insert into verifications (report_id, user_id, jenis_verifikasi)
values ('c0000000-0000-4000-8000-00000000000c', 'a0000000-0000-4000-8000-000000000003', 'setuju');
select is(
  (select status::text from place_features where place_id = 'b0000000-0000-4000-8000-000000000002' and feature_type_id = 3),
  'tersedia', 'Verifikasi setuju pada laporan lain mengganti laporan acuan'
);

-- Penurunan karena umur dengan nilai_confidence 0,80.
insert into place_features (place_id, feature_type_id, status, sumber_data, nilai_confidence, terakhir_diverifikasi) values
  ('b0000000-0000-4000-8000-000000000004', 1, 'tersedia', 'laporan_pengguna', 0.80, now() - interval '100 days'),
  ('b0000000-0000-4000-8000-000000000004', 2, 'tersedia', 'laporan_pengguna', 0.80, now() - interval '270 days'),
  ('b0000000-0000-4000-8000-000000000004', 3, 'tersedia', 'laporan_pengguna', 0.80, now() - interval '365 days'),
  ('b0000000-0000-4000-8000-000000000004', 4, 'tersedia', 'laporan_pengguna', 0.80, now() - interval '600 days');
select results_eq(
  $$ select confidence_efektif from v_place_features
     where place_id = 'b0000000-0000-4000-8000-000000000004' order by feature_type_id $$,
  $$ values (0.80::numeric), (0.60), (0.40), (0.40) $$,
  'Confidence efektif turun sesuai umur 100, 270, 365, dan 600 hari'
);

select * from finish();
rollback;
