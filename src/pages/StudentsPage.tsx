import { doc, getDoc } from 'firebase/firestore';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  exportToCsv,
  parseStudentsCsv,
  type ParsedStudentCsvRow,
} from '../lib/automation';
import { db } from '../lib/firebase';
import type {
  SpLevel,
  Student,
  StudentGuardianPrivate,
  StudentStatus,
} from '../types/kesiswaan';
import { SP_LEVEL_SHORT } from '../types/kesiswaan';

export interface StudentFormPayload {
  id?: string;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  homeroomTeacher: string;
  status: StudentStatus;
  guardianName: string;
  parentPhone: string;
  parentAddress: string;
}

interface StudentsPageProps {
  students: Student[];
  isAdmin: boolean;
  onSaveStudent: (payload: StudentFormPayload) => Promise<void>;
  onDeleteStudent: (student: Student) => Promise<void>;
  onImportStudents: (rows: ParsedStudentCsvRow[]) => Promise<number>;
  onInspectStudent: (student: Student) => void;
}

export function StudentsPage({
  students,
  isAdmin,
  onSaveStudent,
  onDeleteStudent,
  onImportStudents,
  onInspectStudent,
}: StudentsPageProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('semua');
  const [spFilter, setSpFilter] = useState<'semua' | SpLevel>('semua');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<StudentFormPayload>({
    nis: '',
    nisn: '',
    fullName: '',
    gender: 'L',
    className: '',
    homeroomTeacher: '',
    status: 'aktif',
    guardianName: '',
    parentPhone: '',
    parentAddress: '',
  });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // CSV Import state
  const fileRef = useRef<HTMLInputElement>(null);
  const [csvRows, setCsvRows] = useState<ParsedStudentCsvRow[]>([]);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importing, setImporting] = useState(false);

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => set.add(s.className));
    return Array.from(set).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => (classFilter === 'semua' ? true : s.className === classFilter))
      .filter((s) => (spFilter === 'semua' ? true : s.currentSpLevel === spFilter))
      .filter((s) => {
        if (!q) return true;
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          (s.nisn || '').toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${a.className} ${a.fullName}`.localeCompare(`${b.className} ${b.fullName}`));
  }, [students, classFilter, spFilter, search]);

  const openAdd = () => {
    setEditingId(undefined);
    setForm({
      nis: '',
      nisn: '',
      fullName: '',
      gender: 'L',
      className: 'X-A',
      homeroomTeacher: '',
      status: 'aktif',
      guardianName: '',
      parentPhone: '',
      parentAddress: '',
    });
    setShowForm(true);
  };

  const openEdit = async (student: Student) => {
    setEditingId(student.id);
    setForm({
      id: student.id,
      nis: student.nis,
      nisn: student.nisn || '',
      fullName: student.fullName,
      gender: student.gender,
      className: student.className,
      homeroomTeacher: student.homeroomTeacher || '',
      status: student.status,
      guardianName: student.guardianName || '',
      parentPhone: '',
      parentAddress: '',
    });
    setShowForm(true);
    try {
      const snap = await getDoc(doc(db, 'students', student.id, 'private', 'guardian'));
      if (snap.exists()) {
        const g = snap.data() as StudentGuardianPrivate;
        setForm((prev) => ({
          ...prev,
          parentPhone: g.parentPhone || '',
          parentAddress: g.parentAddress || '',
        }));
      }
    } catch {
      // keep blank cleanly
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveStudent({ ...form, id: editingId });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'data-siswa-smamuhi.csv',
      ['NIS', 'NISN', 'Nama Lengkap', 'JK', 'Kelas', 'Wali Kelas', 'Nama Wali', 'Poin Pelanggaran', 'Poin Prestasi', 'Poin Bersih', 'Status SP', 'Status'],
      filtered.map((s) => [
        s.nis,
        s.nisn || '',
        s.fullName,
        s.gender,
        s.className,
        s.homeroomTeacher || '',
        s.guardianName || '',
        s.totalViolationPoints,
        s.totalAchievementPoints,
        s.netPoints,
        SP_LEVEL_SHORT[s.currentSpLevel],
        s.status,
      ])
    );
  };

  const handleDownloadTemplate = () => {
    exportToCsv(
      'template-impor-siswa-smamuhi.csv',
      ['NIS', 'NISN', 'Nama Lengkap', 'JK (L/P)', 'Kelas', 'Wali Kelas', 'Nama Wali', 'No WA Wali', 'Alamat'],
      [
        ['250101', '0091234501', 'Contoh Nama Siswa', 'L', 'X-A', 'Siti Rahmawati, S.Pd.', 'Bapak Ahmad', '081272009999', 'Mengandung Sari, Sekampung Udik'],
      ]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseStudentsCsv(text);
      setCsvRows(parsed);
      setShowImportModal(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const validCsvRows = csvRows.filter((r) => !r.error);

  const handleConfirmImport = async () => {
    if (validCsvRows.length === 0) return;
    setImporting(true);
    try {
      await onImportStudents(validCsvRows);
      setShowImportModal(false);
      setCsvRows([]);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, atau NISN..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="semua">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={spFilter}
            onChange={(e) => setSpFilter(e.target.value as 'semua' | SpLevel)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="semua">Semua Status SP</option>
            {(Object.keys(SP_LEVEL_SHORT) as SpLevel[]).map((lvl) => (
              <option key={lvl} value={lvl}>
                {SP_LEVEL_SHORT[lvl]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Impor CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Siswa</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Belum ada data siswa yang ditampilkan.
            </p>
            <p className="text-xs text-slate-500 mb-5">
              Tambahkan siswa satu per satu atau impor massal menggunakan file CSV.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Unduh Template CSV
              </button>
              <button
                type="button"
                onClick={openAdd}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
              >
                Tambah Siswa Pertama
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm min-w-[780px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">NIS / NISN</th>
                  <th className="text-left px-4 py-3 font-medium">Nama Lengkap</th>
                  <th className="text-left px-4 py-3 font-medium">Kelas</th>
                  <th className="text-right px-4 py-3 font-medium">Pelanggaran</th>
                  <th className="text-right px-4 py-3 font-medium">Prestasi</th>
                  <th className="text-right px-4 py-3 font-medium">Poin Bersih</th>
                  <th className="text-left px-4 py-3 font-medium">Status SP</th>
                  <th className="text-right px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((s) => {
                  const spTone =
                    s.currentSpLevel === 'sp3' || s.currentSpLevel === 'sp2'
                      ? 'text-red-700 font-semibold'
                      : s.currentSpLevel === 'sp1' || s.currentSpLevel === 'pembinaan'
                      ? 'text-amber-700 font-semibold'
                      : 'text-emerald-700 font-medium';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        <p className="text-slate-900 font-medium">{s.nis}</p>
                        <p>{s.nisn || '-'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onInspectStudent(s)}
                          className="text-left font-semibold text-slate-900 hover:text-emerald-700 hover:underline cursor-pointer"
                        >
                          {s.fullName}
                        </button>
                        <p className="text-xs text-slate-500">
                          {s.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                          {s.guardianName ? ` · Wali: ${s.guardianName}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                        {s.className}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700">
                        +{s.totalViolationPoints}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-blue-700">
                        -{s.totalAchievementPoints}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                        {s.netPoints}
                      </td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${spTone}`}>
                        {SP_LEVEL_SHORT[s.currentSpLevel]}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s)}
                            className="px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            Detail
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                aria-label="Edit siswa"
                                onClick={() => void openEdit(s)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === s.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteStudent(s);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-red-700 rounded cursor-pointer"
                                >
                                  Yakin?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  aria-label="Hapus siswa"
                                  onClick={() => setConfirmDeleteId(s.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Student Modal */}
      {showForm && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">NIS *</label>
                  <input
                    required
                    maxLength={30}
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">NISN</label>
                  <input
                    maxLength={30}
                    value={form.nisn}
                    onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kelas *</label>
                  <input
                    required
                    maxLength={30}
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    placeholder="X-A / XI-MIPA 1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="lulus">Lulus</option>
                    <option value="pindah">Pindah</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Wali Kelas</label>
                <input
                  maxLength={120}
                  value={form.homeroomTeacher}
                  onChange={(e) => setForm({ ...form, homeroomTeacher: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <p className="text-xs font-semibold text-emerald-800">
                  Kontak Orang Tua / Wali Murid (Disimpan Terisolasi)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Nama Wali Murid</label>
                    <input
                      maxLength={120}
                      value={form.guardianName}
                      onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">No. WhatsApp Wali</label>
                    <input
                      type="tel"
                      maxLength={30}
                      value={form.parentPhone}
                      onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Wali Murid</label>
                  <input
                    maxLength={300}
                    value={form.parentAddress}
                    onChange={(e) => setForm({ ...form, parentAddress: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Preview Modal */}
      {showImportModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col max-h-[88vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Pratinjau Impor Data Siswa (CSV)</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {validCsvRows.length} baris valid · {csvRows.length - validCsvRows.length} baris bermasalah
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-left">NIS</th>
                      <th className="px-3 py-2 text-left">Nama</th>
                      <th className="px-3 py-2 text-left">Kelas</th>
                      <th className="px-3 py-2 text-left">No. WA Wali</th>
                      <th className="px-3 py-2 text-left">Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {csvRows.slice(0, 60).map((row, idx) => (
                      <tr key={idx} className={row.error ? 'bg-red-50/70' : ''}>
                        <td className="px-3 py-2 font-mono">{row.nis || '-'}</td>
                        <td className="px-3 py-2 font-medium">{row.fullName || '-'}</td>
                        <td className="px-3 py-2">{row.className || '-'}</td>
                        <td className="px-3 py-2 font-mono">{row.parentPhone || '-'}</td>
                        <td className="px-3 py-2">
                          {row.error ? (
                            <span className="text-red-700 font-medium">{row.error}</span>
                          ) : (
                            <span className="text-emerald-700 font-medium">Siap diimpor</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {csvRows.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-6">
                  File CSV kosong atau tidak dapat dibaca.
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
              >
                Unduh Contoh Template CSV
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg bg-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={importing || validCsvRows.length === 0}
                  onClick={() => void handleConfirmImport()}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
                >
                  {importing ? 'Mengimpor...' : `Impor ${validCsvRows.length} Siswa`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
