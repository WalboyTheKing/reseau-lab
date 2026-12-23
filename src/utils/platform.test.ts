import assert from 'node:assert/strict';
import { buildPath, parseRoute, PROTECTED_PAGES } from './router.ts';
import { evaluateCompetency } from './competencyEngine.ts';
import { evaluateTrackReadiness } from './schoolEngine.ts';
import { generateCertificateCode } from './certificatePdf.ts';
import { COMPETENCIES_CATALOG } from '../data/competencies.ts';
import { EXERCISES_BANK, LABS_CATALOG, STATIC_CHAPTERS } from '../data/curriculum.ts';
import { ChapterProgress, ExamResult, ExerciseAttempt, LabSubmission, TrackEnrollment } from '../types/lms.ts';
import { formatFileSize, getFileExtension, sanitizeStorageFileName } from '../lib/storage.ts';

// 1. Router tests (clean URLs, direct links, 404, open-redirect sanitization)
assert.equal(buildPath('home'), '/');
assert.equal(buildPath('course', { chapterId: 'net-f-01' }), '/cours/net-f-01');
assert.equal(buildPath('labs', { labId: 'lab-pt-05' }), '/laboratoires/tp/lab-pt-05');
assert.equal(buildPath('verify-certificate', { certCode: 'rl-ab12-cd34-ef' }), '/certificats/verifier/RL-AB12-CD34-EF');

const parsedCourse = parseRoute('/cours/net-f-01');
assert.equal(parsedCourse.page, 'course');
assert.equal(parsedCourse.chapterId, 'net-f-01');

const parsedLab = parseRoute('/laboratoires/tp/lab-pt-05');
assert.equal(parsedLab.page, 'labs');
assert.equal(parsedLab.labId, 'lab-pt-05');

const parsedSpecLvl = parseRoute('/specialites/packet-tracer/avance');
assert.equal(parsedSpecLvl.page, 'specialty');
assert.equal(parsedSpecLvl.specialtyId, 'packet-tracer');
assert.equal(parsedSpecLvl.levelId, 'avance');

const parsedCert = parseRoute('/certificats/verifier/rl-99aa-88bb-cc');
assert.equal(parsedCert.page, 'verify-certificate');
assert.equal(parsedCert.certCode, 'RL-99AA-88BB-CC');

assert.equal(parseRoute('/route-inconnue/test').page, 'not-found');
assert.equal(parseRoute('/connexion', '?redirect=/profil').redirectAfterAuth, '/profil');
assert.equal(parseRoute('/connexion', '?redirect=//evil.com').redirectAfterAuth, undefined);
assert.equal(parseRoute('/connexion', '?redirect=/\\evil.com').redirectAfterAuth, undefined);
assert.equal(parseRoute('/connexion', '?redirect=https://evil.com').redirectAfterAuth, undefined);
assert.equal(PROTECTED_PAGES.has('admin'), true);
assert.equal(PROTECTED_PAGES.has('profile'), true);

// 2. Competency engine tests (reading a chapter alone NEVER grants 'maitrisee')
const sampleComp = COMPETENCIES_CATALOG[0];
const onlyReadProgress: Record<string, ChapterProgress> = {};
for (const cid of sampleComp.chapterIds) {
  onlyReadProgress[cid] = {
    chapterId: cid,
    specialtyId: sampleComp.specialtyId,
    levelId: sampleComp.levelId,
    status: 'completed',
    timeSpentMinutes: 25,
    bestQuizScore: 100,
    updatedAtIso: new Date().toISOString(),
  };
}
const readOnlyEval = evaluateCompetency(sampleComp, onlyReadProgress, [], [], {});
assert.notEqual(
  readOnlyEval.status,
  'maitrisee',
  'Un chapitre simplement lu ne doit jamais valider une compétence comme maîtrisée.'
);
assert.equal(readOnlyEval.status, 'en-cours');

// Passing required exercises + verified lab/exam yields 'maitrisee'
const goodAttempts: ExerciseAttempt[] = sampleComp.exerciseIds.map((exId, i) => ({
  id: `a-${i}`,
  exerciseId: exId,
  specialtyId: sampleComp.specialtyId,
  levelId: sampleComp.levelId,
  isCorrect: true,
  score: 5,
  maxScore: 5,
  userAnswer: 'ok',
  durationSeconds: 10,
  createdAtIso: new Date().toISOString(),
}));
const verifiedLabs: Record<string, LabSubmission> = {};
for (const lid of sampleComp.labIds) {
  verifiedLabs[lid] = {
    labId: lid,
    specialtyId: sampleComp.specialtyId,
    levelId: sampleComp.levelId,
    status: 'verified',
    completedStepsCount: 4,
    totalStepsCount: 4,
    evidenceNotes: 'OK',
    updatedAtIso: new Date().toISOString(),
  };
}
const passedExams: ExamResult[] = [
  {
    id: 'exam-1',
    specialtyId: sampleComp.specialtyId,
    levelId: sampleComp.levelId,
    format: 'final',
    title: 'Examen final test',
    score: 90,
    maxScore: 100,
    percentage: 90,
    passed: true,
    passThreshold: 70,
    durationSeconds: 300,
    timeLimitSeconds: 900,
    totalQuestions: 10,
    correctCount: 9,
    flaggedCount: 0,
    createdAtIso: new Date().toISOString(),
  },
];
const masteredEval = evaluateCompetency(sampleComp, onlyReadProgress, goodAttempts, passedExams, verifiedLabs);
assert.equal(masteredEval.status, 'maitrisee');

// Failing exercises marks competency as 'a-renforcer'
const badAttempts: ExerciseAttempt[] = sampleComp.exerciseIds.map((exId, i) => ({
  id: `b-${i}`,
  exerciseId: exId,
  specialtyId: sampleComp.specialtyId,
  levelId: sampleComp.levelId,
  isCorrect: false,
  score: 0,
  maxScore: 5,
  userAnswer: 'wrong',
  durationSeconds: 10,
  createdAtIso: new Date().toISOString(),
}));
const weakEval = evaluateCompetency(sampleComp, onlyReadProgress, badAttempts, [], {});
assert.equal(weakEval.status, 'a-renforcer');

// 3. Certificate code format
const code1 = generateCertificateCode();
const code2 = generateCertificateCode();
assert.match(code1, /^RL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{2}$/);
assert.notEqual(code1, code2);

// 4. Storage pure helpers
assert.equal(formatFileSize(512), '512 o');
assert.equal(formatFileSize(2048), '2.0 Ko');
assert.equal(formatFileSize(3 * 1024 * 1024), '3.00 Mo');
assert.equal(getFileExtension('Mon_TP.PKT'), '.pkt');
assert.equal(getFileExtension('sans-extension'), '');
assert.equal(sanitizeStorageFileName('TP été #1 (v2).pkt'), 'TP_ete__1__v2_.pkt');

// 5. School track readiness & graduation tests
const ptUnenrolled = evaluateTrackReadiness({
  specialtyId: 'packet-tracer',
  enrollments: [],
  chapters: STATIC_CHAPTERS,
  exercises: EXERCISES_BANK,
  labs: LABS_CATALOG,
  progressMap: {},
  attempts: [],
  labSubmissions: {},
  examResults: [],
  certificates: [],
});
assert.equal(ptUnenrolled.isEnrolled, false);
assert.equal(ptUnenrolled.finalExamUnlocked, false);
assert.equal(ptUnenrolled.isGraduated, false);

const ptEnrollment: TrackEnrollment[] = [
  {
    id: 'u1_packet-tracer',
    userId: 'u1',
    specialtyId: 'packet-tracer',
    status: 'active',
    enrolledAtIso: new Date().toISOString(),
    updatedAtIso: new Date().toISOString(),
  },
];
const ptChapters = STATIC_CHAPTERS.filter((c) => c.specialtyId === 'packet-tracer');
const ptProgress: Record<string, ChapterProgress> = {};
ptChapters.forEach((c) => {
  ptProgress[c.id] = {
    chapterId: c.id,
    specialtyId: 'packet-tracer',
    levelId: c.levelId,
    status: 'completed',
    timeSpentMinutes: 20,
    bestQuizScore: 90,
    updatedAtIso: new Date().toISOString(),
  };
});
const ptExercises = EXERCISES_BANK.filter((e) => e.specialtyId === 'packet-tracer').slice(0, 2);
const ptAttempts: ExerciseAttempt[] = ptExercises.map((e, idx) => ({
  id: `pt-att-${idx}`,
  exerciseId: e.id,
  specialtyId: 'packet-tracer',
  levelId: e.levelId,
  isCorrect: true,
  score: 4,
  maxScore: 4,
  userAnswer: 'ok',
  durationSeconds: 15,
  createdAtIso: new Date().toISOString(),
}));
const ptLab = LABS_CATALOG.find((l) => l.specialtyId === 'packet-tracer')!;
const ptLabSubs: Record<string, LabSubmission> = {
  [ptLab.id]: {
    labId: ptLab.id,
    specialtyId: 'packet-tracer',
    levelId: ptLab.levelId,
    status: 'submitted_for_review',
    completedStepsCount: 3,
    totalStepsCount: 3,
    evidenceNotes: 'TP soumis',
    updatedAtIso: new Date().toISOString(),
  },
};
const ptUnlocked = evaluateTrackReadiness({
  specialtyId: 'packet-tracer',
  enrollments: ptEnrollment,
  chapters: STATIC_CHAPTERS,
  exercises: EXERCISES_BANK,
  labs: LABS_CATALOG,
  progressMap: ptProgress,
  attempts: ptAttempts,
  labSubmissions: ptLabSubs,
  examResults: [],
  certificates: [],
});
assert.equal(ptUnlocked.isEnrolled, true);
assert.equal(ptUnlocked.finalExamUnlocked, true);
assert.equal(ptUnlocked.missingRequirements.length, 0);
assert.equal(ptUnlocked.isGraduated, false);

const ptFinalPass: ExamResult[] = [
  {
    id: 'exam-pt-final',
    specialtyId: 'packet-tracer',
    levelId: 'all',
    format: 'final',
    title: 'Examen final · Packet Tracer',
    score: 85,
    maxScore: 100,
    percentage: 85,
    passed: true,
    passThreshold: 70,
    durationSeconds: 400,
    timeLimitSeconds: 900,
    totalQuestions: 10,
    correctCount: 8,
    flaggedCount: 0,
    createdAtIso: new Date().toISOString(),
  },
];
const ptGraduated = evaluateTrackReadiness({
  specialtyId: 'packet-tracer',
  enrollments: ptEnrollment,
  chapters: STATIC_CHAPTERS,
  exercises: EXERCISES_BANK,
  labs: LABS_CATALOG,
  progressMap: ptProgress,
  attempts: ptAttempts,
  labSubmissions: ptLabSubs,
  examResults: ptFinalPass,
  certificates: [],
});
assert.equal(ptGraduated.isGraduated, true);

console.log('Tous les tests router, competencies, certificates, storage helpers et schoolEngine ont réussi (100%).');
