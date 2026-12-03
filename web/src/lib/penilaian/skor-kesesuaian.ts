import type { KategoriKesesuaian, StatusFasilitas } from '@/types/status'
import type { KodeFitur } from '@/types/tempat'
import type { HasilKriteria, HasilPenilaian, RincianKriteria } from '@/types/penilaian'

export type {
  KodeFitur,
  StatusFasilitas,
  HasilKriteria,
  KategoriKesesuaian,
  RincianKriteria,
  HasilPenilaian,
}

export interface ProfilPengguna {
  tinggiUndakanMaksCm?: number
  lebarPintuMinCm?: number
  butuhRamp?: boolean
  butuhJalurBebasTangga?: boolean
  butuhToiletAksesibel?: boolean
  butuhLift?: boolean
  butuhParkirAksesibel?: boolean
}

export interface FasilitasTempat {
  status: StatusFasilitas
  nilaiNumerik?: number | null
  confidenceEfektif: number
}

export type DataFasilitasTempat = Partial<Record<KodeFitur, FasilitasTempat>>

const DEFAULT_TINGGI_UNDAKAN_MAKS = 3
const DEFAULT_LEBAR_PINTU_MIN = 80

const AMBANG_CONFIDENCE_MINIMUM = 0.25
const BATAS_SKOR_TIDAK_SESUAI = 39
const BATAS_KELENGKAPAN_MINIMUM = 0.5
const BATAS_SKOR_SESUAI = 80
const BATAS_SKOR_SEBAGIAN_SESUAI = 50

const METADATA_FITUR: Record<KodeFitur, { nama: string; bobot: number }> = {
  akses_masuk: { nama: 'Akses Masuk', bobot: 3 },
  lebar_pintu: { nama: 'Lebar Pintu', bobot: 3 },
  ramp: { nama: 'Ramp', bobot: 2 },
  jalur_bebas_tangga: { nama: 'Jalur Bebas Tangga', bobot: 2 },
  toilet_aksesibel: { nama: 'Toilet Aksesibel', bobot: 2 },
  lift: { nama: 'Lift', bobot: 1 },
  parkir_aksesibel: { nama: 'Parkir Aksesibel', bobot: 1 },
}

export function hitungKesesuaian(
  profil: ProfilPengguna,
  fasilitas: DataFasilitasTempat,
  dihitungPada: string
): HasilPenilaian {
  const kriteriaList: RincianKriteria[] = []

  const fiturBerlaku: KodeFitur[] = ['akses_masuk', 'lebar_pintu']
  if (profil.butuhRamp) fiturBerlaku.push('ramp')
  if (profil.butuhJalurBebasTangga) fiturBerlaku.push('jalur_bebas_tangga')
  if (profil.butuhToiletAksesibel) fiturBerlaku.push('toilet_aksesibel')
  if (profil.butuhLift) fiturBerlaku.push('lift')
  if (profil.butuhParkirAksesibel) fiturBerlaku.push('parkir_aksesibel')

  let bobotTotal = 0
  let bobotDiketahui = 0
  let totalBobotNilai = 0
  let jumlahTerpenuhi = 0

  const tinggiUndakanMaks = profil.tinggiUndakanMaksCm ?? DEFAULT_TINGGI_UNDAKAN_MAKS
  const lebarPintuMin = profil.lebarPintuMinCm ?? DEFAULT_LEBAR_PINTU_MIN

  for (const kode of fiturBerlaku) {
    const meta = METADATA_FITUR[kode]
    const data = fasilitas[kode]
    const status = data?.status ?? 'tidak_diketahui'
    const nilaiNumerik = data?.nilaiNumerik
    const confidence = data?.confidenceEfektif ?? 0

    let hasil: HasilKriteria = 'tidak_diketahui'
    let kepercayaanRendah = false

    // Fasilitas tanpa data (status tidak_diketahui) bukan data berkepercayaan rendah, jadi tidak ditandai.
    if (data && status !== 'tidak_diketahui' && confidence < AMBANG_CONFIDENCE_MINIMUM) {
      hasil = 'tidak_diketahui'
      kepercayaanRendah = true
    } else if (status === 'tidak_diketahui') {
      hasil = 'tidak_diketahui'
    } else if (status === 'tidak_tersedia') {
      hasil = 'tidak_terpenuhi'
    } else if (kode === 'akses_masuk' && nilaiNumerik != null) {
      hasil = nilaiNumerik <= tinggiUndakanMaks ? 'terpenuhi' : 'tidak_terpenuhi'
    } else if (kode === 'lebar_pintu' && nilaiNumerik == null) {
      hasil = 'tidak_diketahui'
    } else if (kode === 'lebar_pintu' && nilaiNumerik != null) {
      hasil = nilaiNumerik >= lebarPintuMin ? 'terpenuhi' : 'tidak_terpenuhi'
    } else if (status === 'tersedia') {
      hasil = 'terpenuhi'
    } else if (status === 'terbatas') {
      hasil = 'sebagian'
    }

    let syarat = 'Wajib tersedia'
    if (kode === 'akses_masuk') syarat = `Undakan maksimal ${tinggiUndakanMaks} cm`
    if (kode === 'lebar_pintu') syarat = `Lebar pintu minimal ${lebarPintuMin} cm`

    let kondisiTempat = 'Belum diketahui'
    // Untuk data berkepercayaan rendah, status aslinya tetap ditulis supaya tampilan bisa menyebut data yang diabaikan.
    if (kepercayaanRendah || hasil !== 'tidak_diketahui') {
      if (kode === 'akses_masuk' && nilaiNumerik != null) {
        kondisiTempat = nilaiNumerik === 0 ? 'Tanpa undakan' : `Undakan ${nilaiNumerik} cm`
      } else if (kode === 'lebar_pintu' && nilaiNumerik != null) {
        kondisiTempat = `Lebar pintu ${nilaiNumerik} cm`
      } else if (status === 'tersedia') {
        kondisiTempat = 'Tersedia'
      } else if (status === 'terbatas') {
        kondisiTempat = 'Terbatas'
      } else if (status === 'tidak_tersedia') {
        kondisiTempat = 'Tidak tersedia'
      }
    }

    let nilaiNumerikHasil = 0
    if (hasil === 'terpenuhi') {
      nilaiNumerikHasil = 1
      jumlahTerpenuhi++
    } else if (hasil === 'sebagian') {
      nilaiNumerikHasil = 0.5
    }

    bobotTotal += meta.bobot
    if (hasil !== 'tidak_diketahui') {
      bobotDiketahui += meta.bobot
      totalBobotNilai += meta.bobot * nilaiNumerikHasil
    }

    kriteriaList.push({
      kode,
      nama: meta.nama,
      bobot: meta.bobot,
      hasil,
      syarat,
      kondisiTempat,
      kepercayaanRendah,
    })
  }

  const kelengkapan = Number((bobotDiketahui / bobotTotal).toFixed(2))
  const skorMentah = (100 * totalBobotNilai) / bobotTotal
  const skorBulat = Math.round(skorMentah)

  let kategori: KategoriKesesuaian = 'kurang_sesuai'
  let skorTampil: number | null = skorBulat

  const adaTidakTerpenuhi = kriteriaList.some((k) => k.hasil === 'tidak_terpenuhi')

  if (adaTidakTerpenuhi) {
    kategori = 'tidak_sesuai'
    skorTampil = Math.min(skorBulat, BATAS_SKOR_TIDAK_SESUAI)
  } else if (kelengkapan < BATAS_KELENGKAPAN_MINIMUM) {
    kategori = 'belum_cukup_data'
    skorTampil = null
  } else if (skorBulat >= BATAS_SKOR_SESUAI && kelengkapan === 1) {
    kategori = 'sesuai'
    skorTampil = skorBulat
  } else if (skorBulat >= BATAS_SKOR_SEBAGIAN_SESUAI) {
    kategori = 'sebagian_sesuai'
    skorTampil = skorBulat
  } else {
    kategori = 'kurang_sesuai'
    skorTampil = skorBulat
  }

  return {
    skor: skorTampil,
    kategori,
    kelengkapan,
    jumlahKebutuhan: fiturBerlaku.length,
    jumlahTerpenuhi,
    kriteria: kriteriaList,
    dihitungPada,
  }
}
