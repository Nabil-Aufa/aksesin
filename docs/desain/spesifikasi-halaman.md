# Spesifikasi Halaman

Dokumen ini adalah salinan teks dari rancangan hi-fi di [`aksesin-ui.pen`](aksesin-ui.pen). Isinya ditulis untuk anggota tim dan asisten AI yang tidak bisa membuka file pen.dev. Semua ukuran dan teks diambil langsung dari file tersebut, bukan diperkirakan dari gambar.

Rancangan pen.dev dan dokumen ini **dibekukan per 1 Desember 2026**. Keduanya tidak diperbarui lagi, dan penyesuaian berikutnya langsung dilakukan di kode.

## Cara memakai dokumen ini

Jika ada perbedaan, urutan yang berlaku:

1. [`07-panduan-antarmuka.md`](../plans/07-panduan-antarmuka.md) untuk token, aksesibilitas, dan aturan komponen.
2. Komponen yang sudah ada di `web/src/components/ui/`. Jika tampilannya berbeda sedikit dari rancangan, ikuti komponennya.
3. Halaman yang sudah selesai dibangun. Pola yang sudah ada di kode, misalnya kartu hasil atau ringkasan galat, dipakai ulang dan tidak dibuat versi baru.
4. Dokumen ini.
5. Gambar di [`ekspor/`](ekspor/), untuk melihat kesan visual secara keseluruhan.

Langkah membangun satu halaman:

1. Cari route-nya di [Daftar halaman](#daftar-halaman).
2. Buka gambar ekspor desktop dan HP-nya.
3. Baca bagian halaman tersebut di dokumen ini, lalu terjemahkan setiap nilai lewat [Menerjemahkan nilai rancangan ke token](#menerjemahkan-nilai-rancangan-ke-token).

Teks contoh seperti "Perpustakaan UGM", "92", atau "Nayla Thalita" adalah data contoh. Di kode, nilai itu diambil dari data. Teks antarmuka seperti judul, label, tombol, dan pesan galat ditulis persis seperti di dokumen ini.

## Menerjemahkan nilai rancangan ke token

Rancangan pen.dev memakai lebih banyak ukuran daripada token di `web/src/app/globals.css`. Kode hanya boleh memakai token, jadi setiap nilai diterjemahkan dengan tabel berikut.

### Ukuran teks

| Di rancangan | Token | Catatan |
|---|---|---|
| 56, ketebalan 800 | `text-tampilan` | Hanya judul hero beranda mulai `lg`. Di bawah `lg` pakai `text-judul-1` |
| 48, ketebalan 800 | `text-skor` | Angka skor di kartu skor kesesuaian |
| 36 dan 40, ketebalan 800 | `text-judul-besar` | Judul halaman mulai `lg`. Di bawah `lg` pakai `text-judul-1` |
| 26, 28, 32 | `text-judul-1` | |
| 22, 24 | `text-judul-2` | |
| 17, 18, 19, 20 dengan font judul | `text-judul-3` | |
| 18, 19 dengan font isi | `text-judul-3 font-isi font-normal` | Paragraf pengantar di hero dan panel merek |
| 15, 16, 17 dengan font isi atau angka | `text-isi` | |
| 13, 14 | `text-kecil` | |
| 12 | `text-mini` | Hanya label kotak deteksi AI, label kolom tabel, dan pintasan keyboard |

### Ketebalan

| Di rancangan | Kelas |
|---|---|
| Font isi 600 atau 700 | `font-bold`. Atkinson hanya punya 400 dan 700 |
| Font judul 800 di ukuran `judul-2` atau `judul-3` | `font-extrabold` |
| Font angka 600 | `font-angka font-semibold` |

### Jarak

Semua jarak dibulatkan ke kelipatan 4 px. Nilai yang tepat di tengah dibulatkan ke atas.

| Di rancangan | Dipakai |
|---|---|
| 2, 3, 4, 5 | 4 px (`1`) |
| 6, 8 | 8 px (`2`) |
| 10, 12 | 12 px (`3`) |
| 14, 16 | 16 px (`4`) |
| 18, 20 | 20 px (`5`) |
| 24 | 24 px (`6`) |
| 28 | 28 px (`7`) |
| 32 | 32 px (`8`) |
| 40 | 40 px (`10`) |
| 56 | 56 px (`14`) |
| 72 | 72 px (`18`) |
| 104 | 104 px (`26`) |

### Sudut

| Di rancangan | Kelas |
|---|---|
| 9 sampai 14 | `rounded-kontrol` |
| 16 sampai 28 | `rounded-kartu` |
| 999 | `rounded-full` |
| 3 sampai 7 pada bar progres dan kerangka memuat | `rounded-full` |
| 4 pada kotak deteksi AI | Tanpa sudut |

### Warna yang tidak langsung berupa token

| Di rancangan | Kelas |
|---|---|
| `#FFFFFF` dan `$putih` | `bg-latar` atau `text-latar` |
| Putih transparan 12% pada label kecil di hero | `bg-latar/12` |
| Putih transparan 90% pada atribusi peta | `bg-latar/90` |
| Lapisan gelap di belakang dialog, `tinta` 70% | `bg-tinta/70` |
| Gradien di atas foto hero dan panel merek | `bg-linear-to-b from-tinta/95 via-tinta/85 to-tinta/25` |

Batas kolom isian, radio, dan checkbox selalu `border-garis-kontrol`. Kartu dan pemisah yang tidak interaktif memakai `border-garis-dekoratif`.

### Ikon

Semua ikon dari `lucide-react`. Nama di dokumen ini memakai nama lucide, misalnya `map-pin-check` menjadi `MapPinCheck`. Ukuran ikon dibulatkan ke 16, 20, 24, atau 32 px.

## Tata letak umum

| Aspek | HP, di bawah `lg` | Desktop, mulai `lg` (1024 px) |
|---|---|---|
| Lebar rancangan | 360 px | 1440 px |
| Navigasi | `NavBawah` setinggi 72 px, menempel di bawah | `HeaderDesktop` setinggi 72 px di atas |
| Bilah judul | `AppBar` setinggi 56 px pada halaman selain beranda, hasil pencarian, dan Saya | Tidak ada, diganti tautan "Kembali" di isi halaman |
| Padding samping | 16 px | 104 px pada lebar 1440. Di layar lebih sempit, konten tetap di tengah dengan lebar maksimum 1232 px (`max-w-308`) dan padding minimum 24 px |
| Latar halaman | `permukaan`, kecuali formulir HP yang berlatar `latar` | `permukaan` |
| Aksi utama | Di `Bilah Aksi` yang menempel di bawah, berlatar `latar`, padding 12 px 16 px | Di dalam konten, rata kanan |

Antara 640 px dan 1023 px, pakai tata letak HP yang diperlebar dengan konten di tengah, lebar maksimum 640 px (`max-w-konten`).

Foto hero dan panel merek di rancangan memakai foto Unsplash berikut. Simpan versi yang sudah diperkecil di `web/public/foto/` dan sertakan atribusi fotografer di halaman Tentang.

- Hero beranda: `https://images.unsplash.com/photo-1627918684982-54640e90b592`
- Panel merek masuk: `https://images.unsplash.com/photo-1794948809393-9a4432ce908e`
- Panel merek daftar: `https://images.unsplash.com/photo-1762246433090-afef181f0a7a`

Foto tempat, peta, dan foto laporan selalu berasal dari data, bukan file statis.

## Daftar halaman

| Route | Frame desktop | Frame HP | Frame keadaan | Issue |
|---|---|---|---|---|
| `/` | Beranda - Desktop | Beranda - HP | - | #17 |
| `/masuk` | Masuk - Desktop | Masuk - HP | Galat kata sandi | #13 |
| `/daftar` | Daftar - Desktop | Pola sama dengan Masuk - HP | Email sudah terdaftar | #13 |
| `/profil-kebutuhan` | Profil Kebutuhan - Desktop | Profil Kebutuhan - HP | Tersimpan | #14 |
| `/cari` | Hasil Pencarian - Desktop | Hasil Pencarian - HP | Keadaan - Hasil Pencarian | #17, #18 |
| `/tempat/[id]` | Detail Tempat - Desktop | Detail Tempat - HP | Keadaan - Detail Tempat | #19, #31 |
| `/tempat/[id]/bukti` | Bukti Fasilitas - Desktop | Bukti Fasilitas - HP | Dialog Tandai Laporan | #21 |
| `/tempat/[id]/lapor` | Tambah Laporan - Desktop | Tambah Laporan - HP | Laporan Terkirim | #20, #27 |
| `/saya` | Saya - Desktop | Saya - HP | - | #22 |
| `/moderasi` | Moderasi - Desktop | Desktop saja | Moderasi - Tanda & Ubah Tempat | #23 |
| Halaman tidak ditemukan | 404 - Desktop | - | - | - |

Nama file gambar ekspor setiap frame ada di [`ekspor/00-daftar-halaman.png`](ekspor/00-daftar-halaman.png).

## Komponen bersama

Komponen di bawah dipakai di lebih dari satu halaman tetapi belum ada di `web/src/components/ui/`. Buat sekali saat pertama dibutuhkan, lalu pakai ulang.

### HeaderDesktop

Tinggi 72 px, berlatar `latar`, padding samping 32 px, jarak antarbagian 32 px, rata tengah vertikal.

1. Logo: kotak 32 px `rounded-kontrol` berlatar `primer` berisi ikon `map-pin-check` putih 18 px, lalu teks "Aksesin" `text-judul-3 font-extrabold text-tinta`. Jarak 8 px. Menuju `/`.
2. Kolom cari: mengisi sisa lebar, tinggi 44 px, `rounded-kontrol`, ikon `search` `teks-sekunder`, placeholder "Cari tempat, alamat, atau kota". Di halaman hasil, berisi kata kunci yang sedang dicari.
3. Tautan navigasi "Cari", "Lapor", "Saya", masing-masing tinggi 44 px dan padding samping 12 px. Tautan aktif berlatar `primer-muda` dengan teks `primer` tebal. Tautan lain berteks `tinta`. Tandai yang aktif dengan `aria-current="page"`.
4. `Tombol` primer ringkas "Masuk" jika belum login. Jika sudah login, tampilkan avatar inisial yang menuju `/saya`.

### NavBawah

Tinggi 72 px, berlatar `latar`, padding 8 px, empat item sama lebar: Cari (`search`), Peta (`map`), Lapor (`circle-plus`), Saya (`user-round`). Setiap item berisi pil 56 x 28 px dengan ikon 22 px, lalu label `text-kecil`. Item aktif: pil berlatar `primer-muda`, ikon dan label `primer` tebal. Item lain: ikon dan label `teks-sekunder`. Bungkus dengan `<nav aria-label="Navigasi utama">`.

### KartuSkorKesesuaian

Lebar mengikuti kolom, `rounded-kartu`, berlatar `latar`, sudut atas ikut melengkung. Empat keadaan:

| Keadaan | Kepala | Badan | Tautan |
|---|---|---|---|
| `skor` | Latar `sinyal`, padding 20 px. Angka skor `text-skor font-judul text-tinta`, di sebelahnya ikon kategori 20 px dan label kategori `text-judul-3`, di bawahnya "dari 100 · skor kesesuaian" `text-kecil` | Kalimat "5 dari 6 kebutuhan terpenuhi" `text-isi font-bold` | "Lihat rincian" dengan ikon `arrow-right` |
| `belum-login` | Latar `primer-muda`, ikon `log-in` 32 px `primer`, judul "Lihat kecocokan untukmu" | "Masuk untuk membandingkan tempat ini dengan kebutuhanmu." | "Masuk" |
| `belum-profil` | Latar `primer-muda`, ikon `user-round-cog`, judul "Isi profil kebutuhan" | "Atur alat bantu dan ukuran minimum agar skor bisa dihitung." | "Buat profil" |
| `kurang-data` | Latar `primer-muda`, ikon `database`, judul "Belum cukup data" | "Baru 2 dari 7 fasilitas dilaporkan. Bantu lengkapi." | "Tambah laporan" |

Ikon dan label kategori mengikuti tabel kategori kesesuaian di 07. Teks di kepala `skor` selalu `tinta`, karena latar `sinyal` tidak boleh dipadukan dengan teks berwarna. Tautan setinggi 44 px, `text-isi font-bold text-primer`.

### BarisFasilitas

Satu baris setinggi minimal 76 px, padding 16 px 20 px, jarak 16 px, dipisah garis `garis-dekoratif`. Seluruh baris adalah tautan ke halaman bukti fasilitas tersebut.

1. Wadah ikon 44 px `rounded-kontrol` berlatar `primer-muda`, ikon fasilitas 22 px `primer`.
2. Info, mengisi sisa lebar:
   - Baris atas: nama fasilitas `text-isi font-bold text-tinta`, lalu ukuran jika ada (misalnya "90 cm" atau "1:8") `font-angka font-semibold text-primer`.
   - Baris bawah: ikon tingkat kepercayaan 16 px dan teks "Kepercayaan tinggi · 4 verifikasi" `text-kecil text-teks-sekunder`.
3. `Chip` status fasilitas.
4. Ikon `chevron-right` 24 px `teks-sekunder`.

Ikon fasilitas: akses masuk `log-in`, lebar pintu `door-open`, ramp `accessibility`, jalur bebas tangga `footprints`, toilet aksesibel `toilet`, lift `arrow-up-down`, parkir aksesibel `square-parking`.

### KartuTempat

Dipakai di beranda desktop. Lebar 1/3 baris, `rounded-kartu`, berlatar `latar`, isi terpotong di sudut.

1. `GambarTempat` setinggi 180 px.
2. Badan dengan padding 20 px dan jarak 12 px:
   - Nama `text-judul-3` dan alamat `text-kecil text-teks-sekunder` di kiri, jarak `font-angka font-semibold text-kecil` di kanan.
   - `Chip` kategori kesesuaian berisi kategori dan skor, misalnya "Sesuai · 86".
   - Hingga tiga atribut dengan ikon 16 px dan teks `text-kecil text-teks-sekunder`, jarak 16 px.

### HasilRingkas

Kartu hasil dalam daftar. Dipakai di hasil pencarian dan beranda HP. Seluruh kartu adalah tautan ke detail tempat.

| Bagian | HP | Desktop |
|---|---|---|
| Kartu | Padding 12 px, jarak 12 px, `rounded-kontrol` | Padding 16 px, jarak 16 px, `rounded-kartu` |
| Kotak skor | 52 px, angka `text-judul-3 font-extrabold` | 64 px, angka `text-judul-1` |
| Nama | `text-isi font-judul font-bold` | `text-judul-3` |
| Alamat dan jarak | `text-kecil text-teks-sekunder`, misalnya "Bulaksumur · 650 m" | Sama |
| Kategori | Ikon kategori 16 px dan label `text-kecil font-bold` berwarna kategori | Sama, ditambah dua atribut `font-angka text-kecil text-teks-sekunder` seperti "· Pintu 90 cm" |
| Panah | Tidak ada | `chevron-right` 24 px |

Kotak skor berlatar `sinyal` untuk kategori `sesuai`, selain itu `permukaan`. Untuk `belum_cukup_data`, isi kotak skor "-". Hasil yang sedang dipilih di peta berlatar `primer-muda`, hasil lain berlatar `latar`.

### PilihanKartu

Radio dan checkbox berbentuk kartu. Dipakai di profil kebutuhan, tambah laporan, dan dialog tandai laporan. Tetap memakai `<input type="radio">` atau `<input type="checkbox">` asli di dalam `<label>`, dikelompokkan dengan `<fieldset>` dan `<legend>`.

- Tinggi 52 sampai 56 px, padding samping 16 px, jarak 12 px, `rounded-kontrol`, garis `garis-kontrol`.
- Lingkaran radio 20 px atau kotak checkbox 20 px.
- Ikon opsional 20 px, lalu label `text-isi`.
- Keadaan terpilih: latar `primer-muda`, titik radio atau kotak centang `primer`, label `font-bold`. Opsi kondisi fasilitas memakai latar status saat terpilih, misalnya `sukses-latar` untuk "Tersedia".

Versi dengan keterangan (profil kebutuhan desktop) setinggi 73 px dengan padding 16 px. Judul `text-isi font-bold` disertai ikon, di bawahnya keterangan `text-kecil text-teks-sekunder`.

### LabelStatusLaporan

Pil setinggi 32 px (30 px di HP), padding samping 12 px, ikon 16 px dan label `text-kecil font-bold`.

| Status | Label | Ikon | Warna |
|---|---|---|---|
| `aktif` | Menunggu verifikasi (HP: Menunggu) | `clock-3` | `peringatan` di atas `peringatan-latar` |
| `disetujui` | Terverifikasi | `badge-check` | `sukses` di atas `sukses-latar` |
| `ditolak` | Ditolak | `circle-x` | `bahaya` di atas `bahaya-latar` |

Jika `Chip` sudah punya varian yang sama, pakai `Chip`.

### KotakDeteksi

Lapisan di atas foto. Dipakai di tambah laporan, laporan terkirim, bukti fasilitas, dan moderasi. `GambarTempat` sudah menyediakan ini, jadi pakai `GambarTempat` dengan data deteksinya. Di rancangan, label kotak berlatar `tinta` dengan teks putih `font-angka text-mini`, misalnya "pintu 94%".

### PesanKeadaan

Pesan kosong, galat, dan izin ditolak. Rata tengah, padding 16 px, jarak 12 px.

1. Lingkaran 64 px berisi ikon 32 px. Kosong: latar `latar` dan ikon `teks-sekunder`. Galat: `bahaya-latar` dan `bahaya`. Peringatan: `peringatan-latar` dan `peringatan`.
2. Judul `text-judul-3`.
3. Isi `text-isi text-teks-sekunder`.
4. Satu `Tombol`.

### Kerangka memuat

Balok berlatar `garis-dekoratif` dengan bentuk yang meniru isi aslinya. Animasi berdenyut dimatikan saat `prefers-reduced-motion`. Wadahnya diberi `aria-busy="true"`, disertai teks status yang terlihat seperti "Mencari tempat...".

### KotakInfo

Kotak catatan, padding 16 px, jarak 12 px, `rounded-kontrol`, ikon 20 px dan teks `text-isi`.

| Jenis | Latar | Ikon |
|---|---|---|
| Info | `primer-muda` | `info` `primer` |
| Netral | `permukaan` | `info` `teks-sekunder` |
| Peringatan | `peringatan-latar` | `triangle-alert` `peringatan` |
| Sukses | `sukses-latar` | `circle-check` `sukses` |
| Galat | `bahaya-latar` | `circle-alert` `bahaya` |

Kotak sukses dan galat yang muncul setelah sebuah aksi diumumkan lewat `aria-live`.

## Beranda `/`

### Desktop

Urutan dari atas: `HeaderDesktop`, Hero, Di sekitarmu, Cara Aksesin menilai, Footer.

**Hero.** Wadah dengan padding 24 px 32 px 0. Di dalamnya kotak foto penuh lebar, tinggi 560 px, `rounded-kartu`, berlatar foto hero dengan gradien. Padding 72 px, dua kolom dengan jarak 56 px, rata tengah vertikal.

- Kolom kiri, lebar 680 px, jarak 28 px:
  1. Label kecil: pil `bg-latar/12`, padding 8 px 16 px, ikon `badge-check` 16 px dan teks "Data diukur & diverifikasi komunitas" `text-kecil font-bold text-latar`.
  2. `<h1>` "Temukan tempat yang bisa kamu datangi." `text-tampilan font-judul text-latar`.
  3. Paragraf "Cek undakan, lebar pintu, toilet, dan lift sebelum berangkat. Hasilnya dicocokkan dengan kebutuhanmu." `text-judul-3 font-isi font-normal text-latar`.
  4. Kotak cari: lebar 640 px, tinggi 72 px, padding 8 px, `rounded-kontrol` berlatar `latar`. Berisi kolom dengan ikon `search` dan placeholder "Cari tempat, alamat, atau kota", lalu `Tombol` primer "Cari tempat". Kolom ini wajib punya label, boleh `sr-only` dengan teks "Cari tempat".
  5. Tombol teks "Gunakan lokasi saya" dengan ikon `locate-fixed`, teks putih tebal, tinggi 48 px.
- Kolom kanan, lebar 420 px, jarak 16 px:
  1. Kartu profil: padding 24 px, jarak 16 px, `rounded-kartu` berlatar `latar`. Kepala berisi label "PROFIL KEBUTUHANMU" `text-kecil font-bold uppercase text-teks-sekunder` dan tautan "Ubah". Di bawahnya alat bantu: wadah ikon 44 px `primer-muda` dan nama "Kursi roda manual" `text-judul-3`. Lalu tiga sel syarat (undakan, pintu, toilet), masing-masing padding 12 px, `rounded-kontrol` berlatar `permukaan`, kunci `text-kecil text-teks-sekunder` dan nilai `font-angka font-semibold text-tinta` seperti "≤ 3 cm".
  2. `KartuSkorKesesuaian` keadaan `skor` sebagai contoh.
  
  Jika pengguna belum login atau belum punya profil, kartu profil diganti `KartuSkorKesesuaian` keadaan `belum-login` atau `belum-profil`.

**Di sekitarmu.** Padding 56 px 104 px 24 px, jarak 24 px.

- Kepala: `<h2>` "Di sekitarmu" `text-judul-1` dan sub "Diurutkan dari yang paling sesuai dengan profilmu" `text-isi text-teks-sekunder` di kiri. Tautan "Lihat semua di peta" dengan ikon `arrow-right` di kanan, rata bawah.
- Tiga `KartuTempat` sejajar, jarak 24 px.

**Cara Aksesin menilai.** Padding 32 px 104 px 56 px. Kotak `rounded-kartu` berlatar `latar`, padding 40 px, jarak 40 px, empat kolom:

1. Pengantar, lebar 340 px: `<h2>` "Cara Aksesin menilai tempat" `text-judul-1`, isi "Setiap skor bisa dibuka. Kamu bisa lihat syaratmu dan kondisi tempat secara berdampingan."
2. Tiga langkah, masing-masing dengan garis kiri `garis-dekoratif` dan padding kiri 24 px. Nomor `font-angka font-semibold text-primer` dan ikon 24 px `tinta`, judul `<h3>` `text-judul-3`, isi `text-isi text-teks-sekunder`:
   - 01 "Diukur": "Kontributor mencatat tinggi undakan dan lebar pintu dalam cm, lengkap dengan foto."
   - 02 "Dicek AI": "Foto dianalisis untuk mendeteksi ramp, pegangan, dan toilet aksesibel."
   - 03 "Diverifikasi": "Pengguna lain bisa mengonfirmasi atau menyanggah. Data yang sudah lama makin rendah kepercayaannya."

**Footer.** Berlatar `tinta`, padding 28 px 104 px, teks `text-kecil text-latar`. Kiri: "Aksesin · Proyek Senior Project 2026 · Data peta © OpenStreetMap". Kanan: tautan "Tentang", "Aksesibilitas", "Kebijakan data" dengan jarak 24 px.

### HP

1. Hero: foto dengan gradien, sudut bawah `rounded-kartu`, padding 20 px 16 px 24 px, jarak 16 px. Isinya logo (kotak 32 px putih dengan ikon `map-pin-check` `primer`, teks "Aksesin"), `<h1>` yang sama dengan `text-judul-1 text-latar`, kotak cari setinggi 52 px dengan placeholder "Cari tempat atau alamat", dan tombol "Gunakan lokasi saya" penuh lebar setinggi 48 px.
2. Di sekitarmu: padding 20 px 16 px, jarak 12 px, `<h2>` "Di sekitarmu" `text-judul-2 font-extrabold`, lalu tiga `HasilRingkas`.
3. `NavBawah` dengan item Cari aktif.

## Masuk `/masuk` dan Daftar `/daftar`

### Desktop

Dua panel berdampingan di atas latar `permukaan`, padding 24 px, jarak 24 px, tinggi penuh layar.

**Panel merek**, lebar 620 px, `rounded-kartu`, foto dengan gradien, padding 56 px, isi tersebar atas ke bawah:

1. Logo: kotak 40 px putih dengan ikon `map-pin-check` `primer`, teks "Aksesin" `text-judul-2 font-extrabold text-latar`.
2. Pesan dengan jarak 16 px. Judul `text-judul-besar text-latar`, paragraf `text-judul-3 font-isi font-normal text-latar`.
   - Masuk: "Skor yang dihitung untuk tubuhmu, bukan rata‑rata." dan "Masuk untuk menyimpan profil kebutuhan, melihat skor kesesuaian, dan menambah laporan."
   - Daftar: "Bantu orang lain tahu sebelum berangkat." dan "Akun gratis. Simpan profil kebutuhanmu, tambah laporan, dan verifikasi data dari kontributor lain."
3. Tiga statistik dengan jarak 32 px. Nilai `text-judul-2 font-angka font-semibold text-latar` dan label `text-kecil text-latar`: "tempat terdata", "laporan", "terverifikasi".

Judul di panel merek bukan `<h1>`. Tulis sebagai `<p>`, karena `<h1>` halaman ada di panel formulir.

**Panel formulir** mengisi sisa lebar, formulir di tengah dengan lebar 440 px dan jarak 20 px:

1. `<h1>` "Masuk" atau "Buat akun" `text-judul-besar`.
2. "Belum punya akun? **Daftar**" atau "Sudah punya akun? **Masuk**", `text-isi`, tautan `primer` tebal.
3. Ringkasan galat jika ada (lihat keadaan di bawah).
4. Kolom:
   - Masuk: `KolomIsian` "Email", lalu "Kata sandi" dengan tombol "Tampilkan".
   - Daftar: "Nama tampilan" dengan bantuan "Tampil di laporan yang kamu kirim", "Email", lalu "Kata sandi" dengan tombol "Tampilkan" dan bantuan "Minimal 8 karakter".
5. `Tombol` primer penuh lebar "Masuk" atau "Buat akun".
6. Pemisah "atau": garis `garis-dekoratif`, teks `text-kecil text-teks-sekunder`, garis.
7. `Tombol` sekunder penuh lebar "Lanjut cari tanpa akun".
8. Khusus daftar: "Dengan mendaftar, kamu setuju laporanmu ditampilkan publik dengan nama tampilanmu." `text-kecil text-teks-sekunder`.

### HP

Berlatar `latar`, satu kolom:

1. Pita merek: gradien tanpa foto, padding 24 px 16 px, jarak 12 px. Logo dengan kotak 32 px, lalu pesan judul panel merek `text-judul-2 font-extrabold text-latar`.
2. Formulir: padding 24 px 16 px 32 px, jarak 16 px. `<h1>` `text-judul-1`, tautan ke halaman lainnya, kolom, `Tombol` primer penuh lebar, dan `Tombol` teks "Lanjut cari tanpa akun". Pemisah "atau" tidak dipakai.

### Keadaan

**Galat.** Ringkasan galat di atas kolom: `rounded-kontrol` berlatar `bahaya-latar`, padding 16 px, jarak 8 px. Kepala berisi ikon `circle-alert` 20 px dan "Ada 1 masalah" `text-isi font-bold text-bahaya`. Di bawahnya setiap galat ditulis sebagai tautan `text-bahaya` yang memindahkan fokus ke kolomnya. Ringkasan menerima fokus saat muncul. Kolom yang galat memakai keadaan galat `KolomIsian`.

| Halaman | Pesan galat |
|---|---|
| Masuk | "Kata sandi minimal 8 karakter" |
| Daftar | Ringkasan: "Email ini sudah terdaftar". Di bawah kolom: "Email ini sudah terdaftar. Masuk saja?" dengan "Masuk saja?" sebagai tautan ke `/masuk` |

## Profil kebutuhan `/profil-kebutuhan`

### Desktop

Konten di tengah dengan lebar 760 px, padding atas 40 px dan bawah 64 px, jarak 24 px.

1. Pesan tersimpan, hanya setelah berhasil menyimpan: `KotakInfo` sukses "Profil tersimpan. Skor di semua tempat sudah diperbarui." dengan teks tebal berwarna `sukses`.
2. `<h1>` "Profil kebutuhan aksesibilitas" `text-judul-besar`, sub "Kami memakai ini untuk menghitung skor kesesuaian. Hanya kamu yang bisa melihatnya." `text-isi text-teks-sekunder`.
3. Formulir: kotak `rounded-kartu` berlatar `latar`, padding 40 px, jarak 32 px. Setiap `<legend>` `text-judul-3`, dengan bantuan `text-isi text-teks-sekunder` jika ada.
   1. "Alat bantu mobilitas utama": empat `PilihanKartu` radio dengan keterangan, dua kolom, jarak 12 px.

      | Opsi | Ikon | Keterangan |
      |---|---|---|
      | Kursi roda manual | `accessibility` | Didorong sendiri atau pendamping |
      | Kursi roda elektrik | `zap` | Lebih berat, butuh pintu lebih lebar |
      | Tongkat atau kruk | `person-standing` | Bisa beberapa anak tangga |
      | Kereta bayi / lansia | `baby` | Butuh jalur rata |

   2. "Batas ukuran", bantuan "Isi sesuai alat bantumu. Belum tahu? Biarkan nilai bawaan.": dua `KolomIsian` angka berdampingan dengan jarak 16 px, "Tinggi undakan maksimum (cm)" bawaan 3 dan "Lebar pintu minimum (cm)" bawaan 80.
   3. "Fasilitas yang wajib ada", bantuan "Akses masuk dan lebar pintu selalu dinilai.": lima `PilihanKartu` checkbox tiga kolom, jarak 12 px: Ramp, Jalur bebas tangga, Toilet aksesibel, Lift, Parkir aksesibel.
   4. Aksi rata kanan dengan padding atas 20 px: `Tombol` teks "Batal" dan `Tombol` primer "Simpan profil".

### HP

Berlatar `latar`. `AppBar` dengan tombol kembali dan judul "Profil kebutuhan". Isi dengan padding 16 px dan jarak 20 px, berurutan: legend `text-judul-3`, empat `PilihanKartu` radio tanpa ikon dan keterangan setinggi 52 px, legend "Batas ukuran", dua `KolomIsian` bertumpuk, legend "Fasilitas yang wajib ada", lima `PilihanKartu` checkbox setinggi 48 px. `Bilah Aksi` berisi `Tombol` primer penuh lebar "Simpan profil".

Karena `AppBar` bukan heading, tambahkan `<h1 className="sr-only">Profil kebutuhan aksesibilitas</h1>` di isi halaman. Aturan yang sama berlaku untuk semua halaman HP yang judulnya hanya ada di `AppBar`.

## Hasil pencarian `/cari`

### Desktop

Di bawah `HeaderDesktop` yang berisi kata kunci, dua panel setinggi sisa layar:

**Panel daftar**, lebar 600 px, berlatar `latar`, padding 24 px 24 px 24 px 32 px, jarak 16 px, menggulir sendiri:

1. `<h1>` "Perpustakaan di Yogyakarta" `text-judul-1`, di bawahnya "18 tempat · diurutkan menurut kesesuaian" `text-isi text-teks-sekunder`.
2. Tab tampilan: wadah `permukaan` `rounded-kontrol` dengan padding 4 px, berisi dua tab setinggi 40 px, "Daftar" (`list`) dan "Peta" (`map`). Tab aktif berlatar `latar` dengan teks `tinta`, tab lain berteks `teks-sekunder`. Di desktop, tab ini mengatur panel mana yang mendapat fokus di HP. Pakai `role="tablist"`.
3. Filter, jarak 8 px, chip setinggi 40 px `rounded-full`: "Sesuai profilku", "Toilet aksesibel", "Parkir", "Buka sekarang". Filter aktif berlatar `tinta` dengan teks putih dan ikon `check`. Filter lain berlatar `latar` dengan garis `garis-kontrol`. Pakai `<button aria-pressed>`.
4. Daftar `HasilRingkas` versi desktop, jarak 16 px.

**Panel peta** mengisi sisa lebar:

- Penanda skor: pil `rounded-full` setinggi 40 px berisi ikon kategori 16 px dan skor `font-judul font-extrabold`. Penanda `sesuai` berlatar `sinyal`, lainnya `latar`. Penanda terpilih setinggi 48 px dengan ikon 20 px. Setiap penanda adalah tombol yang bisa dipilih dengan keyboard.
- Ringkasan penanda terpilih: kartu 300 px, padding 16 px, `rounded-kartu`. Nama `text-judul-3`, info "Sesuai · 92 · 650 m" `text-kecil text-teks-sekunder`, tautan "Buka detail" dengan ikon `arrow-right`.
- Kontrol zoom di kanan atas: tiga tombol 48 px bertumpuk (`plus`, `minus`, `locate-fixed`) dalam kotak `latar` `rounded-kontrol`.
- Atribusi di pojok kanan bawah: "© OpenStreetMap contributors" `text-mini`, `bg-latar/90`.

### HP

1. Bagian atas berlatar `latar`, padding 12 px 16 px, jarak 12 px. Kolom cari setinggi 48 px dengan ikon `arrow-left` sebagai tombol kembali dan kata kunci. Tab "Daftar" dan "Peta" masing-masing setengah lebar. Filter yang bisa digulir ke samping: "Sesuai profilku", "Toilet", "Parkir".
2. Daftar: padding 16 px, jarak 12 px. Jumlah "18 tempat · urut kesesuaian" `text-kecil text-teks-sekunder`, lalu `HasilRingkas` versi HP.
3. `NavBawah` dengan item Cari aktif.

Tab "Peta" di HP mengganti daftar dengan peta penuh.

### Keadaan panel daftar

| Keadaan | Isi |
|---|---|
| Memuat | Teks "Mencari tempat..." `text-isi font-bold text-teks-sekunder`, lalu empat kerangka hasil: kotak 52 px dan dua balok teks (190 x 14 dan 120 x 12 px) |
| Kosong | `PesanKeadaan` ikon `search-x`. Judul "Tidak ada tempat untuk "{kata kunci}"", isi "Coba kata kunci lain, atau matikan filter "Sesuai profilku".", `Tombol` sekunder "Hapus filter" |
| Galat | `PesanKeadaan` galat ikon `wifi-off`. Judul "Pencarian gagal dimuat", isi "Koneksi terputus atau server sedang sibuk. Data yang sudah kamu ketik tidak hilang.", `Tombol` primer "Coba lagi" |
| Izin lokasi ditolak | `PesanKeadaan` peringatan ikon `map-pin-off`. Judul "Kami tidak bisa membaca lokasimu", isi "Izin lokasi ditolak di browser. Ketik nama kota atau alamat, atau izinkan lokasi lewat ikon gembok di bilah alamat.", `Tombol` sekunder "Cari dengan alamat" |

## Detail tempat `/tempat/[id]`

### Desktop

Isi dengan padding 24 px 104 px 64 px, jarak 24 px.

1. Tautan "Kembali ke hasil pencarian" dengan ikon `arrow-left`, `text-isi font-bold text-primer`, tinggi minimal 44 px.
2. Galeri setinggi 360 px, jarak 12 px. Foto utama selebar 840 px, lalu kolom dua foto kecil bertumpuk. Semua `rounded-kartu`. Foto kecil terakhir punya tombol "Lihat 12 foto bukti" dengan ikon `images` di pojok kanan bawah: `rounded-kontrol` berlatar `latar`, padding 12 px 16 px, menuju halaman bukti.
3. Dua kolom dengan jarak 40 px.

**Kolom kiri**, lebar 752 px, jarak 28 px:

1. Judul tempat, jarak 12 px:
   - Kategori "PERPUSTAKAAN · KAMPUS" `text-kecil font-bold uppercase text-teks-sekunder`.
   - `<h1>` nama tempat `text-judul-besar`.
   - Meta dengan jarak 20 px, masing-masing ikon 16 px `teks-sekunder`: alamat dan jarak (`map-pin`, `text-isi`), "diperbarui 5 hari lalu" (`clock-3`), "4 verifikasi" (`badge-check`). Dua yang terakhir `font-angka text-kecil`.
2. Rincian fasilitas: kotak `rounded-kartu` berlatar `latar`, padding 8 px 24 px. Kepala setinggi 60 px berisi `<h2>` "Rincian fasilitas" `text-judul-2` dan "6/7 data tersedia" `font-angka font-semibold text-kecil text-teks-sekunder`. Di bawahnya tujuh `BarisFasilitas` untuk ketujuh fasilitas, termasuk yang belum ada datanya ("Belum ada laporan").

**Kolom kanan**, lebar 440 px, jarak 16 px:

1. `KartuSkorKesesuaian` sesuai keadaan pengguna.
2. Rincian kebutuhan, hanya untuk keadaan `skor`. Kotak `rounded-kartu` berlatar `latar`, padding 8 px 20 px:
   - Kepala: `<h2>` "Kenapa sesuai untukmu" `text-judul-3` dan sub "Syaratmu dibandingkan kondisi tempat" `text-kecil text-teks-sekunder`. Judul ini mengikuti kategori, misalnya "Kenapa tidak sesuai untukmu".
   - Tabel tiga kolom dengan kepala "KEBUTUHAN", "SYARATMU", "DI SINI" `text-mini font-bold uppercase text-teks-sekunder`. Pakai `<table>` asli.
   - Satu baris per kebutuhan, setinggi 44 px: ikon hasil 20 px dan nama kebutuhan `text-isi font-bold`, syarat `font-angka text-kecil text-teks-sekunder` seperti "≤ 3 cm", kondisi `font-angka font-semibold text-kecil text-tinta` seperti "0 cm".
   - Ikon hasil: `terpenuhi` `circle-check` `sukses`, `sebagian` `circle-alert` `peringatan` dengan kondisi berwarna `peringatan`, `tidak_terpenuhi` `circle-x` `bahaya`, `tidak_diketahui` `circle-question-mark` `teks-sekunder`.
3. `KotakInfo` info untuk fasilitas yang belum ada datanya, misalnya "Data lift belum ada. Tidak memengaruhi skormu, tapi bisa membantu orang lain."
4. Aksi dengan jarak 12 px: `Tombol` primer "Tambah laporan" mengisi sisa lebar dan `Tombol` sekunder "Rute".

### HP

1. `AppBar` dengan tombol kembali.
2. Foto utama penuh lebar setinggi 200 px, tanpa sudut.
3. Isi: padding 16 px 16 px 24 px, jarak 16 px.
   - `<h1>` nama tempat `text-judul-1` dan meta "Bulaksumur · 650 m · 4 verifikasi" `text-kecil text-teks-sekunder`.
   - `KartuSkorKesesuaian`.
   - Rincian: kotak `rounded-kartu` berlatar `latar`, padding 4 px 12 px, berisi empat `BarisFasilitas` pertama.
   - Tombol teks "Lihat 3 fasilitas lain" dengan ikon `chevron-down` yang membuka sisanya. Pakai `aria-expanded`.
4. `Bilah Aksi` berisi `Tombol` primer penuh lebar "Tambah laporan".

Tabel rincian kebutuhan tidak ada di rancangan HP. Tampilkan di bawah kartu skor sebagai bagian yang bisa dibuka lewat tautan "Lihat rincian" di kartu skor.

### Keadaan kolom kanan

Kolom kiri sama di semua keadaan.

| Keadaan | Kolom kanan |
|---|---|
| Belum login | `KartuSkorKesesuaian` keadaan `belum-login` |
| Belum punya profil | `KartuSkorKesesuaian` keadaan `belum-profil` |
| Data kurang | `KartuSkorKesesuaian` keadaan `kurang-data` |
| Mengimpor tempat baru | Kotak status `rounded-kartu` berlatar `latar`, padding 16 px: ikon `loader-circle` 24 px `primer` berputar, judul "Mengambil data dari OpenStreetMap..." `text-isi font-bold`, sub "Biasanya kurang dari 5 detik" `text-kecil text-teks-sekunder`. Di bawahnya kerangka: satu balok 120 px dan tiga balok 44 px |

## Bukti fasilitas `/tempat/[id]/bukti`

### Desktop

Isi dengan padding 24 px 104 px 64 px, jarak 24 px.

1. Tautan "Kembali ke Perpustakaan UGM" dengan ikon `arrow-left`.
2. Judul, rata bawah: di kiri label "BUKTI FASILITAS · PERPUSTAKAAN UGM" `text-kecil font-bold uppercase text-teks-sekunder` dan `<h1>` nama fasilitas `text-judul-besar`. Di kanan `Tombol` primer "Tambah laporan ramp", menyesuaikan nama fasilitas.
3. Pilihan fasilitas: tujuh pil setinggi 44 px `rounded-full`, padding samping 16 px, `text-isi font-bold`. Pil aktif berlatar `tinta` dengan teks putih, lainnya berlatar `latar` dengan garis `garis-kontrol`. Ini tautan ke fasilitas lain dengan `aria-current="page"` pada yang aktif.
4. Ringkasan status: kotak `rounded-kartu` berlatar `latar` dengan empat sel sama lebar, masing-masing padding 24 px, jarak 8 px, dan label `text-mini font-bold uppercase text-teks-sekunder`:
   - "STATUS SAAT INI": `Chip` status.
   - "KEPERCAYAAN": ikon tingkat kepercayaan dan "Sedang · 0,58" `font-angka font-semibold text-judul-3`.
   - Ukuran terukur sesuai fasilitas, misalnya "KEMIRINGAN TERUKUR" "1:8" `font-angka font-semibold text-judul-2`.
   - "LAPORAN AKTIF": "3 laporan · 7 foto".
5. `<h2>` "Laporan, terbaru dulu" `text-judul-2`.
6. Kartu laporan, satu per laporan: `rounded-kartu` berlatar `latar`, padding 24 px, jarak 16 px.
   - Atas: avatar inisial 40 px berlatar `primer-muda` dengan huruf `primer`, nama pelapor `text-isi font-bold`, tanggal `font-angka text-kecil text-teks-sekunder`, dan `Chip` status di kanan.
   - `KotakInfo` peringatan jika laporan bertentangan dengan deteksi AI, misalnya "AI mendeteksi tangga, bukan ramp, di foto ini. Laporan sedang ditinjau moderator."
   - Catatan pelapor `text-isi`.
   - Foto selebar 320 px dan setinggi 220 px, jarak 12 px, `GambarTempat` dengan kotak deteksi.
   - Verifikasi, dipisah garis atas dan padding atas 16 px: pertanyaan "Apakah ini sesuai kondisi sekarang?" `text-isi font-bold`, tombol "Setuju" (`thumbs-up`) dan "Sanggah" (`thumbs-down`), masing-masing setinggi 44 px dengan jumlahnya `font-angka`. Di ujung kanan tombol teks "Tandai laporan" dengan ikon `flag` `teks-sekunder`.
   - Jika pengguna sudah setuju, tombolnya berubah menjadi "Kamu setuju" berlatar `sukses-latar` dengan teks `sukses` dan `aria-pressed="true"`.

### HP

`AppBar` dengan judul "Bukti · Ramp". Isi dengan padding 16 px dan jarak 16 px:

1. Ringkasan: kotak `rounded-kartu`, padding 16 px. `Chip` status di kiri, "1:8 · 3 laporan" `font-angka font-semibold text-kecil` di kanan.
2. Kartu laporan dengan padding 16 px dan jarak 12 px: nama dan tanggal, catatan, satu foto penuh lebar setinggi 200 px, pertanyaan "Sesuai kondisi sekarang?", dua tombol verifikasi sama lebar setinggi 48 px, lalu "Tandai laporan".

### Dialog tandai laporan

Lapisan `bg-tinta/70` penuh layar dengan dialog di tengah. Pakai `<dialog>` dan `showModal()` supaya fokus terkunci di dalam dialog dan Escape menutupnya.

- Dialog lebar 560 px, padding 32 px, jarak 20 px, `rounded-kartu` berlatar `latar`.
- Kepala: judul "Tandai laporan ini?" `text-judul-2 font-extrabold`, sub "Laporan dari Rizky A. akan ditinjau moderator. Laporan tetap tampil sampai ada keputusan." Tombol tutup 44 px dengan ikon `x` dan `aria-label="Tutup"`.
- Fieldset dengan legend "Alasan" `text-isi font-bold`, empat `PilihanKartu` radio setinggi 52 px:
  - Fasilitas sudah berubah atau dibongkar
  - Foto tidak sesuai dengan fasilitas
  - Informasi salah atau menyesatkan
  - Konten tidak pantas
- `KolomIsian` "Keterangan (opsional)".
- Aksi rata kanan: `Tombol` sekunder "Batal" dan `Tombol` primer "Kirim tanda".

## Tambah laporan `/tempat/[id]/lapor`

### Desktop

Isi dengan padding 32 px 104 px 64 px, dua kolom dengan jarak 32 px, rata atas.

**Formulir**, lebar 780 px, `rounded-kartu` berlatar `latar`, padding 40 px, jarak 28 px:

1. Judul: label nama tempat "PERPUSTAKAAN UGM" `text-kecil font-bold uppercase text-teks-sekunder`, `<h1>` "Tambah laporan fasilitas" `text-judul-1`, sub "Satu laporan untuk satu fasilitas. Ukuran dan foto membuat laporanmu lebih dipercaya."
2. Fieldset "1. Fasilitas apa yang kamu laporkan?": tujuh `PilihanKartu` radio dengan ikon fasilitas, tiga kolom, jarak 12 px, setinggi 56 px.
3. Fieldset "2. Bagaimana kondisinya?": tiga `PilihanKartu` radio, dua kolom. Ikon tetap tampil di HP.

   | Opsi | Ikon | Latar saat terpilih |
   |---|---|---|
   | Tersedia | `check` `sukses` | `sukses-latar` |
   | Terbatas | `triangle-alert` `peringatan` | `peringatan-latar` |
   | Tidak tersedia | `x` `bahaya` | `bahaya-latar` |

   Rancangan memuat opsi keempat "Tidak tahu", tetapi tidak dipakai karena `reports.status_dilaporkan` dan kontrak `POST /api/laporan` menolak `tidak_diketahui`.
4. Fieldset "3. Ukuran", hanya untuk akses masuk ("Tinggi undakan tertinggi (cm)", 0 sampai 100) dan lebar pintu ("Lebar pintu (cm)", 30 sampai 300), sesuai kontrak `POST /api/laporan`. Bantuan menyesuaikan fasilitas, misalnya "Ukur bagian tersempit pintu saat terbuka penuh." `KolomIsian` angka selebar 360 px. Untuk fasilitas lain fieldset ini tidak tampil dan nomor fieldset berikutnya bergeser.
5. Fieldset "4. Foto bukti", bantuan "Opsional, paling banyak 5 foto. Foto diperkecil otomatis sebelum diunggah." Baris foto dengan jarak 12 px:
   - Foto terunggah: kotak 150 px `rounded-kontrol`. Tombol hapus 36 px bulat berlatar `latar` dengan ikon `trash-2` `bahaya` dan `aria-label="Hapus foto 1"` di kanan atas. Label "Terunggah" dengan ikon `check` `sukses` di kiri bawah. Tombol hapus diperbesar menjadi 44 px supaya memenuhi target sentuh.
   - Foto sedang diunggah: kotak 150 px dengan panel di bawah berisi "Mengunggah 64%" `font-angka text-mini` dan bar progres setinggi 6 px (`garis-dekoratif` dengan isi `primer`). Pakai `<progress>` atau `role="progressbar"`.
   - Tombol tambah: mengisi sisa lebar, setinggi 150 px, berlatar `permukaan` dengan garis putus-putus `garis-kontrol`. Ikon `camera` 32 px `primer`, "Ambil atau pilih foto" `text-isi font-bold text-primer`, dan "3 slot tersisa" `font-angka text-kecil text-teks-sekunder`.
6. "Catatan (opsional)" berupa `<textarea>` dengan penghitung karakter, maksimal 500 karakter. Kolom ini tidak ada di rancangan, tetapi tersedia di kontrak dan ditampilkan di halaman bukti.
7. Aksi rata kanan dengan garis atas dan padding atas 20 px: `Tombol` teks "Batal" dan `Tombol` primer "Kirim laporan".

**Panel deteksi AI**, lebar 420 px, `rounded-kartu` berlatar `latar`, padding 24 px, jarak 16 px. Belum dibuat: menurut kontrak, deteksi baru berjalan setelah laporan dikirim (#27), sehingga hasilnya ditampilkan di layar Laporan terkirim. Formulir untuk sementara satu kolom selebar 780 px.

1. Kepala: wadah ikon 36 px `primer-muda` dengan ikon `scan-eye` `primer`, judul "Hasil deteksi AI · Foto 1" `text-judul-3`.
2. `GambarTempat` setinggi 300 px dengan kotak deteksi.
3. Ringkasan teks, satu baris per deteksi setinggi 40 px: nama `text-isi` di kiri, keyakinan `font-angka font-semibold text-kecil` di kanan. Keyakinan berwarna `sukses` jika terdeteksi. Jika tidak terdeteksi, tulis "tidak terlihat" berwarna `teks-sekunder`.
4. `KotakInfo` netral: "AI hanya membantu. Laporanmu tetap tersimpan walau deteksi gagal, dan diverifikasi oleh pengguna lain."

Ringkasan teks deteksi diumumkan lewat `aria-live="polite"` saat selesai.

### HP

Di HP, formulir dipecah menjadi empat langkah. Berlatar `latar`, dengan `AppBar` "Tambah laporan".

1. Penanda langkah: "Langkah 2 dari 4 · Kondisi" `font-angka font-semibold text-kecil text-teks-sekunder`, di bawahnya empat segmen bar setinggi 6 px dengan jarak 4 px. Segmen yang sudah dilalui berwarna `primer`, sisanya `garis-dekoratif`.
2. Judul langkah sebagai `<h1>` `text-judul-2 font-extrabold`, misalnya "Bagaimana kondisi lebar pintu di Perpustakaan UGM?".
3. Isi langkah: `PilihanKartu` bertumpuk satu kolom setinggi 56 px, lalu `KolomIsian` ukuran jika ada.
4. `Bilah Aksi`: `Tombol` sekunder "Kembali" dan `Tombol` primer "Lanjut ke foto" yang mengisi sisa lebar.

Urutan langkah: Fasilitas, Kondisi (beserta ukuran), Foto (beserta catatan), Periksa dan kirim. Saat pindah langkah, fokus pindah ke judul langkah. Langkah "Periksa dan kirim" berisi ringkasan `<dl>` dengan tombol "Ubah" per baris.

Di HP, kotak tambah foto bertuliskan "Ambil foto" dan membuka kamera belakang (`capture="environment"`). Di bawahnya ada `Tombol` sekunder "Pilih dari galeri" untuk memilih beberapa foto sekaligus.

### Laporan terkirim

Konten di tengah dengan lebar 880 px, padding atas 40 px, jarak 24 px.

1. Konfirmasi: kotak `rounded-kartu` berlatar `latar`, padding 28 px, jarak 20 px. Lingkaran 64 px `sukses-latar` berisi ikon `circle-check` 32 px `sukses`. `<h1>` "Laporan terkirim. Terima kasih!" `text-judul-1`. Isi "Lebar pintu · Perpustakaan UGM · 90 cm. Laporanmu langsung tampil dan menunggu verifikasi pengguna lain." Fokus dipindah ke judul ini setelah halaman muncul.
2. Hasil per foto, dua kolom dengan jarak 24 px. Setiap kartu `rounded-kartu` berlatar `latar`, padding 20 px, jarak 16 px:
   - Kepala: "Foto 1" `text-judul-3` dan `Chip`: "Deteksi selesai" (status tersedia) atau "Deteksi gagal" (status belum ada data).
   - `GambarTempat` setinggi 240 px.
   - Jika berhasil: ringkasan "Terdeteksi: pintu (94%). Cocok dengan laporanmu."
   - Jika gagal: `KotakInfo` peringatan "Layanan AI sedang tidak tersedia. Fotomu tetap tersimpan bersama laporan." dan `Tombol` sekunder "Coba deteksi ulang".
3. Aksi rata kanan: `Tombol` sekunder "Laporkan fasilitas lain" dan `Tombol` primer "Kembali ke detail tempat".

## Saya `/saya`

### Desktop

Isi dengan padding 40 px 104 px 64 px, dua kolom dengan jarak 32 px.

**Kolom samping**, lebar 360 px, jarak 16 px:

1. Kartu pengguna: `rounded-kartu` berlatar `latar`, padding 24 px, jarak 16 px. Avatar 56 px bulat berlatar `primer` dengan inisial `text-judul-3 font-extrabold text-latar`, nama `text-judul-3`, "Kontributor sejak Okt 2026" `text-kecil text-teks-sekunder`. Di bawahnya tiga statistik sama lebar: kotak `permukaan` `rounded-kontrol` padding 12 px, angka `font-angka font-semibold text-judul-2`, label `text-kecil text-teks-sekunder`: "laporan", "terverifikasi", "tempat".
2. Ringkasan profil: `rounded-kartu` berlatar `latar`, padding 24 px, jarak 12 px. Kepala `<h2>` "Profil kebutuhan" `text-judul-3` dan tautan "Ubah profil". Empat baris kunci dan nilai: "Alat bantu", "Undakan maks", "Pintu min", "Wajib". Kunci `text-kecil text-teks-sekunder`, nilai `text-kecil font-bold text-tinta`, ukuran memakai `font-angka`. Pakai `<dl>`.

**Riwayat**, mengisi sisa lebar, jarak 16 px:

1. Kepala: `<h1>` "Riwayat kontribusi" `text-judul-1`, dan "1-5 dari 14" `font-angka text-kecil text-teks-sekunder` di kanan.
2. Daftar dalam kotak `rounded-kartu` berlatar `latar`, baris dipisah garis `garis-dekoratif`. Setiap baris padding 20 px 24 px, jarak 16 px: nama tempat `text-judul-3` dan "Lebar pintu · 90 cm" `text-isi text-teks-sekunder`, tanggal `font-angka text-kecil text-teks-sekunder`, `LabelStatusLaporan`, dan ikon `chevron-right`. Seluruh baris menuju halaman bukti fasilitasnya.
3. Paginasi di tengah, jarak 8 px: "‹ Sebelumnya", nomor halaman 44 px, "Berikutnya ›". Halaman aktif berlatar `tinta` dengan teks putih dan `aria-current="page"`. Lainnya berlatar `latar` dengan garis `garis-kontrol`. Bungkus dengan `<nav aria-label="Halaman riwayat">`.

### HP

Tanpa `AppBar`. Isi dengan padding 16 px dan jarak 16 px:

1. Identitas: avatar 52 px, nama `text-judul-3 font-extrabold`, "14 laporan · 11 terverifikasi" `font-angka text-kecil text-teks-sekunder`.
2. Ringkasan profil: kotak `rounded-kontrol` berlatar `latar`, padding 16 px. Ikon alat bantu 24 px `primer`, "Kursi roda manual" `text-isi font-bold`, "≤ 3 cm · ≥ 80 cm" `font-angka text-kecil text-teks-sekunder`, dan tautan "Ubah" di kanan.
3. `<h1>` "Riwayat kontribusi" `text-judul-3 font-extrabold`.
4. Kartu laporan bertumpuk, masing-masing padding 16 px, jarak 8 px: nama tempat dan tanggal singkat ("26 Nov"), fasilitas, lalu `LabelStatusLaporan`.
5. `NavBawah` dengan item Saya aktif.

## Moderasi `/moderasi`

Desktop saja. Di layar di bawah `lg`, tampilkan antrean saja, dan buka tinjauan di halaman terpisah.

### Desktop

Dua panel setinggi sisa layar.

**Antrean**, lebar 440 px, berlatar `latar`, padding 24 px 24 px 24 px 32 px, jarak 12 px, menggulir sendiri:

1. `<h1>` "Antrean moderasi" `text-judul-1`, "23 laporan menunggu · 4 ditandai AI" `text-isi text-teks-sekunder`.
2. Item antrean: kartu `rounded-kontrol` padding 16 px, jarak 8 px. Nama tempat `font-judul font-bold text-isi` dan waktu `font-angka text-mini text-teks-sekunder` di satu baris, lalu "Lebar pintu · 90 cm" `text-kecil text-teks-sekunder`, lalu tanda dengan ikon 16 px dan label `text-kecil font-bold`. Item terpilih berlatar `primer-muda` dengan `aria-current="true"`, lainnya berlatar `latar` dengan garis `garis-dekoratif`.

   | Tanda | Ikon | Warna |
   |---|---|---|
   | AI cocok | `scan-eye` | `sukses` |
   | Bertentangan | `git-compare` | `bahaya` |
   | Tanpa foto | `image-off` | `peringatan` |

**Tinjauan**, mengisi sisa lebar, padding 32 px 104 px 32 px 48 px, jarak 20 px:

1. `<h2>` "Lebar pintu · Perpustakaan UGM" `text-judul-1`, "oleh Nayla T. · 14 laporan, 11 terverifikasi" `text-isi text-teks-sekunder`.
2. Dua kolom dengan jarak 24 px:
   - Foto bukti selebar 464 px, `rounded-kartu`, `GambarTempat` dengan kotak deteksi.
   - Perbandingan, lebar 360 px, jarak 16 px:
     1. Tabel kunci dan nilai dalam kotak `rounded-kartu` berlatar `latar`, padding 8 px 20 px, baris setinggi 42 px: "Dilaporkan" "90 cm", "Data sebelumnya" "88 cm (2 bln lalu)", "Deteksi AI" "pintu 94%", "Selisih" "+2 cm · wajar". Nilai `font-angka font-semibold text-kecil`. Deteksi AI dan selisih yang wajar berwarna `sukses`, data sebelumnya `teks-sekunder`.
     2. `KolomIsian` "Catatan untuk pelapor (wajib jika ditolak)" dengan placeholder "Contoh: foto tidak menunjukkan pintu".
     3. Aksi dua tombol sama lebar: tombol "Tolak" dengan ikon `x` (latar `latar`, garis dan teks `bahaya`) dan `Tombol` primer "Setujui". Tombol "Tolak" sebaiknya ditambahkan sebagai varian `bahaya` di `Tombol`.
     4. "Pintasan keyboard: A setujui · R tolak · J/K pindah laporan" `font-angka text-mini text-teks-sekunder`.

### Keadaan: laporan yang ditandai dan ubah data tempat

**Panel tanda**, menggantikan perbandingan saat laporan ditandai. Kotak `permukaan` `rounded-kartu`, padding 24 px, jarak 16 px:

1. Judul "Lift · Stasiun Tugu" `text-judul-2 font-extrabold`, lalu alasan tinjau sebagai pil `bahaya-latar` berteks `bahaya`: "Ditandai pengguna (2)" dengan ikon `flag` dan "Deteksi bertentangan" dengan ikon `git-compare`.
2. Daftar tanda dalam kotak `rounded-kartu` berlatar `latar`. Setiap tanda padding 16 px: nama pelapor `text-isi font-bold`, tanggal `font-angka text-kecil`, tombol teks "Abaikan tanda" dengan ikon `eye-off` di kanan, lalu alasan `text-isi`.
3. Aksi dua tombol sama lebar: "Tolak laporan" (gaya tolak) dan `Tombol` sekunder "Tetap setujui".

**Panel ubah tempat**: kotak `permukaan` `rounded-kartu`, padding 24 px, jarak 20 px. Judul "Ubah data tempat" `text-judul-2 font-extrabold`, sub "Perbaiki nama atau alamat dari OpenStreetMap yang keliru. Minimal satu kolom diubah.", tiga `KolomIsian`: "Nama tempat", "Kategori" berupa `<select>`, "Alamat". Aksi rata kanan: `Tombol` teks "Batal" dan `Tombol` primer "Simpan perubahan".

## Halaman tidak ditemukan

`HeaderDesktop` di desktop. Isi di tengah layar, jarak 20 px:

1. "404" `font-angka font-semibold text-judul-3 text-primer`.
2. `<h1>` "Halaman ini tidak bisa kami temukan." `text-judul-besar`, di HP `text-judul-1`.
3. "Mungkin tautannya salah atau tempatnya sudah dihapus. Coba cari dari beranda." `text-judul-3 font-isi font-normal text-teks-sekunder`.
4. `Tombol` primer "Ke beranda" dan `Tombol` sekunder "Cari tempat".

Di HP, tampilkan `NavBawah` dan susun tombol bertumpuk penuh lebar.
