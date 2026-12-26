import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type {
  FollowUp,
  Incident,
  SchoolSettings,
  SpLevel,
  Student,
} from '../types/kesiswaan';
import { SP_LEVEL_LABELS } from '../types/kesiswaan';
import { db, handleFirestoreError, OperationType } from './firebase';

const ROMAN_MONTHS = [
  'I', 'II', 'III', 'IV', 'V', 'VI',
  'VII', 'VIII', 'IX', 'X', 'XI', 'XII',
];

export function computeSpLevel(
  netPoints: number,
  settings: Pick<SchoolSettings, 'sp0Threshold' | 'sp1Threshold' | 'sp2Threshold' | 'sp3Threshold'>
): SpLevel {
  if (netPoints >= settings.sp3Threshold) return 'sp3';
  if (netPoints >= settings.sp2Threshold) return 'sp2';
  if (netPoints >= settings.sp1Threshold) return 'sp1';
  if (netPoints >= settings.sp0Threshold) return 'pembinaan';
  return 'aman';
}

export function spLevelRank(level: SpLevel): number {
  const ranks: Record<SpLevel, number> = {
    aman: 0,
    pembinaan: 1,
    sp1: 2,
    sp2: 3,
    sp3: 4,
  };
  return ranks[level];
}

export function computeNetPoints(violationPts: number, achievementPts: number): number {
  return Math.max(0, violationPts - achievementPts);
}

export function todayDateISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDateID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]} ${parts[0]}`;
}

export function formatShortDateID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] || parts[1]} ${parts[0]}`;
}

export function normalizePhoneWA(raw?: string): string {
  if (!raw) return '';
  let digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppIncidentMessage(
  settings: SchoolSettings,
  student: Student,
  incident: Incident
): string {
  const isViolation = incident.type === 'pelanggaran';
  const greeting = `Assalamu'alaikum Warahmatullahi Wabarakatuh.\n\nYth. Bapak/Ibu Orang Tua/Wali Murid dari *${student.fullName}* (Kelas ${student.className}),\n\n`;
  if (isViolation) {
    return `${greeting}Melalui pesan resmi ini, kami dari Bidang Kesiswaan *${settings.schoolName}* menyampaikan laporan catatan kedisiplinan putra/putri Bapak/Ibu:\n\n` +
      `• No. Register: ${incident.registerNumber}\n` +
      `• Tanggal/Jam: ${formatDateID(incident.date)} pukul ${incident.time} WIB\n` +
      `• Kejadian: ${incident.ruleTitle} (+${incident.points} poin)\n` +
      (incident.location ? `• Lokasi: ${incident.location}\n` : '') +
      (incident.actionTaken ? `• Tindakan Awal: ${incident.actionTaken}\n` : '') +
      (incident.notes ? `• Keterangan: ${incident.notes}\n` : '') +
      `\n*Rekap Poin Saat Ini:*\n` +
      `• Total Pelanggaran: ${student.totalViolationPoints} poin\n` +
      `• Poin Prestasi (Penyeimbang): ${student.totalAchievementPoints} poin\n` +
      `• Poin Bersih: *${student.netPoints} poin* (Status: ${SP_LEVEL_LABELS[student.currentSpLevel]})\n\n` +
      `Kami memohon kerja sama Bapak/Ibu untuk turut membimbing ananda di rumah agar semakin tertib dan berakhlak mulia. Informasi lebih lanjut dapat menghubungi kami atau hadir di ruang Kesiswaan/BK.\n\n` +
      `Wassalamu'alaikum Warahmatullahi Wabarakatuh.\n` +
      `Bidang Kesiswaan ${settings.schoolName}`;
  }

  return `${greeting}Kabar gembira dari Bidang Kesiswaan *${settings.schoolName}*. Kami mengapresiasi capaian positif putra/putri Bapak/Ibu:\n\n` +
    `• No. Register: ${incident.registerNumber}\n` +
    `• Tanggal: ${formatDateID(incident.date)}\n` +
    `• Prestasi/Kebaikan: ${incident.ruleTitle} (-${incident.points} poin penyeimbang)\n` +
    (incident.notes ? `• Keterangan: ${incident.notes}\n` : '') +
    `\nTotal poin prestasi tercatat: *${student.totalAchievementPoints} poin* (Poin Bersih: ${student.netPoints}).\n` +
    `Terima kasih atas dukungan Bapak/Ibu dalam mendampingi ananda.\n\n` +
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh.\n` +
    `Bidang Kesiswaan ${settings.schoolName}`;
}

export function buildWhatsAppFollowUpMessage(
  settings: SchoolSettings,
  student: Student,
  followUp: FollowUp
): string {
  const meetingText = followUp.meetingDate
    ? `\n• Jadwal Pertemuan/Panggilan: *${formatDateID(followUp.meetingDate)}* di Ruang BK/Kesiswaan`
    : '';

  return `Assalamu'alaikum Warahmatullahi Wabarakatuh.\n\n` +
    `Yth. Bapak/Ibu Orang Tua/Wali Murid dari *${student.fullName}* (Kelas ${student.className}),\n\n` +
    `Dengan hormat, melalui pesan ini kami menyampaikan tindak lanjut pembinaan kesiswaan resmi dari *${settings.schoolName}*:\n\n` +
    `• Nomor Surat: ${followUp.letterNumber}\n` +
    `• Tingkat Penanganan: *${SP_LEVEL_LABELS[followUp.level]}*\n` +
    `• Tanggal Penerbitan: ${formatDateID(followUp.letterIssuedDate)}\n` +
    `• Poin Bersih Saat Ini: ${student.netPoints} poin${meetingText}\n` +
    (followUp.counselingNotes ? `• Catatan Pembinaan: ${followUp.counselingNotes}\n` : '') +
    `\nSurat resmi berkop sekolah dapat diunduh/diterima melalui Wali Kelas atau Guru BK. Kami mengharapkan kehadiran dan sinergi Bapak/Ibu demi kebaikan pendidikan ananda.\n\n` +
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh.\n` +
    `Bidang Kesiswaan ${settings.schoolName}`;
}

export function createWhatsAppUrl(phoneRaw: string, message: string): string {
  const phone = normalizePhoneWA(phoneRaw);
  const encoded = encodeURIComponent(message);
  if (!phone) return `https://wa.me/?text=${encoded}`;
  return `https://wa.me/${phone}?text=${encoded}`;
}

export async function generateNextSequenceNumber(
  counterType: 'incidents' | 'letters',
  levelLabel = 'SP'
): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const monthStr = String(monthIdx + 1).padStart(2, '0');
  const yearMonth = `${year}${monthStr}`;
  const path = `counters/${counterType}`;
  const ref = doc(db, 'counters', counterType);

  let nextCount = 1;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as { count?: number; yearMonth?: string };
      if (data.yearMonth === yearMonth && typeof data.count === 'number') {
        nextCount = data.count + 1;
      }
    }
    await setDoc(ref, {
      count: nextCount,
      yearMonth,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  const padded = String(nextCount).padStart(4, '0');
  if (counterType === 'incidents') {
    return `REG-${yearMonth}-${padded}`;
  }
  const shortPad = String(nextCount).padStart(3, '0');
  const roman = ROMAN_MONTHS[monthIdx] || 'I';
  return `${shortPad}/${levelLabel.toUpperCase()}-SMAMUHI/${roman}/${year}`;
}

export interface ParsedStudentCsvRow {
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  homeroomTeacher: string;
  guardianName: string;
  parentPhone: string;
  parentAddress: string;
  error?: string;
}

export function parseStudentsCsv(csvText: string): ParsedStudentCsvRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    const delimiter = line.includes(';') && !line.includes(',') ? ';' : ',';
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const firstRow = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    firstRow.some((h) => h.includes('nis') || h.includes('nama') || h.includes('kelas'));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.map((line) => {
    const cols = splitCsvLine(line);
    const nis = (cols[0] || '').slice(0, 30);
    const nisn = (cols[1] || '').slice(0, 30);
    const fullName = (cols[2] || '').slice(0, 120);
    const rawGender = (cols[3] || 'L').toUpperCase();
    const gender: 'L' | 'P' = rawGender.startsWith('P') ? 'P' : 'L';
    const className = (cols[4] || '').slice(0, 30);
    const homeroomTeacher = (cols[5] || '').slice(0, 120);
    const guardianName = (cols[6] || '').slice(0, 120);
    const parentPhone = (cols[7] || '').slice(0, 30);
    const parentAddress = (cols[8] || '').slice(0, 300);

    let error: string | undefined;
    if (!nis) error = 'NIS kosong';
    else if (fullName.length < 2) error = 'Nama siswa tidak valid';
    else if (!className) error = 'Kelas kosong';

    return {
      nis,
      nisn,
      fullName,
      gender,
      className,
      homeroomTeacher,
      guardianName,
      parentPhone,
      parentAddress,
      error,
    };
  });
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
