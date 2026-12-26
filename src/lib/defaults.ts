import type { RuleCategory, RuleType, SchoolSettings } from '../types/kesiswaan';

export const DEFAULT_SCHOOL_SETTINGS: Omit<SchoolSettings, 'updatedAt'> = {
  foundationName: 'MAJELIS PENDIDIKAN DASAR DAN MENENGAH PIMPINAN DAERAH MUHAMMADIYAH',
  schoolName: 'SMA Muhammadiyah 1 Sekampung Udik',
  npsn: '10805986',
  address: 'Jl. Baru Mengandung Sari, Desa Mengandung Sari, Kec. Sekampung Udik, Kab. Lampung Timur, Lampung',
  website: 'smamuh1su.sch.id',
  phone: '-',
  email: 'smamuhi163@gmail.com',
  principalName: 'Kepala Sekolah',
  principalNbm: '-',
  vicePrincipalName: 'Wakil Bidang Kesiswaan',
  vicePrincipalNbm: '-',
  academicYear: '2026/2027',
  semester: 'Genap',
  sp0Threshold: 25,
  sp1Threshold: 50,
  sp2Threshold: 75,
  sp3Threshold: 100,
  lateToViolationCount: 3,
  lateViolationPoints: 5,
};

export interface SeedRuleItem {
  code: string;
  type: RuleType;
  category: RuleCategory;
  title: string;
  description: string;
  points: number;
  defaultAction: string;
}

export const DEFAULT_RULE_CATALOG: SeedRuleItem[] = [
  // Pelanggaran Ringan
  {
    code: 'PEL-01',
    type: 'pelanggaran',
    category: 'ringan',
    title: 'Terlambat masuk sekolah / apel pagi',
    description: 'Hadir melewati batas waktu masuk gerbang sekolah tanpa keterangan yang sah.',
    points: 5,
    defaultAction: 'Teguran lisan, membaca doa/istighfar, dan dicatat guru piket',
  },
  {
    code: 'PEL-02',
    type: 'pelanggaran',
    category: 'ringan',
    title: 'Seragam / atribut Muhammadiyah tidak lengkap',
    description: 'Tidak mengenakan badge, dasi, sabuk, sepatu hitam, atau jilbab sesuai ketentuan sekolah.',
    points: 5,
    defaultAction: 'Teguran dan pembinaan kerapian oleh wali kelas / piket',
  },
  {
    code: 'PEL-03',
    type: 'pelanggaran',
    category: 'ringan',
    title: 'Membuang sampah sembarangan / mengotori kelas',
    description: 'Tidak menjaga kebersihan lingkungan kelas, musholla, atau halaman sekolah.',
    points: 5,
    defaultAction: 'Membersihkan area yang dikotori dan edukasi adab lingkungan',
  },
  {
    code: 'PEL-04',
    type: 'pelanggaran',
    category: 'ringan',
    title: 'Rambut / kuku tidak sesuai tata tertib',
    description: 'Siswa putra berambut panjang/dicat, atau kuku panjang dan berkutek.',
    points: 10,
    defaultAction: 'Peringatan tertulis dan wajib merapikan maksimal 2 hari',
  },
  // Pelanggaran Sedang
  {
    code: 'PEL-05',
    type: 'pelanggaran',
    category: 'sedang',
    title: 'Tidak mengikuti sholat Dhuha / Dzuhur berjamaah',
    description: 'Sengaja meninggalkan pembiasaan ibadah berjamaah tanpa uzur syari.',
    points: 15,
    defaultAction: 'Pembinaan keislaman dan hafalan surat pendek bersama guru Ismuba',
  },
  {
    code: 'PEL-06',
    type: 'pelanggaran',
    category: 'sedang',
    title: 'Membolos jam pelajaran / keluar lingkungan tanpa izin',
    description: 'Meninggalkan kelas atau gerbang sekolah saat jam efektif tanpa surat izin piket.',
    points: 20,
    defaultAction: 'Pemberitahuan wali kelas dan laporan WhatsApp orang tua',
  },
  {
    code: 'PEL-07',
    type: 'pelanggaran',
    category: 'sedang',
    title: 'Menyalahgunakan ponsel saat jam belajar',
    description: 'Bermain gim atau membuka konten yang tidak relevan saat KBM tanpa izin guru.',
    points: 15,
    defaultAction: 'Ponsel dititipkan sementara di ruang BK/kesiswaan',
  },
  {
    code: 'PEL-08',
    type: 'pelanggaran',
    category: 'sedang',
    title: 'Alpa / tidak hadir tanpa keterangan (3 hari berturut)',
    description: 'Tidak masuk sekolah tanpa surat izin orang tua atau surat keterangan dokter.',
    points: 25,
    defaultAction: 'Konfirmasi wali kelas dan panggilan orang tua/wali',
  },
  {
    code: 'PEL-09',
    type: 'pelanggaran',
    category: 'sedang',
    title: 'Berkata tidak sopan kepada guru atau staf',
    description: 'Melontarkan kata kasar, membantah dengan nada tinggi, atau bersikap tidak hormat.',
    points: 25,
    defaultAction: 'Permohonan maaf resmi dan sesi konseling BK',
  },
  // Pelanggaran Berat
  {
    code: 'PEL-10',
    type: 'pelanggaran',
    category: 'berat',
    title: 'Merokok / membawa vape di lingkungan sekolah',
    description: 'Kedapatan merokok, membawa rokok/vape di dalam atau sekitar area berseragam sekolah.',
    points: 50,
    defaultAction: 'Surat Peringatan 1 dan pemanggilan orang tua/wali murid',
  },
  {
    code: 'PEL-11',
    type: 'pelanggaran',
    category: 'berat',
    title: 'Perundungan (bullying) fisik maupun verbal',
    description: 'Mengintimidasi, menghina, atau mengucilkan sesama siswa secara langsung maupun daring.',
    points: 60,
    defaultAction: 'SP 1/SP 2, mediasi BK, dan surat pernyataan bermaterai',
  },
  {
    code: 'PEL-12',
    type: 'pelanggaran',
    category: 'berat',
    title: 'Perkelahian / kekerasan fisik',
    description: 'Terlibat perkelahian di dalam maupun di luar sekolah dengan membawa nama baik sekolah.',
    points: 75,
    defaultAction: 'Surat Peringatan 2, panggilan orang tua, dan konferensi kasus',
  },
  {
    code: 'PEL-13',
    type: 'pelanggaran',
    category: 'berat',
    title: 'Membawa senjata tajam / miras / zat terlarang',
    description: 'Pelanggaran berat yang mengancam keselamatan warga sekolah dan hukum yang berlaku.',
    points: 100,
    defaultAction: 'SP 3, sidang dewan guru, dan penanganan sesuai prosedur sekolah',
  },
  // Prestasi & Kebaikan (Penyeimbang Poin)
  {
    code: 'PRS-01',
    type: 'prestasi',
    category: 'akhlak',
    title: 'Imam sholat berjamaah / petugas kultum rutin',
    description: 'Aktif menjadi teladan dalam kegiatan ibadah dan dakwah di musholla sekolah.',
    points: 10,
    defaultAction: 'Apresiasi poin positif dan catatan sikap teladan',
  },
  {
    code: 'PRS-02',
    type: 'prestasi',
    category: 'akhlak',
    title: 'Aksi jujur / membantu ketertiban sekolah',
    description: 'Mengembalikan barang temuan berharga atau menjadi relawan piket kebersihan/kegiatan.',
    points: 10,
    defaultAction: 'Piagam apresiasi karakter dan pengurangan poin pelanggaran',
  },
  {
    code: 'PRS-03',
    type: 'prestasi',
    category: 'non_akademik',
    title: 'Aktif pengurus IPM / HW / Tapak Suci berprestasi',
    description: 'Menjalankan amanah organisasi otonom Muhammadiyah dengan kontribusi nyata.',
    points: 15,
    defaultAction: 'Pengakuan poin keaktifan organisasi sekolah',
  },
  {
    code: 'PRS-04',
    type: 'prestasi',
    category: 'akademik',
    title: 'Juara lomba akademik / sains tingkat kecamatan-kabupaten',
    description: 'Meraih peringkat 1–3 pada kompetisi mata pelajaran, OSN, atau karya tulis ilmiah.',
    points: 25,
    defaultAction: 'Pengumuman saat apel dan sertifikat penghargaan kepala sekolah',
  },
  {
    code: 'PRS-05',
    type: 'prestasi',
    category: 'non_akademik',
    title: 'Juara lomba seni / olahraga / MTQ tingkat kabupaten+',
    description: 'Mengharumkan nama SMA Muhammadiyah 1 Sekampung Udik pada kompetisi resmi.',
    points: 30,
    defaultAction: 'Penghargaan apel bendera dan pengurangan poin pelanggaran',
  },
  {
    code: 'PRS-06',
    type: 'prestasi',
    category: 'akademik',
    title: 'Disiplin penuh tanpa terlambat satu bulan',
    description: 'Kehadiran tepat waktu 100% dan tidak tercatat pelanggaran selama satu bulan penuh.',
    points: 15,
    defaultAction: 'Apresiasi wali kelas dan penyeimbang poin pelanggaran',
  },
];

export interface SampleStudentSeed {
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  homeroomTeacher: string;
  guardianName: string;
  parentPhone: string;
  parentAddress: string;
}

export const SAMPLE_STUDENTS_SEED: SampleStudentSeed[] = [
  {
    nis: '240101',
    nisn: '0084123101',
    fullName: 'Ahmad Fauzi Pratama',
    gender: 'L',
    className: 'X-A',
    homeroomTeacher: 'Siti Rahmawati, S.Pd.',
    guardianName: 'H. Supriyadi',
    parentPhone: '081272001101',
    parentAddress: 'Desa Mengandung Sari, Sekampung Udik',
  },
  {
    nis: '240102',
    nisn: '0084123102',
    fullName: 'Nabila Zahra Aulia',
    gender: 'P',
    className: 'X-A',
    homeroomTeacher: 'Siti Rahmawati, S.Pd.',
    guardianName: 'Bambang Hermawan',
    parentPhone: '081272001102',
    parentAddress: 'Desa Pugung Raharjo, Sekampung Udik',
  },
  {
    nis: '230205',
    nisn: '0075123205',
    fullName: 'Muhammad Rizky Aditya',
    gender: 'L',
    className: 'XI-MIPA 1',
    homeroomTeacher: 'Drs. H. Ahmad Fauzan',
    guardianName: 'Slamet Widodo',
    parentPhone: '081272001103',
    parentAddress: 'Desa Brawijaya, Sekampung Udik',
  },
  {
    nis: '230218',
    nisn: '0075123218',
    fullName: 'Putri Ayu Lestari',
    gender: 'P',
    className: 'XI-IPS 1',
    homeroomTeacher: 'Dewi Sartika, S.Pd.',
    guardianName: 'Taufik Hidayat',
    parentPhone: '081272001104',
    parentAddress: 'Desa Sindang Anom, Sekampung Udik',
  },
  {
    nis: '220309',
    nisn: '0066123309',
    fullName: 'Dimas Arya Saputra',
    gender: 'L',
    className: 'XII-IPS 2',
    homeroomTeacher: 'Agus Santoso, S.Pd.',
    guardianName: 'Mulyono',
    parentPhone: '081272001105',
    parentAddress: 'Desa Gunung Sugih Besar, Sekampung Udik',
  },
];
