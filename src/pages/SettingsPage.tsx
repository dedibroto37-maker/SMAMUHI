import { useEffect, useState } from 'react';
import type { SchoolSettings, UserProfile, UserRole } from '../types/kesiswaan';
import { ADMIN_EMAIL, ROLE_LABELS } from '../types/kesiswaan';

interface SettingsPageProps {
  settings: SchoolSettings;
  users: UserProfile[];
  isAdmin: boolean;
  currentUid: string;
  onSaveSettings: (next: Omit<SchoolSettings, 'updatedAt'>) => Promise<void>;
  onUpdateUserRole: (uid: string, role: UserRole) => Promise<void>;
}

export function SettingsPage({
  settings,
  users,
  isAdmin,
  currentUid,
  onSaveSettings,
  onUpdateUserRole,
}: SettingsPageProps) {
  const [form, setForm] = useState<Omit<SchoolSettings, 'updatedAt'>>({
    foundationName: settings.foundationName,
    schoolName: settings.schoolName,
    npsn: settings.npsn,
    address: settings.address,
    website: settings.website || '',
    phone: settings.phone || '',
    email: settings.email || '',
    principalName: settings.principalName || '',
    principalNbm: settings.principalNbm || '',
    vicePrincipalName: settings.vicePrincipalName || '',
    vicePrincipalNbm: settings.vicePrincipalNbm || '',
    academicYear: settings.academicYear || '2026/2027',
    semester: settings.semester || 'Genap',
    sp0Threshold: settings.sp0Threshold,
    sp1Threshold: settings.sp1Threshold,
    sp2Threshold: settings.sp2Threshold,
    sp3Threshold: settings.sp3Threshold,
    lateToViolationCount: settings.lateToViolationCount || 3,
    lateViolationPoints: settings.lateViolationPoints || 5,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      foundationName: settings.foundationName,
      schoolName: settings.schoolName,
      npsn: settings.npsn,
      address: settings.address,
      website: settings.website || '',
      phone: settings.phone || '',
      email: settings.email || '',
      principalName: settings.principalName || '',
      principalNbm: settings.principalNbm || '',
      vicePrincipalName: settings.vicePrincipalName || '',
      vicePrincipalNbm: settings.vicePrincipalNbm || '',
      academicYear: settings.academicYear || '2026/2027',
      semester: settings.semester || 'Genap',
      sp0Threshold: settings.sp0Threshold,
      sp1Threshold: settings.sp1Threshold,
      sp2Threshold: settings.sp2Threshold,
      sp3Threshold: settings.sp3Threshold,
      lateToViolationCount: settings.lateToViolationCount || 3,
      lateViolationPoints: settings.lateViolationPoints || 5,
    });
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* School Identity & SP Thresholds */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Identitas Kop Surat Resmi &amp; Ambang Batas Poin SP
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Digunakan pada seluruh surat resmi PDF, laporan WhatsApp, dan evaluasi otomatis status SP siswa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Majelis / Yayasan</label>
            <input
              disabled={!isAdmin}
              required
              maxLength={140}
              value={form.foundationName}
              onChange={(e) => setForm({ ...form, foundationName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Sekolah</label>
            <input
              disabled={!isAdmin}
              required
              maxLength={140}
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NPSN</label>
            <input
              disabled={!isAdmin}
              required
              maxLength={20}
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Lengkap</label>
            <input
              disabled={!isAdmin}
              required
              maxLength={260}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
            <input
              disabled={!isAdmin}
              maxLength={120}
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email / Telepon</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                disabled={!isAdmin}
                maxLength={120}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
              <input
                disabled={!isAdmin}
                maxLength={40}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Telepon"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Kepala Sekolah</label>
            <input
              disabled={!isAdmin}
              maxLength={120}
              value={form.principalName}
              onChange={(e) => setForm({ ...form, principalName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NBM Kepala Sekolah</label>
            <input
              disabled={!isAdmin}
              maxLength={40}
              value={form.principalNbm}
              onChange={(e) => setForm({ ...form, principalNbm: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Wakasek Kesiswaan</label>
            <input
              disabled={!isAdmin}
              maxLength={120}
              value={form.vicePrincipalName}
              onChange={(e) => setForm({ ...form, vicePrincipalName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NBM Wakasek Kesiswaan</label>
            <input
              disabled={!isAdmin}
              maxLength={40}
              value={form.vicePrincipalNbm}
              onChange={(e) => setForm({ ...form, vicePrincipalNbm: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tahun Ajaran</label>
            <input
              disabled={!isAdmin}
              maxLength={30}
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
            <select
              disabled={!isAdmin}
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value as 'Ganjil' | 'Genap' })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Ambang Batas Poin Bersih &amp; Keterlambatan</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1">Pembinaan</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={1}
                max={500}
                value={form.sp0Threshold}
                onChange={(e) => setForm({ ...form, sp0Threshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">SP 1</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={form.sp0Threshold}
                max={500}
                value={form.sp1Threshold}
                onChange={(e) => setForm({ ...form, sp1Threshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">SP 2</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={form.sp1Threshold}
                max={500}
                value={form.sp2Threshold}
                onChange={(e) => setForm({ ...form, sp2Threshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">SP 3</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={form.sp2Threshold}
                max={1000}
                value={form.sp3Threshold}
                onChange={(e) => setForm({ ...form, sp3Threshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Batas Terlambat</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={1}
                max={20}
                value={form.lateToViolationCount}
                onChange={(e) => setForm({ ...form, lateToViolationCount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Poin Terlambat</label>
              <input
                disabled={!isAdmin}
                type="number"
                min={1}
                max={50}
                value={form.lateViolationPoints}
                onChange={(e) => setForm({ ...form, lateViolationPoints: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-55 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan Sekolah'}
            </button>
          </div>
        )}
      </form>

      {/* Team Roles Management */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Tim &amp; Hak Akses Guru / Staf
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Guru Piket, Wali Kelas, atau Guru BK yang masuk dengan Google akan muncul di daftar ini untuk diaktifkan oleh Wakasek Kesiswaan ({ADMIN_EMAIL}).
          </p>
        </div>

        {!isAdmin ? (
          <div className="p-6 text-sm text-slate-600">
            Hanya Wakasek Kesiswaan (Admin) yang dapat mengelola peran dan aktivasi akun staf sekolah.
          </div>
        ) : users.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">Belum ada akun staf lain yang terdaftar.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="text-left px-6 py-3 font-medium">Nama Staf</th>
                  <th className="text-left px-6 py-3 font-medium">Email Google</th>
                  <th className="text-left px-6 py-3 font-medium">Peran Akses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => {
                  const isSelfOrRoot = u.uid === currentUid || u.email === ADMIN_EMAIL;
                  return (
                    <tr key={u.uid}>
                      <td className="px-6 py-3 font-medium text-slate-900">{u.displayName}</td>
                      <td className="px-6 py-3 font-mono text-xs text-slate-600">{u.email}</td>
                      <td className="px-6 py-3">
                        {isSelfOrRoot ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            {ROLE_LABELS[u.role]}
                          </span>
                        ) : (
                          <select
                            aria-label={`Ubah peran ${u.displayName}`}
                            value={u.role}
                            onChange={(e) =>
                              void onUpdateUserRole(u.uid, e.target.value as UserRole)
                            }
                            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
