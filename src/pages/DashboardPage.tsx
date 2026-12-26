import {
  ArrowRight,
  Database,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortDateID } from '../lib/automation';
import type {
  AttendanceLog,
  FollowUp,
  Incident,
  NavPage,
  RuleCatalogItem,
  Student,
} from '../types/kesiswaan';
import { SP_LEVEL_SHORT } from '../types/kesiswaan';

interface DashboardPageProps {
  students: Student[];
  incidents: Incident[];
  followUps: FollowUp[];
  attendanceLogs: AttendanceLog[];
  rules: RuleCatalogItem[];
  isAdmin: boolean;
  seeding: boolean;
  onSeedInitialData: (includeSampleStudents: boolean) => Promise<void>;
  onOpenLogModal: (type: 'pelanggaran' | 'prestasi') => void;
  onNavigate: (page: NavPage) => void;
  onInspectStudent: (student: Student) => void;
}

export function DashboardPage({
  students,
  incidents,
  followUps,
  attendanceLogs,
  rules,
  isAdmin,
  seeding,
  onSeedInitialData,
  onOpenLogModal,
  onNavigate,
  onInspectStudent,
}: DashboardPageProps) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const activeStudents = students.filter((s) => s.status === 'aktif');
  const violationsThisMonth = incidents.filter(
    (i) => i.type === 'pelanggaran' && i.date.startsWith(currentMonth)
  );
  const achievementsTotal = incidents.filter((i) => i.type === 'prestasi');
  const openFollowUps = followUps.filter((f) => f.status !== 'selesai');
  const todayStr = new Date().toISOString().slice(0, 10);
  const lateToday = attendanceLogs.filter(
    (l) => l.type === 'terlambat' && l.date === todayStr
  );

  // Students needing attention (ordered by netPoints desc)
  const priorityStudents = [...activeStudents]
    .filter((s) => s.netPoints > 0)
    .sort((a, b) => b.netPoints - a.netPoints)
    .slice(0, 6);

  // Chart data: Violations by class
  const classMap = new Map<string, number>();
  incidents
    .filter((i) => i.type === 'pelanggaran')
    .forEach((inc) => {
      classMap.set(inc.studentClass, (classMap.get(inc.studentClass) || 0) + inc.points);
    });
  const classChartData = Array.from(classMap.entries())
    .map(([kelas, poin]) => ({ kelas, poin }))
    .sort((a, b) => b.poin - a.poin)
    .slice(0, 7);

  const recentIncidents = [...incidents]
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
    .slice(0, 6);

  const needsSetup = rules.length === 0 || students.length === 0;

  return (
    <div className="space-y-8">
      {/* First-Time Setup Prompt (Admin Only) */}
      {isAdmin && needsSetup && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Inisialisasi Data Awal Sekolah
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              {rules.length === 0
                ? 'Katalog tata tertib SMA Muhammadiyah masih kosong. Muat 19 butir standar pelanggaran & prestasi agar pencatatan otomatis siap dipakai.'
                : 'Belum ada data siswa aktif. Tambahkan atau impor CSV di menu Data Siswa, atau muat 5 contoh siswa untuk mencoba alur laporan.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onSeedInitialData(false)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Memuat...' : 'Muat Katalog Aturan'}</span>
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onSeedInitialData(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span>{seeding ? 'Memuat...' : 'Muat Katalog + 5 Contoh Siswa'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <button
          type="button"
          onClick={() => onNavigate('siswa')}
          className="text-left p-5 hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Siswa Aktif</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-900">
            {activeStudents.length}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Terlambat hari ini: <span className="font-mono tabular-nums text-slate-800">{lateToday.length}</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kejadian')}
          className="text-left p-5 hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Pelanggaran Bulan Ini</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-red-700">
            {violationsThisMonth.length}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Total poin bulan ini:{' '}
            <span className="font-mono tabular-nums text-slate-800">
              {violationsThisMonth.reduce((sum, i) => sum + i.points, 0)}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tindak_lanjut')}
          className="text-left p-5 hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Antrean SP &amp; BK Aktif</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-amber-700">
            {openFollowUps.length}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Menunggu tindak lanjut pembinaan
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('prestasi')}
          className="text-left p-5 hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 mb-2">Prestasi Tercatat</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {achievementsTotal.length}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Poin penyeimbang:{' '}
            <span className="font-mono tabular-nums text-slate-800">
              -{achievementsTotal.reduce((sum, i) => sum + i.points, 0)}
            </span>
          </p>
        </button>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Chart + Recent Logs */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Akumulasi Poin Pelanggaran per Kelas
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan total poin yang tercatat untuk pemetaan pembinaan
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogModal('pelanggaran')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat</span>
              </button>
            </div>

            {classChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
                Belum ada data pelanggaran untuk ditampilkan pada grafik.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="kelas"
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="poin" name="Total Poin" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-slate-900">Catatan Terbaru</h2>
              <button
                type="button"
                onClick={() => onNavigate('kejadian')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
              >
                <span>Lihat semua</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {recentIncidents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada catatan pelanggaran maupun prestasi.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {inc.studentName}{' '}
                        <span className="font-normal text-slate-500">· {inc.studentClass}</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {inc.ruleTitle} · {formatShortDateID(inc.date)}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        inc.type === 'pelanggaran' ? 'text-red-700' : 'text-blue-700'
                      }`}
                    >
                      {inc.type === 'pelanggaran' ? `+${inc.points}` : `-${inc.points}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Priority Attention Students */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Siswa dalam Pantauan Poin
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Urutan poin bersih tertinggi untuk pembinaan &amp; SP
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tindak_lanjut')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
            >
              Antrean SP
            </button>
          </div>
          {priorityStudents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Seluruh siswa saat ini memiliki 0 poin pelanggaran bersih.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {priorityStudents.map((s) => {
                const statusClass =
                  s.currentSpLevel === 'sp3' || s.currentSpLevel === 'sp2'
                    ? 'text-red-700'
                    : s.currentSpLevel === 'sp1' || s.currentSpLevel === 'pembinaan'
                    ? 'text-amber-700'
                    : 'text-slate-600';
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onInspectStudent(s)}
                    className="w-full text-left px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {s.fullName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Kelas {s.className} ·{' '}
                        <span className={`font-medium ${statusClass}`}>
                          {SP_LEVEL_SHORT[s.currentSpLevel]}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-base font-bold tabular-nums text-slate-900">
                        {s.netPoints}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        +{s.totalViolationPoints} / -{s.totalAchievementPoints}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
