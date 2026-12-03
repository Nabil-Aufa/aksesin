# Dokumen Perencanaan Aksesin

Folder ini berisi seluruh rencana teknis pengembangan Aksesin. Setiap anggota wajib membaca dokumen yang relevan sebelum mengambil issue, supaya keputusan desain yang sudah disepakati tidak perlu dibahas ulang dan hasil kerja antaranggota tetap cocok satu sama lain.

Folder ini sengaja dikecualikan dari GitHub Page, sehingga hanya terbaca lewat repositori.

## Daftar dokumen

| No | Dokumen | Isi |
|---|---|---|
| 1 | [Arsitektur Sistem](01-arsitektur.md) | Komponen sistem, alur data, struktur folder, variabel lingkungan, deployment |
| 2 | [Konvensi Kerja](02-konvensi-kerja.md) | Alur Git, penamaan branch, format commit, pull request, definisi selesai, gaya kode |
| 3 | [Skema Basis Data](03-skema-basis-data.md) | Tabel, tipe data, relasi, hak akses baris, penyimpanan foto |
| 4 | [Kontrak API](04-kontrak-api.md) | Endpoint aplikasi web dan layanan deteksi AI beserta format permintaan dan respons |
| 5 | [Algoritma Penilaian](05-algoritma-penilaian.md) | Rumus skor kesesuaian dan Accessibility Confidence beserta kasus uji |
| 6 | [Rencana Sprint](06-rencana-sprint.md) | Jadwal, pembagian issue per sprint, prioritas, dependensi |
| 7 | [Panduan Antarmuka](07-panduan-antarmuka.md) | Warna, tipografi, komponen, standar aksesibilitas antarmuka |
| 8 | [Pipeline AI](08-pipeline-ai.md) | Dataset, anotasi, pelatihan, evaluasi, layanan deteksi |
| 9 | [Perbandingan Model](09-perbandingan-model.md) | Akurasi, waktu, dan memori model siap pakai dibandingkan dengan model hasil transfer learning |
| 10 | [Pengujian Berbasis Persona](10-pengujian-persona.md) | Hasil pengujian tiga persona pengguna kursi roda, evaluasi heuristik, dan usulan perubahan algoritma penilaian |
| - | [Proposal Aksesin](Aksesin_proposal_edited.md) | Latar belakang, fitur, analisis kompetitor |

## Urutan baca per peran

Semua anggota membaca dokumen 1, 2, dan 6 terlebih dahulu. Setelah itu:

| Anggota | Peran | Dokumen utama |
|---|---|---|
| Nabil Aufa Danaputra | Project manager, AI engineer | 4 (bagian layanan AI), 8, 9 |
| Nayla Thalita | UI/UX, cloud engineer | 3, 7, lalu 4 untuk halaman yang memanggil API |
| Gilbert S. H. Nainggolan | Software engineer | 3, 4, 5 |

## Cara memakai dokumen saat mengerjakan issue

1. Buka issue di papan proyek, lihat nomornya.
2. Cari nomor issue tersebut di [Rencana Sprint](06-rencana-sprint.md) untuk mengetahui sprint, prioritas, dan dependensinya.
3. Buka dokumen modul yang ditunjuk. Setiap issue memiliki bagian kriteria penerimaan.
4. Issue dianggap selesai hanya jika seluruh kriteria penerimaan terpenuhi dan definisi selesai di [Konvensi Kerja](02-konvensi-kerja.md) terpenuhi.

## Catatan keputusan

Keputusan berikut sudah disepakati. Perubahan terhadap salah satunya harus dibahas bersama dan dicatat di tabel ini.

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 10 Sep 2026 | Metodologi Agile dengan sprint dua mingguan | Spesifikasi fitur AI bergantung hasil eksperimen |
| 10 Sep 2026 | Stack Next.js, Supabase, FastAPI | Autentikasi dan penyimpanan tidak perlu dibangun dari nol, backend yang dibangun sendiri difokuskan pada layanan AI |
| 10 Sep 2026 | Strategi AI hybrid: model sendiri dan vision API | Model sendiri menjadi nilai tambah, vision API menjadi cadangan dan pembanding |
| 17 Sep 2026 | Vision API dipasang lebih dahulu, model sendiri menyusul setelah UTS | MVP utuh dapat didemokan sebelum UTS tanpa menunggu pelatihan model |
| 17 Sep 2026 | Pengerjaan di branch NIU masing-masing, satu pull request per issue dengan satu review, merge commit | Kontribusi tiap anggota terkumpul di branch miliknya, dan merge commit mempertahankan riwayat commit setiap anggota |
| 17 Sep 2026 | Skor kesesuaian memakai syarat wajib dan bobot | Tempat yang tidak dapat dimasuki tidak boleh mendapat skor tinggi |
| 17 Sep 2026 | Target pengembangan selesai 15 November 2026 | Menyisakan jeda sekitar tiga minggu sebelum UAS Desember |
| 17 Sep 2026 | Komentar kode hanya untuk hal yang tidak dapat dijelaskan lewat nama | Kode harus terbaca dari penamaan |
| 10 Okt 2026 | Dataset AI disusun dari tiga dataset publik berlisensi terbuka, tanpa foto sendiri | Pengumpulan dan pelabelan foto sendiri terlalu lama untuk jadwal proyek |
| 10 Okt 2026 | Detektor AI memakai *transfer learning*: DINOv2 dan OWL-ViT sebagai pengekstrak fitur yang dibekukan, dengan kepala klasifikasi yang dilatih sendiri. Vision API dan YOLO tidak lagi dipakai | Tanpa biaya penyedia dan tanpa GPU, akurasinya terukur pada dataset Aksesin, dan kepala klasifikasi dapat dilatih ulang di laptop |
| 10 Okt 2026 | Hosting: Vercel untuk web, Supabase untuk data, Azure Container Apps untuk layanan AI. Jika Azure tidak tersedia, layanan AI dijalankan di laptop dengan Cloudflare Tunnel untuk pengujian, lalu Hugging Face Spaces untuk produksi | Railway tidak dipakai lagi. Azure dipakai untuk komponen yang memerlukan infrastruktur kontainer, sedangkan layanan lain memakai paket gratis |
| 10 Okt 2026 | Persetujuan review tidak lagi wajib, pull request digabung setelah CI hijau | Mempercepat alur kerja tim, pemeriksaan menyeluruh dilakukan lewat smoke test menjelang rilis |
| 3 Des 2026 | Pengujian #34 memakai persona dan evaluasi heuristik, bukan sesi langsung bersama pengguna kursi roda | Peserta tidak berhasil didapat dan tenggat proyek sudah dekat |
| 3 Des 2026 | Foto laporan data demo #41 boleh memakai foto berlisensi terbuka dengan sumber dicatat | Tenggat proyek sudah dekat, sejalan dengan keputusan dataset AI 10 Oktober |
| 3 Des 2026 | Produksi memakai `MODE_DETEKSI=gabungan` dengan `aksesin-gabungan-v1` | AUC lebih tinggi dari CLIP dan OWL-ViT di keempat kelas, terutama `ramp` dan `tangga`, dengan waktu per foto setara. Lihat [Perbandingan Model](09-perbandingan-model.md) |
| 3 Des 2026 | Kepala klasifikasi diganti ke `aksesin-gabungan-v2`, dilatih dengan tambahan 354 foto pintu masuk dan dinilai pada set uji foto pintu masuk | AUC v2 lebih tinggi dari v1 di set uji untuk `ramp`, `tangga`, dan `pintu`, tanpa penurunan di dataset lama. Lihat [Pipeline AI](08-pipeline-ai.md#set-uji-foto-pintu-masuk) |
| 3 Des 2026 | Produksi pindah ke VM Azure: aplikasi web dan layanan AI dalam satu VM dengan Docker Compose dan Caddy, beralamat `20.255.77.125.sslip.io`. Vercel dan Azure Container Apps menjadi cadangan | Mata kuliah mensyaratkan hosting IaaS. sslip.io memberi nama domain dari alamat IP sehingga HTTPS dapat dipakai tanpa membeli domain |
| 4 Des 2026 | DINOv2-large tidak dipakai | AUC di set uji tidak lebih baik dari v2, sedangkan waktu deteksi naik. Lihat [Pipeline AI](08-pipeline-ai.md#pengembangan-berikutnya) |
