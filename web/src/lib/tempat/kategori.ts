// Nilai kategori berasal dari tag OpenStreetMap (amenity, shop, tourism, leisure, office, healthcare, building).
const LABEL_KATEGORI: Record<string, string> = {
  library: "Perpustakaan",
  university: "Universitas",
  college: "Perguruan tinggi",
  school: "Sekolah",
  kindergarten: "Taman kanak-kanak",
  hospital: "Rumah sakit",
  clinic: "Klinik",
  doctors: "Praktik dokter",
  dentist: "Dokter gigi",
  pharmacy: "Apotek",
  conference_centre: "Gedung pertemuan",
  community_centre: "Balai warga",
  place_of_worship: "Tempat ibadah",
  restaurant: "Restoran",
  cafe: "Kafe",
  fast_food: "Makanan cepat saji",
  food_court: "Pujasera",
  bank: "Bank",
  atm: "ATM",
  townhall: "Balai kota",
  police: "Kantor polisi",
  post_office: "Kantor pos",
  marketplace: "Pasar",
  mall: "Mal",
  supermarket: "Supermarket",
  convenience: "Minimarket",
  museum: "Museum",
  gallery: "Galeri",
  attraction: "Tempat wisata",
  hotel: "Hotel",
  park: "Taman",
  sports_centre: "Pusat olahraga",
  stadium: "Stadion",
  theatre: "Teater",
  cinema: "Bioskop",
  station: "Stasiun",
  train_station: "Stasiun kereta",
  bus_station: "Terminal bus",
  parking: "Tempat parkir",
  toilets: "Toilet umum",
  government: "Kantor pemerintah",
  office: "Kantor",
  public: "Gedung publik",
  civic: "Gedung pemerintahan",
  commercial: "Gedung komersial",
  retail: "Toko",
};

export function labelKategori(kategori: string | null): string | null {
  if (!kategori) return null;
  const bersih = kategori.trim().toLowerCase();
  if (LABEL_KATEGORI[bersih]) return LABEL_KATEGORI[bersih];
  // Kategori yang belum dipetakan tetap terbaca, misalnya "bicycle_rental" menjadi "Bicycle rental".
  const teks = bersih.replaceAll("_", " ");
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}
