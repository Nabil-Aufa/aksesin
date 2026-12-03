begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

select ok(
  not has_function_privilege('anon', 'sinkronkan_place_feature(uuid, smallint)', 'execute'),
  'Pengunjung gagal memanggil sinkronkan_place_feature'
);
select ok(
  not has_function_privilege('authenticated', 'sinkronkan_place_feature(uuid, smallint)', 'execute'),
  'Pengguna gagal memanggil sinkronkan_place_feature'
);
select ok(
  not has_function_privilege('authenticated', 'skor_laporan(uuid)', 'execute'),
  'Pengguna gagal memanggil skor_laporan'
);
select ok(
  not has_function_privilege('authenticated', 'kecocokan_deteksi(uuid)', 'execute'),
  'Pengguna gagal memanggil kecocokan_deteksi'
);
select ok(
  has_function_privilege('authenticated', 'adalah_moderator()', 'execute'),
  'Pengguna tetap dapat memanggil adalah_moderator'
);

select * from finish();
rollback;
