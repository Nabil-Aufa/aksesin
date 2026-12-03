# Deploy ke VM (IaaS)

Aksesin dijalankan di satu VM Linux dengan Docker Compose. Basis data, Auth, dan Storage tetap memakai Supabase.

| Container | Isi | Port |
|---|---|---|
| `web` | Next.js dari `web/Dockerfile` (`next build` lalu `next start`) | 3000, hanya di jaringan internal |
| `ai` | Layanan deteksi dari image GHCR (`AI_IMAGE`), mode `gabungan` | 8000, hanya di jaringan internal |
| `caddy` | Reverse proxy ke `web` dengan sertifikat HTTPS otomatis dari Let's Encrypt | 80 dan 443 |

Web memanggil layanan AI lewat jaringan internal (`http://ai:8000`), jadi layanan AI tidak terbuka ke internet.

## VM yang dipakai

Dibuat pada 3 Desember 2026 di subscription Azure for Students.

| Pengaturan | Nilai |
|---|---|
| Resource group dan nama | `aksesin-vm`, `aksesin` |
| Region | East Asia |
| Ukuran | Standard_B2as_v2 (2 vCPU, 8 GiB), sekitar US$0,105 per jam |
| Image | Ubuntu Server 24.04 LTS |
| Disk | 30 GiB Standard SSD |
| Port masuk | 22 (SSH key), 80, 443 |
| Alamat | `https://20.255.77.125.sslip.io` |

`sslip.io` mengarahkan nama tersebut ke IP di dalamnya, sehingga Caddy bisa mendapat sertifikat tanpa perlu domain sendiri.

Ukuran 8 GiB dipilih karena layanan AI di Container Apps memakai 4 GiB. Setelah satu deteksi, pemakaian sebenarnya di VM sekitar 500 MiB untuk `ai` dan 180 MiB untuk `web`. Subscription Azure for Students tidak mengizinkan semua ukuran: di East Asia dan Indonesia Central, Standard_D2s_v3 dan B2ms ditolak dengan `NotAvailableForSubscription`, sedangkan B2as_v2 tersedia.

## Memasang dari awal

1. Salin `web/` dan `deploy/` ke VM, misalnya ke `~/aksesin`.
2. Salin `deploy/.env.example` menjadi `deploy/.env` lalu isi. `AI_API_KEY` dipakai web dan layanan AI sekaligus, jadi nilainya bebas asalkan sama di keduanya. File ini tidak di-commit.
3. Jalankan `bash deploy/pasang-vm.sh`. Skrip memasang Docker, menambah swap 4 GiB, lalu menjalankan `docker compose up -d --build`. Pemasangan pertama sekitar 10 menit.

Container memakai `restart: unless-stopped`, jadi ikut menyala lagi saat VM dinyalakan ulang.

## Memperbarui

Kode web terbaru:

```bash
cd ~/aksesin/deploy
sudo docker compose up -d --build web
```

Image AI baru: isi `AI_IMAGE=ghcr.io/nabil-aufa/aksesin-ai:sha-<commit>` di `deploy/.env`, lalu jalankan `sudo docker compose up -d ai`.

Ganti domain: ubah `DOMAIN` di `deploy/.env`, lalu jalankan `sudo docker compose up -d caddy`.

## Biaya

VM ditagih selama menyala. Setelah tidak dipakai, hentikan lewat Azure Portal (VM `aksesin`, **Stop**) supaya biaya CPU dan memori berhenti. Disk dan IP publik tetap ditagih beberapa sen per hari sampai resource group dihapus.
