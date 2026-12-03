# Aksesin

**Navigate Without Barriers**

Aksesin adalah platform berbasis web yang membantu pengguna menemukan dan mengevaluasi aksesibilitas suatu tempat berdasarkan kebutuhan mereka. Pengguna mengisi profil kebutuhan, misalnya tinggi undakan maksimal atau lebar pintu minimal, lalu Aksesin mencocokkan profil itu dengan kondisi fasilitas tempat yang dilaporkan komunitas dan diperiksa dengan AI.

## Tautan

| | Alamat |
|---|---|
| Aplikasi (VM Azure, IaaS) | https://20.255.77.125.sslip.io |
| Cadangan (Vercel) | https://aksesin-gamma.vercel.app |
| GitHub Page | https://nabil-aufa.github.io/aksesin/ |

## Kelompok Aksesin (15)

| Peran | Nama | NIM |
|---|---|---|
| Ketua Kelompok | Nabil Aufa Danaputra | 24/535223/TK/59357 |
| Anggota 1 | Nayla Thalita | 24/535820/TK/59467 |
| Anggota 2 | Gilbert S. H. Nainggolan | 24/543841/TK/60447 |

## Fitur

- Pencarian tempat dari OpenStreetMap, peta interaktif, dan daftar tempat terdekat
- Profil kebutuhan aksesibilitas dan skor kesesuaian per tempat beserta alasannya
- Laporan kondisi fasilitas dengan foto, diperiksa layanan deteksi AI
- Verifikasi setuju dan sanggah antarpengguna, yang menentukan Accessibility Confidence
- Tanda laporan bermasalah dan halaman moderasi
- Riwayat kontribusi pengguna

## Struktur repositori

| Folder | Isi | Teknologi |
|---|---|---|
| [`web/`](web) | Aplikasi web: halaman, API, perhitungan skor kesesuaian | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Leaflet |
| [`ai-service/`](ai-service) | Layanan deteksi ramp, tangga, pintu, dan toilet aksesibel pada foto | FastAPI, PyTorch, DINOv2, OWL-ViT |
| [`supabase/`](supabase) | Migrasi skema, kebijakan Row Level Security, pemicu, dan uji pgTAP | PostgreSQL, PostGIS |
| [`deploy/`](deploy) | Docker Compose dan skrip pemasangan untuk VM | Docker, Caddy |
| [`docs/`](docs) | GitHub Page dan dokumen perencanaan teknis | Markdown |

## Menjalankan di lokal

Aplikasi web:

```bash
cd web
cp .env.example .env.local   # isi nilainya, dibagikan lewat jalur pribadi
npm install
npm run dev                  # http://localhost:3000
```

Layanan deteksi AI:

```bash
cd ai-service
cp .env.example .env         # MODE_DETEKSI=sementara tidak memerlukan model
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Untuk detektor sungguhan (`MODE_DETEKSI=gabungan`), pasang juga `requirements-model.txt`. Langkah lengkapnya ada di [Pipeline AI](docs/plans/08-pipeline-ai.md).

## Pengujian

| Bagian | Perintah |
|---|---|
| Web | `cd web && npm run lint && npm test` |
| Basis data | `supabase db start && supabase test db` |
| Layanan AI | `cd ai-service && pytest -q` |

Semua pengujian ini dijalankan GitHub Actions pada setiap pull request.

## Deployment

| Bagian | Hosting |
|---|---|
| Web dan layanan AI | VM Azure (Ubuntu 24.04, Standard_B2as_v2) dengan Docker Compose, lihat [`deploy/README.md`](deploy/README.md) |
| Basis data, Auth, dan Storage | Supabase |
| Cadangan | Web di Vercel (otomatis dari `main`), layanan AI di Azure Container Apps, lihat [`docs/deployment-azure.md`](docs/deployment-azure.md) |

## Dokumentasi

Rencana teknis ada di [`docs/plans`](docs/plans/README.md): arsitektur, konvensi kerja, skema basis data, kontrak API, algoritma penilaian, rencana sprint, panduan antarmuka, pipeline AI, dan perbandingan model.
