-- Halaman bukti (#21) bersifat publik dan menampilkan nama pelapor, sesuai pernyataan
-- di halaman daftar. Pengunjung hanya boleh membaca nama, bukan email, peran, atau tanggal daftar.
create policy pengguna_baca_nama_publik on users
for select to anon using (true);

grant select (user_id, nama) on users to anon;
