# Deployment layanan AI Aksesin di Azure

Layanan AI Aksesin berjalan di Azure Container Apps, region East Asia, memakai subscription Azure for Students.

## Arsitektur

- Frontend: Vercel
- Database, Auth, dan Storage: Supabase
- Layanan AI: Azure Container Apps
- Registry image: GitHub Container Registry (GHCR), dibangun otomatis oleh GitHub Actions

## Konfigurasi Azure Container Apps

| Pengaturan | Nilai |
|---|---|
| Subscription | Azure for Students |
| Resource group | `aksesin-rg` |
| Region | East Asia |
| Container Apps environment | `aksesin-env`, tanpa penyimpanan log |
| Container app | `aksesin-ai` |
| Workload profile | Consumption |
| CPU dan memori | 0.5 vCPU, 1 GiB |
| Replika | minimum 0, maksimum 1 |
| Ingress | HTTP, menerima traffic dari mana saja |
| Target port | 8000 |

## Image

Workflow `.github/workflows/build-ai.yml` membangun image dari `ai-service/`:

- Pull request yang mengubah `ai-service/`: image hanya dibangun untuk memastikan Dockerfile berhasil, tidak di-push.
- Push ke `main` yang mengubah `ai-service/`: image di-push ke `ghcr.io/nabil-aufa/aksesin-ai` dengan tag `sha-<7 karakter commit>` dan `latest`.

Container app tidak menarik image baru secara otomatis. Setelah workflow selesai, perbarui container app lewat portal:

1. Buka container app `aksesin-ai`, lalu **App**, **Containers**, **Edit and deploy**.
2. Biarkan **Name / suffix** kosong. Environment Express menolak revision dengan nama buatan sendiri.
3. Pilih container `aksesin-ai`, klik **Edit**, lalu ganti **Image and tag** ke tag `sha-...` yang tertulis di ringkasan workflow.
4. Klik **Save**, lalu **Create**. Azure membuat revision baru dan memindahkan traffic ke sana.

Pakai tag `sha-...`, bukan `latest`, supaya setiap revision dapat ditelusuri ke commit asalnya.

### Peralihan dari Docker Hub

Selesai pada 2 Desember 2026. Container app kini menarik `ghcr.io/nabil-aufa/aksesin-ai:latest`, yang isinya sama dengan `sha-cd60de9` (hasil merge #55). Revision berikutnya memakai tag `sha-...` sesuai langkah di atas. Image Docker Hub `docker.io/naylathalita/aksesin-ai` tidak dipakai lagi.

Package `aksesin-ai` di GHCR sudah publik, sehingga container app dapat menariknya tanpa kredensial registry. Pada formulir container, **Image source** diisi **Docker Hub or other registries**, **Image type** **Public**, dan **Registry login server** `ghcr.io`.

## Variabel lingkungan

| Nama | Nilai |
|---|---|
| `MODE_DETEKSI` | `sementara`, diganti `gabungan` setelah #50 di-merge |
| `API_KEY` | Rahasia, dibagikan lewat jalur pribadi. Nilainya sama dengan `AI_SERVICE_API_KEY` di Vercel |

## URL

`https://aksesin-ai.calmmeadow-60d56fcc.eastasia.azurecontainerapps.io`

## Pemeriksaan kesehatan

`GET /kesehatan` mengembalikan:

```json
{
  "status": "ok",
  "mode": "sementara",
  "versiModel": "sementara-v0"
}
```

Karena replika minimum 0, permintaan pertama setelah layanan tidak dipakai bisa memakan beberapa detik.

`POST /deteksi` tanpa header `X-Api-Key` yang benar mengembalikan 401 `TIDAK_TERAUTENTIKASI`.

## Saat detektor gabungan (#50) di-merge

Konfigurasi di atas hanya cukup untuk `MODE_DETEKSI=sementara`, yang tidak memuat model. Detektor gabungan memuat PyTorch beserta DINOv2 dan OWL-ViT, yang tidak muat di 1 GiB. Setelah #50 di-merge dan image barunya selesai dibangun:

1. Lewat **Edit and deploy**, ganti image ke tag `sha-...` hasil merge #50.
2. Ubah **CPU and memory** menjadi **2 vCPU, 4 Gi**. Profil Consumption mengizinkan sampai 4 vCPU dan 8 GiB per container.
3. Ubah `MODE_DETEKSI` menjadi `gabungan`, lalu buat revision baru.
4. Pastikan `GET /kesehatan` menampilkan `"mode": "gabungan"`, lalu perbarui contoh respons dan tabel konfigurasi di dokumen ini.

Dengan replika minimum 0, permintaan pertama setelah layanan diam akan lebih lama karena image lebih besar dan model harus dimuat ke memori. Sebelum demo, kirim satu permintaan ke `/kesehatan` atau naikkan replika minimum ke 1 sementara. Biaya dihitung per detik pemakaian CPU dan memori, jadi ukuran yang lebih besar menghabiskan kredit lebih cepat saat layanan aktif.

## Catatan

- Subscription Azure for Students hanya boleh membuat resource di region `indonesiacentral`, `malaysiawest`, `eastasia`, `indiasouthcentral`, dan `australiaeast`. Daftarnya terlihat di Policy, Assignments, "Allowed resource deployment regions".
- Environment Container Apps jenis Express tidak mendukung log ke Azure Monitor. Saat membuat environment, pilih **Don't save logs** di tab Monitoring. Log tetap bisa dilihat langsung lewat Log stream.
- Environment Express tidak mendukung nama revision buatan sendiri. Jika **Name / suffix** diisi, pembuatan revision gagal dengan pesan "Revision Suffix is not supported for container app 'aksesin-ai' on express environments".
- Ingress harus diatur **Accepting traffic from anywhere**. Jika masih "Limited to Container Apps Environment", semua permintaan dari luar dijawab 404 `{"error":"Not found"}`.
