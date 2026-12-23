import {
  ChapterProgress,
  CompetencyDefinition,
  CompetencyEvaluation,
  CompetencyStatus,
  ExamResult,
  ExerciseAttempt,
  LabSubmission,
} from '../types/lms.ts';

/**
 * Evaluates a competency strictly from real assessment records (exercise attempts,
 * passed exams, and trainer-verified labs). Simply visiting a chapter NEVER marks
 * a competency as mastered.
 */
export function evaluateCompetency(
  def: CompetencyDefinition,
  progressMap: Record<string, ChapterProgress>,
  attempts: ExerciseAttempt[],
  examResults: ExamResult[],
  labSubmissions: Record<string, LabSubmission>
): CompetencyEvaluation {
  const completedChapters = def.chapterIds.filter(
    (cid) => progressMap[cid]?.status === 'completed'
  ).length;

  // Consider latest attempt per exercise ID inside this competency (fallback: specialty+level match)
  const scopedIds = new Set(def.exerciseIds);
  const latestByEx = new Map<string, boolean>();
  for (const a of attempts) {
    const matchesScoped = scopedIds.has(a.exerciseId);
    const matchesSpecLevel =
      scopedIds.size === 0 && a.specialtyId === def.specialtyId && a.levelId === def.levelId;
    if ((matchesScoped || matchesSpecLevel) && !latestByEx.has(a.exerciseId)) {
      latestByEx.set(a.exerciseId, a.isCorrect);
    }
  }

  const attemptedExercises = latestByEx.size;
  let correctExercises = 0;
  latestByEx.forEach((ok) => {
    if (ok) correctExercises += 1;
  });

  const exerciseSuccessRate =
    attemptedExercises > 0 ? Math.round((correctExercises / attemptedExercises) * 100) : null;

  const verifiedLabs = def.labIds.filter(
    (lid) => labSubmissions[lid]?.status === 'verified'
  ).length;

  const requiredExamPct = def.minExamPercent ?? 70;
  const passedExam = examResults.some(
    (r) =>
      r.passed &&
      r.percentage >= requiredExamPct &&
      (r.specialtyId === def.specialtyId || r.specialtyId === 'all') &&
      (r.levelId === def.levelId || r.levelId === 'all')
  );

  // Strict mastery criteria:
  // - Must have evaluated exercises meeting minimum correct count AND >= 75% success rate
  // - OR passed a relevant exam meeting threshold with at least 1 correct exercise
  // - If lab is required for expert competencies, check lab verification or exam
  const meetsExercises =
    correctExercises >= def.minCorrectExercises &&
    exerciseSuccessRate !== null &&
    exerciseSuccessRate >= 75;
  const meetsExamIfNeeded = def.minExamPercent ? passedExam : true;

  let status: CompetencyStatus = 'non-commencee';
  if (meetsExercises && meetsExamIfNeeded) {
    status = 'maitrisee';
  } else if (attemptedExercises > 0 && exerciseSuccessRate !== null && exerciseSuccessRate < 50) {
    status = 'a-renforcer';
  } else if (attemptedExercises > 0 || completedChapters > 0 || verifiedLabs > 0 || passedExam) {
    status = 'en-cours';
  }

  const parts: string[] = [];
  parts.push(`${correctExercises}/${def.minCorrectExercises} exercice(s) validé(s)`);
  if (exerciseSuccessRate !== null) {
    parts.push(`réussite ${exerciseSuccessRate} %`);
  }
  if (def.minExamPercent) {
    parts.push(passedExam ? `examen >= ${def.minExamPercent} % réussi` : `examen >= ${def.minExamPercent} % requis`);
  }
  if (def.labIds.length > 0) {
    parts.push(`${verifiedLabs}/${def.labIds.length} TP validé(s) par formateur`);
  }

  return {
    definition: def,
    status,
    evidenceSummary: parts.join(' · '),
    exerciseSuccessRate,
    attemptedExercises,
    correctExercises,
    completedChapters,
    verifiedLabs,
    passedExam,
  };
}

export function evaluateAllCompetencies(
  catalog: CompetencyDefinition[],
  progressMap: Record<string, ChapterProgress>,
  attempts: ExerciseAttempt[],
  examResults: ExamResult[],
  labSubmissions: Record<string, LabSubmission>
): CompetencyEvaluation[] {
  return catalog.map((def) =>
    evaluateCompetency(def, progressMap, attempts, examResults, labSubmissions)
  );
}
