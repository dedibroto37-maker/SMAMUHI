import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  computeNetPoints,
  computeSpLevel,
  currentTimeHHMM,
  todayDateISO,
} from '../lib/automation';
import type {
  RuleCatalogItem,
  RuleType,
  SchoolSettings,
  Student,
} from '../types/kesiswaan';
import { CATEGORY_LABELS, SP_LEVEL_LABELS } from '../types/kesiswaan';

export interface LogIncidentFormPayload {
  student: Student;
  rule: RuleCatalogItem;
  date: string;
  time: string;
  location: string;
  notes: string;
  actionTaken: string;
  openWhatsAppAfter: boolean;
}

interface LogIncidentModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: RuleType;
  defaultStudentId?: string;
  students: Student[];
  rules: RuleCatalogItem[];
  settings: SchoolSettings;
  onSubmit: (payload: LogIncidentFormPayload) => Promise<void>;
}

export function LogIncidentModal({
  open,
  onClose,
  defaultType = 'pelanggaran',
  defaultStudentId,
  students,
  rules,
  settings,
  onSubmit,
}: LogIncidentModalProps) {
  const [type, setType] = useState<RuleType>(defaultType);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(defaultStudentId || '');
  const [selectedRuleId, setSelectedRuleId] = useState('');
  const [date, setDate] = useState(todayDateISO());
  const [time, setTime] = useState(currentTimeHHMM());
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [openWaAfter, setOpenWaAfter] = useState(defaultType === 'pelanggaran');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(defaultType);
      setSelectedStudentId(defaultStudentId || '');
      setStudentSearch('');
      setSelectedRuleId('');
      setDate(todayDateISO());
      setTime(currentTimeHHMM());
      setLocation('');
      setNotes('');
      setActionTaken('');
      setOpenWaAfter(defaultType === 'pelanggaran');
      setError(null);
    }
  }, [open, defaultType, defaultStudentId]);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'aktif'),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return activeStudents.slice(0, 40);
    return activeStudents
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [activeStudents, studentSearch]);

  const filteredRules = useMemo(
    () => rules.filter((r) => r.isActive && r.type === type),
    [rules, type]
  );

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const selectedRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId && r.type === type) || null,
    [rules, selectedRuleId, type]
  );

  useEffect(() => {
    if (selectedRule && !actionTaken && selectedRule.defaultAction) {
      setActionTaken(selectedRule.defaultAction);
    }
  }, [selectedRule, actionTaken]);

  if (!open) return null;

  const projectedViolation = selectedStudent
    ? selectedStudent.totalViolationPoints + (type === 'pelanggaran' && selectedRule ? selectedRule.points : 0)
    : 0;
  const projectedAchievement = selectedStudent
    ? selectedStudent.totalAchievementPoints + (type === 'prestasi' && selectedRule ? selectedRule.points : 0)
    : 0;
  const projectedNet = computeNetPoints(projectedViolation, projectedAchievement);
  const projectedLevel = computeSpLevel(projectedNet, settings);
  const willEscalateSp =
    selectedStudent &&
    type === 'pelanggaran' &&
    selectedRule &&
    projectedLevel !== 'aman' &&
    projectedLevel !== selectedStudent.currentSpLevel;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedStudent) {
      setError('Pilih siswa terlebih dahulu.');
      return;
    }
    if (!selectedRule) {
      setError(`Pilih butir ${type === 'pelanggaran' ? 'pelanggaran' : 'prestasi'}.`);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Format tanggal tidak valid.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Format jam tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        student: selectedStudent,
        rule: selectedRule,
        date,
        time,
        location: location.trim(),
        notes: notes.trim(),
        actionTaken: actionTaken.trim(),
        openWhatsAppAfter: openWaAfter,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-incident-title"
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xl flex flex-col max-h-[92vh]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="log-incident-title" className="text-lg font-bold text-slate-900">
              Catat Kejadian Otomatis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nomor register, akumulasi poin, dan evaluasi ambang SP dihitung otomatis
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup formulir"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleFormSubmit(e)} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-5">
            {/* Segmented Type Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setType('pelanggaran');
                  setSelectedRuleId('');
                  setActionTaken('');
                  setOpenWaAfter(true);
                }}
                className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  type === 'pelanggaran'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pelanggaran Tata Tertib
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('prestasi');
                  setSelectedRuleId('');
                  setActionTaken('');
                  setOpenWaAfter(false);
                }}
                className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  type === 'prestasi'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Prestasi &amp; Kebaikan
              </button>
            </div>

            {error && (
              <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                {error}
              </div>
            )}

            {/* Student Picker */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pilih Siswa <span className="text-red-600">*</span>
              </label>
              <div className="relative mb-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari nama, NIS, atau kelas..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-emerald-700"
              >
                <option value="">-- Pilih siswa ({filteredStudents.length} tersedia) --</option>
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} — {s.className} (NIS {s.nis} · Poin bersih: {s.netPoints})
                  </option>
                ))}
              </select>
            </div>

            {/* Rule Picker */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {type === 'pelanggaran' ? 'Butir Pelanggaran' : 'Butir Prestasi / Kebaikan'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <select
                required
                value={selectedRuleId}
                onChange={(e) => {
                  setSelectedRuleId(e.target.value);
                  const found = rules.find((r) => r.id === e.target.value);
                  setActionTaken(found?.defaultAction || '');
                }}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-emerald-700"
              >
                <option value="">-- Pilih butir tata tertib --</option>
                {filteredRules.map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.code}] {r.title} ({type === 'pelanggaran' ? `+${r.points}` : `-${r.points}`} poin · {CATEGORY_LABELS[r.category]})
                  </option>
                ))}
              </select>
            </div>

            {/* Date, Time, Location */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Tanggal</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Waktu (WIB)</label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Lokasi</label>
                <input
                  type="text"
                  maxLength={120}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Gerbang / Kelas / Musholla"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {/* Action Taken & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tindakan Awal / Apresiasi
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="Diisi otomatis dari aturan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Catatan Tambahan / Kronologi
                </label>
                <input
                  type="text"
                  maxLength={600}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Kronologi singkat jika diperlukan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {/* Live Impact Calculation Preview */}
            {selectedStudent && selectedRule && (
              <div
                className={`rounded-lg border p-4 text-sm ${
                  willEscalateSp
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : type === 'prestasi'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-semibold">
                    Simulasi Dampak Poin Otomatis
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {selectedStudent.netPoints} → {projectedNet} poin bersih
                  </span>
                </div>
                <p className="text-xs opacity-90">
                  Status disiplin: <strong>{SP_LEVEL_LABELS[selectedStudent.currentSpLevel]}</strong> →{' '}
                  <strong>{SP_LEVEL_LABELS[projectedLevel]}</strong>
                  {willEscalateSp
                    ? ' · Sistem akan otomatis membuat entri Tindak Lanjut & Surat Peringatan baru.'
                    : ''}
                </p>
              </div>
            )}

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={openWaAfter}
                onChange={(e) => setOpenWaAfter(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 rounded"
              />
              <span>Buka pratinjau laporan WhatsApp ke orang tua setelah catatan tersimpan</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedStudent || !selectedRule}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 transition-colors cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
