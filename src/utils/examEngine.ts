import { ExamFormat, ExerciseItem } from '../types/lms.ts';

export interface ExamConfig {
  specialtyId: 'reseaux' | 'web' | 'mobile' | 'packet-tracer' | 'all';
  levelId: 'fondamentaux' | 'intermediaire' | 'avance' | 'expert' | 'all';
  format: ExamFormat;
  durationMinutes: number;
  questionCount: number;
  passThreshold: number;
  title: string;
}

export interface EvaluatedQuestion {
  item: ExerciseItem;
  userAnswer: string;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  wasFlagged: boolean;
}

export interface ExamEvaluationSummary {
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  flaggedCount: number;
  details: EvaluatedQuestion[];
}

export function checkExerciseAnswer(item: ExerciseItem, userAnswer: string): boolean {
  const cleanUser = userAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanExpected = item.correctAnswer.trim().toLowerCase().replace(/\s+/g, ' ');

  if (item.type === 'qcm-multi' && item.correctMulti) {
    const selected = userAnswer
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v !== '')
      .map(Number)
      .sort((a, b) => a - b);
    const expected = [...item.correctMulti].sort((a, b) => a - b);
    return (
      selected.length === expected.length &&
      selected.every((value, idx) => value === expected[idx])
    );
  }

  if (item.type === 'matching' && item.matchingPairs) {
    const parsePairs = (raw: string): string[] =>
      raw
        .split(',')
        .map((pair) => pair.trim())
        .filter((pair) => pair.includes(':'))
        .sort();
    const userPairs = parsePairs(userAnswer);
    const expectedPairs = item.matchingPairs.map((_, idx) => `${idx}:${idx}`).sort();
    if (userPairs.length !== expectedPairs.length) return false;
    return userPairs.every((pair, idx) => pair === expectedPairs[idx]);
  }

  if (item.type === 'ip-calc') {
    return userAnswer.trim().replace(/\s+/g, '') === item.correctAnswer.trim().replace(/\s+/g, '');
  }

  return cleanUser === cleanExpected;
}

export function formatExerciseAnswer(item: ExerciseItem, answer: string): string {
  if (!answer.trim()) return 'Aucune réponse';
  if (item.type === 'qcm-multi') {
    return answer
      .split(',')
      .map((v) => v.trim())
      .filter((v) => v !== '')
      .map((i) => item.options?.[Number(i)] ?? i)
      .join(', ');
  }
  if (item.type === 'matching' && item.matchingPairs) {
    const pairs = answer
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.includes(':'));
    if (pairs.length === 0) return 'Aucune association';
    return pairs
      .map((p) => {
        const [lStr, rStr] = p.split(':');
        const l = Number(lStr);
        const r = Number(rStr);
        const leftLabel = item.matchingPairs?.[l]?.left ?? lStr;
        const rightLabel = item.matchingPairs?.[r]?.right ?? rStr;
        return `${leftLabel} -> ${rightLabel}`;
      })
      .join(' · ');
  }
  return answer;
}

export function evaluateExam(
  questions: ExerciseItem[],
  answers: Record<string, string>,
  flaggedIds: string[],
  passThreshold: number
): ExamEvaluationSummary {
  let score = 0;
  let maxScore = 0;
  let correctCount = 0;
  const flaggedSet = new Set(flaggedIds);

  const details: EvaluatedQuestion[] = questions.map((item) => {
    const userAnswer = answers[item.id] ?? '';
    const isCorrect = userAnswer.length > 0 && checkExerciseAnswer(item, userAnswer);
    const earnedPoints = isCorrect ? item.points : 0;
    score += earnedPoints;
    maxScore += item.points;
    if (isCorrect) correctCount += 1;

    return {
      item,
      userAnswer,
      isCorrect,
      earnedPoints,
      maxPoints: item.points,
      wasFlagged: flaggedSet.has(item.id),
    };
  });

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return {
    score,
    maxScore,
    percentage,
    passed: percentage >= passThreshold,
    correctCount,
    totalQuestions: questions.length,
    flaggedCount: flaggedIds.length,
    details,
  };
}

export function formatSecondsMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
