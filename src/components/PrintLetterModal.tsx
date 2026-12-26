import { Printer, X } from 'lucide-react';
import { formatDateID } from '../lib/automation';
import { resolveSchoolLogo } from '../lib/logo';
import type {
  FollowUp,
  Incident,
  SchoolSettings,
  Student,
  StudentGuardianPrivate,
} from '../types/kesiswaan';
import { SP_LEVEL_LABELS } from '../types/kesiswaan';

export type PrintLetterPayload =
  | {
      mode: 'sp';
      student: Student;
      guardian?: StudentGuardianPrivate | null;
      followUp: FollowUp;
      incidents: Incident[];
    }
  | {
      mode: 'rekap';
      student: Student;
      guardian?: StudentGuardianPrivate | null;
      incidents: Incident[];
    };

interface PrintLetterModalProps {
  open: boolean;
  onClose: () => void;
  settings: SchoolSettings;
  payload: PrintLetterPayload | null;
}

export function PrintLetterModal({
  open,
  onClose,
  settings,
  payload,
}: PrintLetterModalProps) {
  if (!open || !payload) return null;

  const { student, guardian, incidents } = payload;
  const isSp = payload.mode === 'sp';
  const followUp = isSp ? payload.followUp : null;

  const letterDate = isSp && followUp ? followUp.letterIssuedDate : new Date().toISOString().slice(0, 10);
  const violations = incidents.filter((i) => i.type === 'pelanggaran');
  const achievements = incidents.filter((i) => i.type === 'prestasi');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex flex-col items-center overflow-y-auto p-4 sm:p-6 print:static print:bg-white print:p-0 print:block">
      {/* Screen Toolbar */}
      <div className="no-print w-full max-w-[210mm] bg-white border border-slate-200 rounded-t-xl px-5 py-3 flex items-center justify-between gap-4 shadow-md sticky top-0 z-10">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {isSp ? 'Pratinjau Surat Resmi Peringatan / Panggilan' : 'Pratinjau Laporan Rekap Poin Siswa'}
          </p>
          <p className="text-xs text-slate-500">
            Ukuran A4 · Pilih &quot;Simpan sebagai PDF&quot; pada dialog cetak browser
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
          <button
            type="button"
            aria-label="Tutup pratinjau cetak"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="print-sheet w-full max-w-[210mm] bg-white border border-t-0 border-slate-200 shadow-md px-10 py-10 text-slate-900 text-[13px] leading-relaxed font-serif">
        {/* Kop Surat Resmi */}
        <header className="flex items-center gap-5 pb-4 border-b-[3px] border-double border-slate-900 mb-6">
          <img
            src={resolveSchoolLogo(settings.logoUrl)}
            alt="Logo Sekolah"
            referrerPolicy="no-referrer"
            className="w-20 h-20 object-contain shrink-0"
          />
          <div className="text-center flex-1">
            <p className="text-[11px] font-bold tracking-wide uppercase">
              {settings.foundationName}
            </p>
            <h1 className="text-xl font-bold uppercase tracking-tight text-slate-950 my-0.5 font-sans">
              {settings.schoolName}
            </h1>
            <p className="text-[11px] text-slate-800">
              NPSN: {settings.npsn} · {settings.address}
            </p>
            <p className="text-[11px] text-slate-700">
              {settings.website ? `Website: ${settings.website}` : ''}
              {settings.email ? ` · Email: ${settings.email}` : ''}
              {settings.phone && settings.phone !== '-' ? ` · Telp: ${settings.phone}` : ''}
            </p>
          </div>
        </header>

        {/* Nomor & Tanggal Surat */}
        <div className="flex justify-between items-start gap-6 mb-5 text-[12.5px]">
          <div className="space-y-0.5">
            <div className="flex gap-2">
              <span className="w-20 inline-block">Nomor</span>
              <span>:</span>
              <span className="font-mono font-semibold">
                {isSp && followUp ? followUp.letterNumber : `RKP/${student.nis}/${new Date().getFullYear()}`}
              </span>
            </div>
            <div className="flex gap-2">
              <span className="w-20 inline-block">Lampiran</span>
              <span>:</span>
              <span>{incidents.length > 0 ? '1 lembar rekap catatan poin' : '-'}</span>
            </div>
            <div className="flex gap-2">
              <span className="w-20 inline-block">Perihal</span>
              <span>:</span>
              <strong className="underline">
                {isSp && followUp
                  ? `${SP_LEVEL_LABELS[followUp.level]} & Pemberitahuan Wali Murid`
                  : 'Laporan Perkembangan Poin Kedisiplinan & Prestasi Siswa'}
              </strong>
            </div>
          </div>
          <div className="text-right whitespace-nowrap">
            Sekampung Udik, {formatDateID(letterDate)}
          </div>
        </div>

        {/* Kepada */}
        <div className="mb-5">
          <p>Kepada Yth.</p>
          <p className="font-bold">
            Bapak/Ibu Orang Tua / Wali Murid dari {student.fullName}
          </p>
          {student.guardianName && <p>u.p. Bapak/Ibu {student.guardianName}</p>}
          <p>{guardian?.parentAddress || 'Di Tempat'}</p>
        </div>

        {/* Isi Surat */}
        <p className="italic mb-3">Assalamu&apos;alaikum Warahmatullahi Wabarakatuh,</p>
        <p className="mb-3 text-justify">
          Ba&apos;da salam, semoga Bapak/Ibu senantiasa dalam lindungan Allah SWT dan sukses dalam menjalankan aktivitas sehari-hari. Sehubungan dengan program pembinaan kedisiplinan dan akhlak peserta didik di {settings.schoolName} Tahun Ajaran {settings.academicYear || '-'} Semester {settings.semester || '-'}, bersama ini kami sampaikan data dan catatan poin atas nama:
        </p>

        <table className="w-full mb-4 text-[12.5px]">
          <tbody>
            <tr>
              <td className="w-44 py-0.5">Nama Lengkap</td>
              <td className="w-4">:</td>
              <td className="font-bold">{student.fullName}</td>
            </tr>
            <tr>
              <td className="py-0.5">NIS / NISN</td>
              <td>:</td>
              <td className="font-mono">{student.nis} / {student.nisn || '-'}</td>
            </tr>
            <tr>
              <td className="py-0.5">Kelas</td>
              <td>:</td>
              <td>{student.className}</td>
            </tr>
            <tr>
              <td className="py-0.5">Wali Kelas</td>
              <td>:</td>
              <td>{student.homeroomTeacher || '-'}</td>
            </tr>
            <tr>
              <td className="py-0.5">Total Poin Pelanggaran</td>
              <td>:</td>
              <td className="font-mono">{student.totalViolationPoints} poin</td>
            </tr>
            <tr>
              <td className="py-0.5">Poin Prestasi (Penyeimbang)</td>
              <td>:</td>
              <td className="font-mono">-{student.totalAchievementPoints} poin</td>
            </tr>
            <tr>
              <td className="py-0.5 font-bold">Poin Bersih / Status</td>
              <td>:</td>
              <td className="font-bold">
                {student.netPoints} poin — {SP_LEVEL_LABELS[isSp && followUp ? followUp.level : student.currentSpLevel]}
              </td>
            </tr>
          </tbody>
        </table>

        {isSp && followUp && (
          <p className="mb-3 text-justify">
            Berdasarkan akumulasi poin tersebut, putra/putri Bapak/Ibu telah mencapai batas <strong>{SP_LEVEL_LABELS[followUp.level]}</strong>.
            {followUp.meetingDate
              ? ` Oleh sebab itu, kami mengharapkan kehadiran Bapak/Ibu di sekolah pada tanggal ${formatDateID(followUp.meetingDate)} bertempat di Ruang BK / Bidang Kesiswaan untuk melakukan koordinasi dan pembinaan bersama.`
              : ' Oleh sebab itu, kami mohon sinergi Bapak/Ibu untuk melakukan pendampingan dan pembinaan lebih lanjut agar ananda tidak mengulangi pelanggaran tata tertib sekolah.'}
          </p>
        )}

        {isSp && followUp?.counselingNotes && (
          <p className="mb-4 text-justify">
            <strong>Catatan Pembinaan:</strong> {followUp.counselingNotes}
          </p>
        )}

        {/* Tabel Riwayat Pelanggaran */}
        <h3 className="font-sans font-bold text-xs uppercase tracking-wide mb-2 mt-4">
          A. Riwayat Pelanggaran Tata Tertib ({violations.length} catatan)
        </h3>
        <table className="w-full border-collapse border border-slate-400 text-[11.5px] mb-4 font-sans">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-2 py-1.5 text-left w-24">Tanggal</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left w-28">No. Register</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Uraian Pelanggaran</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-16">Poin</th>
            </tr>
          </thead>
          <tbody>
            {violations.length === 0 ? (
              <tr>
                <td colSpan={4} className="border border-slate-400 px-2 py-2 text-center text-slate-500">
                  Tidak ada catatan pelanggaran.
                </td>
              </tr>
            ) : (
              violations.slice(0, 15).map((v) => (
                <tr key={v.id}>
                  <td className="border border-slate-400 px-2 py-1 font-mono">{v.date}</td>
                  <td className="border border-slate-400 px-2 py-1 font-mono">{v.registerNumber}</td>
                  <td className="border border-slate-400 px-2 py-1">
                    {v.ruleTitle}
                    {v.notes ? ` — ${v.notes}` : ''}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-right font-mono font-semibold">
                    +{v.points}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Tabel Riwayat Prestasi */}
        {achievements.length > 0 && (
          <>
            <h3 className="font-sans font-bold text-xs uppercase tracking-wide mb-2">
              B. Riwayat Prestasi & Kebaikan Penyeimbang ({achievements.length} catatan)
            </h3>
            <table className="w-full border-collapse border border-slate-400 text-[11.5px] mb-5 font-sans">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-1.5 text-left w-24">Tanggal</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left w-28">No. Register</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Uraian Prestasi</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-right w-16">Reduksi</th>
                </tr>
              </thead>
              <tbody>
                {achievements.slice(0, 10).map((a) => (
                  <tr key={a.id}>
                    <td className="border border-slate-400 px-2 py-1 font-mono">{a.date}</td>
                    <td className="border border-slate-400 px-2 py-1 font-mono">{a.registerNumber}</td>
                    <td className="border border-slate-400 px-2 py-1">{a.ruleTitle}</td>
                    <td className="border border-slate-400 px-2 py-1 text-right font-mono font-semibold">
                      -{a.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <p className="mb-2 text-justify">
          Demikian surat pemberitahuan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu dalam mendampingi pendidikan putra/putri kita, kami ucapkan terima kasih.
        </p>
        <p className="italic mb-8">Wassalamu&apos;alaikum Warahmatullahi Wabarakatuh.</p>

        {/* Tanda Tangan */}
        <div className="grid grid-cols-3 gap-6 text-center text-[12px] pt-2">
          <div>
            <p className="mb-16">Orang Tua / Wali Murid,</p>
            <p className="font-bold underline">{student.guardianName || '( ........................ )'}</p>
          </div>
          <div>
            <p className="mb-16">Mengetahui,<br />Kepala Sekolah,</p>
            <p className="font-bold underline">{settings.principalName || 'Kepala Sekolah'}</p>
            <p className="font-mono text-[11px]">NBM. {settings.principalNbm || '-'}</p>
          </div>
          <div>
            <p className="mb-16">Sekampung Udik, {formatDateID(letterDate)}<br />Wakasek Bidang Kesiswaan,</p>
            <p className="font-bold underline">{settings.vicePrincipalName || 'Wakasek Kesiswaan'}</p>
            <p className="font-mono text-[11px]">NBM. {settings.vicePrincipalNbm || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
