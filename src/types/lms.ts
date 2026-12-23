export type SpecialtyId = 'reseaux' | 'web' | 'mobile' | 'packet-tracer';
export type LevelId = 'fondamentaux' | 'intermediaire' | 'avance' | 'expert';
export type DifficultyLabel = 'Débutant' | 'Intermédiaire' | 'Avancé' | 'Expert';
export type UserRole = 'student' | 'admin';

export type AppPage =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'catalog'
  | 'specialty'
  | 'course'
  | 'exercises'
  | 'ip-lab'
  | 'exams'
  | 'labs'
  | 'projects'
  | 'competencies'
  | 'revisions'
  | 'certificates'
  | 'verify-certificate'
  | 'results'
  | 'profile'
  | 'admin'
  | 'not-found';

export interface SpecialtyMeta {
  id: SpecialtyId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  image: string;
  standards: string[];
  accentHex: string;
  levelCount: number;
}

export interface LevelMeta {
  id: LevelId;
  order: number;
  title: string;
  difficulty: DifficultyLabel;
  summary: string;
  competencies: string[];
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  type: 'router' | 'switch' | 'pc' | 'server' | 'firewall' | 'cloud' | 'mobile' | 'browser' | 'api' | 'db' | 'layer';
  x: number;
  y: number;
}

export interface DiagramLink {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  highlight?: boolean;
}

export interface ChapterDiagram {
  title: string;
  caption: string;
  nodes: DiagramNode[];
  links: DiagramLink[];
}

export interface ChapterDefinitionTerm {
  term: string;
  definition: string;
}

export interface ChapterQuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ChapterExample {
  title: string;
  description: string;
  code?: string;
  language?: string;
}

export interface Chapter {
  id: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  moduleId: string;
  moduleTitle: string;
  order: number;
  title: string;
  difficulty: DifficultyLabel;
  durationMinutes: number;
  objectives: string[];
  prerequisites: string[];
  introduction: string;
  detailedExplanation: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  definitions: ChapterDefinitionTerm[];
  diagram?: ChapterDiagram;
  examples: ChapterExample[];
  caseStudy: {
    title: string;
    context: string;
    solution: string;
  };
  commonErrors: string[];
  summary: string[];
  applicationExercises: {
    prompt: string;
    hint: string;
    expected: string;
  }[];
  quiz: ChapterQuizItem[];
  resources: {
    title: string;
    source: string;
    url: string;
  }[];
  isCustom?: boolean;
  status?: PublicationStatus;
}

export type ExerciseType =
  | 'qcm-single'
  | 'qcm-multi'
  | 'true-false'
  | 'fill-blank'
  | 'matching'
  | 'ip-calc'
  | 'config-debug'
  | 'code'
  | 'case-study';

export interface ExerciseItem {
  id: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  chapterId?: string;
  type: ExerciseType;
  difficulty: DifficultyLabel;
  points: number;
  title: string;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  correctAnswer: string;
  correctMulti?: number[];
  matchingPairs?: { left: string; right: string }[];
  explanation: string;
  hint?: string;
  isCustom?: boolean;
  status?: PublicationStatus;
}

export interface AddressingRow {
  device: string;
  interface: string;
  ip: string;
  mask: string;
  gateway: string;
  vlan?: string;
}

export interface LabItem {
  id: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  kind: 'lab' | 'project' | 'packet-tracer';
  title: string;
  durationMinutes: number;
  difficulty: DifficultyLabel;
  objective: string;
  context: string;
  hardwareOrEnv: string[];
  topologyDiagram?: ChapterDiagram;
  addressingPlan?: AddressingRow[];
  instructions: string[];
  usefulCommands: { label: string; command: string }[];
  expectedResults: string[];
  verificationChecklist: string[];
  detailedSolution: string;
  commonErrors: string[];
  successCriteria: string[];
  pktDownloadTemplate?: {
    fileName: string;
    note: string;
    startupConfig: string;
  };
  requiresExternalSoftware?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  targetSpecialty: SpecialtyId;
  weeklyGoalHours: number;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChapterProgress {
  chapterId: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  status: 'started' | 'completed';
  timeSpentMinutes: number;
  bestQuizScore: number;
  updatedAtIso: string;
}

export interface ExerciseAttempt {
  id: string;
  exerciseId: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  chapterId?: string;
  isCorrect: boolean;
  score: number;
  maxScore: number;
  userAnswer: string;
  durationSeconds: number;
  createdAtIso: string;
}

export type ExamFormat = 'examen-blanc' | 'chapitre' | 'niveau' | 'final' | 'pratique';

export interface ExamResult {
  id: string;
  specialtyId: SpecialtyId | 'all';
  levelId: LevelId | 'all';
  format: ExamFormat;
  title: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  passThreshold: number;
  durationSeconds: number;
  timeLimitSeconds: number;
  totalQuestions: number;
  correctCount: number;
  flaggedCount: number;
  createdAtIso: string;
}

export type LabSubmissionStatus = 'in_progress' | 'submitted_for_review' | 'verified';

export type PublicationStatus = 'draft' | 'published' | 'archived';

export type ResourceCategory = 'pkt' | 'pdf' | 'support' | 'image';

export interface StoredResource {
  id: string;
  name: string;
  format: string;
  sizeBytes: number;
  storagePath: string;
  downloadURL: string;
  category: ResourceCategory;
  linkedLabId?: string;
  linkedChapterId?: string;
  ownerId: string;
  isPublic: boolean;
  createdAtIso: string;
}

export interface LabSubmission {
  labId: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  status: LabSubmissionStatus;
  completedStepsCount: number;
  totalStepsCount: number;
  evidenceNotes: string;
  pktFileName?: string;
  pktStoragePath?: string;
  pktDownloadURL?: string;
  pktFileSize?: number;
  updatedAtIso: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: 'Nouveau cours' | 'Mise à jour TP' | 'Examen' | 'Information';
  createdAtIso: string;
}

export type CompetencyStatus = 'non-commencee' | 'en-cours' | 'a-renforcer' | 'maitrisee';

export interface CompetencyDefinition {
  id: string;
  specialtyId: SpecialtyId;
  levelId: LevelId;
  title: string;
  description: string;
  chapterIds: string[];
  exerciseIds: string[];
  labIds: string[];
  minCorrectExercises: number;
  minExamPercent?: number;
}

export interface CompetencyEvaluation {
  definition: CompetencyDefinition;
  status: CompetencyStatus;
  evidenceSummary: string;
  exerciseSuccessRate: number | null;
  attemptedExercises: number;
  correctExercises: number;
  completedChapters: number;
  verifiedLabs: number;
  passedExam: boolean;
}

export type CertificateStatus = 'valid' | 'revoked';

export type EnrollmentStatus = 'active' | 'completed';

export interface TrackEnrollment {
  id: string;
  userId: string;
  specialtyId: SpecialtyId;
  status: EnrollmentStatus;
  enrolledAtIso: string;
  updatedAtIso: string;
  completedAtIso?: string;
}

export interface CertificateRecord {
  id: string;
  code: string;
  userId: string;
  recipientName: string;
  specialtyId: SpecialtyId | 'all';
  specialtyTitle: string;
  levelId: LevelId | 'all';
  levelTitle: string;
  trainingTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  examResultId: string;
  status: CertificateStatus;
  issuer: string;
  issuedAtIso: string;
}

export type AIMode = 'apprendre' | 'erreur' | 'entrainer' | 'reviser' | 'tp';

export interface AIContextPayload {
  specialtyTitle?: string;
  levelTitle?: string;
  moduleTitle?: string;
  chapterTitle?: string;
  chapterSummary?: string;
  exercisePrompt?: string;
  userAttempt?: string;
  labTitle?: string;
  labObjective?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: AIMode;
  createdAtIso: string;
}
