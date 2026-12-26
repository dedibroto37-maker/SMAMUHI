import { LogOut, RefreshCw } from 'lucide-react';
import { resolveSchoolLogo } from '../lib/logo';
import type { UserProfile } from '../types/kesiswaan';
import { ADMIN_EMAIL, ROLE_LABELS } from '../types/kesiswaan';

interface PendingApprovalViewProps {
  profile: UserProfile;
  onRefresh: () => void;
  onSignOut: () => void;
  logoUrl?: string;
}

export function PendingApprovalView({
  profile,
  onRefresh,
  onSignOut,
  logoUrl,
}: PendingApprovalViewProps) {
  const isInactive = profile.role === 'nonaktif';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-6">
          <img
            src={resolveSchoolLogo(logoUrl)}
            alt="SMAMUHI"
            referrerPolicy="no-referrer"
            className="w-11 h-11 object-contain rounded-lg border border-slate-200"
          />
          <div>
            <p className="text-xs text-slate-500">SIM-Kesiswaan SMAMUHI</p>
            <h1 className="text-lg font-bold text-slate-900">
              {isInactive ? 'Akses Akun Dinonaktifkan' : 'Menunggu Aktivasi Peran'}
            </h1>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          {isInactive
            ? 'Akun Anda saat ini berstatus nonaktif. Hubungi Wakil Bidang Kesiswaan SMA Muhammadiyah 1 Sekampung Udik apabila Anda memerlukan akses kembali.'
            : 'Akun Google Anda telah tercatat pada sistem sekolah. Demi keamanan data siswa dan kontak wali murid, Wakil Bidang Kesiswaan perlu mengaktifkan peran Anda terlebih dahulu.'}
        </p>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6 text-sm space-y-2">
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Nama</span>
            <span className="font-medium text-slate-900 text-right">{profile.displayName}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Email</span>
            <span className="font-mono text-xs text-slate-800 text-right">{profile.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Status</span>
            <span className="font-medium text-amber-700 text-right">{ROLE_LABELS[profile.role]}</span>
          </div>
          <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
            <span className="text-slate-500">Admin Sekolah</span>
            <span className="font-mono text-xs text-slate-700 text-right">{ADMIN_EMAIL}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRefresh}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Periksa Status</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
