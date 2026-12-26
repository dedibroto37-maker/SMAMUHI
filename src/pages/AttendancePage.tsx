import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { currentTimeHHMM, formatShortDateID, todayDateISO } from '../lib/automation';
import type {
  AttendanceLog,
  AttendanceType,
  SchoolSettings,
  Student,
} from '../types/kesiswaan';
import { ATTENDANCE_LABELS } from '../types/kesiswaan';

interface AttendancePageProps {
  logs: AttendanceLog[];
  students: Student[];
  settings: SchoolSettings;
  isAdmin: boolean;
  currentUserId: string;
  onLogAttendance: (payload: {
    student: Student;
    type: AttendanceType;
    date: string;
    time: string;
    minutesLate: number;
    reason: string;
    returnTime: string;
    autoConvertViolation: boolean;
  }) => Promise<void>;
  onDeleteLog: (log: AttendanceLog) => Promise<void>;
}

export function AttendancePage({
  logs,
  students,
  settings,
  isAdmin,
  currentUserId,
  onLogAttendance,
  onDeleteLog,
}: AttendancePageProps) {
  const [studentId, setStudentId] = useState('');
  const [type, setType] = useState<AttendanceType>('terlambat');
  const [date, setDate] = useState(todayDateISO());
  const [time, setTime] = useState(currentTimeHHMM());
  const [minutesLate, setMinutesLate] = useState(15);
  const [reason, setReason] = useState('');
  const [returnTime, setReturnTime] = useState('');
  const [autoConvert, setAutoConvert] = useState(true);
  const [saving, setSaving] = useState(false);

  const [filterDate, setFilterDate] = useState('');
  const [filterType, setFilterType] = useState<'semua' | AttendanceType>('semua');

  const filtered = useMemo(() => {
    return logs
      .filter((l) => (filterDate ? l.date === filterDate : true))
      .filter((l) => (filterType === 'semua' ? true : l.type === filterType))
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [logs, filterDate, filterType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    setSaving(true);
    try {
      await onLogAttendance({
        student: stu,
        type,
        date,
        time,
        minutesLate: type === 'terlambat' ? Math.max(0, Number(minutesLate) || 0) : 0,
        reason: reason.trim(),
        returnTime: returnTime.trim(),
        autoConvertViolation: type === 'terlambat' && autoConvert,
      });
      setStudentId('');
      setReason('');
      setReturnTime('');
      setTime(currentTimeHHMM());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Quick Entry Form for Guru Piket */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Catat Cepat Guru Piket</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Otomatis terkonversi ke poin pelanggaran setiap kelipatan{' '}
            <span className="font-mono">{settings.lateToViolationCount || 3}×</span> terlambat
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Siswa *</label>
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">-- Pilih siswa --</option>
            {students.filter((s) => s.status === 'aktif').map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} — {s.className} (Terlambat: {s.lateCount}×)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Catatan</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as AttendanceType)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {(Object.keys(ATTENDANCE_LABELS) as AttendanceType[]).map((t) => (
              <option key={t} value={t}>
                {ATTENDANCE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jam</label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {type === 'terlambat' ? (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Lama Keterlambatan (Menit)
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={minutesLate}
              onChange={(e) => setMinutesLate(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Perkiraan Jam Kembali
            </label>
            <input
              type="time"
              value={returnTime}
              onChange={(e) => setReturnTime(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Alasan / Keterangan</label>
          <input
            type="text"
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Ban motor bocor / keperluan keluarga"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        {type === 'terlambat' && (
          <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={autoConvert}
              onChange={(e) => setAutoConvert(e.target.checked)}
              className="w-4 h-4 accent-emerald-700 mt-0.5 rounded"
            />
            <span>
              Buat catatan pelanggaran otomatis (+{settings.lateViolationPoints || 5} poin) saat menyentuh kelipatan batas terlambat
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={saving || !studentId}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Catatan Piket'}</span>
        </button>
      </form>

      {/* Log Table */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Rekap Keterlambatan &amp; Izin ({filtered.length})
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
            {filterDate && (
              <button
                type="button"
                onClick={() => setFilterDate('')}
                className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Reset
              </button>
            )}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'semua' | AttendanceType)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="semua">Semua Jenis</option>
              {(Object.keys(ATTENDANCE_LABELS) as AttendanceType[]).map((t) => (
                <option key={t} value={t}>
                  {ATTENDANCE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada catatan keterlambatan atau izin harian.
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm min-w-[600px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Waktu</th>
                  <th className="text-left px-4 py-3 font-medium">Siswa</th>
                  <th className="text-left px-4 py-3 font-medium">Jenis</th>
                  <th className="text-left px-4 py-3 font-medium">Alasan / Keterangan</th>
                  <th className="text-right px-4 py-3 font-medium">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((log) => {
                  const canDelete = isAdmin || log.reporterUid === currentUserId;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap text-slate-700">
                        <p>{formatShortDateID(log.date)}</p>
                        <p className="text-slate-500">{log.time} WIB</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{log.studentName}</p>
                        <p className="text-xs text-slate-500">Kelas {log.studentClass}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">
                        <span
                          className={`font-semibold ${
                            log.type === 'terlambat' ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          {ATTENDANCE_LABELS[log.type]}
                        </span>
                        {log.type === 'terlambat' && (
                          <p className="text-slate-500 font-mono tabular-nums">
                            {log.minutesLate} menit
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 max-w-xs">
                        <p>{log.reason || '-'}</p>
                        {log.autoViolationId && (
                          <p className="text-red-700 font-medium mt-0.5">
                            Dikonversi otomatis ke pelanggaran
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canDelete && (
                          <button
                            type="button"
                            aria-label="Hapus log piket"
                            onClick={() => void onDeleteLog(log)}
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
