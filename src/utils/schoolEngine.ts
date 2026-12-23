import {
  CertificateRecord,
  Chapter,
  ChapterProgress,
  ExamResult,
  ExerciseAttempt,
  ExerciseItem,
  LabItem,
  LabSubmission,
  SpecialtyId,
  TrackEnrollment,
} from '../types/lms.ts';

export interface TrackRequirementStatus {
  specialtyId: SpecialtyId;
  isEnrolled: boolean;
  enrollment: TrackEnrollment | null;
  chaptersDone: number;
  chaptersRequired: number;
  chaptersTotal: number;
  chaptersOk: boolean;
  exercisesCorrect: number;
  exercisesRequired: number;
  exercisesTotal: number;
  exercisesOk: boolean;
  labsDone: number;
  labsRequired: number;
  labsTotal: number;
  labsOk: boolean;
  overallProgressPct: number;
  finalExamUnlocked: boolean;
  missingRequirements: string[];
  passedFinalExam: ExamResult | null;
  certificate: CertificateRecord | null;
  isGraduated: boolean;
}

export function evaluateTrackReadiness(params: {
  specialtyId: SpecialtyId;
  enrollments: TrackEnrollment[];
  chapters: Chapter[];
  exercises: ExerciseItem[];
  labs: LabItem[];
  progressMap: Record<string, ChapterProgress>;
  attempts: ExerciseAttempt[];
  labSubmissions: Record<string, LabSubmission>;
  examResults: ExamResult[];
  certificates: CertificateRecord[];
}): TrackRequirementStatus {
  const {
    specialtyId,
    enrollments,
    chapters,
    exercises,
    labs,
    progressMap,
    attempts,
    labSubmissions,
    examResults,
    certificates,
  } = params;

  const enrollment = enrollments.find((e) => e.specialtyId === specialtyId) ?? null;
  const isEnrolled = Boolean(enrollment);

  const spChapters = chapters.filter((c) => c.specialtyId === specialtyId);
  const chaptersTotal = spChapters.length;
  const chaptersDone = spChapters.filter((c) => progressMap[c.id]?.status === 'completed').length;
  // Require at least 60% of published chapters in the track (minimum 1 if chapters exist)
  const chaptersRequired = chaptersTotal > 0 ? Math.max(1, Math.ceil(chaptersTotal * 0.6)) : 0;
  const chaptersOk = chaptersDone >= chaptersRequired;

  const spExercises = exercises.filter((e) => e.specialtyId === specialtyId);
  const exercisesTotal = spExercises.length;
  const spExerciseIds = new Set(spExercises.map((e) => e.id));
  const correctExerciseIds = new Set(
    attempts
      .filter((a) => a.isCorrect && (a.specialtyId === specialtyId || spExerciseIds.has(a.exerciseId)))
      .map((a) => a.exerciseId)
  );
  const exercisesCorrect = correctExerciseIds.size;
  const exercisesRequired = exercisesTotal > 0 ? Math.min(2, exercisesTotal) : 0;
  const exercisesOk = exercisesCorrect >= exercisesRequired;

  const spLabs = labs.filter((l) => l.specialtyId === specialtyId);
  const labsTotal = spLabs.length;
  const labsDone = spLabs.filter((l) => Boolean(labSubmissions[l.id])).length;
  const labsRequired = labsTotal > 0 ? 1 : 0;
  const labsOk = labsDone >= labsRequired;

  const missingRequirements: string[] = [];
  if (!isEnrolled) {
    missingRequirements.push('Être inscrit à cette filière');
  }
  if (!chaptersOk) {
    missingRequirements.push(
      `Terminer au moins ${chaptersRequired} chapitre(s) (${chaptersDone}/${chaptersRequired})`
    );
  }
  if (!exercisesOk) {
    missingRequirements.push(
      `Réussir au moins ${exercisesRequired} exercice(s) distinct(s) (${exercisesCorrect}/${exercisesRequired})`
    );
  }
  if (!labsOk) {
    missingRequirements.push(
      `Réaliser et soumettre au moins ${labsRequired} TP / projet (${labsDone}/${labsRequired})`
    );
  }

  const finalExamUnlocked = isEnrolled && chaptersOk && exercisesOk && labsOk;

  const chRatio = chaptersRequired > 0 ? Math.min(1, chaptersDone / chaptersRequired) : 1;
  const exRatio = exercisesRequired > 0 ? Math.min(1, exercisesCorrect / exercisesRequired) : 1;
  const labRatio = labsRequired > 0 ? Math.min(1, labsDone / labsRequired) : 1;
  const overallProgressPct = Math.round(
    (labsRequired > 0
      ? chRatio * 0.6 + exRatio * 0.2 + labRatio * 0.2
      : chRatio * 0.75 + exRatio * 0.25) * 100
  );

  const passedFinalExam =
    examResults
      .filter((r) => r.specialtyId === specialtyId && r.format === 'final' && r.passed)
      .sort((a, b) => b.percentage - a.percentage)[0] ?? null;

  const certificate =
    certificates.find(
      (c) => c.specialtyId === specialtyId && c.status === 'valid'
    ) ?? null;

  const isGraduated = Boolean(passedFinalExam || certificate || enrollment?.status === 'completed');

  return {
    specialtyId,
    isEnrolled,
    enrollment,
    chaptersDone,
    chaptersRequired,
    chaptersTotal,
    chaptersOk,
    exercisesCorrect,
    exercisesRequired,
    exercisesTotal,
    exercisesOk,
    labsDone,
    labsRequired,
    labsTotal,
    labsOk,
    overallProgressPct,
    finalExamUnlocked,
    missingRequirements,
    passedFinalExam,
    certificate,
    isGraduated,
  };
}
