import type { Timestamp } from 'firebase/firestore';

export type UserRole =
  | 'admin'
  | 'guru_piket'
  | 'wali_kelas'
  | 'guru_bk'
  | 'pending'
  | 'nonaktif';

export type ActiveRole = 'admin' | 'guru_piket' | 'wali_kelas' | 'guru_bk';

export type SpLevel = 'aman' | 'pembinaan' | 'sp1' | 'sp2' | 'sp3';

export type StudentStatus = 'aktif' | 'lulus' | 'pindah';

export type RuleType = 'pelanggaran' | 'prestasi';

export type RuleCategory =
  | 'ringan'
  | 'sedang'
  | 'berat'
  | 'akademik'
  | 'non_akademik'
  | 'akhlak';

export type IncidentStatus = 'tercatat' | 'dilaporkan' | 'ditindaklanjuti' | 'selesai';

export type FollowUpStatus = 'menunggu' | 'diproses' | 'dipanggil' | 'selesai';

export type AttendanceType = 'terlambat' | 'izin_keluar' | 'izin_pulang' | 'dispensasi';

export type NavPage =
  | 'dasbor'
  | 'kejadian'
  | 'siswa'
  | 'tindak_lanjut'
  | 'absensi'
  | 'prestasi'
  | 'tata_tertib'
  | 'pengaturan';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  assignedClass?: string;
  nbm?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SchoolSettings {
  foundationName: string;
  schoolName: string;
  npsn: string;
  address: string;
  website?: string;
  phone?: string;
  email?: string;
  principalName?: string;
  principalNbm?: string;
  vicePrincipalName?: string;
  vicePrincipalNbm?: string;
  academicYear?: string;
  semester?: 'Ganjil' | 'Genap';
  sp0Threshold: number;
  sp1Threshold: number;
  sp2Threshold: number;
  sp3Threshold: number;
  lateToViolationCount?: number;
  lateViolationPoints?: number;
  logoUrl?: string;
  updatedAt?: Timestamp;
}

export interface Student {
  id: string;
  nis: string;
  nisn?: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  homeroomTeacher?: string;
  status: StudentStatus;
  guardianName?: string;
  totalViolationPoints: number;
  totalAchievementPoints: number;
  netPoints: number;
  currentSpLevel: SpLevel;
  lateCount: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudentGuardianPrivate {
  parentPhone: string;
  parentPhoneAlt?: string;
  parentAddress?: string;
  parentOccupation?: string;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export interface RuleCatalogItem {
  id: string;
  code: string;
  type: RuleType;
  category: RuleCategory;
  title: string;
  description?: string;
  points: number;
  defaultAction?: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Incident {
  id: string;
  registerNumber: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  studentNis?: string;
  ruleId: string;
  ruleCode?: string;
  ruleTitle: string;
  type: RuleType;
  category: RuleCategory;
  points: number;
  date: string;
  time: string;
  location?: string;
  notes?: string;
  actionTaken?: string;
  status: IncidentStatus;
  parentNotifiedAt?: string;
  reporterUid: string;
  reporterName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AttendanceLog {
  id: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  type: AttendanceType;
  date: string;
  time: string;
  reason?: string;
  returnTime?: string;
  minutesLate: number;
  autoViolationId?: string;
  reporterUid: string;
  reporterName: string;
  createdAt?: Timestamp;
}

export interface FollowUp {
  id: string;
  letterNumber: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  level: Exclude<SpLevel, 'aman'>;
  triggerNetPoints: number;
  status: FollowUpStatus;
  assignedToName?: string;
  meetingDate?: string;
  counselingNotes?: string;
  parentResponse?: string;
  waSentCount: number;
  lastWaSentAt?: string;
  letterIssuedDate: string;
  createdBy: string;
  createdByName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Wakasek Kesiswaan',
  guru_piket: 'Guru Piket',
  wali_kelas: 'Wali Kelas',
  guru_bk: 'Guru BK',
  pending: 'Menunggu Persetujuan',
  nonaktif: 'Nonaktif',
};

export const SP_LEVEL_LABELS: Record<SpLevel, string> = {
  aman: 'Aman / Tertib',
  pembinaan: 'Pembinaan Wali Kelas',
  sp1: 'Surat Peringatan 1',
  sp2: 'Surat Peringatan 2',
  sp3: 'Surat Peringatan 3',
};

export const SP_LEVEL_SHORT: Record<SpLevel, string> = {
  aman: 'Aman',
  pembinaan: 'Pembinaan',
  sp1: 'SP 1',
  sp2: 'SP 2',
  sp3: 'SP 3',
};

export const CATEGORY_LABELS: Record<RuleCategory, string> = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
  akademik: 'Akademik',
  non_akademik: 'Non-Akademik',
  akhlak: 'Akhlak & Keislaman',
};

export const ATTENDANCE_LABELS: Record<AttendanceType, string> = {
  terlambat: 'Terlambat',
  izin_keluar: 'Izin Keluar',
  izin_pulang: 'Izin Pulang',
  dispensasi: 'Dispensasi',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  tercatat: 'Tercatat',
  dilaporkan: 'Dilaporkan',
  ditindaklanjuti: 'Ditindaklanjuti',
  selesai: 'Selesai',
};

export const FOLLOWUP_STATUS_LABELS: Record<FollowUpStatus, string> = {
  menunggu: 'Menunggu',
  diproses: 'Diproses',
  dipanggil: 'Pemanggilan Ortu',
  selesai: 'Selesai',
};

export const SCHOOL_ASSETS = {
  emblem: '/src/assets/images/school_emblem_badge_1798243249153.jpg',
  campusBanner: '/src/assets/images/login_campus_banner_1798243250196.jpg',
};

export const ADMIN_EMAIL = 'dedi.broto37@guru.sma.belajar.id';
export const ADMIN_EMAILS = [
  'dedi.broto37@guru.sma.belajar.id',
  'smamuhi163@gmail.com',
];
