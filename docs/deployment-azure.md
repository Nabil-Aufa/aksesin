# Deployment layanan AI Aksesin di Azure

Layanan AI Aksesin berjalan di Azure Container Apps, region East Asia, memakai subscription Azure for Students.

## Arsitektur

- Frontend: Vercel
- Database, Auth, dan Storage: Supabase
- Layanan AI: Azure Container Apps
- Registry image: Docker Hub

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

`docker.io/naylathalita/aksesin-ai:latest` (publik, linux/amd64)

## Variabel lingkungan

| Nama | Nilai |
|---|---|
| `MODE_DETEKSI` | `sementara` |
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

## Catatan

- Subscription Azure for Students hanya boleh membuat resource di region `indonesiacentral`, `malaysiawest`, `eastasia`, `indiasouthcentral`, dan `australiaeast`. Daftarnya terlihat di Policy, Assignments, "Allowed resource deployment regions".
- Environment Container Apps jenis Express tidak mendukung log ke Azure Monitor. Saat membuat environment, pilih **Don't save logs** di tab Monitoring. Log tetap bisa dilihat langsung lewat Log stream.
- Ingress harus diatur **Accepting traffic from anywhere**. Jika masih "Limited to Container Apps Environment", semua permintaan dari luar dijawab 404 `{"error":"Not found"}`.
