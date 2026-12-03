-- Pencarian tempat terdekat (#18). st_dwithin dan operator <-> memakai indeks GiST places_lokasi_idx.
-- Fungsi berjalan dengan hak pemanggil, jadi tetap tunduk pada kebijakan baca places.
create function tempat_terdekat(lat double precision, lon double precision, radius_meter integer, batas integer default 20)
returns table (
  place_id uuid,
  sumber_eksternal_id text,
  nama text,
  kategori text,
  alamat text,
  latitude double precision,
  longitude double precision,
  jarak_meter double precision
)
language sql stable set search_path = ''
as $$
  select
    p.place_id, p.sumber_eksternal_id, p.nama, p.kategori, p.alamat, p.latitude, p.longitude,
    extensions.st_distance(p.lokasi, titik.g) as jarak_meter
  from public.places p,
    (select extensions.st_setsrid(extensions.st_makepoint(lon, lat), 4326)::extensions.geography as g) as titik
  where extensions.st_dwithin(p.lokasi, titik.g, radius_meter)
  order by p.lokasi operator(extensions.<->) titik.g
  limit batas;
$$;
