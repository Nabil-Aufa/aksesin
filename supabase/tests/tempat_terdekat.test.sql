begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

insert into places (place_id, nama, latitude, longitude) values
  ('a0000000-0000-4000-8000-000000000001', 'Perpustakaan UGM', -7.7713, 110.3775),
  ('a0000000-0000-4000-8000-000000000002', 'Gedung Pusat UGM', -7.7700, 110.3780),
  ('a0000000-0000-4000-8000-000000000003', 'Perpustakaan UNY', -7.7760, 110.3870),
  ('a0000000-0000-4000-8000-000000000004', 'Malioboro', -7.7928, 110.3658);

select results_eq(
  $$ select nama from tempat_terdekat(-7.7713, 110.3775, 1500, 1000) where place_id::text like 'a0000000%' $$,
  array['Perpustakaan UGM', 'Gedung Pusat UGM', 'Perpustakaan UNY'],
  'Hanya tempat dalam radius yang dikembalikan, terdekat lebih dulu'
);
select is(
  (select round(jarak_meter) from tempat_terdekat(-7.7713, 110.3775, 1000) where place_id = 'a0000000-0000-4000-8000-000000000001'),
  0::double precision,
  'Jarak tempat di titik yang sama adalah 0 meter'
);
select is(
  (select count(*)::int from tempat_terdekat(-7.7713, 110.3775, 5000, 2)),
  2,
  'Jumlah hasil dibatasi parameter batas'
);

-- Tabel uji kecil membuat perencana memilih seq scan, jadi seq scan dimatikan untuk membuktikan indeks bisa dipakai.
set local enable_seqscan = off;
create function pg_temp.rencana(kueri text) returns text language plpgsql as $f$
declare
  hasil text := '';
  baris text;
begin
  for baris in execute 'explain ' || kueri loop
    hasil := hasil || baris || ' ';
  end loop;
  return hasil;
end;
$f$;

select ok(
  pg_temp.rencana($$
    select p.place_id from public.places p
    where extensions.st_dwithin(p.lokasi, extensions.st_setsrid(extensions.st_makepoint(110.3775, -7.7713), 4326)::extensions.geography, 1000)
  $$) like '%places_lokasi_idx%',
  'Penyaringan radius memakai indeks places_lokasi_idx'
);
select ok(
  pg_temp.rencana($$
    select p.place_id from public.places p
    order by p.lokasi operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(110.3775, -7.7713), 4326)::extensions.geography
    limit 5
  $$) like '%places_lokasi_idx%',
  'Pengurutan jarak memakai indeks places_lokasi_idx'
);

select * from finish();
rollback;
