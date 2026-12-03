# Deployment layanan AI Aksesin di Azure

Sejak 3 Desember 2026, produksi berjalan di VM Azure sesuai [`deploy/README.md`](../deploy/README.md). Dokumen ini menjelaskan deployment cadangan layanan AI di Azure Container Apps, region East Asia, memakai subscription Azure for Students.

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
| CPU dan memori | 2 vCPU, 4 GiB |
| Image saat ini | `ghcr.io/nabil-aufa/aksesin-ai:sha-d561dc4` (hasil merge #50) |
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
| `MODE_DETEKSI` | `gabungan`. Nilai `sementara` masih tersedia untuk pengujian tanpa model |
| `API_KEY` | Rahasia, dibagikan lewat jalur pribadi. Nilainya sama dengan `AI_SERVICE_API_KEY` di Vercel |

## URL

`https://aksesin-ai.calmmeadow-60d56fcc.eastasia.azurecontainerapps.io`

## Pemeriksaan kesehatan

`GET /kesehatan` mengembalikan:

```json
{
  "status": "ok",
  "mode": "gabungan",
  "versiModel": "aksesin-gabungan-v2"
}
```

Karena replika minimum 0, permintaan pertama setelah layanan tidak dipakai lebih lambat karena model harus dimuat ke memori. Pada pengujian 3 Desember 2026, `POST /deteksi` dengan satu foto selesai dalam sekitar 2 detik untuk permintaan pertama dan 1–1,5 detik setelahnya. Sebelum demo, kirim satu permintaan ke `/kesehatan` atau naikkan replika minimum ke 1 sementara.

`POST /deteksi` tanpa header `X-Api-Key` yang benar mengembalikan 401 `TIDAK_TERAUTENTIKASI`.

### Peralihan ke detektor gabungan

Selesai pada 3 Desember 2026, setelah #50 di-merge. Detektor gabungan memuat PyTorch beserta DINOv2 dan OWL-ViT, yang tidak muat di ukuran awal 0.5 vCPU dan 1 GiB. Lewat **Edit and deploy**, image diganti ke `sha-d561dc4`, **CPU and memory** dinaikkan ke 2 vCPU dan 4 Gi, dan `MODE_DETEKSI` diubah ke `gabungan`. Formulir container di environment ini mengizinkan 0,25 sampai 4 vCPU dan 0,1 sampai 8 GiB, dengan memori dua kali jumlah vCPU.

Biaya dihitung per detik pemakaian CPU dan memori saat layanan aktif, jadi ukuran ini menghabiskan kredit Azure for Students sekitar empat kali lebih cepat dari sebelumnya. Replika minimum tetap 0 supaya tidak ada biaya saat layanan diam.

## Catatan

- Subscription Azure for Students hanya boleh membuat resource di region `indonesiacentral`, `malaysiawest`, `eastasia`, `indiasouthcentral`, dan `australiaeast`. Daftarnya terlihat di Policy, Assignments, "Allowed resource deployment regions".
- Environment Container Apps jenis Express tidak mendukung log ke Azure Monitor. Saat membuat environment, pilih **Don't save logs** di tab Monitoring. Log tetap bisa dilihat langsung lewat Log stream.
- Environment Express tidak mendukung nama revision buatan sendiri. Jika **Name / suffix** diisi, pembuatan revision gagal dengan pesan "Revision Suffix is not supported for container app 'aksesin-ai' on express environments".
- Ingress harus diatur **Accepting traffic from anywhere**. Jika masih "Limited to Container Apps Environment", semua permintaan dari luar dijawab 404 `{"error":"Not found"}`.
