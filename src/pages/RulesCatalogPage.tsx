import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { RuleCatalogItem, RuleCategory, RuleType } from '../types/kesiswaan';
import { CATEGORY_LABELS } from '../types/kesiswaan';

export interface RuleFormPayload {
  id?: string;
  code: string;
  type: RuleType;
  category: RuleCategory;
  title: string;
  description: string;
  points: number;
  defaultAction: string;
  isActive: boolean;
}

interface RulesCatalogPageProps {
  rules: RuleCatalogItem[];
  isAdmin: boolean;
  onSaveRule: (payload: RuleFormPayload) => Promise<void>;
  onDeleteRule: (rule: RuleCatalogItem) => Promise<void>;
}

export function RulesCatalogPage({
  rules,
  isAdmin,
  onSaveRule,
  onDeleteRule,
}: RulesCatalogPageProps) {
  const [tab, setTab] = useState<RuleType>('pelanggaran');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<RuleFormPayload>({
    code: '',
    type: 'pelanggaran',
    category: 'ringan',
    title: '',
    description: '',
    points: 5,
    defaultAction: '',
    isActive: true,
  });

  const filtered = useMemo(
    () =>
      rules
        .filter((r) => r.type === tab)
        .sort((a, b) => a.code.localeCompare(b.code)),
    [rules, tab]
  );

  const openAdd = () => {
    setForm({
      code: tab === 'pelanggaran' ? `PEL-${String(filtered.length + 1).padStart(2, '0')}` : `PRS-${String(filtered.length + 1).padStart(2, '0')}`,
      type: tab,
      category: tab === 'pelanggaran' ? 'ringan' : 'akademik',
      title: '',
      description: '',
      points: tab === 'pelanggaran' ? 10 : 15,
      defaultAction: '',
      isActive: true,
    });
    setShowModal(true);
  };

  const openEdit = (rule: RuleCatalogItem) => {
    setForm({
      id: rule.id,
      code: rule.code,
      type: rule.type,
      category: rule.category,
      title: rule.title,
      description: rule.description || '',
      points: rule.points,
      defaultAction: rule.defaultAction || '',
      isActive: rule.isActive,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveRule(form);
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const categoriesForType: RuleCategory[] =
    form.type === 'pelanggaran'
      ? ['ringan', 'sedang', 'berat']
      : ['akademik', 'non_akademik', 'akhlak'];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('pelanggaran')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              tab === 'pelanggaran'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tata Tertib Pelanggaran ({rules.filter((r) => r.type === 'pelanggaran').length})
          </button>
          <button
            type="button"
            onClick={() => setTab('prestasi')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              tab === 'prestasi'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Poin Prestasi &amp; Kebaikan ({rules.filter((r) => r.type === 'prestasi').length})
          </button>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Butir Aturan</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada butir {tab === 'pelanggaran' ? 'pelanggaran' : 'prestasi'} terdaftar.
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium w-24">Kode</th>
                  <th className="text-left px-4 py-3 font-medium">Uraian &amp; Tindak Lanjut</th>
                  <th className="text-left px-4 py-3 font-medium">Kategori</th>
                  <th className="text-right px-4 py-3 font-medium">Bobot</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  {isAdmin && <th className="text-right px-4 py-3 font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {rule.code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{rule.title}</p>
                      {rule.defaultAction && (
                        <p className="text-xs text-slate-500 mt-0.5">{rule.defaultAction}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {CATEGORY_LABELS[rule.category]}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        rule.type === 'pelanggaran' ? 'text-red-700' : 'text-blue-700'
                      }`}
                    >
                      {rule.type === 'pelanggaran' ? `+${rule.points}` : `-${rule.points}`}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className={rule.isActive ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                        {rule.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Edit aturan"
                            onClick={() => openEdit(rule)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Hapus aturan"
                            onClick={() => void onDeleteRule(rule)}
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {form.id ? 'Edit Butir Tata Tertib' : 'Tambah Butir Tata Tertib'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kode *</label>
                  <input
                    required
                    maxLength={20}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as RuleCategory })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {categoriesForType.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Poin (1–200) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={200}
                    value={form.points}
                    onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Judul Aturan *</label>
                <input
                  required
                  minLength={3}
                  maxLength={160}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tindakan / Pembinaan Standar</label>
                <input
                  maxLength={200}
                  value={form.defaultAction}
                  onChange={(e) => setForm({ ...form, defaultAction: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Penjelasan Tambahan</label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>Aturan aktif dan tampil pada form pencatatan</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm border border-slate-300 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
