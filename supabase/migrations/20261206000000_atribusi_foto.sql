-- Atribusi untuk foto berlisensi terbuka (Wikimedia Commons, Mapillary) di data demo #41.
-- Lisensi CC BY dan CC BY-SA mewajibkan pembuat dan lisensi ditampilkan bersama foto.
-- Kosong untuk foto yang diambil sendiri oleh pelapor.
alter table photos
  add column atribusi_pembuat text check (char_length(atribusi_pembuat) between 1 and 200),
  add column atribusi_lisensi text check (char_length(atribusi_lisensi) between 1 and 100),
  add column atribusi_url text check (atribusi_url ~ '^https://'),
  add constraint photos_atribusi_lengkap check (
    (atribusi_pembuat is null and atribusi_lisensi is null and atribusi_url is null)
    or (atribusi_pembuat is not null and atribusi_lisensi is not null)
  );
