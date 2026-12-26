import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  ClipboardList,
  Clock,
  FileWarning,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  LogIncidentModal,
  type LogIncidentFormPayload,
} from './components/LogIncidentModal';
import { LoginView } from './components/LoginView';
import { PendingApprovalView } from './components/PendingApprovalView';
import {
  PrintLetterModal,
  type PrintLetterPayload,
} from './components/PrintLetterModal';
import { StudentDetailModal } from './components/StudentDetailModal';
import { ToastContainer, type ToastItem } from './components/Toast';
import { WhatsAppModal } from './components/WhatsAppModal';
import {
  buildWhatsAppFollowUpMessage,
  buildWhatsAppIncidentMessage,
  computeNetPoints,
  computeSpLevel,
  generateNextSequenceNumber,
  spLevelRank,
  todayDateISO,
  type ParsedStudentCsvRow,
} from './lib/automation';
import {
  DEFAULT_RULE_CATALOG,
  DEFAULT_SCHOOL_SETTINGS,
  SAMPLE_STUDENTS_SEED,
} from './lib/defaults';
import {
  auth,
  db,
  formatReadableError,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  readCachedLogoUrl,
  resolveSchoolLogo,
  validateLogoUrl,
  writeCachedLogoUrl,
} from './lib/logo';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { RulesCatalogPage, type RuleFormPayload } from './pages/RulesCatalogPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage, type StudentFormPayload } from './pages/StudentsPage';
import type {
  AttendanceLog,
  AttendanceType,
  FollowUp,
  FollowUpStatus,
  Incident,
  IncidentStatus,
  NavPage,
  RuleCatalogItem,
  RuleType,
  SchoolSettings,
  SpLevel,
  Student,
  StudentGuardianPrivate,
  UserProfile,
  UserRole,
} from './types/kesiswaan';
import {
  ADMIN_EMAILS,
  ROLE_LABELS,
} from './types/kesiswaan';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dasbor', label: 'Dasbor', icon: LayoutDashboard },
  { id: 'kejadian', label: 'Catat & Riwayat', icon: ClipboardList },
  { id: 'siswa', label: 'Data Siswa', icon: Users },
  { id: 'tindak_lanjut', label: 'Tindak Lanjut & SP', icon: FileWarning },
  { id: 'absensi', label: 'Terlambat & Izin', icon: Clock },
  { id: 'prestasi', label: 'Prestasi', icon: Award },
  { id: 'tata_tertib', label: 'Tata Tertib', icon: BookOpen },
  { id: 'pengaturan', label: 'Pengaturan & Tim', icon: Settings },
];

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  dasbor: {
    title: 'Dasbor Kesiswaan',
    subtitle: 'Ringkasan disiplin, poin pelanggaran, prestasi, dan antrean SP',
  },
  kejadian: {
    title: 'Catat & Riwayat Kejadian',
    subtitle: 'Log lengkap pelanggaran tata tertib dan prestasi dengan penomoran otomatis',
  },
  siswa: {
    title: 'Data Induk Siswa',
    subtitle: 'Kelola biodata siswa, kontak privat wali murid, dan impor CSV',
  },
  tindak_lanjut: {
    title: 'Tindak Lanjut & SP',
    subtitle: 'Antrean Surat Peringatan (SP1–SP3), konseling BK, dan cetak surat resmi',
  },
  absensi: {
    title: 'Keterlambatan & Izin Harian',
    subtitle: 'Pencatatan cepat guru piket dengan konversi otomatis ke poin pelanggaran',
  },
  prestasi: {
    title: 'Prestasi & Kebaikan Siswa',
    subtitle: 'Catatan apresiasi dan poin penyeimbang untuk pembinaan positif',
  },
  tata_tertib: {
    title: 'Master Tata Tertib',
    subtitle: 'Daftar aturan pelanggaran, poin prestasi, dan tindakan standar sekolah',
  },
  pengaturan: {
    title: 'Pengaturan & Tim Staf',
    subtitle: 'Identitas kop surat resmi, ambang batas SP, dan hak akses guru/staf',
  },
};

function SimKesiswaanApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Navigation & shell UI
  const [activePage, setActivePage] = useState<NavPage>('dasbor');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Live synced Firestore data
  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [cachedLogoUrl, setCachedLogoUrl] = useState<string>(() => readCachedLogoUrl());
  const [settings, setSettings] = useState<SchoolSettings>({
    ...DEFAULT_SCHOOL_SETTINGS,
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [rules, setRules] = useState<RuleCatalogItem[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [staffUsers, setStaffUsers] = useState<UserProfile[]>([]);

  // Modals state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalType, setLogModalType] = useState<RuleType>('pelanggaran');
  const [logModalStudentId, setLogModalStudentId] = useState<string | undefined>(undefined);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);

  const [waState, setWaState] = useState<{
    open: boolean;
    title: string;
    studentName: string;
    studentClass: string;
    guardianName?: string;
    initialPhone: string;
    initialMessage: string;
    incidentToMark?: Incident;
    followUpToMark?: FollowUp;
  }>({
    open: false,
    title: '',
    studentName: '',
    studentClass: '',
    initialPhone: '',
    initialMessage: '',
  });

  const [printPayload, setPrintPayload] = useState<PrintLetterPayload | null>(null);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    setToasts((prev) => [...prev.slice(-3), { id: Date.now() + Math.random(), message, tone }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isRootAdminEmail = (u: User | null) =>
    Boolean(
      u?.emailVerified &&
        u.email &&
        ADMIN_EMAILS.includes(u.email.toLowerCase())
    );

  const isActiveStaff =
    isRootAdminEmail(firebaseUser) ||
    (profile !== null &&
      ['admin', 'guru_piket', 'wali_kelas', 'guru_bk'].includes(profile.role));

  const isAdmin =
    isRootAdminEmail(firebaseUser) || profile?.role === 'admin';

  const canManageCounseling =
    isAdmin || profile?.role === 'guru_bk' || profile?.role === 'wali_kelas';

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Load or initialize user profile doc
  const syncUserProfile = useCallback(async (user: User) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const existing = snap.data() as UserProfile;
        if (isRootAdminEmail(user) && existing.role !== 'admin') {
          await updateDoc(userRef, {
            role: 'admin',
            updatedAt: serverTimestamp(),
          });
          setProfile({ ...existing, role: 'admin' });
        } else {
          setProfile(existing);
        }
      } else {
        const defaultRole: UserRole = isRootAdminEmail(user) ? 'admin' : 'pending';
        const newProfile = {
          uid: user.uid,
          email: (user.email || '').slice(0, 160),
          displayName: (user.displayName || user.email?.split('@')[0] || 'Staf Sekolah').slice(0, 120),
          photoURL: (user.photoURL || '').slice(0, 500),
          role: defaultRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({
          uid: newProfile.uid,
          email: newProfile.email,
          displayName: newProfile.displayName,
          photoURL: newProfile.photoURL,
          role: defaultRole,
        });
      }
    } catch (error) {
      console.error('Gagal memuat profil pengguna:', error);
      setAuthError(formatReadableError(error));
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (user) {
        await syncUserProfile(user);
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [syncUserProfile]);

  // Live Firestore listeners gated on auth + active staff role
  useEffect(() => {
    if (!authReady || !firebaseUser || !isActiveStaff) return;

    setDataLoading(true);

    // 1. One-time load for schoolSettings/main
    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'schoolSettings', 'main'));
        if (snap.exists()) {
          const loaded = snap.data() as SchoolSettings;
          setSettings(loaded);
          writeCachedLogoUrl(loaded.logoUrl);
          setCachedLogoUrl((loaded.logoUrl || '').trim());
        } else if (isAdmin) {
          await setDoc(doc(db, 'schoolSettings', 'main'), {
            ...DEFAULT_SCHOOL_SETTINGS,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'schoolSettings/main');
      }
    })();

    // 2. Bounded live listeners matching firestore.rules `allow list` constraints
    const unsubStudents = onSnapshot(
      query(
        collection(db, 'students'),
        where('status', 'in', ['aktif', 'lulus', 'pindah']),
        limit(300)
      ),
      (snap) => {
        setStudents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) })));
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'students');
      }
    );

    const unsubRules = onSnapshot(
      query(
        collection(db, 'ruleCatalog'),
        where('type', 'in', ['pelanggaran', 'prestasi']),
        limit(200)
      ),
      (snap) => {
        setRules(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RuleCatalogItem, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'ruleCatalog')
    );

    const unsubIncidents = onSnapshot(
      query(
        collection(db, 'incidents'),
        where('type', 'in', ['pelanggaran', 'prestasi']),
        limit(300)
      ),
      (snap) => {
        setIncidents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Incident, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'incidents')
    );

    const unsubAttendance = onSnapshot(
      query(
        collection(db, 'attendanceLogs'),
        where('type', 'in', ['terlambat', 'izin_keluar', 'izin_pulang', 'dispensasi']),
        limit(250)
      ),
      (snap) => {
        setAttendanceLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceLog, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'attendanceLogs')
    );

    const unsubFollowUps = onSnapshot(
      query(
        collection(db, 'followUps'),
        where('level', 'in', ['pembinaan', 'sp1', 'sp2', 'sp3']),
        limit(200)
      ),
      (snap) => {
        setFollowUps(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowUp, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'followUps')
    );

    return () => {
      unsubStudents();
      unsubRules();
      unsubIncidents();
      unsubAttendance();
      unsubFollowUps();
    };
  }, [authReady, firebaseUser, isActiveStaff, isAdmin]);

  // Admin-only load of staff users
  const loadStaffUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(100)));
      setStaffUsers(snap.docs.map((d) => d.data() as UserProfile));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && isActiveStaff && activePage === 'pengaturan') {
      void loadStaffUsers();
    }
  }, [isAdmin, isActiveStaff, activePage, loadStaffUsers]);

  // Auth actions
  const handleSignIn = async () => {
    setLoginLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatReadableError(err));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setStudents([]);
    setRules([]);
    setIncidents([]);
    setAttendanceLogs([]);
    setFollowUps([]);
    setStaffUsers([]);
  };

  // Seed initial catalog & optional sample students (explicit user action only)
  const handleSeedInitialData = async (includeSampleStudents: boolean) => {
    if (!firebaseUser || !isAdmin) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      if (rules.length === 0) {
        DEFAULT_RULE_CATALOG.forEach((item) => {
          const id = `rule_${item.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          batch.set(doc(db, 'ruleCatalog', id), {
            ...item,
            isActive: true,
            createdBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }

      if (includeSampleStudents && students.length === 0) {
        SAMPLE_STUDENTS_SEED.forEach((s) => {
          const id = `stu_${s.nis}`;
          batch.set(doc(db, 'students', id), {
            nis: s.nis,
            nisn: s.nisn,
            fullName: s.fullName,
            gender: s.gender,
            className: s.className,
            homeroomTeacher: s.homeroomTeacher,
            status: 'aktif',
            guardianName: s.guardianName,
            totalViolationPoints: 0,
            totalAchievementPoints: 0,
            netPoints: 0,
            currentSpLevel: 'aman',
            lateCount: 0,
            createdBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }

      batch.set(doc(db, 'schoolSettings', 'main'), {
        ...DEFAULT_SCHOOL_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'auditMeta', 'seed_status'), {
        seeded: true,
        seededAt: serverTimestamp(),
        seededBy: firebaseUser.uid,
      });

      await batch.commit();

      // Save private guardian docs after parent student docs exist
      if (includeSampleStudents && students.length === 0) {
        const gBatch = writeBatch(db);
        SAMPLE_STUDENTS_SEED.forEach((s) => {
          const id = `stu_${s.nis}`;
          gBatch.set(doc(db, 'students', id, 'private', 'guardian'), {
            parentPhone: s.parentPhone,
            parentAddress: s.parentAddress,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        });
        await gBatch.commit();
      }

      pushToast(
        includeSampleStudents
          ? 'Katalog tata tertib dan 5 contoh siswa berhasil dimuat.'
          : 'Katalog standar tata tertib berhasil dimuat.'
      );
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  // Helper to fetch private guardian contact cleanly
  const fetchGuardianPhone = async (studentId: string): Promise<StudentGuardianPrivate | null> => {
    try {
      const snap = await getDoc(doc(db, 'students', studentId, 'private', 'guardian'));
      return snap.exists() ? (snap.data() as StudentGuardianPrivate) : null;
    } catch {
      return null;
    }
  };

  // Open WhatsApp modal for an incident
  const openWhatsAppForIncident = async (
    incident: Incident,
    studentOverride?: Student,
    guardianOverride?: StudentGuardianPrivate | null
  ) => {
    const student = studentOverride || students.find((s) => s.id === incident.studentId);
    if (!student) {
      pushToast('Data siswa tidak ditemukan.', 'error');
      return;
    }
    const guardian =
      guardianOverride !== undefined ? guardianOverride : await fetchGuardianPhone(student.id);
    const msg = buildWhatsAppIncidentMessage(settings, student, incident);
    setWaState({
      open: true,
      title:
        incident.type === 'pelanggaran'
          ? 'Laporan Pelanggaran ke Orang Tua'
          : 'Apresiasi Prestasi ke Orang Tua',
      studentName: student.fullName,
      studentClass: student.className,
      guardianName: student.guardianName,
      initialPhone: guardian?.parentPhone || '',
      initialMessage: msg,
      incidentToMark: incident,
      followUpToMark: undefined,
    });
  };

  const openWhatsAppForFollowUp = async (followUp: FollowUp) => {
    const student = students.find((s) => s.id === followUp.studentId);
    if (!student) {
      pushToast('Data siswa tidak ditemukan.', 'error');
      return;
    }
    const guardian = await fetchGuardianPhone(student.id);
    const msg = buildWhatsAppFollowUpMessage(settings, student, followUp);
    setWaState({
      open: true,
      title: 'Kirim Notifikasi Surat Peringatan (WA)',
      studentName: student.fullName,
      studentClass: student.className,
      guardianName: student.guardianName,
      initialPhone: guardian?.parentPhone || '',
      initialMessage: msg,
      incidentToMark: undefined,
      followUpToMark: followUp,
    });
  };

  const handleMarkWaSent = async () => {
    const nowIso = new Date().toISOString();
    try {
      if (waState.incidentToMark) {
        const inc = waState.incidentToMark;
        if (inc.status !== 'selesai') {
          await updateDoc(doc(db, 'incidents', inc.id), {
            status: 'dilaporkan',
            parentNotifiedAt: nowIso,
            updatedAt: serverTimestamp(),
          });
        }
        pushToast('Laporan WhatsApp ditandai telah dikirim ke wali murid.');
      } else if (waState.followUpToMark) {
        const fu = waState.followUpToMark;
        if (fu.status !== 'selesai') {
          await updateDoc(doc(db, 'followUps', fu.id), {
            waSentCount: (fu.waSentCount || 0) + 1,
            lastWaSentAt: nowIso,
            updatedAt: serverTimestamp(),
          });
        }
        pushToast('Pengiriman notifikasi SP dicatat pada sistem.');
      }
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  // Atomic Incident Logging + Point Recalculation + Auto SP Follow-Up Creation
  const handleLogIncident = async (payload: LogIncidentFormPayload) => {
    if (!firebaseUser || !profile) return;
    const { student, rule, date, time, location, notes, actionTaken, openWhatsAppAfter } = payload;

    const registerNumber = await generateNextSequenceNumber('incidents');
    const incidentId = makeSafeId('inc');
    const isViolation = rule.type === 'pelanggaran';

    const nextViolation = student.totalViolationPoints + (isViolation ? rule.points : 0);
    const nextAchievement = student.totalAchievementPoints + (!isViolation ? rule.points : 0);
    const nextNet = computeNetPoints(nextViolation, nextAchievement);
    const nextLevel = computeSpLevel(nextNet, settings);
    const escalated =
      isViolation &&
      nextLevel !== 'aman' &&
      spLevelRank(nextLevel) > spLevelRank(student.currentSpLevel);

    const newIncidentData: Omit<Incident, 'id' | 'createdAt' | 'updatedAt'> = {
      registerNumber,
      studentId: student.id,
      studentName: student.fullName,
      studentClass: student.className,
      studentNis: student.nis,
      ruleId: rule.id,
      ruleCode: rule.code,
      ruleTitle: rule.title,
      type: rule.type,
      category: rule.category,
      points: rule.points,
      date,
      time,
      location,
      notes,
      actionTaken,
      status: 'tercatat',
      reporterUid: firebaseUser.uid,
      reporterName: profile.displayName,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'incidents', incidentId), {
      ...newIncidentData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'students', student.id), {
      totalViolationPoints: nextViolation,
      totalAchievementPoints: nextAchievement,
      netPoints: nextNet,
      currentSpLevel: nextLevel,
      updatedAt: serverTimestamp(),
    });

    let createdFollowUpLetter = '';
    if (escalated) {
      const followUpId = makeSafeId('fu');
      const letterNumber = await generateNextSequenceNumber('letters', nextLevel);
      createdFollowUpLetter = letterNumber;
      batch.set(doc(db, 'followUps', followUpId), {
        letterNumber,
        studentId: student.id,
        studentName: student.fullName,
        studentClass: student.className,
        level: nextLevel as Exclude<SpLevel, 'aman'>,
        triggerNetPoints: nextNet,
        status: 'menunggu',
        assignedToName: student.homeroomTeacher || 'Guru BK / Wakasek Kesiswaan',
        counselingNotes: `Penerbitan otomatis dari register ${registerNumber}: ${rule.title}.`,
        waSentCount: 0,
        letterIssuedDate: todayDateISO(),
        createdBy: firebaseUser.uid,
        createdByName: profile.displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      pushToast(
        createdFollowUpLetter
          ? `Tercatat (${registerNumber}). Status naik otomatis & surat ${createdFollowUpLetter} dibuat.`
          : `Tercatat otomatis dengan nomor ${registerNumber}.`
      );

      if (openWhatsAppAfter) {
        const updatedStudent: Student = {
          ...student,
          totalViolationPoints: nextViolation,
          totalAchievementPoints: nextAchievement,
          netPoints: nextNet,
          currentSpLevel: nextLevel,
        };
        await openWhatsAppForIncident({ id: incidentId, ...newIncidentData }, updatedStudent);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'incidents/batch');
    }
  };

  const handleUpdateIncidentStatus = async (incident: Incident, status: IncidentStatus) => {
    try {
      await updateDoc(doc(db, 'incidents', incident.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      pushToast(`Status ${incident.registerNumber} diperbarui.`);
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  // Atomic Incident Deletion with Student Point Rollback
  const handleDeleteIncident = async (incident: Incident) => {
    const student = students.find((s) => s.id === incident.studentId);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'incidents', incident.id));
    if (student) {
      const nextViolation =
        incident.type === 'pelanggaran'
          ? Math.max(0, student.totalViolationPoints - incident.points)
          : student.totalViolationPoints;
      const nextAchievement =
        incident.type === 'prestasi'
          ? Math.max(0, student.totalAchievementPoints - incident.points)
          : student.totalAchievementPoints;
      const nextNet = computeNetPoints(nextViolation, nextAchievement);
      const nextLevel = computeSpLevel(nextNet, settings);
      batch.update(doc(db, 'students', student.id), {
        totalViolationPoints: nextViolation,
        totalAchievementPoints: nextAchievement,
        netPoints: nextNet,
        currentSpLevel: nextLevel,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      pushToast('Catatan dihapus dan poin siswa dihitung ulang otomatis.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  // Save Student + Private Guardian Contact
  const handleSaveStudent = async (payload: StudentFormPayload) => {
    if (!firebaseUser) return;
    const studentId = payload.id || makeSafeId('stu');
    try {
      if (payload.id) {
        await updateDoc(doc(db, 'students', studentId), {
          nis: payload.nis.trim(),
          nisn: payload.nisn.trim(),
          fullName: payload.fullName.trim(),
          gender: payload.gender,
          className: payload.className.trim(),
          homeroomTeacher: payload.homeroomTeacher.trim(),
          status: payload.status,
          guardianName: payload.guardianName.trim(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'students', studentId), {
          nis: payload.nis.trim(),
          nisn: payload.nisn.trim(),
          fullName: payload.fullName.trim(),
          gender: payload.gender,
          className: payload.className.trim(),
          homeroomTeacher: payload.homeroomTeacher.trim(),
          status: payload.status,
          guardianName: payload.guardianName.trim(),
          totalViolationPoints: 0,
          totalAchievementPoints: 0,
          netPoints: 0,
          currentSpLevel: 'aman',
          lateCount: 0,
          createdBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(doc(db, 'students', studentId, 'private', 'guardian'), {
        parentPhone: payload.parentPhone.trim(),
        parentAddress: payload.parentAddress.trim(),
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });

      pushToast(payload.id ? 'Data siswa berhasil diperbarui.' : 'Siswa baru berhasil ditambahkan.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
      throw err;
    }
  };

  const handleDeleteStudent = async (student: Student) => {
    try {
      await deleteDoc(doc(db, 'students', student.id, 'private', 'guardian')).catch(() => undefined);
      await deleteDoc(doc(db, 'students', student.id));
      pushToast(`Data ${student.fullName} dihapus.`);
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const handleImportStudents = async (rows: ParsedStudentCsvRow[]): Promise<number> => {
    if (!firebaseUser) return 0;
    let imported = 0;
    try {
      // Chunk into safe batches of 40 students (<= 80 writes per batch)
      for (let i = 0; i < rows.length; i += 40) {
        const chunk = rows.slice(i, i + 40);
        const batch = writeBatch(db);
        const createdIds: { id: string; row: ParsedStudentCsvRow }[] = [];
        chunk.forEach((row) => {
          const safeNis = row.nis.replace(/[^a-zA-Z0-9_-]/g, '');
          const id = `stu_${safeNis || makeSafeId('csv')}`;
          createdIds.push({ id, row });
          batch.set(doc(db, 'students', id), {
            nis: row.nis,
            nisn: row.nisn,
            fullName: row.fullName,
            gender: row.gender,
            className: row.className,
            homeroomTeacher: row.homeroomTeacher,
            status: 'aktif',
            guardianName: row.guardianName,
            totalViolationPoints: 0,
            totalAchievementPoints: 0,
            netPoints: 0,
            currentSpLevel: 'aman',
            lateCount: 0,
            createdBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();

        const gBatch = writeBatch(db);
        createdIds.forEach(({ id, row }) => {
          if (row.parentPhone || row.parentAddress) {
            gBatch.set(doc(db, 'students', id, 'private', 'guardian'), {
              parentPhone: row.parentPhone,
              parentAddress: row.parentAddress,
              updatedBy: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            });
          }
        });
        await gBatch.commit();
        imported += chunk.length;
      }
      pushToast(`${imported} data siswa berhasil diimpor.`);
      return imported;
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
      return imported;
    }
  };

  // Daily Attendance / Late Log with optional auto-conversion to Violation
  const handleLogAttendance = async (payload: {
    student: Student;
    type: AttendanceType;
    date: string;
    time: string;
    minutesLate: number;
    reason: string;
    returnTime: string;
    autoConvertViolation: boolean;
  }) => {
    if (!firebaseUser || !profile) return;
    const { student, type, date, time, minutesLate, reason, returnTime, autoConvertViolation } = payload;

    const logId = makeSafeId('att');
    const nextLateCount = type === 'terlambat' ? student.lateCount + 1 : student.lateCount;
    const threshold = settings.lateToViolationCount || 3;
    const pts = settings.lateViolationPoints || 5;
    const shouldConvert =
      type === 'terlambat' && autoConvertViolation && nextLateCount % threshold === 0;

    let autoViolationId = '';
    const batch = writeBatch(db);

    if (shouldConvert) {
      autoViolationId = makeSafeId('inc');
      const registerNumber = await generateNextSequenceNumber('incidents');
      const nextViolation = student.totalViolationPoints + pts;
      const nextNet = computeNetPoints(nextViolation, student.totalAchievementPoints);
      const nextLevel = computeSpLevel(nextNet, settings);

      batch.set(doc(db, 'incidents', autoViolationId), {
        registerNumber,
        studentId: student.id,
        studentName: student.fullName,
        studentClass: student.className,
        studentNis: student.nis,
        ruleId: 'auto_terlambat',
        ruleCode: 'PEL-01',
        ruleTitle: `Akumulasi keterlambatan ke-${nextLateCount}`,
        type: 'pelanggaran',
        category: 'ringan',
        points: pts,
        date,
        time,
        location: 'Gerbang Sekolah',
        notes: reason || `Otomatis tercatat setiap kelipatan ${threshold}x terlambat`,
        actionTaken: 'Teguran dan pencatatan piket',
        status: 'tercatat',
        reporterUid: firebaseUser.uid,
        reporterName: profile.displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.update(doc(db, 'students', student.id), {
        lateCount: nextLateCount,
        totalViolationPoints: nextViolation,
        netPoints: nextNet,
        currentSpLevel: nextLevel,
        updatedAt: serverTimestamp(),
      });
    } else if (type === 'terlambat') {
      batch.update(doc(db, 'students', student.id), {
        lateCount: nextLateCount,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'attendanceLogs', logId), {
      studentId: student.id,
      studentName: student.fullName,
      studentClass: student.className,
      type,
      date,
      time,
      reason,
      returnTime,
      minutesLate,
      autoViolationId,
      reporterUid: firebaseUser.uid,
      reporterName: profile.displayName,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      pushToast(
        shouldConvert
          ? `Keterlambatan ke-${nextLateCount} dicatat & dikonversi otomatis (+${pts} poin).`
          : 'Catatan piket berhasil disimpan.'
      );
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const handleDeleteAttendance = async (log: AttendanceLog) => {
    try {
      await deleteDoc(doc(db, 'attendanceLogs', log.id));
      pushToast('Catatan piket dihapus.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  // Follow-Ups (SP & BK)
  const handleCreateFollowUp = async (
    student: Student,
    level: Exclude<SpLevel, 'aman'>,
    meetingDate: string,
    notes: string
  ) => {
    if (!firebaseUser || !profile) return;
    try {
      const letterNumber = await generateNextSequenceNumber('letters', level);
      const fuId = makeSafeId('fu');
      await setDoc(doc(db, 'followUps', fuId), {
        letterNumber,
        studentId: student.id,
        studentName: student.fullName,
        studentClass: student.className,
        level,
        triggerNetPoints: student.netPoints,
        status: meetingDate ? 'dipanggil' : 'menunggu',
        assignedToName: profile.displayName,
        meetingDate,
        counselingNotes: notes,
        waSentCount: 0,
        letterIssuedDate: todayDateISO(),
        createdBy: firebaseUser.uid,
        createdByName: profile.displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast(`Surat ${letterNumber} berhasil diterbitkan.`);
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const handleUpdateFollowUp = async (
    followUp: FollowUp,
    updates: {
      status: FollowUpStatus;
      meetingDate: string;
      counselingNotes: string;
      parentResponse: string;
    }
  ) => {
    try {
      await updateDoc(doc(db, 'followUps', followUp.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      pushToast('Tindak lanjut BK berhasil disimpan.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const handlePrintFollowUp = async (followUp: FollowUp) => {
    const student = students.find((s) => s.id === followUp.studentId);
    if (!student) {
      pushToast('Data siswa tidak ditemukan.', 'error');
      return;
    }
    const guardian = await fetchGuardianPhone(student.id);
    setPrintPayload({
      mode: 'sp',
      student,
      guardian,
      followUp,
      incidents: incidents.filter((i) => i.studentId === student.id),
    });
  };

  // Rules catalog CRUD
  const handleSaveRule = async (payload: RuleFormPayload) => {
    if (!firebaseUser) return;
    try {
      if (payload.id) {
        await updateDoc(doc(db, 'ruleCatalog', payload.id), {
          code: payload.code.trim(),
          type: payload.type,
          category: payload.category,
          title: payload.title.trim(),
          description: payload.description.trim(),
          points: Number(payload.points),
          defaultAction: payload.defaultAction.trim(),
          isActive: payload.isActive,
          updatedAt: serverTimestamp(),
        });
      } else {
        const id = makeSafeId('rule');
        await setDoc(doc(db, 'ruleCatalog', id), {
          code: payload.code.trim(),
          type: payload.type,
          category: payload.category,
          title: payload.title.trim(),
          description: payload.description.trim(),
          points: Number(payload.points),
          defaultAction: payload.defaultAction.trim(),
          isActive: payload.isActive,
          createdBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('Katalog tata tertib disimpan.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
      throw err;
    }
  };

  const handleDeleteRule = async (rule: RuleCatalogItem) => {
    try {
      await deleteDoc(doc(db, 'ruleCatalog', rule.id));
      pushToast('Butir aturan dihapus.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  // Settings & RBAC
  const handleSaveSettings = async (next: Omit<SchoolSettings, 'updatedAt'>) => {
    try {
      const cleanedLogo = (next.logoUrl || '').trim();
      const logoCheck = validateLogoUrl(cleanedLogo);
      if (!logoCheck.valid) {
        pushToast(logoCheck.error || 'Format logo tidak valid.', 'error');
        return;
      }
      const payload: Omit<SchoolSettings, 'updatedAt'> = {
        ...next,
        logoUrl: cleanedLogo,
      };
      await setDoc(doc(db, 'schoolSettings', 'main'), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      setSettings(payload);
      writeCachedLogoUrl(cleanedLogo);
      setCachedLogoUrl(cleanedLogo);
      pushToast('Pengaturan kop surat, logo, dan ambang SP berhasil disimpan.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const handleUpdateUserRole = async (uid: string, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      setStaffUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
      pushToast('Peran pengguna berhasil diperbarui.');
    } catch (err) {
      pushToast(formatReadableError(err), 'error');
    }
  };

  const openLogModal = (type: RuleType, studentId?: string) => {
    setLogModalType(type);
    setLogModalStudentId(studentId);
    setLogModalOpen(true);
  };

  const activeSchoolLogo = resolveSchoolLogo(settings.logoUrl || cachedLogoUrl);

  // Render Gates
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-600 font-medium">Memuat sistem kesiswaan...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <LoginView
        onSignIn={handleSignIn}
        loading={loginLoading}
        error={authError}
        logoUrl={activeSchoolLogo}
      />
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <p className="text-sm text-slate-700">
            {authError || 'Menyiapkan profil akun staf Anda...'}
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
          >
            Keluar dan coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (!isActiveStaff) {
    return (
      <PendingApprovalView
        profile={profile}
        onRefresh={() => void syncUserProfile(firebaseUser)}
        onSignOut={() => void handleSignOut()}
        logoUrl={activeSchoolLogo}
      />
    );
  }

  const pageMeta = PAGE_TITLES[activePage];
  const openSpCount = followUps.filter((f) => f.status !== 'selesai').length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-5 py-5 border-b border-slate-200 flex items-center gap-3">
          <img
            src={activeSchoolLogo}
            alt="Logo SMAMUHI"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain rounded-lg border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="font-bold text-sm text-slate-900 truncate font-display">
              SIM-Kesiswaan
            </p>
            <p className="text-[11px] text-emerald-700 font-medium truncate">
              SMAMUHI Sekampung Udik
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'tindak_lanjut' && openSpCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-amber-700">
                    {openSpCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3 min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{profile.displayName}</p>
            <p className="text-xs text-slate-500 truncate">{ROLE_LABELS[profile.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col border-r border-slate-200 shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={activeSchoolLogo}
                  alt="Logo"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 object-contain rounded border border-slate-200"
                />
                <span className="font-bold text-sm text-slate-900">SIM-Kesiswaan</span>
              </div>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                      active
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <p className="text-sm font-semibold text-slate-900 truncate">{profile.displayName}</p>
              <p className="text-xs text-slate-500 mb-3">{ROLE_LABELS[profile.role]}</p>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="no-print flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {pageMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {settings.schoolName} · TA {settings.academicYear || '2026/2027'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openLogModal('pelanggaran')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Kejadian</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">
          {dataLoading ? (
            <div className="space-y-4">
              <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activePage === 'dasbor' && (
                <DashboardPage
                  students={students}
                  incidents={incidents}
                  followUps={followUps}
                  attendanceLogs={attendanceLogs}
                  rules={rules}
                  isAdmin={isAdmin}
                  seeding={seeding}
                  onSeedInitialData={handleSeedInitialData}
                  onOpenLogModal={(t) => openLogModal(t)}
                  onNavigate={setActivePage}
                  onInspectStudent={(s) => setDetailStudent(s)}
                />
              )}

              {activePage === 'kejadian' && (
                <IncidentsPage
                  mode="all"
                  incidents={incidents}
                  students={students}
                  isAdmin={isAdmin}
                  currentUserId={firebaseUser.uid}
                  onOpenLogModal={(t) => openLogModal(t)}
                  onSendWhatsApp={(inc) => void openWhatsAppForIncident(inc)}
                  onUpdateStatus={handleUpdateIncidentStatus}
                  onDeleteIncident={handleDeleteIncident}
                  onInspectStudent={(s) => setDetailStudent(s)}
                />
              )}

              {activePage === 'prestasi' && (
                <IncidentsPage
                  mode="prestasi"
                  incidents={incidents}
                  students={students}
                  isAdmin={isAdmin}
                  currentUserId={firebaseUser.uid}
                  onOpenLogModal={(t) => openLogModal(t)}
                  onSendWhatsApp={(inc) => void openWhatsAppForIncident(inc)}
                  onUpdateStatus={handleUpdateIncidentStatus}
                  onDeleteIncident={handleDeleteIncident}
                  onInspectStudent={(s) => setDetailStudent(s)}
                />
              )}

              {activePage === 'siswa' && (
                <StudentsPage
                  students={students}
                  isAdmin={isAdmin}
                  onSaveStudent={handleSaveStudent}
                  onDeleteStudent={handleDeleteStudent}
                  onImportStudents={handleImportStudents}
                  onInspectStudent={(s) => setDetailStudent(s)}
                />
              )}

              {activePage === 'tindak_lanjut' && (
                <FollowUpsPage
                  followUps={followUps}
                  students={students}
                  isAdmin={isAdmin}
                  canManageCounseling={canManageCounseling}
                  onCreateFollowUp={handleCreateFollowUp}
                  onUpdateFollowUp={handleUpdateFollowUp}
                  onSendWa={(fu) => void openWhatsAppForFollowUp(fu)}
                  onPrintLetter={(fu) => void handlePrintFollowUp(fu)}
                />
              )}

              {activePage === 'absensi' && (
                <AttendancePage
                  logs={attendanceLogs}
                  students={students}
                  settings={settings}
                  isAdmin={isAdmin}
                  currentUserId={firebaseUser.uid}
                  onLogAttendance={handleLogAttendance}
                  onDeleteLog={handleDeleteAttendance}
                />
              )}

              {activePage === 'tata_tertib' && (
                <RulesCatalogPage
                  rules={rules}
                  isAdmin={isAdmin}
                  onSaveRule={handleSaveRule}
                  onDeleteRule={handleDeleteRule}
                />
              )}

              {activePage === 'pengaturan' && (
                <SettingsPage
                  settings={settings}
                  users={staffUsers}
                  isAdmin={isAdmin}
                  currentUid={firebaseUser.uid}
                  onSaveSettings={handleSaveSettings}
                  onUpdateUserRole={handleUpdateUserRole}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <LogIncidentModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        defaultType={logModalType}
        defaultStudentId={logModalStudentId}
        students={students}
        rules={rules}
        settings={settings}
        onSubmit={handleLogIncident}
      />

      <StudentDetailModal
        open={detailStudent !== null}
        onClose={() => setDetailStudent(null)}
        student={detailStudent}
        incidents={incidents}
        followUps={followUps}
        onLogIncident={(studentId, type) => openLogModal(type, studentId)}
        onPrintRecap={(student, guardian) =>
          setPrintPayload({
            mode: 'rekap',
            student,
            guardian,
            incidents: incidents.filter((i) => i.studentId === student.id),
          })
        }
        onSendWaIncident={(student, incident, guardian) =>
          void openWhatsAppForIncident(incident, student, guardian)
        }
      />

      <WhatsAppModal
        open={waState.open}
        onClose={() => setWaState((prev) => ({ ...prev, open: false }))}
        title={waState.title}
        studentName={waState.studentName}
        studentClass={waState.studentClass}
        guardianName={waState.guardianName}
        initialPhone={waState.initialPhone}
        initialMessage={waState.initialMessage}
        onMarkSent={handleMarkWaSent}
      />

      <PrintLetterModal
        open={printPayload !== null}
        onClose={() => setPrintPayload(null)}
        settings={settings}
        payload={printPayload}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SimKesiswaanApp />
    </ErrorBoundary>
  );
}
