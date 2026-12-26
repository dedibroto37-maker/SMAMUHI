import { Download, MessageCircle, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportToCsv, formatShortDateID } from '../lib/automation';
import type { Incident, IncidentStatus, RuleType, Student } from '../types/kesiswaan';
import { CATEGORY_LABELS, INCIDENT_STATUS_LABELS } from '../types/kesiswaan';

interface IncidentsPageProps {
  mode: 'all' | 'prestasi';
  incidents: Incident[];
  students: Student[];
  isAdmin: boolean;
  currentUserId: string;
  onOpenLogModal: (type: RuleType) => void;
  onSendWhatsApp: (incident: Incident) => void;
  onUpdateStatus: (incident: Incident, status: IncidentStatus) => Promise<void>;
  onDeleteIncident: (incident: Incident) => Promise<void>;
  onInspectStudent: (student: Student) => void;
}

export function IncidentsPage({
  mode,
  incidents,
  students,
  isAdmin,
  currentUserId,
  onOpenLogModal,
  onSendWhatsApp,
  onUpdateStatus,
  onDeleteIncident,
  onInspectStudent,
}: IncidentsPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'semua' | RuleType>(
    mode === 'prestasi' ? 'prestasi' : 'semua'
  );
  const [statusFilter, setStatusFilter] = useState<'semua' | IncidentStatus>('semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const effectiveType = mode === 'prestasi' ? 'prestasi' : typeFilter;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents
      .filter((i) => (effectiveType === 'semua' ? true : i.type === effectiveType))
      .filter((i) => (statusFilter === 'semua' ? true : i.status === statusFilter))
      .filter((i) => {
        if (!q) return true;
        return (
          i.studentName.toLowerCase().includes(q) ||
          i.studentClass.toLowerCase().includes(q) ||
          i.ruleTitle.toLowerCase().includes(q) ||
          i.registerNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [incidents, effectiveType, statusFilter, search]);

  const handleExport = () => {
    exportToCsv(
      mode === 'prestasi' ? 'rekap-prestasi-smamuhi.csv' : 'rekap-kejadian-smamuhi.csv',
      [
        'No Register',
        'Tanggal',
        'Jam',
        'Nama Siswa',
        'Kelas',
        'Jenis',
        'Kategori',
        'Uraian',
        'Poin',
        'Status',
        'Pelapor',
        'Catatan',
      ],
      filtered.map((i) => [
        i.registerNumber,
        i.date,
        i.time,
        i.studentName,
        i.studentClass,
        i.type,
        CATEGORY_LABELS[i.category],
        i.ruleTitle,
        i.type === 'pelanggaran' ? i.points : -i.points,
        INCIDENT_STATUS_LABELS[i.status],
        i.reporterName,
        i.notes || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari siswa, kelas, register, atau aturan..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
            />
          </div>

          {mode !== 'prestasi' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['semua', 'pelanggaran', 'prestasi'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTypeFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    typeFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'semua' ? 'Semua' : tab === 'pelanggaran' ? 'Pelanggaran' : 'Prestasi'}
                </button>
              ))}
            </div>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'semua' | IncidentStatus)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-emerald-700"
          >
            <option value="semua">Semua Status</option>
            {(Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[]).map((st) => (
              <option key={st} value={st}>
                {INCIDENT_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenLogModal(mode === 'prestasi' ? 'prestasi' : 'pelanggaran')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{mode === 'prestasi' ? 'Catat Prestasi' : 'Catat Kejadian'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              {mode === 'prestasi'
                ? 'Belum ada catatan prestasi siswa.'
                : 'Belum ada catatan kejadian yang cocok dengan filter.'}
            </p>
            <p className="text-xs text-slate-500 mb-5">
              Tambahkan catatan baru agar poin siswa dan laporan orang tua terhitung otomatis.
            </p>
            <button
              type="button"
              onClick={() => onOpenLogModal(mode === 'prestasi' ? 'prestasi' : 'pelanggaran')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{mode === 'prestasi' ? 'Catat Prestasi Pertama' : 'Catat Kejadian Pertama'}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm min-w-[820px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Register / Waktu</th>
                  <th className="text-left px-4 py-3 font-medium">Siswa</th>
                  <th className="text-left px-4 py-3 font-medium">Uraian Kejadian</th>
                  <th className="text-right px-4 py-3 font-medium">Poin</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((inc) => {
                  const canDelete = isAdmin || inc.reporterUid === currentUserId;
                  const studentRef = students.find((s) => s.id === inc.studentId);
                  const isLocked = !isAdmin && inc.status === 'selesai';

                  return (
                    <tr key={inc.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-medium text-slate-800 tabular-nums">
                          {inc.registerNumber}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {formatShortDateID(inc.date)} · {inc.time}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => studentRef && onInspectStudent(studentRef)}
                          className="text-left hover:underline cursor-pointer"
                        >
                          <p className="font-medium text-slate-900">{inc.studentName}</p>
                        </button>
                        <p className="text-xs text-slate-500">Kelas {inc.studentClass}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="text-slate-900 font-medium">{inc.ruleTitle}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {CATEGORY_LABELS[inc.category]}
                          {inc.location ? ` · ${inc.location}` : ''}
                          {` · Oleh ${inc.reporterName}`}
                        </p>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          inc.type === 'pelanggaran' ? 'text-red-700' : 'text-blue-700'
                        }`}
                      >
                        {inc.type === 'pelanggaran' ? `+${inc.points}` : `-${inc.points}`}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isLocked ? (
                          <span className="text-xs font-medium text-emerald-700">
                            {INCIDENT_STATUS_LABELS[inc.status]}
                          </span>
                        ) : (
                          <select
                            aria-label={`Ubah status ${inc.registerNumber}`}
                            value={inc.status}
                            onChange={(e) =>
                              void onUpdateStatus(inc, e.target.value as IncidentStatus)
                            }
                            className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-emerald-700"
                          >
                            {(Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {INCIDENT_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSendWhatsApp(inc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Lapor WA</span>
                          </button>
                          {canDelete &&
                            (confirmDeleteId === inc.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteIncident(inc);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-red-700 rounded hover:bg-red-800 cursor-pointer"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label="Hapus catatan"
                                onClick={() => setConfirmDeleteId(inc.id)}
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ))}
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
    </div>
  );
}
