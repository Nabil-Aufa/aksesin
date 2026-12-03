import { describe, expect, it } from 'vitest'
import { hitungKesesuaian, ProfilPengguna, DataFasilitasTempat } from './skor-kesesuaian'

describe('Algoritma Skor Kesesuaian (K1 - K9)', () => {
  const WAKTU_UJI = '2026-10-09T00:00:00.000Z'
  const CONFIDENCE_DEFAULT = 0.8

  const profilUtama: ProfilPengguna = {
    tinggiUndakanMaksCm: 3,
    lebarPintuMinCm: 80,
    butuhRamp: true,
    butuhJalurBebasTangga: true,
    butuhToiletAksesibel: true,
    butuhParkirAksesibel: true,
  }

  it('K1: Semua tersedia, undakan 0 cm, pintu 90 cm', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      parkir_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(100)
    expect(res.kategori).toBe('sesuai')
    expect(res.kelengkapan).toBe(1.0)
    expect(res.jumlahTerpenuhi).toBe(6)
    expect(res.dihitungPada).toBe(WAKTU_UJI)
  })

  it('K2: Toilet tidak tersedia', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tidak_tersedia', confidenceEfektif: 0.6 },
      parkir_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(39)
    expect(res.kategori).toBe('tidak_sesuai')
    expect(res.kelengkapan).toBe(1.0)
    expect(res.jumlahTerpenuhi).toBe(5)
  })

  it('K3: Toilet tidak diketahui dan parkir terbatas', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tidak_diketahui', confidenceEfektif: CONFIDENCE_DEFAULT },
      parkir_aksesibel: { status: 'terbatas', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(81)
    expect(res.kategori).toBe('sebagian_sesuai')
    expect(res.kelengkapan).toBe(0.85)
    expect(res.jumlahTerpenuhi).toBe(4)
  })

  it('K4: Undakan 5 cm (melebihi batas 3 cm)', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 5, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      parkir_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(39)
    expect(res.kategori).toBe('tidak_sesuai')
    expect(res.kelengkapan).toBe(1.0)
    expect(res.jumlahTerpenuhi).toBe(5)

    const aksesKriteria = res.kriteria.find((k) => k.kode === 'akses_masuk')
    expect(aksesKriteria?.syarat).toBe('Undakan maksimal 3 cm')
    expect(aksesKriteria?.kondisiTempat).toBe('Undakan 5 cm')
  })

  it('K5: Toilet confidence 0.20 (kepercayaan rendah)', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tidak_tersedia', confidenceEfektif: 0.2 },
      parkir_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(85)
    expect(res.kategori).toBe('sebagian_sesuai')
    expect(res.kelengkapan).toBe(0.85)
    expect(res.jumlahTerpenuhi).toBe(5)

    const toiletKriteria = res.kriteria.find((k) => k.kode === 'toilet_aksesibel')
    expect(toiletKriteria?.kepercayaanRendah).toBe(true)
    expect(toiletKriteria?.hasil).toBe('tidak_diketahui')
    expect(toiletKriteria?.kondisiTempat).toBe('Tidak tersedia')
  })

  it('Fasilitas tanpa data tidak ditandai kepercayaan rendah', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tidak_diketahui', nilaiNumerik: null, confidenceEfektif: 0 },
      ramp: { status: 'tidak_diketahui', confidenceEfektif: 0 },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    for (const kode of ['lebar_pintu', 'ramp'] as const) {
      const kriteria = res.kriteria.find((k) => k.kode === kode)
      expect(kriteria?.kepercayaanRendah).toBe(false)
      expect(kriteria?.hasil).toBe('tidak_diketahui')
      expect(kriteria?.kondisiTempat).toBe('Belum diketahui')
    }
  })

  it('K6: Hanya akses masuk dan pintu yang diketahui', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 90, confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBeNull()
    expect(res.kategori).toBe('belum_cukup_data')
    expect(res.kelengkapan).toBe(0.46)
    expect(res.jumlahTerpenuhi).toBe(2)
  })

  it('K7: Banyak fasilitas terbatas dan tidak diketahui', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'terbatas', confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 85, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'terbatas', confidenceEfektif: CONFIDENCE_DEFAULT },
      parkir_aksesibel: { status: 'terbatas', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(46)
    expect(res.kategori).toBe('kurang_sesuai')
    expect(res.kelengkapan).toBe(0.69)
    expect(res.jumlahTerpenuhi).toBe(1)
  })

  it('K8: Pintu 78 cm (kurang dari batas min 80 cm)', () => {
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tersedia', nilaiNumerik: 78, confidenceEfektif: CONFIDENCE_DEFAULT },
      ramp: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      jalur_bebas_tangga: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      toilet_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
      parkir_aksesibel: { status: 'tersedia', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilUtama, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(39)
    expect(res.kategori).toBe('tidak_sesuai')
    expect(res.kelengkapan).toBe(1.0)
    expect(res.jumlahTerpenuhi).toBe(5)

    const pintuKriteria = res.kriteria.find((k) => k.kode === 'lebar_pintu')
    expect(pintuKriteria?.syarat).toBe('Lebar pintu minimal 80 cm')
    expect(pintuKriteria?.kondisiTempat).toBe('Lebar pintu 78 cm')
  })

  it('K9: Profil lain (undakan max 2 cm, pintu min 75 cm)', () => {
    const profilK9: ProfilPengguna = {
      tinggiUndakanMaksCm: 2,
      lebarPintuMinCm: 75,
    }
    const fasilitas: DataFasilitasTempat = {
      akses_masuk: { status: 'tersedia', nilaiNumerik: 0, confidenceEfektif: CONFIDENCE_DEFAULT },
      lebar_pintu: { status: 'tidak_diketahui', confidenceEfektif: CONFIDENCE_DEFAULT },
    }
    const res = hitungKesesuaian(profilK9, fasilitas, WAKTU_UJI)
    expect(res.skor).toBe(50)
    expect(res.kategori).toBe('sebagian_sesuai')
    expect(res.kelengkapan).toBe(0.5)
    expect(res.jumlahTerpenuhi).toBe(1)
  })
})
