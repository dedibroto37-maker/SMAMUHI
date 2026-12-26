import { doc, getDoc } from 'firebase/firestore';
import { MessageCircle, Plus, Printer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatShortDateID } from '../lib/automation';
import { db } from '../lib/firebase';
import type {
  FollowUp,
  Incident,
  Student,
  StudentGuardianPrivate,
} from '../types/kesiswaan';
import {
  INCIDENT_STATUS_LABELS,
  SP_LEVEL_LABELS,
} from '../types/kesiswaan';

interface StudentDetailModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  incidents: Incident[];
  followUps: FollowUp[];
  onLogIncident: (studentId: string, type: 'pelanggaran' | 'prestasi') => void;
  onPrintRecap: (student: Student, guardian: StudentGuardianPrivate | null) => void;
  onSendWaIncident: (student: Student, incident: Incident, guardian: StudentGuardianPrivate | null) => void;
}

export function StudentDetailModal({
  open,
  onClose,
  student,
  incidents,
  followUps,
  onLogIncident,
  onPrintRecap,
  onSendWaIncident,
}: StudentDetailModalProps) {
  const [guardian, setGuardian] = useState<StudentGuardianPrivate | null>(null);
  const [loadingGuardian, setLoadingGuardian] = useState(false);

  useEffect(() => {
    let active = true;
    if (!open || !student) {
      setGuardian(null);
      return;
    }
    setLoadingGuardian(true);
    getDoc(doc(db, 'students', student.id, 'private', 'guardian'))
      .then((snap) => {
        if (!active) return;
        setGuardian(snap.exists() ? (snap.data() as StudentGuardianPrivate) : null);
      })
      .catch(() => {
        if (!active) return;
        setGuardian(null);
      })
      .finally(() => {
        if (active) setLoadingGuardian(false);
      });
    return () => {
      active = false;
    };
  }, [open, student]);

  if (!open || !student) return null;

  const studentIncidents = incidents
    .filter((i) => i.studentId === student.id)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  const studentFollowUps = followUps.filter((f) => f.studentId === student.id);

  const spColor =
    student.currentSpLevel === 'sp3' || student.currentSpLevel === 'sp2'
      ? 'text-red-700'
      : student.currentSpLevel === 'sp1' || student.currentSpLevel === 'pembinaan'
      ? 'text-amber-700'
      : 'text-emerald-700';

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500 font-mono tabular-nums mb-0.5">
              NIS {student.nis} {student.nisn ? `· NISN ${student.nisn}` : ''} · Kelas {student.className}
            </p>
            <h2 className="text-xl font-bold text-slate-900">{student.fullName}</h2>
          </div>
          <button
            type="button"
            aria-label="Tutup detail siswa"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Flat Metric Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500 mb-1">Poin Pelanggaran</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-red-700">
                +{student.totalViolationPoints}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Poin Prestasi</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-blue-700">
                -{student.totalAchievementPoints}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Poin Bersih</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {student.netPoints}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Status Disiplin</p>
              <p className={`text-sm font-bold mt-2 ${spColor}`}>
                {SP_LEVEL_LABELS[student.currentSpLevel]}
              </p>
            </div>
          </div>

          {/* Student & Guardian Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm pb-5 border-b border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-500 mb-2">Informasi Akademik</p>
              <p>
                <span className="text-slate-500">Jenis Kelamin:</span>{' '}
                <span className="text-slate-900 font-medium">
                  {student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Wali Kelas:</span>{' '}
                <span className="text-slate-900 font-medium">{student.homeroomTeacher || '-'}</span>
              </p>
              <p>
                <span className="text-slate-500">Total Keterlambatan:</span>{' '}
                <span className="text-slate-900 font-mono tabular-nums font-medium">
                  {student.lateCount} kali
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-500 mb-2">Orang Tua / Wali Murid (Terbatas Staf)</p>
              <p>
                <span className="text-slate-500">Nama Wali:</span>{' '}
                <span className="text-slate-900 font-medium">{student.guardianName || '-'}</span>
              </p>
              <p>
                <span className="text-slate-500">No. WhatsApp:</span>{' '}
                <span className="text-slate-900 font-mono tabular-nums font-medium">
                  {loadingGuardian ? 'Memuat...' : guardian?.parentPhone || 'Belum diisi'}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Alamat:</span>{' '}
                <span className="text-slate-900">
                  {loadingGuardian ? 'Memuat...' : guardian?.parentAddress || '-'}
                </span>
              </p>
            </div>
          </div>

          {/* Action Quick Bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogIncident(student.id, 'pelanggaran');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Pelanggaran</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogIncident(student.id, 'prestasi');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Prestasi</span>
            </button>
            <button
              type="button"
              onClick={() => onPrintRecap(student, guardian)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekap PDF</span>
            </button>
          </div>

          {/* Incident History */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Riwayat Pelanggaran &amp; Prestasi ({studentIncidents.length})
            </h3>
            {studentIncidents.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 border-t border-slate-200">
                Belum ada catatan pelanggaran atau prestasi untuk siswa ini.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Tanggal</th>
                      <th className="text-left px-3 py-2 font-medium">Uraian Kejadian</th>
                      <th className="text-right px-3 py-2 font-medium">Poin</th>
                      <th className="text-left px-3 py-2 font-medium">Status</th>
                      <th className="text-right px-3 py-2 font-medium">WA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {studentIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono text-xs tabular-nums whitespace-nowrap text-slate-600">
                          {formatShortDateID(inc.date)}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">{inc.ruleTitle}</p>
                          <p className="text-xs text-slate-500">
                            {inc.registerNumber} · {inc.reporterName}
                          </p>
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                            inc.type === 'pelanggaran' ? 'text-red-700' : 'text-blue-700'
                          }`}
                        >
                          {inc.type === 'pelanggaran' ? `+${inc.points}` : `-${inc.points}`}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                          {INCIDENT_STATUS_LABELS[inc.status]}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onSendWaIncident(student, inc, guardian)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Kirim</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {studentFollowUps.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Riwayat Surat Peringatan &amp; BK ({studentFollowUps.length})
              </h3>
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg text-sm">
                {studentFollowUps.map((f) => (
                  <li key={f.id} className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-slate-900">
                        {SP_LEVEL_LABELS[f.level]} — <span className="font-mono text-xs">{f.letterNumber}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatShortDateID(f.letterIssuedDate)} · Pemicu {f.triggerNetPoints} poin
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-700 capitalize">
                      {f.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
