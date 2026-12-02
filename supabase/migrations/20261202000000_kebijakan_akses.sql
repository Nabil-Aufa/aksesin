-- Kebijakan hak akses baris sesuai tabel "Hak akses baris" di dokumen 03.
-- "Server" di tabel itu berarti service role, yang melewati semua kebijakan di bawah.

-- users: email tidak ikut dibaca pengguna lain. Pengguna hanya boleh mengubah nama.
create policy pengguna_baca on users
for select to authenticated using (true);

create policy pengguna_ubah_diri_sendiri on users
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke select, insert, update, delete on users from anon, authenticated;
grant select (user_id, nama, peran, tanggal_daftar) on users to authenticated;
grant update (nama) on users to authenticated;

-- accessibility_profiles
create policy profil_milik_sendiri on accessibility_profiles
for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- places
create policy tempat_baca_publik on places
for select using (true);

create policy tempat_ubah_moderator on places
for update to authenticated
using (adalah_moderator()) with check (adalah_moderator());

-- feature_types
create policy jenis_fitur_baca_publik on feature_types
for select using (true);

-- place_features
create policy fitur_tempat_baca_publik on place_features
for select using (true);

create policy fitur_tempat_ubah_moderator on place_features
for update to authenticated
using (adalah_moderator()) with check (adalah_moderator());

-- reports
create policy laporan_baca on reports
for select using (status_moderasi <> 'ditolak' or adalah_moderator());

create policy laporan_tambah on reports
for insert to authenticated
with check (user_id = auth.uid() and status_moderasi = 'aktif');

create policy laporan_moderasi on reports
for update to authenticated
using (adalah_moderator()) with check (adalah_moderator());

revoke update on reports from anon, authenticated;
grant update (status_moderasi) on reports to authenticated;

-- photos: subkueri ke reports ikut tunduk pada kebijakan reports.
create policy foto_baca on photos
for select using (exists (select 1 from reports r where r.report_id = photos.report_id));

create policy foto_tambah_pemilik_laporan on photos
for insert to authenticated
with check (
  status_deteksi = 'menunggu'
  and exists (select 1 from reports r where r.report_id = photos.report_id and r.user_id = auth.uid())
);

-- ai_detections
create policy deteksi_baca on ai_detections
for select using (exists (select 1 from photos p where p.photo_id = ai_detections.photo_id));

-- verifications
create policy verifikasi_baca_publik on verifications
for select using (true);

create policy verifikasi_tambah_bukan_pemilik on verifications
for insert to authenticated
with check (
  user_id = auth.uid()
  and not exists (
    select 1 from reports r
    where r.report_id = verifications.report_id and r.user_id = auth.uid()
  )
);

create policy verifikasi_hapus_milik_sendiri on verifications
for delete to authenticated using (user_id = auth.uid());

-- flags
create policy tanda_baca on flags
for select to authenticated using (user_id = auth.uid() or adalah_moderator());

create policy tanda_tambah on flags
for insert to authenticated
with check (user_id = auth.uid() and status = 'terbuka');

create policy tanda_ubah_moderator on flags
for update to authenticated
using (adalah_moderator()) with check (adalah_moderator());

revoke update on flags from anon, authenticated;
grant update (status) on flags to authenticated;

-- compatibility_assessments
create policy penilaian_baca_sendiri on compatibility_assessments
for select to authenticated using (user_id = auth.uid());

create policy penilaian_hapus_sendiri on compatibility_assessments
for delete to authenticated using (user_id = auth.uid());

-- storage.objects untuk bucket foto-laporan. Bucket publik, jadi URL publik tetap bisa dibuka siapa saja.
create policy foto_unggah_folder_sendiri on storage.objects
for insert to authenticated
with check (
  bucket_id = 'foto-laporan'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy foto_baca_folder_sendiri on storage.objects
for select to authenticated
using (
  bucket_id = 'foto-laporan'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Foto yang sudah menjadi bukti laporan tidak boleh dihapus pemiliknya.
create policy foto_hapus_belum_dipakai on storage.objects
for delete to authenticated
using (
  bucket_id = 'foto-laporan'
  and (storage.foldername(name))[1] = auth.uid()::text
  and not exists (
    select 1 from public.photos p
    where p.url_penyimpanan like '%/foto-laporan/' || storage.objects.name
  )
);
