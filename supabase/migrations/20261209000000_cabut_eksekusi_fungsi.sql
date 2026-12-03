-- Fungsi security definer di bawah ini hanya dipanggil pemicu. Supabase memberi hak eksekusi ke anon dan
-- authenticated secara bawaan, sehingga tanpa pencabutan fungsi ini bisa dipanggil lewat RPC dan membaca
-- laporan yang ditolak atau memaksa sinkronisasi.
revoke execute on function
  kecocokan_deteksi(uuid),
  skor_laporan(uuid),
  sinkronkan_place_feature(uuid, smallint),
  sinkronkan_dari_laporan(),
  sinkronkan_dari_anak_laporan(),
  simpan_data_osm(),
  laporan_ditandai(),
  keputusan_moderator(),
  buat_pengguna_baru()
from public, anon, authenticated;
