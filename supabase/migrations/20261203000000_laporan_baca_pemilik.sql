-- Pemilik selalu bisa membaca laporannya sendiri, termasuk yang ditolak moderator,
-- supaya riwayat kontribusi (#22) bisa menampilkan status "Ditolak".
create policy laporan_baca_pemilik on reports
for select to authenticated using (user_id = auth.uid());
