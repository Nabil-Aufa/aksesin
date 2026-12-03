# Perbandingan Model Deteksi

Dokumen ini membandingkan model siap pakai yang dipakai langsung dengan kueri teks (*zero-shot*) dengan model hasil *transfer learning* `aksesin-gabungan-v1`. Hasilnya menjadi dasar pemilihan `MODE_DETEKSI` di produksi.

Issue terkait: #28, #25, #40. Arsitektur dan cara pelatihan ada di [Pipeline AI](08-pipeline-ai.md).

## Model yang dibandingkan

| Model | Cara menilai foto | Dilatih dengan data Aksesin |
|---|---|---|
| CLIP ViT-B/32 | Kemiripan foto dengan kalimat seperti "a photo of a wheelchair ramp" | Tidak |
| OWL-ViT base patch32 | Nilai tertinggi bagian foto terhadap kueri teks setiap kelas | Tidak |
| `aksesin-gabungan-v1` | DINOv2 dan OWL-ViT sebagai pengekstrak fitur, ditambah kepala klasifikasi yang dilatih sendiri | Ya |

## Cara evaluasi

- Ketiga model dinilai pada 513 foto yang sama, yaitu subset evaluasi *zero-shot* yang masih ada di dataset `dataset-2026-10-10`. Hanya foto dengan label kelas bukan `null` yang dihitung.
- Nilai `aksesin-gabungan-v1` diambil dari validasi silang lima lipatan sesuai field `lipatan`, sehingga setiap foto dinilai oleh kepala klasifikasi yang tidak pernah melihatnya saat dilatih.
- Nilai model siap pakai tidak terkalibrasi, sehingga ambang 0,6 tidak bermakna bagi keduanya. Presisi dan recall dilaporkan pada ambang dengan F1 terbaik untuk setiap model. Ambang ini dipilih dari data uji itu sendiri, sehingga hasil model siap pakai sedikit diuntungkan.

## Hasil

### AUC

| Kelas | Foto | Berisi objek | CLIP | OWL-ViT | `aksesin-gabungan-v1` |
|---|---|---|---|---|---|
| `ramp` | 209 | 129 | 0,61 | 0,58 | **0,83** |
| `tangga` | 366 | 198 | 0,65 | 0,79 | **0,92** |
| `pintu` | 160 | 80 | 0,66 | 0,96 | **0,99** |
| `toilet_aksesibel` | 480 | 56 | 0,98 | 0,94 | **0,99** |

### Presisi dan recall pada ambang F1 terbaik

| Kelas | CLIP (P / R) | OWL-ViT (P / R) | `aksesin-gabungan-v1` (P / R) |
|---|---|---|---|
| `ramp` | 0,62 / 1,00 | 0,64 / 0,98 | **0,79 / 0,86** |
| `tangga` | 0,55 / 0,99 | 0,63 / 0,92 | **0,86 / 0,87** |
| `pintu` | 0,50 / 1,00 | 0,94 / 0,93 | **0,95 / 0,99** |
| `toilet_aksesibel` | 0,90 / 0,80 | 0,66 / 0,82 | **0,91 / 0,89** |

Recall CLIP dan OWL-ViT pada `ramp` dan `tangga` mendekati 1,00 karena ambang terbaiknya sangat rendah. Artinya, model menganggap hampir semua foto berisi objek, sehingga presisinya hanya sedikit di atas proporsi foto positif.

Pada ambang 0,6 yang dipakai [Algoritma Penilaian](05-algoritma-penilaian.md#kecocokan-hasil-deteksi-ai), `aksesin-gabungan-v1` memperoleh presisi dan recall sebagai berikut:

| Kelas | Presisi | Recall |
|---|---|---|
| `ramp` | 0,85 | 0,65 |
| `tangga` | 0,83 | 0,87 |
| `pintu` | 0,96 | 0,95 |
| `toilet_aksesibel` | 0,71 | 0,95 |

Hasil pada seluruh 1.536 foto ada di [Pipeline AI](08-pipeline-ai.md#hasil-aksesin-gabungan-v1).

### Waktu dan memori

| Model | Waktu per foto | Memori layanan |
|---|---|---|
| CLIP ViT-B/32 | 0,25 detik | Sekitar 0,6 GB, perkiraan dari ukuran bobot |
| OWL-ViT base patch32 | 1,31 detik | Sekitar 0,6 GB, perkiraan dari ukuran bobot |
| `aksesin-gabungan-v1` | 1,2 detik | Sekitar 1,5 GB, terukur saat layanan berjalan |

Waktu diukur di CPU laptop pengembang (Intel Core i5-13420H) tanpa GPU. `aksesin-gabungan-v1` menjalankan dua model, tetapi waktunya setara OWL-ViT karena DINOv2 hanya memproses foto berukuran 224 x 224 piksel. Kepala klasifikasi hanya berupa perkalian matriks kecil dengan waktu yang dapat diabaikan.

## Contoh foto yang dinilai berbeda

Dari 265 pasangan foto dan kelas yang dinilai berbeda oleh OWL-ViT dan `aksesin-gabungan-v1`, `aksesin-gabungan-v1` benar pada 177 pasangan dan OWL-ViT benar pada 88 pasangan. Enam contoh dengan selisih nilai terbesar:

| No | Foto | Kelas | Label | OWL-ViT | `aksesin-gabungan-v1` | Analisis |
|---|---|---|---|---|---|---|
| 1 | `zenodo_000016469.jpg`, pintu masuk gedung di tepi jalan | `ramp` | Tidak ada | 0,160, salah | 0,06, benar | OWL-ViT menganggap trotoar miring di depan undakan sebagai ramp. Kepala klasifikasi belajar bahwa undakan di depan pintu menandakan tidak ada ramp. |
| 2 | `openimages_d39fa9d42f4fb9dc.jpg`, ruang keluarga dengan tangga lipat | `tangga` | Tidak ada | 0,294, salah | 0,05, benar | Kueri "stairs" cocok dengan anak tangga pada tangga lipat. Kepala klasifikasi melihat seluruh ruangan dan mengenalinya sebagai interior tanpa tangga bangunan. |
| 3 | `openimages_331501edce041613.jpg`, rumah dengan pintu garasi di belakang mobil | `pintu` | Ada | 0,091, salah | 0,84, benar | Pintu garasi tidak mirip pintu biasa dan tertutup mobil. Kepala klasifikasi dilatih dengan banyak contoh pintu dari Open Images, sehingga mengenali bentuk yang tidak umum. |
| 4 | `wikimedia_HK_Central_The_Center_basement_H6_CONET_URA_public_toilets_Sept_2019_SSG_02.jpg`, lorong dengan pintu bersimbol kursi roda | `toilet_aksesibel` | Ada | 0,101, salah | 0,97, benar | Kloset tidak terlihat, hanya pintu dengan simbol kursi roda. OWL-ViT mencari kloset dengan pegangan, sedangkan kepala global mengenali simbol dan suasana toilet umum. |
| 5 | `zenodo_000132964.jpg`, pintu masuk apotek yang rata dengan trotoar | `ramp` | Ada | 0,165, benar | 0,25, salah | Ramp sangat landai dan menyatu dengan lantai. Ini kelemahan utama `ramp` yang dibahas di [Pipeline AI](08-pipeline-ai.md#hasil-aksesin-gabungan-v1). |
| 6 | `wikimedia_Santa-pee_2510241837_.jpg`, orang berkostum di depan urinoir | `toilet_aksesibel` | Tidak ada | 0,079, benar | 0,88, salah | Kepala global menilai suasana toilet umum secara keseluruhan dan tidak membedakan toilet biasa dengan toilet aksesibel. OWL-ViT benar karena tidak menemukan kloset dengan pegangan. |

Contoh 5 dan 6 menunjukkan bahwa `aksesin-gabungan-v1` masih keliru pada ramp yang sangat landai dan pada toilet umum biasa. Karena itu, nilai `ramp` yang rendah tidak dipakai untuk membantah laporan pengguna, dan deteksi AI hanya menjadi bukti pendukung.

## Kesimpulan

- `aksesin-gabungan-v1` unggul di keempat kelas. Peningkatan terbesar ada pada `ramp` (AUC 0,58 menjadi 0,83) dan `tangga` (0,79 menjadi 0,92), yaitu dua kelas yang paling menentukan apakah pengguna kursi roda dapat masuk ke suatu tempat.
- Model siap pakai cukup baik untuk objek yang bentuknya jelas, seperti pintu (OWL-ViT) dan toilet (CLIP), tetapi gagal untuk ramp dan tangga. Bentuk keduanya sangat beragam dan sulit digambarkan dengan satu kalimat.
- Biaya tambahannya kecil. Waktu per foto setara OWL-ViT, memori naik menjadi sekitar 1,5 GB, dan pelatihan ulang cukup dilakukan di laptop tanpa GPU.

**Keputusan:** produksi memakai `MODE_DETEKSI=gabungan`. Versi kepala klasifikasi yang dipakai sejak 3 Desember 2026 adalah `aksesin-gabungan-v2`, yang dibandingkan dengan v1 di [Pipeline AI](08-pipeline-ai.md#set-uji-foto-pintu-masuk). Keputusan ini dicatat di [README dokumen](README.md#catatan-keputusan).

## Reproduksi

Nilai CLIP dan OWL-ViT tersimpan di `aksesin-dataset/skor_clip.json` dan `aksesin-dataset/skor_owlvit.json` di luar repositori. Nilai `aksesin-gabungan-v1` dihasilkan ulang dari fitur tersimpan dengan langkah validasi silang yang sama seperti `python -m pelatihan.latih_kepala`, dengan seed 15.
