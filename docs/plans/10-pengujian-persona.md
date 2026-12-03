# Pengujian Berbasis Persona

Dokumen ini mencatat hasil pengujian #34. Pengujian langsung bersama pengguna kursi roda diganti dengan pengujian berbasis persona dan evaluasi heuristik, sesuai [Catatan keputusan](README.md#catatan-keputusan) 3 Desember 2026.

Tanggal pengujian: 4 Desember 2026, di aplikasi produksi https://20.255.77.125.sslip.io.

## Persona

Ketiga persona disusun dari kebutuhan yang berbeda pada profil kebutuhan, supaya setiap aturan di [Algoritma Penilaian](05-algoritma-penilaian.md#skor-kesesuaian) ikut teruji.

| Persona | Gambaran | Undakan maks | Pintu min | Wajib tersedia |
|---|---|---|---|---|
| P1 Pak Darto, 58 tahun | Kursi roda manual, didorong sendiri. Sering ke perpustakaan kampus untuk membaca | 2 cm | 80 cm | Ramp, toilet aksesibel |
| P2 Sinta, 23 tahun | Kursi roda elektrik yang lebar dan berat, tidak bisa diangkat melewati undakan sekecil apa pun | 0 cm | 90 cm | Jalur bebas tangga, lift, parkir aksesibel |
| P3 Raka, 30 tahun | Kursi roda manual, selalu ditemani pendamping yang dapat membantu melewati undakan rendah | 5 cm | 75 cm | Toilet aksesibel |

## Cara pengujian

- P1 dijalankan langsung di aplikasi produksi: masuk, mengisi profil kebutuhan, mencari dan membuka tempat, mengirim satu laporan ramp dengan foto, dan mencoba alur profil serta laporan hanya dengan keyboard.
- P2 dan P3 dijalankan di aplikasi produksi dengan akun yang sama: profil kebutuhan diganti hanya memakai keyboard, lalu kategori setiap tempat dibaca dari `GET /api/tempat/{id}/kesesuaian` yang dipakai halaman detail. Hasilnya sama dengan perhitungan fungsi `hitungKesesuaian` terhadap data `v_place_features` produksi untuk semua tempat. Formulir laporan juga diisi dengan keyboard sampai tombol Kirim, tanpa dikirim.
- Tempat yang dinilai adalah 11 tempat yang memiliki minimal satu fasilitas berstatus selain `tidak_diketahui`.
- Penilaian manual dibuat dari foto dan catatan laporan di halaman bukti. Lima tempat hanya memiliki data dari OpenStreetMap tanpa foto, sehingga penilaian manualnya "tidak dapat dinilai" dan tidak dihitung dalam tingkat kecocokan.
- Kategori aplikasi dianggap cocok dengan penilaian manual jika keduanya sama, atau jika aplikasi menampilkan "Belum cukup data" dan penilaian manual juga tidak dapat menentukan.
- Evaluasi heuristik memakai [Daftar cek aksesibilitas](07-panduan-antarmuka.md#daftar-cek-aksesibilitas). Butir yang dapat diperiksa dari HTML halaman publik diperiksa untuk semua halaman, sedangkan butir keyboard diperiksa saat menjalankan P1.

## Hasil penilaian

### P1 Pak Darto

| Tempat | Aplikasi | Penilaian manual | Cocok |
|---|---|---|---|
| Perpustakaan FK UGM | Belum cukup data | Tidak dapat ditentukan, hanya ada data OpenStreetMap tanpa undakan | Ya |
| Perpustakaan Universitas Gadjah Mada | Kurang sesuai, 35 | Sebagian, pegangan ramp terlihat di foto walaupun rampnya tidak tampak | Ya |
| Balairung UGM | Tidak sesuai | Tidak sesuai menurut foto | Ya |
| Grha Sabha Pramana UGM | Tidak sesuai | Tidak sesuai menurut foto, tetapi tangga di foto adalah tangga halaman, bukan tangga pintu masuk | Ya |
| Perpustakaan Fakultas Teknik UGM | Belum cukup data | Tidak sesuai, menurut pengetahuan penguji ada anak tangga di pintu masuk walaupun tidak jelas di foto | Tidak |

Kecocokan: 4 dari 5. Untuk Perpustakaan UGM, penguji P1 menilai "Sebagian" karena melihat pegangan ramp, sedangkan penilaian P3 dari foto yang sama adalah "Tidak sesuai". Perbedaan ini menunjukkan bahwa satu foto pintu masuk belum cukup untuk menilai akses dengan pasti.

Alur laporan: penguji mengirim laporan ramp dengan foto di Perpustakaan FK UGM. Hasil deteksi AI tampil sekitar 2 detik setelah laporan terkirim, dengan tangga dan pintu terdeteksi di atas 95%.

### P2 Sinta

| Tempat | Aplikasi | Penilaian manual | Cocok |
|---|---|---|---|
| Perpustakaan Universitas Gadjah Mada | Belum cukup data | Tidak sesuai, pintu masuk di atas empat anak tangga | Tidak |
| Perpustakaan Fakultas Teknik UGM | Belum cukup data | Tidak dapat ditentukan, jalan masuk rata tetapi lebar pintu dan lift belum diketahui | Ya |
| Balairung UGM | Tidak sesuai | Tidak sesuai, deretan anak tangga panjang | Ya |
| Grha Sabha Pramana UGM | Tidak sesuai | Tidak sesuai, tangga lebar | Ya |
| Masjid Kampus UGM | Tidak sesuai | Tidak sesuai, pelataran dicapai lewat anak tangga | Ya |

Kecocokan: 4 dari 5.

### P3 Raka

| Tempat | Aplikasi | Penilaian manual | Cocok |
|---|---|---|---|
| Perpustakaan Universitas Gadjah Mada | Kurang sesuai, 44 | Tidak sesuai, empat anak tangga jauh di atas 5 cm | Tidak |
| Perpustakaan Fakultas Teknik UGM | Belum cukup data | Tidak dapat ditentukan, toilet aksesibel belum diketahui | Ya |
| Balairung UGM | Tidak sesuai | Tidak sesuai | Ya |
| Grha Sabha Pramana UGM | Tidak sesuai | Tidak sesuai | Ya |
| Masjid Kampus UGM | Belum cukup data | Tidak sesuai, anak tangga di jalur masuk | Tidak |

Kecocokan: 3 dari 5.

### Tempat yang tidak dihitung

- Gadjah Mada Medical Center, Fakultas Geografi UGM, Gedung Kuliah S1 FMIPA UGM, Auditorium MIPA, dan Gedung B Diploma dan Pascasarjana Fakultas Geografi hanya memiliki status `akses_masuk` dari tag `wheelchair` OpenStreetMap. Aplikasi menampilkan "Belum cukup data" untuk empat tempat pertama dan "Tidak sesuai" untuk Gedung B yang bertanda `wheelchair=no`. Hasil ini wajar, tetapi tidak dapat dibandingkan dengan foto.
- Perpustakaan FK UGM tidak dihitung karena foto laporan rampnya adalah foto stok dengan tanda air, bukan foto tempat tersebut. Lihat temuan T1.

## Temuan

| ID | Temuan | Dampak | Keparahan |
|---|---|---|---|
| T1 | Laporan ramp Perpustakaan FK UGM memakai foto stok bertanda air iStock yang bukan foto tempat itu, tetapi tetap aktif dan menaikkan status ramp menjadi tersedia. Laporan dan fotonya sudah dihapus pada 4 Desember 2026 | Data salah tampil sebagai fakta, dan foto berhak cipta tampil di aplikasi | Berat |
| T2 | Laporan `akses_masuk` Perpustakaan UGM berstatus `terbatas` tanpa tinggi undakan, padahal catatannya menyebut empat anak tangga tanpa ramp. Status `terbatas` dinilai `sebagian` dan tidak pernah memicu gerbang, sehingga P1 dan P3 mendapat "Kurang sesuai" dan P2 "Belum cukup data", bukan "Tidak sesuai" | Tempat yang tidak dapat dimasuki tampak masih mungkin dimasuki | Sedang |
| T3 | Masjid Kampus UGM memiliki `jalur_bebas_tangga` tidak tersedia, tetapi `akses_masuk` belum diketahui. Pengguna yang tidak mencentang jalur bebas tangga, seperti P3, mendapat "Belum cukup data" walaupun tangga di jalur masuk sudah dilaporkan | Informasi tangga yang sudah ada tidak dipakai untuk semua pengguna | Ringan |
| T4 | `lebar_pintu` belum diketahui di semua tempat, sehingga kelengkapan setiap tempat paling tinggi sekitar 0,6 dan kategori "Sesuai" tidak mungkin muncul | Pengguna tidak pernah mendapat rekomendasi positif | Sedang |
| T5 | Skor dibagi bobot seluruh kebutuhan, termasuk yang belum diketahui. Perpustakaan UGM bernilai 35 untuk P1 dan 44 untuk P3 walaupun kondisi yang diketahui sama | Angka skor bercampur dengan kelengkapan data dan sulit ditafsirkan | Ringan |
| T6 | Judul tab halaman detail tempat, bukti fasilitas, dan tambah laporan hanya "Aksesin", tidak menyebut nama tempat atau fasilitas (butir S1) | Pengguna pembaca layar dan pengguna dengan banyak tab sulit membedakan halaman. Sudah diperbaiki di #88 | Sedang |
| T7 | Menu Lapor di navigasi mengarah ke `/lapor` yang belum ada sehingga menampilkan 404. Sudah diperbaiki di #89 dengan halaman berisi pencarian tempat dan langkah melapor | Pengguna yang ingin melapor dari menu langsung menemui jalan buntu | Berat |

| T8 | Foto laporan data demo Grha Sabha Pramana UGM memperlihatkan tangga di halaman, bukan tangga di pintu masuk | Bukti foto tidak benar-benar mendukung status yang dilaporkan | Ringan |
| T9 | Hampir semua tempat hanya memiliki data akses masuk, dari OpenStreetMap atau satu laporan data demo. Penguji menyebut kurangnya data sebagai kendala utama | Sebagian besar tempat bernilai "Belum cukup data" untuk semua persona | Sedang |

## Evaluasi heuristik

| Butir | Hasil | Keterangan |
|---|---|---|
| S1 Judul tab | Gagal sebagian | Lolos di beranda, cari, masuk, daftar, profil kebutuhan, akun, dan moderasi. Gagal di detail tempat, bukti, dan tambah laporan, lihat T6, lalu lolos setelah diperbaiki |
| S2 Satu judul utama | Lolos | Setiap halaman publik yang diperiksa memiliki satu `h1` |
| S3 Tautan lewati ke konten | Lolos | Ada di semua halaman |
| F1 Label terlihat | Lolos | Jumlah label sama dengan jumlah kolom isian di halaman masuk dan daftar |
| F4 Isian otomatis | Lolos | `email`, `current-password`, `new-password`, dan `nickname` terpasang |
| V3 Pengganti teks foto | Lolos | Tidak ada `img` tanpa `alt` di halaman publik |

| K1 Semua tugas dengan keyboard | Lolos | Profil kebutuhan diisi dan disimpan tiga kali hanya dengan Tab, panah, Spasi, dan Enter. Formulir laporan dapat diisi sampai tombol Kirim |
| K2 Fokus terlihat | Lolos | Setiap elemen yang difokus memiliki garis tepi 3 px |
| K3 Urutan fokus | Lolos | Navigasi, pilihan alat bantu, batas ukuran, fasilitas wajib, lalu Batal dan Simpan. Di formulir laporan: fasilitas, kondisi, ukuran, foto, catatan, lalu Batal dan Kirim |
| K5 Fokus setelah aksi | Lolos | Setelah profil disimpan, fokus pindah ke pesan "Profil tersimpan" |
| I2 Pesan hasil aksi | Lolos | Pesan "Profil tersimpan. Skor di semua tempat sudah diperbarui." muncul setelah menyimpan |

Audit lengkap dengan axe DevTools, Lighthouse, dan pembaca layar dikerjakan terpisah di #33.

## Usulan perubahan bobot dan ambang

1. **Tidak mengubah bobot.** Pada data yang ada, semua ketidakcocokan berasal dari status laporan dan data yang kosong, bukan dari bobot. Bobot di [Algoritma Penilaian](05-algoritma-penilaian.md#kebutuhan-yang-dinilai) dipertahankan.
2. **Formulir laporan `akses_masuk`** mewajibkan tinggi undakan jika status yang dipilih bukan "Tersedia", supaya aturan 4 dapat membandingkannya dengan batas undakan pengguna. Ini memperbaiki T2.
3. **`jalur_bebas_tangga` tidak tersedia ikut dipakai sebagai bukti `akses_masuk`** jika `akses_masuk` belum diketahui, dengan hasil `tidak_terpenuhi` untuk pengguna dengan batas undakan di bawah tinggi satu anak tangga. Ini memperbaiki T3 dan perlu dibahas dulu karena mengubah aturan.
4. **Skor dihitung dari kebutuhan yang diketahui saja**, sedangkan kelengkapan tetap ditampilkan terpisah. Ini memperbaiki T5 dan perlu memperbarui kasus uji K1 sampai K9.
5. **Moderasi foto stok:** laporan yang fotonya ditandai pengguna lain sebagai "bukan foto tempat ini" langsung disembunyikan dari perhitungan sampai diperiksa moderator.

## Keterbatasan

- Penguji bukan pengguna kursi roda. Persona disusun dari kebutuhan umum dan dapat melewatkan kendala yang hanya dirasakan pengguna sebenarnya.
- Ketiga persona dijalankan dari satu akun, bukan oleh tiga penguji berbeda seperti rencana awal, karena waktu yang tersisa. Penilaian manual P2 dan P3 dibuat dari foto dan catatan laporan yang sama dengan P1.
- Data produksi masih sedikit: 11 tempat dengan data, 6 laporan, dan 5 tempat yang dapat dinilai dari foto. Tingkat kecocokan belum dapat dipakai untuk menyimpulkan ketepatan algoritma secara umum.
