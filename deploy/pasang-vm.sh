#!/usr/bin/env bash
# Dijalankan sekali di VM Ubuntu baru: memasang Docker, swap, lalu menyalakan semua layanan.
set -euo pipefail
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi
# Swap 4 GiB sebagai cadangan saat build Next.js dan saat model AI dimuat.
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
  sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi
cd "$(dirname "$0")"
test -f .env || { echo "deploy/.env belum ada, salin dari .env.example"; exit 1; }
sudo docker compose up -d --build
sudo docker compose ps
