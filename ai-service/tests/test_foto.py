import io

import pytest
from PIL import Image

from app.foto import ukuran_tampilan
from app.galat import GalatAplikasi

TAG_ORIENTASI = 0x0112


def jpeg(lebar: int, tinggi: int, orientasi: int | None = None) -> bytes:
    gambar = Image.new("RGB", (lebar, tinggi))
    exif = Image.Exif()
    if orientasi is not None:
        exif[TAG_ORIENTASI] = orientasi
    keluaran = io.BytesIO()
    gambar.save(keluaran, format="JPEG", exif=exif)
    return keluaran.getvalue()


def test_ukuran_tanpa_orientasi_exif():
    assert ukuran_tampilan(jpeg(400, 300)) == (400, 300)


@pytest.mark.parametrize("orientasi", [6, 8])
def test_foto_tegak_dari_hp_lebar_dan_tinggi_ditukar(orientasi: int):
    assert ukuran_tampilan(jpeg(400, 300, orientasi)) == (300, 400)


def test_berkas_bukan_gambar_ditolak():
    with pytest.raises(GalatAplikasi):
        ukuran_tampilan(b"bukan gambar")
