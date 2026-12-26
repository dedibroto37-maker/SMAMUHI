import { MessageCircle, Plus, Printer, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatShortDateID, todayDateISO } from '../lib/automation';
import type {
  FollowUp,
  FollowUpStatus,
  SpLevel,
  Student,
} from '../types/kesiswaan';
import {
  FOLLOWUP_STATUS_LABELS,
  SP_LEVEL_LABELS,
  SP_LEVEL_SHORT,
} from '../types/kesiswaan';

interface FollowUpsPageProps {
  followUps: FollowUp[];
  students: Student[];
  isAdmin: boolean;
  canManageCounseling: boolean;
  onCreateFollowUp: (
    student: Student,
    level: Exclude<SpLevel, 'aman'>,
    meetingDate: string,
    notes: string
  ) => Promise<void>;
  onUpdateFollowUp: (
    followUp: FollowUp,
    updates: {
      status: FollowUpStatus;
      meetingDate: string;
      counselingNotes: string;
      parentResponse: string;
    }
  ) => Promise<void>;
  onSendWa: (followUp: FollowUp) => void;
  onPrintLetter: (followUp: FollowUp) => void;
}

export function FollowUpsPage({
  followUps,
  students,
  isAdmin,
  canManageCounseling,
  onCreateFollowUp,
  onUpdateFollowUp,
  onSendWa,
  onPrintLetter,
}: FollowUpsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | FollowUpStatus>('semua');
  const [showCreate, setShowCreate] = useState(false);
  const [newStudentId, setNewStudentId] = useState('');
  const [newLevel, setNewLevel] = useState<Exclude<SpLevel, 'aman'>>('sp1');
  const [newMeetingDate, setNewMeetingDate] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<FollowUp | null>(null);
  const [editStatus, setEditStatus] = useState<FollowUpStatus>('menunggu');
  const [editMeeting, setEditMeeting] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editParentResponse, setEditParentResponse] = useState('');

  const filtered = useMemo(() => {
    return followUps
      .filter((f) => (statusFilter === 'semua' ? true : f.status === statusFilter))
      .sort((a, b) => b.letterIssuedDate.localeCompare(a.letterIssuedDate));
  }, [followUps, statusFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === newStudentId);
    if (!stu) return;
    setSaving(true);
    try {
      await onCreateFollowUp(stu, newLevel, newMeetingDate, newNotes.trim());
      setShowCreate(false);
      setNewStudentId('');
      setNewMeetingDate('');
      setNewNotes('');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (fu: FollowUp) => {
    setEditing(fu);
    setEditStatus(fu.status);
    setEditMeeting(fu.meetingDate || '');
    setEditNotes(fu.counselingNotes || '');
    setEditParentResponse(fu.parentResponse || '');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await onUpdateFollowUp(editing, {
        status: editStatus,
        meetingDate: editMeeting,
        counselingNotes: editNotes.trim(),
        parentResponse: editParentResponse.trim(),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['semua', 'menunggu', 'diproses', 'dipanggil', 'selesai'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'semua' ? 'Semua Kasus' : FOLLOWUP_STATUS_LABELS[st]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setNewMeetingDate(todayDateISO());
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Terbitkan SP / Pembinaan</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Tidak ada antrean surat peringatan atau tindak lanjut BK.
            </p>
            <p className="text-xs text-slate-500">
              Entri SP dibuat otomatis saat poin bersih siswa menembus ambang batas sekolah, atau dapat diterbitkan manual di atas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm min-w-[820px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">No. Surat / Tanggal</th>
                  <th className="text-left px-4 py-3 font-medium">Siswa</th>
                  <th className="text-left px-4 py-3 font-medium">Tingkat</th>
                  <th className="text-right px-4 py-3 font-medium">Pemicu</th>
                  <th className="text-left px-4 py-3 font-medium">Status &amp; WA</th>
                  <th className="text-right px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((fu) => {
                  const lvlTone =
                    fu.level === 'sp3' || fu.level === 'sp2'
                      ? 'text-red-700 font-bold'
                      : 'text-amber-700 font-semibold';
                  const canEdit = isAdmin || (canManageCounseling && fu.status !== 'selesai');
                  return (
                    <tr key={fu.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-slate-900">
                          {fu.letterNumber}
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          {formatShortDateID(fu.letterIssuedDate)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{fu.studentName}</p>
                        <p className="text-xs text-slate-500">
                          Kelas {fu.studentClass}
                          {fu.meetingDate ? ` · Jadwal: ${formatShortDateID(fu.meetingDate)}` : ''}
                        </p>
                      </td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${lvlTone}`}>
                        {SP_LEVEL_SHORT[fu.level]}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {fu.triggerNetPoints}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-slate-800">
                          {FOLLOWUP_STATUS_LABELS[fu.status]}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {fu.waSentCount > 0 ? `WA terkirim ${fu.waSentCount}×` : 'Belum dikirim WA'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSendWa(fu)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintLetter(fu)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(fu)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              Catat BK
                            </button>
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

      {/* Manual Create Modal */}
      {showCreate && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Terbitkan Surat Peringatan / Pembinaan</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateSubmit(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Siswa *</label>
                <select
                  required
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Pilih siswa --</option>
                  {students.filter((s) => s.status === 'aktif').map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} — {s.className} (Poin bersih: {s.netPoints})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tingkat Surat</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as Exclude<SpLevel, 'aman'>)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {(['pembinaan', 'sp1', 'sp2', 'sp3'] as const).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {SP_LEVEL_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jadwal Panggilan Ortu</label>
                  <input
                    type="date"
                    value={newMeetingDate}
                    onChange={(e) => setNewMeetingDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Catatan Awal Pembinaan</label>
                <textarea
                  rows={3}
                  maxLength={800}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Ringkasan dasar penerbitan surat..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-sm border border-slate-300 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
                >
                  {saving ? 'Menerbitkan...' : 'Terbitkan Surat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Counseling / BK Modal */}
      {editing && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Tindak Lanjut &amp; Catatan BK</h2>
                <p className="text-xs text-slate-500">
                  {editing.studentName} · {editing.letterNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleEditSubmit(e)} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status Penanganan</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as FollowUpStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(FOLLOWUP_STATUS_LABELS) as FollowUpStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {FOLLOWUP_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jadwal Pertemuan Ortu</label>
                  <input
                    type="date"
                    value={editMeeting}
                    onChange={(e) => setEditMeeting(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Catatan Konseling / Pembinaan BK</label>
                <textarea
                  rows={3}
                  maxLength={800}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggapan Orang Tua / Hasil Kesepakatan</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={editParentResponse}
                  onChange={(e) => setEditParentResponse(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm border border-slate-300 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Hasil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
