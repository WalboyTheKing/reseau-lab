import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import { deleteFileFromStorage } from '../lib/storage.ts';
import {
  AnnouncementItem,
  CertificateRecord,
  CertificateStatus,
  Chapter,
  ChapterProgress,
  ExamResult,
  ExerciseAttempt,
  ExerciseItem,
  LabSubmission,
  LabSubmissionStatus,
  LevelId,
  PublicationStatus,
  ResourceCategory,
  SpecialtyId,
  StoredResource,
  TrackEnrollment,
  UserProfile,
  UserRole,
} from '../types/lms.ts';
import { EXERCISES_BANK, LEVELS, SPECIALTIES, STATIC_CHAPTERS } from '../data/curriculum.ts';
import { generateCertificateCode } from '../utils/certificatePdf.ts';

interface LocalSnapshot {
  progress: Record<string, ChapterProgress>;
  attempts: ExerciseAttempt[];
  examResults: ExamResult[];
  labSubmissions: Record<string, LabSubmission>;
  enrollments: TrackEnrollment[];
}

const LOCAL_STORAGE_KEY = 'reseaulab_guest_state_v1';

function readLocalSnapshot(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { progress: {}, attempts: [], examResults: [], labSubmissions: {}, enrollments: [] };
    const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
    return {
      progress: parsed.progress ?? {},
      attempts: parsed.attempts ?? [],
      examResults: parsed.examResults ?? [],
      labSubmissions: parsed.labSubmissions ?? {},
      enrollments: parsed.enrollments ?? [],
    };
  } catch {
    return { progress: {}, attempts: [], examResults: [], labSubmissions: {}, enrollments: [] };
  }
}

function writeLocalSnapshot(snapshot: LocalSnapshot) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

interface AdminStats {
  totalUsers: number;
  totalExamResults: number;
  passedExamResults: number;
  avgExamScore: number | null;
  totalExerciseAttempts: number;
  correctExerciseAttempts: number;
  totalCompletedChapters: number;
  bySpecialty: {
    id: SpecialtyId;
    name: string;
    completedChapters: number;
    examCount: number;
    passRate: number | null;
  }[];
  strugglingUsers: {
    uid: string;
    displayName: string;
    email: string;
    avgScore: number;
    attemptsCount: number;
  }[];
}

interface LMSContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  syncMode: 'cloud' | 'local';
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  chapters: Chapter[];
  allChapters: Chapter[];
  exercises: ExerciseItem[];
  allExercises: ExerciseItem[];
  announcements: AnnouncementItem[];
  courseResources: StoredResource[];
  progressMap: Record<string, ChapterProgress>;
  attempts: ExerciseAttempt[];
  examResults: ExamResult[];
  labSubmissions: Record<string, LabSubmission>;
  enrollments: TrackEnrollment[];
  certificates: CertificateRecord[];
  adminUsers: UserProfile[];
  adminLabs: (LabSubmission & { id: string; userId: string })[];
  adminCertificates: CertificateRecord[];
  adminExamResults: (ExamResult & { userId: string })[];
  adminEnrollments: TrackEnrollment[];
  adminStats: AdminStats | null;
  loadingData: boolean;
  lastError: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmailToUser: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'targetSpecialty' | 'weeklyGoalHours' | 'bio'>>) => Promise<void>;
  recordChapterProgress: (params: {
    chapterId: string;
    specialtyId: SpecialtyId;
    levelId: LevelId;
    status: 'started' | 'completed';
    timeSpentMinutes?: number;
    quizScore?: number;
  }) => Promise<void>;
  recordExerciseAttempt: (params: {
    exerciseId: string;
    specialtyId: SpecialtyId;
    levelId: LevelId;
    chapterId?: string;
    isCorrect: boolean;
    score: number;
    maxScore: number;
    userAnswer: string;
    durationSeconds: number;
  }) => Promise<void>;
  recordExamResult: (result: Omit<ExamResult, 'id' | 'createdAtIso'>) => Promise<ExamResult>;
  saveLabSubmission: (params: {
    labId: string;
    specialtyId: SpecialtyId;
    levelId: LevelId;
    status: Exclude<LabSubmissionStatus, 'verified'>;
    completedStepsCount: number;
    totalStepsCount: number;
    evidenceNotes: string;
    pktFileName?: string;
    pktStoragePath?: string;
    pktDownloadURL?: string;
    pktFileSize?: number;
  }) => Promise<void>;
  saveCustomChapter: (chapter: {
    id: string;
    specialtyId: SpecialtyId;
    levelId: LevelId;
    moduleTitle: string;
    title: string;
    difficulty: 'Débutant' | 'Intermédiaire' | 'Avancé' | 'Expert';
    durationMinutes: number;
    summary: string;
    detailedContent: string;
    objectives: string[];
    status?: PublicationStatus;
  }) => Promise<void>;
  deleteCustomChapter: (id: string) => Promise<void>;
  saveCustomExercise: (exercise: {
    id: string;
    specialtyId: SpecialtyId;
    levelId: LevelId;
    type: 'qcm' | 'vrai-faux' | 'texte';
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    points: number;
    status?: PublicationStatus;
  }) => Promise<void>;
  deleteCustomExercise: (id: string) => Promise<void>;
  publishAnnouncement: (data: {
    title: string;
    body: string;
    category: AnnouncementItem['category'];
  }) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  registerCourseResource: (resource: {
    name: string;
    format: string;
    sizeBytes: number;
    storagePath: string;
    downloadURL: string;
    category: ResourceCategory;
    linkedLabId?: string;
    linkedChapterId?: string;
    isPublic: boolean;
  }) => Promise<void>;
  deleteCourseResource: (resource: StoredResource) => Promise<void>;
  issueCertificateFromExam: (examResult: ExamResult) => Promise<CertificateRecord>;
  verifyCertificateByCode: (code: string) => Promise<CertificateRecord | null>;
  updateCertificateStatus: (code: string, status: CertificateStatus) => Promise<void>;
  loadAdminOverview: () => Promise<void>;
  updateLabReviewStatus: (submissionId: string, status: LabSubmissionStatus) => Promise<void>;
  updateUserRole: (targetUid: string, role: UserRole) => Promise<void>;
  enrollInSpecialty: (specialtyId: SpecialtyId) => Promise<void>;
  unenrollFromSpecialty: (specialtyId: SpecialtyId) => Promise<void>;
}

const LMSContext = createContext<LMSContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Fenêtre de connexion fermée avant la fin de l’authentification.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Identifiants invalides. Vérifiez votre adresse e-mail et votre mot de passe.';
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail est déjà associée à un compte.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail/mot de passe n’est pas encore activée dans la console Firebase (Authentication → Sign-in method). Utilisez la connexion Google ou activez ce fournisseur.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives récentes. Patientez quelques instants avant de réessayer.';
    case 'auth/unauthorized-domain':
      return 'Ce domaine n’est pas autorisé dans la console Firebase (Authentication → Settings → Authorized domains).';
    default:
      return error instanceof Error ? error.message : 'Erreur d’authentification.';
  }
}

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('reseaulab_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [customChapters, setCustomChapters] = useState<Chapter[]>([]);
  const [customExercises, setCustomExercises] = useState<ExerciseItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [courseResources, setCourseResources] = useState<StoredResource[]>([]);

  const [progressMap, setProgressMap] = useState<Record<string, ChapterProgress>>(() => readLocalSnapshot().progress);
  const [attempts, setAttempts] = useState<ExerciseAttempt[]>(() => readLocalSnapshot().attempts);
  const [examResults, setExamResults] = useState<ExamResult[]>(() => readLocalSnapshot().examResults);
  const [labSubmissions, setLabSubmissions] = useState<Record<string, LabSubmission>>(() => readLocalSnapshot().labSubmissions);
  const [enrollments, setEnrollments] = useState<TrackEnrollment[]>(() => readLocalSnapshot().enrollments);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);

  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminLabs, setAdminLabs] = useState<(LabSubmission & { id: string; userId: string })[]>([]);
  const [adminCertificates, setAdminCertificates] = useState<CertificateRecord[]>([]);
  const [adminExamResults, setAdminExamResults] = useState<(ExamResult & { userId: string })[]>([]);
  const [adminEnrollments, setAdminEnrollments] = useState<TrackEnrollment[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('reseaulab_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const loadPublicContent = useCallback(async () => {
    try {
      const [chapSnap, exSnap, annSnap] = await Promise.all([
        getDocs(query(collection(db, 'customChapters'), limit(80))),
        getDocs(query(collection(db, 'customExercises'), limit(150))),
        getDocs(query(collection(db, 'announcements'), limit(30))),
      ]);

      const parsedChapters: Chapter[] = chapSnap.docs.map((d) => {
        const data = d.data();
        const paragraphs = String(data.detailedContent ?? '')
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        return {
          id: d.id,
          specialtyId: data.specialtyId,
          levelId: data.levelId,
          moduleId: `custom-${d.id}`,
          moduleTitle: String(data.moduleTitle ?? 'Module personnalisé'),
          order: 99,
          title: String(data.title ?? 'Chapitre'),
          difficulty: data.difficulty ?? 'Débutant',
          durationMinutes: Number(data.durationMinutes ?? 30),
          objectives: Array.isArray(data.objectives) ? data.objectives : ['Maîtriser les notions présentées dans ce chapitre.'],
          prerequisites: ['Aucun prérequis spécifique.'],
          introduction: String(data.summary ?? ''),
          detailedExplanation: [
            {
              heading: 'Contenu détaillé',
              paragraphs: paragraphs.length > 0 ? paragraphs : [String(data.detailedContent ?? '')],
            },
          ],
          definitions: [],
          examples: [],
          caseStudy: {
            title: 'Mise en pratique',
            context: 'Appliquez les concepts étudiés à un cas de votre environnement de travail ou laboratoire.',
            solution: 'Vérifiez chaque étape à l’aide de la documentation officielle de référence.',
          },
          commonErrors: ['Ne pas tester la configuration ou la logique dans un environnement isolé avant mise en production.'],
          summary: [String(data.summary ?? '')],
          applicationExercises: [],
          quiz: [],
          resources: [],
          isCustom: true,
          status: (data.status as PublicationStatus) || 'published',
        };
      });

      const parsedExercises: ExerciseItem[] = exSnap.docs.map((d) => {
        const data = d.data();
        const exType = data.type === 'vrai-faux' ? 'true-false' : data.type === 'texte' ? 'fill-blank' : 'qcm-single';
        return {
          id: d.id,
          specialtyId: data.specialtyId,
          levelId: data.levelId,
          type: exType,
          difficulty: data.levelId === 'expert' ? 'Expert' : data.levelId === 'avance' ? 'Avancé' : data.levelId === 'intermediaire' ? 'Intermédiaire' : 'Débutant',
          points: Number(data.points ?? 2),
          title: 'Exercice administrateur',
          prompt: String(data.prompt ?? ''),
          options: Array.isArray(data.options) ? data.options : exType === 'true-false' ? ['Vrai', 'Faux'] : undefined,
          correctAnswer: String(data.correctAnswer ?? ''),
          explanation: String(data.explanation ?? ''),
          isCustom: true,
          status: (data.status as PublicationStatus) || 'published',
        };
      });

      const parsedAnnouncements: AnnouncementItem[] = annSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            body: String(data.body ?? ''),
            category: data.category ?? 'Information',
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

      setCustomChapters(parsedChapters);
      setCustomExercises(parsedExercises);
      setAnnouncements(parsedAnnouncements);
    } catch {
      // Keep static curriculum silently available if public collection read fails before auth
    }
  }, []);

  const loadCourseResources = useCallback(async () => {
    if (!auth.currentUser) {
      setCourseResources([]);
      return;
    }
    try {
      const resSnap = await getDocs(query(collection(db, 'courseResources'), limit(100)));
      const list: StoredResource[] = resSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            format: String(data.format ?? 'FILE'),
            sizeBytes: Number(data.sizeBytes ?? 0),
            storagePath: String(data.storagePath ?? ''),
            downloadURL: String(data.downloadURL ?? ''),
            category: (data.category as ResourceCategory) ?? 'support',
            linkedLabId: data.linkedLabId ? String(data.linkedLabId) : undefined,
            linkedChapterId: data.linkedChapterId ? String(data.linkedChapterId) : undefined,
            ownerId: String(data.ownerId ?? ''),
            isPublic: Boolean(data.isPublic),
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
      setCourseResources(list);
    } catch {
      // Silently ignore if rules deny or collection empty
    }
  }, []);

  const loadUserCloudData = useCallback(async (firebaseUser: User) => {
    setLoadingData(true);
    try {
      const uid = firebaseUser.uid;
      const isBootAdmin = Boolean(
        firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL
      );

      let adminFlag = isBootAdmin;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }

      const userRef = doc(db, 'users', uid);
      let userProfileData: UserProfile;
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const existing = snap.data();
          userProfileData = {
            uid,
            displayName: String(existing.displayName || firebaseUser.displayName || 'Apprenant'),
            email: String(existing.email || firebaseUser.email || ''),
            photoURL: existing.photoURL || firebaseUser.photoURL || undefined,
            role: adminFlag ? 'admin' : (existing.role === 'admin' ? 'admin' : 'student'),
            targetSpecialty: existing.targetSpecialty || 'reseaux',
            weeklyGoalHours: Number(existing.weeklyGoalHours || 6),
            bio: existing.bio || '',
          };
        } else {
          userProfileData = {
            uid,
            displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Apprenant').slice(0, 120),
            email: (firebaseUser.email || 'utilisateur@reseaulab.local').slice(0, 180),
            photoURL: firebaseUser.photoURL || undefined,
            role: adminFlag ? 'admin' : 'student',
            targetSpecialty: 'reseaux',
            weeklyGoalHours: 6,
            bio: '',
          };
          const createPayload: Record<string, unknown> = {
            uid: userProfileData.uid,
            displayName: userProfileData.displayName,
            email: userProfileData.email,
            role: userProfileData.role,
            targetSpecialty: userProfileData.targetSpecialty,
            weeklyGoalHours: userProfileData.weeklyGoalHours,
            bio: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (userProfileData.photoURL) {
            createPayload.photoURL = userProfileData.photoURL.slice(0, 500);
          }
          await setDoc(userRef, createPayload);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      setProfile(userProfileData!);
      setIsAdmin(adminFlag || userProfileData!.role === 'admin');

      const [progSnap, attSnap, examSnap, labSnap, certSnap, enrSnap] = await Promise.all([
        getDocs(query(collection(db, 'progress'), where('userId', '==', uid), limit(100))),
        getDocs(query(collection(db, 'exerciseAttempts'), where('userId', '==', uid), limit(150))),
        getDocs(query(collection(db, 'examResults'), where('userId', '==', uid), limit(60))),
        getDocs(query(collection(db, 'labSubmissions'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'certificates'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'enrollments'), where('userId', '==', uid), limit(20))),
      ]);

      const nextProg: Record<string, ChapterProgress> = {};
      progSnap.docs.forEach((d) => {
        const data = d.data();
        const ts = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        nextProg[String(data.chapterId)] = {
          chapterId: String(data.chapterId),
          specialtyId: data.specialtyId,
          levelId: data.levelId,
          status: data.status,
          timeSpentMinutes: Number(data.timeSpentMinutes ?? 0),
          bestQuizScore: Number(data.bestQuizScore ?? 0),
          updatedAtIso: ts,
        };
      });

      const nextAttempts: ExerciseAttempt[] = attSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            exerciseId: String(data.exerciseId),
            specialtyId: data.specialtyId,
            levelId: data.levelId,
            chapterId: data.chapterId ? String(data.chapterId) : undefined,
            isCorrect: Boolean(data.isCorrect),
            score: Number(data.score ?? 0),
            maxScore: Number(data.maxScore ?? 1),
            userAnswer: String(data.userAnswer ?? ''),
            durationSeconds: Number(data.durationSeconds ?? 0),
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

      const nextExams: ExamResult[] = examSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            specialtyId: data.specialtyId,
            levelId: data.levelId,
            format: data.format,
            title: String(data.title ?? ''),
            score: Number(data.score ?? 0),
            maxScore: Number(data.maxScore ?? 1),
            percentage: Number(data.percentage ?? 0),
            passed: Boolean(data.passed),
            passThreshold: Number(data.passThreshold ?? 70),
            durationSeconds: Number(data.durationSeconds ?? 0),
            timeLimitSeconds: Number(data.timeLimitSeconds ?? 600),
            totalQuestions: Number(data.totalQuestions ?? 0),
            correctCount: Number(data.correctCount ?? 0),
            flaggedCount: Number(data.flaggedCount ?? 0),
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

      const nextLabs: Record<string, LabSubmission> = {};
      labSnap.docs.forEach((d) => {
        const data = d.data();
        const ts = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        nextLabs[String(data.labId)] = {
          labId: String(data.labId),
          specialtyId: data.specialtyId,
          levelId: data.levelId,
          status: data.status,
          completedStepsCount: Number(data.completedStepsCount ?? 0),
          totalStepsCount: Number(data.totalStepsCount ?? 1),
          evidenceNotes: String(data.evidenceNotes ?? ''),
          pktFileName: data.pktFileName ? String(data.pktFileName) : undefined,
          pktStoragePath: data.pktStoragePath ? String(data.pktStoragePath) : undefined,
          pktDownloadURL: data.pktDownloadURL ? String(data.pktDownloadURL) : undefined,
          pktFileSize: typeof data.pktFileSize === 'number' ? data.pktFileSize : undefined,
          updatedAtIso: ts,
        };
      });

      const nextCerts: CertificateRecord[] = certSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.issuedAt?.toDate ? data.issuedAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            code: String(data.code ?? d.id),
            userId: String(data.userId ?? ''),
            recipientName: String(data.recipientName ?? ''),
            specialtyId: data.specialtyId,
            specialtyTitle: String(data.specialtyTitle ?? ''),
            levelId: data.levelId,
            levelTitle: String(data.levelTitle ?? ''),
            trainingTitle: String(data.trainingTitle ?? ''),
            score: Number(data.score ?? 0),
            maxScore: Number(data.maxScore ?? 1),
            percentage: Number(data.percentage ?? 0),
            examResultId: String(data.examResultId ?? ''),
            status: (data.status === 'revoked' ? 'revoked' : 'valid') as CertificateStatus,
            issuer: String(data.issuer ?? 'RéseauLab Académie'),
            issuedAtIso: ts,
          };
        })
        .sort((a, b) => b.issuedAtIso.localeCompare(a.issuedAtIso));

      const nextEnrollments: TrackEnrollment[] = enrSnap.docs
        .map((d) => {
          const data = d.data();
          const enrolledAtIso = data.enrolledAt?.toDate ? data.enrolledAt.toDate().toISOString() : new Date().toISOString();
          const updatedAtIso = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : enrolledAtIso;
          const completedAtIso = data.completedAt?.toDate ? data.completedAt.toDate().toISOString() : undefined;
          return {
            id: d.id,
            userId: String(data.userId ?? ''),
            specialtyId: data.specialtyId as SpecialtyId,
            status: data.status === 'completed' ? 'completed' : 'active',
            enrolledAtIso,
            updatedAtIso,
            completedAtIso,
          } as TrackEnrollment;
        })
        .sort((a, b) => b.enrolledAtIso.localeCompare(a.enrolledAtIso));

      setProgressMap(nextProg);
      setAttempts(nextAttempts);
      setExamResults(nextExams);
      setLabSubmissions(nextLabs);
      setCertificates(nextCerts);
      setEnrollments(nextEnrollments);
      await loadCourseResources();
    } catch (err) {
      setLastError(err instanceof Error ? err.message : 'Erreur lors du chargement du profil.');
    } finally {
      setLoadingData(false);
    }
  }, [loadCourseResources]);

  useEffect(() => {
    void loadPublicContent();
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        void loadUserCloudData(fbUser);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setAdminUsers([]);
        setAdminLabs([]);
        setAdminCertificates([]);
        setAdminExamResults([]);
        setAdminEnrollments([]);
        setAdminStats(null);
        setCertificates([]);
        setCourseResources([]);
        const local = readLocalSnapshot();
        setProgressMap(local.progress);
        setAttempts(local.attempts);
        setExamResults(local.examResults);
        setLabSubmissions(local.labSubmissions);
        setEnrollments(local.enrollments);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadPublicContent, loadUserCloudData]);

  useEffect(() => {
    if (!authReady || user) return;
    writeLocalSnapshot({
      progress: progressMap,
      attempts,
      examResults,
      labSubmissions,
      enrollments,
    });
  }, [authReady, user, progressMap, attempts, examResults, labSubmissions, enrollments]);

  const signInWithGoogle = useCallback(async () => {
    setLastError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setLastError(msg);
      throw new Error(msg);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setLastError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setLastError(msg);
      throw new Error(msg);
    }
  }, []);

  const registerWithEmail = useCallback(async (displayName: string, email: string, password: string) => {
    setLastError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Ignore if verification email throttled or disabled
      }
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setLastError(msg);
      throw new Error(msg);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    setLastError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setLastError(msg);
      throw new Error(msg);
    }
  }, []);

  const sendVerificationEmailToUser = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Vous devez être connecté.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    if (auth.currentUser.emailVerified && auth.currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
      setIsAdmin(true);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateUserProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, 'displayName' | 'targetSpecialty' | 'weeklyGoalHours' | 'bio'>>) => {
      if (!user || !profile) return;
      const next: UserProfile = {
        ...profile,
        displayName: (updates.displayName ?? profile.displayName).trim().slice(0, 120) || profile.displayName,
        targetSpecialty: updates.targetSpecialty ?? profile.targetSpecialty,
        weeklyGoalHours: Math.min(80, Math.max(1, Number(updates.weeklyGoalHours ?? profile.weeklyGoalHours))),
        bio: (updates.bio ?? profile.bio ?? '').slice(0, 400),
      };
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: next.displayName,
          targetSpecialty: next.targetSpecialty,
          weeklyGoalHours: next.weeklyGoalHours,
          bio: next.bio,
          updatedAt: serverTimestamp(),
        });
        setProfile(next);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, profile]
  );

  const recordChapterProgress = useCallback(
    async ({
      chapterId,
      specialtyId,
      levelId,
      status,
      timeSpentMinutes = 5,
      quizScore,
    }: {
      chapterId: string;
      specialtyId: SpecialtyId;
      levelId: LevelId;
      status: 'started' | 'completed';
      timeSpentMinutes?: number;
      quizScore?: number;
    }) => {
      const prev = progressMap[chapterId];
      const nextStatus: 'started' | 'completed' = prev?.status === 'completed' ? 'completed' : status;
      const nextBest = Math.max(prev?.bestQuizScore ?? 0, quizScore ?? 0);
      const nextTime = Math.min(10000, (prev?.timeSpentMinutes ?? 0) + Math.max(0, Math.round(timeSpentMinutes)));
      const nowIso = new Date().toISOString();

      const updated: ChapterProgress = {
        chapterId,
        specialtyId,
        levelId,
        status: nextStatus,
        timeSpentMinutes: nextTime,
        bestQuizScore: nextBest,
        updatedAtIso: nowIso,
      };

      setProgressMap((curr) => ({ ...curr, [chapterId]: updated }));

      if (user) {
        const docId = sanitizeId(`${user.uid}_${chapterId}`);
        const path = `progress/${docId}`;
        try {
          if (prev) {
            await updateDoc(doc(db, 'progress', docId), {
              status: nextStatus,
              timeSpentMinutes: nextTime,
              bestQuizScore: nextBest,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'progress', docId), {
              userId: user.uid,
              chapterId: sanitizeId(chapterId),
              specialtyId,
              levelId,
              status: nextStatus,
              timeSpentMinutes: nextTime,
              bestQuizScore: nextBest,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [progressMap, user]
  );

  const recordExerciseAttempt = useCallback(
    async (params: {
      exerciseId: string;
      specialtyId: SpecialtyId;
      levelId: LevelId;
      chapterId?: string;
      isCorrect: boolean;
      score: number;
      maxScore: number;
      userAnswer: string;
      durationSeconds: number;
    }) => {
      const id = sanitizeId(`att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const attempt: ExerciseAttempt = {
        id,
        ...params,
        userAnswer: params.userAnswer.slice(0, 500),
        createdAtIso: new Date().toISOString(),
      };
      setAttempts((prev) => [attempt, ...prev].slice(0, 150));

      if (user) {
        try {
          const payload: Record<string, unknown> = {
            userId: user.uid,
            exerciseId: sanitizeId(params.exerciseId),
            specialtyId: params.specialtyId,
            levelId: params.levelId,
            isCorrect: params.isCorrect,
            score: Math.min(100, Math.max(0, params.score)),
            maxScore: Math.min(100, Math.max(1, params.maxScore)),
            userAnswer: attempt.userAnswer,
            durationSeconds: Math.min(86400, Math.max(0, Math.round(params.durationSeconds))),
            createdAt: serverTimestamp(),
          };
          if (params.chapterId) payload.chapterId = sanitizeId(params.chapterId);
          await setDoc(doc(db, 'exerciseAttempts', id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `exerciseAttempts/${id}`);
        }
      }
    },
    [user]
  );

  const recordExamResult = useCallback(
    async (result: Omit<ExamResult, 'id' | 'createdAtIso'>): Promise<ExamResult> => {
      const id = sanitizeId(`exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const entry: ExamResult = {
        id,
        ...result,
        createdAtIso: new Date().toISOString(),
      };
      setExamResults((prev) => [entry, ...prev].slice(0, 60));

      if (user) {
        try {
          await setDoc(doc(db, 'examResults', id), {
            userId: user.uid,
            specialtyId: result.specialtyId,
            levelId: result.levelId,
            format: result.format,
            title: result.title.slice(0, 160),
            score: result.score,
            maxScore: Math.max(1, result.maxScore),
            percentage: result.percentage,
            passed: result.passed,
            passThreshold: result.passThreshold,
            durationSeconds: Math.round(result.durationSeconds),
            timeLimitSeconds: Math.max(60, Math.round(result.timeLimitSeconds)),
            totalQuestions: Math.max(1, result.totalQuestions),
            correctCount: result.correctCount,
            flaggedCount: result.flaggedCount,
            createdAt: serverTimestamp(),
          });

          // Automatically graduate student's enrollment when passing the track's final exam
          if (result.passed && result.format === 'final' && result.specialtyId !== 'all') {
            const enrollId = sanitizeId(`${user.uid}_${result.specialtyId}`);
            const existingEnr = enrollments.find((e) => e.specialtyId === result.specialtyId);
            if (existingEnr && existingEnr.status !== 'completed') {
              await updateDoc(doc(db, 'enrollments', enrollId), {
                status: 'completed',
                completedAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              const nowIso = new Date().toISOString();
              setEnrollments((prev) =>
                prev.map((e) =>
                  e.specialtyId === result.specialtyId
                    ? { ...e, status: 'completed', completedAtIso: nowIso, updatedAtIso: nowIso }
                    : e
                )
              );
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `examResults/${id}`);
        }
      } else if (result.passed && result.format === 'final' && result.specialtyId !== 'all') {
        const nowIso = new Date().toISOString();
        setEnrollments((prev) =>
          prev.map((e) =>
            e.specialtyId === result.specialtyId
              ? { ...e, status: 'completed', completedAtIso: nowIso, updatedAtIso: nowIso }
              : e
          )
        );
      }
      return entry;
    },
    [user, enrollments]
  );

  const enrollInSpecialty = useCallback(
    async (specialtyId: SpecialtyId) => {
      const nowIso = new Date().toISOString();
      const uid = user?.uid ?? 'local_guest';
      const id = sanitizeId(`${uid}_${specialtyId}`);
      const existing = enrollments.find((e) => e.specialtyId === specialtyId);
      if (existing) return;

      const record: TrackEnrollment = {
        id,
        userId: uid,
        specialtyId,
        status: 'active',
        enrolledAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      setEnrollments((prev) => [record, ...prev]);

      if (user) {
        try {
          await setDoc(doc(db, 'enrollments', id), {
            userId: user.uid,
            specialtyId,
            status: 'active',
            enrolledAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          setEnrollments((prev) => prev.filter((e) => e.id !== id));
          handleFirestoreError(err, OperationType.CREATE, `enrollments/${id}`);
        }
      }
    },
    [user, enrollments]
  );

  const unenrollFromSpecialty = useCallback(
    async (specialtyId: SpecialtyId) => {
      const existing = enrollments.find((e) => e.specialtyId === specialtyId);
      if (!existing) return;
      setEnrollments((prev) => prev.filter((e) => e.specialtyId !== specialtyId));

      if (user) {
        try {
          await deleteDoc(doc(db, 'enrollments', existing.id));
        } catch (err) {
          setEnrollments((prev) => [existing, ...prev]);
          handleFirestoreError(err, OperationType.DELETE, `enrollments/${existing.id}`);
        }
      }
    },
    [user, enrollments]
  );

  const saveLabSubmission = useCallback(
    async (params: {
      labId: string;
      specialtyId: SpecialtyId;
      levelId: LevelId;
      status: Exclude<LabSubmissionStatus, 'verified'>;
      completedStepsCount: number;
      totalStepsCount: number;
      evidenceNotes: string;
      pktFileName?: string;
      pktStoragePath?: string;
      pktDownloadURL?: string;
      pktFileSize?: number;
    }) => {
      const existingSub = labSubmissions[params.labId];
      const next: LabSubmission = {
        labId: params.labId,
        specialtyId: params.specialtyId,
        levelId: params.levelId,
        status: existingSub?.status === 'verified' ? 'verified' : params.status,
        completedStepsCount: params.completedStepsCount,
        totalStepsCount: Math.max(1, params.totalStepsCount),
        evidenceNotes: params.evidenceNotes.slice(0, 2000),
        pktFileName: params.pktFileName?.slice(0, 160) ?? existingSub?.pktFileName,
        pktStoragePath: params.pktStoragePath?.slice(0, 400) ?? existingSub?.pktStoragePath,
        pktDownloadURL: params.pktDownloadURL?.slice(0, 1000) ?? existingSub?.pktDownloadURL,
        pktFileSize: params.pktFileSize ?? existingSub?.pktFileSize,
        updatedAtIso: new Date().toISOString(),
      };
      setLabSubmissions((prev) => ({ ...prev, [params.labId]: next }));

      if (user && existingSub?.status !== 'verified') {
        const docId = sanitizeId(`${user.uid}_${params.labId}`);
        try {
          if (existingSub) {
            const payload: Record<string, unknown> = {
              status: params.status,
              completedStepsCount: params.completedStepsCount,
              evidenceNotes: next.evidenceNotes,
              updatedAt: serverTimestamp(),
            };
            if (next.pktFileName) payload.pktFileName = next.pktFileName;
            if (next.pktStoragePath) payload.pktStoragePath = next.pktStoragePath;
            if (next.pktDownloadURL) payload.pktDownloadURL = next.pktDownloadURL;
            if (typeof next.pktFileSize === 'number') payload.pktFileSize = next.pktFileSize;
            await updateDoc(doc(db, 'labSubmissions', docId), payload);
          } else {
            const payload: Record<string, unknown> = {
              userId: user.uid,
              labId: sanitizeId(params.labId),
              specialtyId: params.specialtyId,
              levelId: params.levelId,
              status: params.status,
              completedStepsCount: params.completedStepsCount,
              totalStepsCount: next.totalStepsCount,
              evidenceNotes: next.evidenceNotes,
              updatedAt: serverTimestamp(),
            };
            if (next.pktFileName) payload.pktFileName = next.pktFileName;
            if (next.pktStoragePath) payload.pktStoragePath = next.pktStoragePath;
            if (next.pktDownloadURL) payload.pktDownloadURL = next.pktDownloadURL;
            if (typeof next.pktFileSize === 'number') payload.pktFileSize = next.pktFileSize;
            await setDoc(doc(db, 'labSubmissions', docId), payload);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `labSubmissions/${docId}`);
        }
      }
    },
    [labSubmissions, user]
  );

  // Admin CMS mutations
  const saveCustomChapter = useCallback(
    async (input: {
      id: string;
      specialtyId: SpecialtyId;
      levelId: LevelId;
      moduleTitle: string;
      title: string;
      difficulty: 'Débutant' | 'Intermédiaire' | 'Avancé' | 'Expert';
      durationMinutes: number;
      summary: string;
      detailedContent: string;
      objectives: string[];
      status?: PublicationStatus;
    }) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      const id = sanitizeId(input.id || `ch_${Date.now()}`);
      try {
        await setDoc(doc(db, 'customChapters', id), {
          id,
          specialtyId: input.specialtyId,
          levelId: input.levelId,
          moduleTitle: input.moduleTitle.trim().slice(0, 160),
          title: input.title.trim().slice(0, 160),
          difficulty: input.difficulty,
          durationMinutes: Math.max(5, Math.min(600, Math.round(input.durationMinutes))),
          summary: input.summary.trim().slice(0, 1000),
          detailedContent: input.detailedContent.trim().slice(0, 12000),
          objectives: input.objectives.slice(0, 10).map((o) => o.trim()).filter(Boolean),
          status: input.status ?? 'published',
          authorId: user.uid,
          updatedAt: serverTimestamp(),
        });
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `customChapters/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const deleteCustomChapter = useCallback(
    async (id: string) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await deleteDoc(doc(db, 'customChapters', id));
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `customChapters/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const saveCustomExercise = useCallback(
    async (input: {
      id: string;
      specialtyId: SpecialtyId;
      levelId: LevelId;
      type: 'qcm' | 'vrai-faux' | 'texte';
      prompt: string;
      options: string[];
      correctAnswer: string;
      explanation: string;
      points: number;
      status?: PublicationStatus;
    }) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      const id = sanitizeId(input.id || `ex_${Date.now()}`);
      try {
        await setDoc(doc(db, 'customExercises', id), {
          id,
          specialtyId: input.specialtyId,
          levelId: input.levelId,
          type: input.type,
          prompt: input.prompt.trim().slice(0, 1000),
          options: input.options.slice(0, 6).map((o) => o.trim()).filter(Boolean),
          correctAnswer: input.correctAnswer.trim().slice(0, 500),
          explanation: input.explanation.trim().slice(0, 1500),
          points: Math.max(1, Math.min(50, Math.round(input.points))),
          status: input.status ?? 'published',
          authorId: user.uid,
          updatedAt: serverTimestamp(),
        });
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `customExercises/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const deleteCustomExercise = useCallback(
    async (id: string) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await deleteDoc(doc(db, 'customExercises', id));
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `customExercises/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const publishAnnouncement = useCallback(
    async (data: { title: string; body: string; category: AnnouncementItem['category'] }) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      const id = sanitizeId(`ann_${Date.now()}`);
      try {
        await setDoc(doc(db, 'announcements', id), {
          id,
          title: data.title.trim().slice(0, 140),
          body: data.body.trim().slice(0, 1000),
          category: data.category,
          authorId: user.uid,
          createdAt: serverTimestamp(),
        });
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await deleteDoc(doc(db, 'announcements', id));
        await loadPublicContent();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
      }
    },
    [user, isAdmin, loadPublicContent]
  );

  const registerCourseResource = useCallback(
    async (resource: {
      name: string;
      format: string;
      sizeBytes: number;
      storagePath: string;
      downloadURL: string;
      category: ResourceCategory;
      linkedLabId?: string;
      linkedChapterId?: string;
      isPublic: boolean;
    }) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      const id = sanitizeId(`res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      try {
        const payload: Record<string, unknown> = {
          id,
          name: resource.name.trim().slice(0, 160),
          format: resource.format.trim().slice(0, 16),
          sizeBytes: resource.sizeBytes,
          storagePath: resource.storagePath.slice(0, 400),
          downloadURL: resource.downloadURL.slice(0, 1000),
          category: resource.category,
          ownerId: user.uid,
          isPublic: resource.isPublic,
          createdAt: serverTimestamp(),
        };
        if (resource.linkedLabId) payload.linkedLabId = sanitizeId(resource.linkedLabId);
        if (resource.linkedChapterId) payload.linkedChapterId = sanitizeId(resource.linkedChapterId);
        await setDoc(doc(db, 'courseResources', id), payload);
        await loadCourseResources();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `courseResources/${id}`);
      }
    },
    [user, isAdmin, loadCourseResources]
  );

  const deleteCourseResource = useCallback(
    async (resource: StoredResource) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await deleteFileFromStorage(resource.storagePath);
      } catch {
        // Proceed to clean metadata even if file already removed manually
      }
      try {
        await deleteDoc(doc(db, 'courseResources', resource.id));
        await loadCourseResources();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `courseResources/${resource.id}`);
      }
    },
    [user, isAdmin, loadCourseResources]
  );

  // Certificates backed by real passed final exams in Firestore
  const issueCertificateFromExam = useCallback(
    async (examResult: ExamResult): Promise<CertificateRecord> => {
      if (!user || !profile) {
        throw new Error('Connectez-vous à votre compte RéseauLab pour émettre une attestation vérifiable.');
      }
      if (examResult.format !== 'final' || !examResult.passed) {
        throw new Error('Seul un examen final réussi permet de générer une attestation de réussite.');
      }
      const existingCert = certificates.find((c) => c.examResultId === examResult.id);
      if (existingCert) return existingCert;

      const code = generateCertificateCode();
      const spMeta =
        examResult.specialtyId === 'all'
          ? { title: 'Parcours complet Multi-spécialités' }
          : SPECIALTIES.find((s) => s.id === examResult.specialtyId) ?? { title: examResult.specialtyId };
      const lvlMeta =
        examResult.levelId === 'all'
          ? { title: 'Tous niveaux (1 à 4)' }
          : LEVELS.find((l) => l.id === examResult.levelId) ?? { title: examResult.levelId };

      const record: CertificateRecord = {
        id: code,
        code,
        userId: user.uid,
        recipientName: profile.displayName,
        specialtyId: examResult.specialtyId,
        specialtyTitle: spMeta.title.slice(0, 120),
        levelId: examResult.levelId,
        levelTitle: lvlMeta.title.slice(0, 120),
        trainingTitle: examResult.title.slice(0, 160),
        score: examResult.score,
        maxScore: examResult.maxScore,
        percentage: examResult.percentage,
        examResultId: examResult.id,
        status: 'valid',
        issuer: 'RéseauLab Académie Numérique',
        issuedAtIso: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'certificates', code), {
          id: record.id,
          code: record.code,
          userId: record.userId,
          recipientName: record.recipientName,
          specialtyId: record.specialtyId,
          specialtyTitle: record.specialtyTitle,
          levelId: record.levelId,
          levelTitle: record.levelTitle,
          trainingTitle: record.trainingTitle,
          score: record.score,
          maxScore: record.maxScore,
          percentage: record.percentage,
          examResultId: record.examResultId,
          status: 'valid',
          issuer: record.issuer,
          issuedAt: serverTimestamp(),
        });
        setCertificates((prev) => [record, ...prev]);
        return record;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `certificates/${code}`);
      }
    },
    [user, profile, certificates]
  );

  const verifyCertificateByCode = useCallback(async (rawCode: string): Promise<CertificateRecord | null> => {
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{6,64}$/.test(code)) return null;
    try {
      const snap = await getDoc(doc(db, 'certificates', code));
      if (!snap.exists()) return null;
      const data = snap.data();
      const ts = data.issuedAt?.toDate ? data.issuedAt.toDate().toISOString() : new Date().toISOString();
      return {
        id: snap.id,
        code: String(data.code ?? snap.id),
        userId: String(data.userId ?? ''),
        recipientName: String(data.recipientName ?? ''),
        specialtyId: data.specialtyId,
        specialtyTitle: String(data.specialtyTitle ?? ''),
        levelId: data.levelId,
        levelTitle: String(data.levelTitle ?? ''),
        trainingTitle: String(data.trainingTitle ?? ''),
        score: Number(data.score ?? 0),
        maxScore: Number(data.maxScore ?? 1),
        percentage: Number(data.percentage ?? 0),
        examResultId: String(data.examResultId ?? ''),
        status: data.status === 'revoked' ? 'revoked' : 'valid',
        issuer: String(data.issuer ?? 'RéseauLab Académie Numérique'),
        issuedAtIso: ts,
      };
    } catch {
      return null;
    }
  }, []);

  const updateCertificateStatus = useCallback(
    async (code: string, status: CertificateStatus) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await updateDoc(doc(db, 'certificates', code), { status });
        setAdminCertificates((prev) => prev.map((c) => (c.code === code ? { ...c, status } : c)));
        setCertificates((prev) => prev.map((c) => (c.code === code ? { ...c, status } : c)));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `certificates/${code}`);
      }
    },
    [user, isAdmin]
  );

  const loadAdminOverview = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      const [uSnap, lSnap, eSnap, aSnap, pSnap, cSnap, enrSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'labSubmissions'), limit(100))),
        getDocs(query(collection(db, 'examResults'), limit(150))),
        getDocs(query(collection(db, 'exerciseAttempts'), limit(200))),
        getDocs(query(collection(db, 'progress'), limit(200))),
        getDocs(query(collection(db, 'certificates'), limit(100))),
        getDocs(query(collection(db, 'enrollments'), limit(200))),
      ]);

      const usersList: UserProfile[] = uSnap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          displayName: String(data.displayName ?? ''),
          email: String(data.email ?? ''),
          role: data.role === 'admin' ? 'admin' : 'student',
          targetSpecialty: data.targetSpecialty ?? 'reseaux',
          weeklyGoalHours: Number(data.weeklyGoalHours ?? 6),
          bio: data.bio ? String(data.bio) : '',
        };
      });

      const labsList = lSnap.docs.map((d) => {
        const data = d.data();
        const ts = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString();
        return {
          id: d.id,
          userId: String(data.userId ?? ''),
          labId: String(data.labId ?? ''),
          specialtyId: data.specialtyId,
          levelId: data.levelId,
          status: data.status,
          completedStepsCount: Number(data.completedStepsCount ?? 0),
          totalStepsCount: Number(data.totalStepsCount ?? 1),
          evidenceNotes: String(data.evidenceNotes ?? ''),
          pktFileName: data.pktFileName ? String(data.pktFileName) : undefined,
          pktStoragePath: data.pktStoragePath ? String(data.pktStoragePath) : undefined,
          pktDownloadURL: data.pktDownloadURL ? String(data.pktDownloadURL) : undefined,
          pktFileSize: typeof data.pktFileSize === 'number' ? data.pktFileSize : undefined,
          updatedAtIso: ts,
        };
      });

      const examsList: (ExamResult & { userId: string })[] = eSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            userId: String(data.userId ?? ''),
            specialtyId: data.specialtyId,
            levelId: data.levelId,
            format: data.format,
            title: String(data.title ?? ''),
            score: Number(data.score ?? 0),
            maxScore: Number(data.maxScore ?? 1),
            percentage: Number(data.percentage ?? 0),
            passed: Boolean(data.passed),
            passThreshold: Number(data.passThreshold ?? 70),
            durationSeconds: Number(data.durationSeconds ?? 0),
            timeLimitSeconds: Number(data.timeLimitSeconds ?? 600),
            totalQuestions: Number(data.totalQuestions ?? 0),
            correctCount: Number(data.correctCount ?? 0),
            flaggedCount: Number(data.flaggedCount ?? 0),
            createdAtIso: ts,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

      const certsList: CertificateRecord[] = cSnap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.issuedAt?.toDate ? data.issuedAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            code: String(data.code ?? d.id),
            userId: String(data.userId ?? ''),
            recipientName: String(data.recipientName ?? ''),
            specialtyId: data.specialtyId,
            specialtyTitle: String(data.specialtyTitle ?? ''),
            levelId: data.levelId,
            levelTitle: String(data.levelTitle ?? ''),
            trainingTitle: String(data.trainingTitle ?? ''),
            score: Number(data.score ?? 0),
            maxScore: Number(data.maxScore ?? 1),
            percentage: Number(data.percentage ?? 0),
            examResultId: String(data.examResultId ?? ''),
            status: (data.status === 'revoked' ? 'revoked' : 'valid') as CertificateStatus,
            issuer: String(data.issuer ?? 'RéseauLab Académie Numérique'),
            issuedAtIso: ts,
          };
        })
        .sort((a, b) => b.issuedAtIso.localeCompare(a.issuedAtIso));

      const allAttempts = aSnap.docs.map((d) => d.data());
      const allProgress = pSnap.docs.map((d) => d.data());

      const avgExamScore =
        examsList.length > 0
          ? Math.round(examsList.reduce((sum, r) => sum + r.percentage, 0) / examsList.length)
          : null;
      const passedExamResults = examsList.filter((r) => r.passed).length;
      const correctExerciseAttempts = allAttempts.filter((a) => Boolean(a.isCorrect)).length;
      const totalCompletedChapters = allProgress.filter((p) => p.status === 'completed').length;

      const bySpecialty = SPECIALTIES.map((sp) => {
        const spExams = examsList.filter((r) => r.specialtyId === sp.id);
        const spCompleted = allProgress.filter((p) => p.specialtyId === sp.id && p.status === 'completed').length;
        const passRate =
          spExams.length > 0
            ? Math.round((spExams.filter((r) => r.passed).length / spExams.length) * 100)
            : null;
        return {
          id: sp.id,
          name: sp.shortTitle,
          completedChapters: spCompleted,
          examCount: spExams.length,
          passRate,
        };
      });

      const userScoreAgg = new Map<string, { sum: number; count: number }>();
      examsList.forEach((r) => {
        const curr = userScoreAgg.get(r.userId) ?? { sum: 0, count: 0 };
        userScoreAgg.set(r.userId, { sum: curr.sum + r.percentage, count: curr.count + 1 });
      });
      const strugglingUsers = usersList
        .map((u) => {
          const agg = userScoreAgg.get(u.uid);
          if (!agg) return null;
          const avg = Math.round(agg.sum / agg.count);
          if (avg >= 60) return null;
          return { uid: u.uid, displayName: u.displayName, email: u.email, avgScore: avg, attemptsCount: agg.count };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.avgScore - b.avgScore);

      const enrollmentsList: TrackEnrollment[] = enrSnap.docs
        .map((d) => {
          const data = d.data();
          const enrolledAtIso = data.enrolledAt?.toDate ? data.enrolledAt.toDate().toISOString() : new Date().toISOString();
          const updatedAtIso = data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : enrolledAtIso;
          const completedAtIso = data.completedAt?.toDate ? data.completedAt.toDate().toISOString() : undefined;
          return {
            id: d.id,
            userId: String(data.userId ?? ''),
            specialtyId: data.specialtyId as SpecialtyId,
            status: data.status === 'completed' ? 'completed' : 'active',
            enrolledAtIso,
            updatedAtIso,
            completedAtIso,
          } as TrackEnrollment;
        })
        .sort((a, b) => b.enrolledAtIso.localeCompare(a.enrolledAtIso));

      setAdminUsers(usersList);
      setAdminLabs(labsList);
      setAdminExamResults(examsList);
      setAdminCertificates(certsList);
      setAdminEnrollments(enrollmentsList);
      setAdminStats({
        totalUsers: usersList.length,
        totalExamResults: examsList.length,
        passedExamResults,
        avgExamScore,
        totalExerciseAttempts: allAttempts.length,
        correctExerciseAttempts,
        totalCompletedChapters,
        bySpecialty,
        strugglingUsers,
      });
      await loadCourseResources();
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_overview');
    }
  }, [user, isAdmin, loadCourseResources]);

  const updateLabReviewStatus = useCallback(
    async (submissionId: string, status: LabSubmissionStatus) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        await updateDoc(doc(db, 'labSubmissions', submissionId), {
          status,
          updatedAt: serverTimestamp(),
        });
        await loadAdminOverview();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `labSubmissions/${submissionId}`);
      }
    },
    [user, isAdmin, loadAdminOverview]
  );

  const updateUserRole = useCallback(
    async (targetUid: string, role: UserRole) => {
      if (!user || !isAdmin) throw new Error('Droits administrateur requis.');
      try {
        const target = adminUsers.find((u) => u.uid === targetUid);
        await updateDoc(doc(db, 'users', targetUid), {
          role,
          updatedAt: serverTimestamp(),
        });
        if (role === 'admin' && target) {
          await setDoc(doc(db, 'admins', targetUid), {
            uid: target.uid,
            displayName: target.displayName,
            email: target.email,
            role: 'admin',
            targetSpecialty: target.targetSpecialty,
            weeklyGoalHours: target.weeklyGoalHours,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (role === 'student') {
          await deleteDoc(doc(db, 'admins', targetUid));
        }
        await loadAdminOverview();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [user, isAdmin, adminUsers, loadAdminOverview]
  );

  const allChapters = useMemo(() => [...STATIC_CHAPTERS, ...customChapters], [customChapters]);
  const allExercises = useMemo(() => [...EXERCISES_BANK, ...customExercises], [customExercises]);

  const chapters = useMemo(
    () => allChapters.filter((c) => !c.status || c.status === 'published'),
    [allChapters]
  );
  const exercises = useMemo(
    () => allExercises.filter((e) => !e.status || e.status === 'published'),
    [allExercises]
  );

  const value: LMSContextValue = {
    authReady,
    user,
    profile,
    isAdmin,
    syncMode: user ? 'cloud' : 'local',
    theme,
    toggleTheme,
    chapters,
    allChapters,
    exercises,
    allExercises,
    announcements,
    courseResources,
    progressMap,
    attempts,
    examResults,
    labSubmissions,
    enrollments,
    certificates,
    adminUsers,
    adminLabs,
    adminCertificates,
    adminExamResults,
    adminEnrollments,
    adminStats,
    loadingData,
    lastError,
    clearError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    sendVerificationEmailToUser,
    refreshAuthUser,
    logout,
    updateUserProfile,
    recordChapterProgress,
    recordExerciseAttempt,
    recordExamResult,
    saveLabSubmission,
    saveCustomChapter,
    deleteCustomChapter,
    saveCustomExercise,
    deleteCustomExercise,
    publishAnnouncement,
    deleteAnnouncement,
    registerCourseResource,
    deleteCourseResource,
    issueCertificateFromExam,
    verifyCertificateByCode,
    updateCertificateStatus,
    loadAdminOverview,
    updateLabReviewStatus,
    updateUserRole,
    enrollInSpecialty,
    unenrollFromSpecialty,
  };

  return <LMSContext.Provider value={value}>{children}</LMSContext.Provider>;
}

export function useLMS(): LMSContextValue {
  const ctx = useContext(LMSContext);
  if (!ctx) {
    throw new Error('useLMS doit être utilisé à l’intérieur de LMSProvider.');
  }
  return ctx;
}
