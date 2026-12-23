import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, Flag, GraduationCap, Lock, RotateCcw, XCircle } from 'lucide-react';
import { MatchingExerciseInput } from '../components/MatchingExerciseInput.tsx';
import { useLMS } from '../context/LMSContext.tsx';
import { LABS_CATALOG, LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import { AppPage, ExamFormat, ExerciseItem, LevelId, SpecialtyId } from '../types/lms.ts';
import {
  ExamEvaluationSummary,
  evaluateExam,
  formatExerciseAnswer,
  formatSecondsMMSS,
} from '../utils/examEngine.ts';
import { evaluateTrackReadiness } from '../utils/schoolEngine.ts';

type ExamPhase = 'config' | 'active' | 'review';

interface ExamsPageProps {
  initialSpecialty?: SpecialtyId | 'all';
  onNavigate?: (page: AppPage, opts?: { specialtyId?: SpecialtyId }) => void;
  onExamActiveChange?: (active: boolean) => void;
}

function shuffleFisherYates<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ExamsPage({ initialSpecialty = 'all', onNavigate, onExamActiveChange }: ExamsPageProps) {
  const {
    chapters,
    exercises,
    progressMap,
    attempts,
    labSubmissions,
    examResults,
    certificates,
    enrollments,
    enrollInSpecialty,
    recordExamResult,
  } = useLMS();
  const [phase, setPhase] = useState<ExamPhase>('config');
  const [enrollBusy, setEnrollBusy] = useState(false);

  useEffect(() => {
    onExamActiveChange?.(phase === 'active');
    return () => {
      onExamActiveChange?.(false);
    };
  }, [phase, onExamActiveChange]);

  const [specialtyId, setSpecialtyId] = useState<SpecialtyId | 'all'>(initialSpecialty);
  const [levelId, setLevelId] = useState<LevelId | 'all'>('all');
  const [format, setFormat] = useState<ExamFormat>(initialSpecialty !== 'all' ? 'final' : 'examen-blanc');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questionCount, setQuestionCount] = useState(8);
  const [passThreshold, setPassThreshold] = useState(70);

  useEffect(() => {
    if (initialSpecialty !== 'all') {
      setSpecialtyId(initialSpecialty);
      setFormat('final');
    }
  }, [initialSpecialty]);

  const trackReadiness = useMemo(() => {
    if (specialtyId === 'all') return null;
    return evaluateTrackReadiness({
      specialtyId,
      enrollments,
      chapters,
      exercises,
      labs: LABS_CATALOG,
      progressMap,
      attempts,
      labSubmissions,
      examResults,
      certificates,
    });
  }, [specialtyId, enrollments, chapters, exercises, progressMap, attempts, labSubmissions, examResults, certificates]);

  const isFinalBlocked =
    format === 'final' && (specialtyId === 'all' || (trackReadiness !== null && !trackReadiness.finalExamUnlocked));

  const [activeQuestions, setActiveQuestions] = useState<ExerciseItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState(900);
  const [usedSeconds, setUsedSeconds] = useState(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [evaluation, setEvaluation] = useState<ExamEvaluationSummary | null>(null);
  const [isRetryErrors, setIsRetryErrors] = useState(false);

  const candidatePool = useMemo(
    () =>
      exercises.filter(
        (e) => (specialtyId === 'all' || e.specialtyId === specialtyId) && (levelId === 'all' || e.levelId === levelId)
      ),
    [exercises, specialtyId, levelId]
  );

  const launchQuestions = useCallback((pool: ExerciseItem[], minutes: number, retryMode = false) => {
    if (pool.length === 0) return;
    setActiveQuestions(shuffleFisherYates(pool));
    setCurrentIdx(0);
    setAnswers({});
    setFlagged([]);
    setEvaluation(null);
    setIsRetryErrors(retryMode);
    setRemainingSeconds(minutes * 60);
    setUsedSeconds(0);
    setConfirmSubmitOpen(false);
    setPhase('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const startExam = () => {
    const count = Math.max(1, Math.min(questionCount, candidatePool.length));
    const chosen = shuffleFisherYates(candidatePool).slice(0, count);
    launchQuestions(chosen, durationMinutes, false);
  };

  const finishExam = useCallback(async () => {
    const elapsed = Math.max(1, durationMinutes * 60 - remainingSeconds);
    const summary = evaluateExam(activeQuestions, answers, flagged, passThreshold);
    setUsedSeconds(elapsed);
    setEvaluation(summary);
    setConfirmSubmitOpen(false);
    setPhase('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const titleMap: Record<ExamFormat, string> = {
      'examen-blanc': 'Examen blanc',
      chapitre: 'Évaluation de chapitre',
      niveau: 'Examen de niveau',
      final: 'Examen final',
      pratique: 'Évaluation pratique',
    };
    const spLabel =
      specialtyId === 'all'
        ? 'Multi-spécialités'
        : SPECIALTIES.find((s) => s.id === specialtyId)?.shortTitle ?? specialtyId;

    await recordExamResult({
      specialtyId,
      levelId,
      format,
      title: isRetryErrors ? `Reprise des erreurs · ${spLabel}` : `${titleMap[format]} · ${spLabel}`,
      score: summary.score,
      maxScore: summary.maxScore,
      percentage: summary.percentage,
      passed: summary.passed,
      passThreshold,
      durationSeconds: elapsed,
      timeLimitSeconds: durationMinutes * 60,
      totalQuestions: summary.totalQuestions,
      correctCount: summary.correctCount,
      flaggedCount: summary.flaggedCount,
    });
  }, [activeQuestions, answers, durationMinutes, flagged, format, isRetryErrors, levelId, passThreshold, recordExamResult, remainingSeconds, specialtyId]);

  const finishExamRef = useRef(finishExam);
  finishExamRef.current = finishExam;

  // Stable 1-second timer without resetting on every answer click
  useEffect(() => {
    if (phase !== 'active') return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void finishExamRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const toggleFlag = (id: string) => {
    setFlagged((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (phase === 'active') {
    const q = activeQuestions[currentIdx];
    const userAnswer = answers[q.id] ?? '';
    const isFlagged = flagged.includes(q.id);
    const answeredCount = activeQuestions.filter((item) => (answers[item.id] ?? '').trim().length > 0).length;

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Mode examen actif · Les résultats et corrections s’afficheront immédiatement en haut dès la soumission
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
              Question {currentIdx + 1} sur {activeQuestions.length} · {answeredCount} répondue(s)
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className={`inline-flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums ${
                remainingSeconds < 120 ? 'text-red-500' : 'text-blue-600 dark:text-cyan-400'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatSecondsMMSS(remainingSeconds)}
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Terminer et voir le résultat
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 dark:bg-cyan-500 transition-all duration-200"
            style={{ width: `${Math.round((answeredCount / Math.max(1, activeQuestions.length)) * 100)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {q.title} · {q.difficulty} · {q.points} pts
              </div>
              <button
                type="button"
                onClick={() => toggleFlag(q.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer border whitespace-nowrap ${
                  isFlagged
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {isFlagged ? 'Marquée à revoir' : 'Marquer'}
              </button>
            </div>

            <h2 className="text-lg font-medium text-slate-900 dark:text-white leading-snug">
              {q.prompt}
            </h2>

            {q.codeSnippet && (
              <pre className="p-4 rounded-lg bg-[#080E1A] text-cyan-100 font-mono text-xs overflow-x-auto">
                <code>{q.codeSnippet}</code>
              </pre>
            )}

            {q.options && q.type !== 'qcm-multi' && (
              <div className="space-y-2.5">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                      userAnswer === opt
                        ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300 font-medium'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-500'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {q.options && q.type === 'qcm-multi' && (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Plusieurs réponses attendues.</p>
                {q.options.map((opt, idx) => {
                  const selected = userAnswer ? userAnswer.split(',').map(Number) : [];
                  const active = selected.includes(idx);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const next = active ? selected.filter((x) => x !== idx) : [...selected, idx].sort((a, b) => a - b);
                        setAnswers((prev) => ({ ...prev, [q.id]: next.join(',') }));
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer flex items-center gap-3 ${
                        active ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300' : 'border-slate-200 dark:border-slate-700 hover:border-blue-500'
                      }`}
                    >
                      <span className="font-mono text-xs">{active ? '[x]' : '[ ]'}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {q.type === 'matching' && q.matchingPairs && (
              <MatchingExerciseInput
                item={q}
                value={userAnswer}
                onChange={(nextVal) => setAnswers((prev) => ({ ...prev, [q.id]: nextVal }))}
              />
            )}

            {(q.type === 'ip-calc' || q.type === 'fill-blank') && (
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder={q.type === 'ip-calc' ? 'Ex. 192.168.10.128' : 'Votre réponse'}
                className="w-full max-w-md px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm"
              />
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Précédente
              </button>

              {currentIdx < activeQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                >
                  Suivante
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Soumettre et afficher mon score
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 space-y-3 h-fit">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Navigation rapide</h3>
            <div className="grid grid-cols-5 gap-2">
              {activeQuestions.map((item, idx) => {
                const answered = (answers[item.id] ?? '').trim().length > 0;
                const isFl = flagged.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-md font-mono text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                      idx === currentIdx
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : isFl
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : answered
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>Vert : répondue · Ambre : à revoir</div>
              <div>Gris : sans réponse</div>
            </div>
          </div>
        </div>

        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Confirmer la soumission
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Vous avez répondu à <strong className="font-mono tabular-nums">{answeredCount}/{activeQuestions.length}</strong> questions ({flagged.length} marquée(s) à revoir). Votre bilan complet s’affichera immédiatement.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Continuer
                </button>
                <button
                  type="button"
                  onClick={() => void finishExam()}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Valider et voir le résultat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'review' && evaluation) {
    const missedItems = evaluation.details.filter((d) => !d.isCorrect).map((d) => d.item);
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Prominent Top Result Summary */}
        <section
          className={`rounded-xl border p-6 sm:p-8 space-y-6 ${
            evaluation.passed
              ? 'border-emerald-500/40 bg-emerald-500/5 dark:bg-[#0C1F1C]'
              : 'border-red-500/40 bg-red-500/5 dark:bg-[#231218]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div
                className={`text-sm font-semibold inline-flex items-center gap-2 ${
                  evaluation.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                }`}
              >
                {evaluation.passed ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                {evaluation.passed ? 'Examen réussi' : 'Seuil non atteint — notions à retravailler'}
              </div>
              <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                {evaluation.percentage} % <span className="text-xl font-medium text-slate-500 dark:text-slate-400">({evaluation.score}/{evaluation.maxScore} pts)</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {missedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => launchQuestions(missedItems, Math.max(5, missedItems.length * 2), true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Refaire mes {missedItems.length} erreur(s)
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase('config')}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
              >
                Nouvel examen
              </button>
              {onNavigate && evaluation.passed && format === 'final' && (
                <button
                  type="button"
                  onClick={() => onNavigate('certificates')}
                  className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Obtenir mon attestation PDF
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('results')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
                >
                  Historique complet
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200/70 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Bonnes réponses</div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {evaluation.correctCount}/{evaluation.totalQuestions}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Erreurs / oublis</div>
              <div className="font-mono text-lg font-bold text-red-600 dark:text-red-400 tabular-nums">
                {missedItems.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Temps utilisé</div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {formatSecondsMMSS(usedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Seuil requis</div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {passThreshold} %
              </div>
            </div>
          </div>

          {/* Visual question-by-question result strip */}
          <div className="space-y-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">Synthèse par question</div>
            <div className="flex flex-wrap gap-2">
              {evaluation.details.map((d, idx) => (
                <a
                  key={d.item.id}
                  href={`#exam-corr-${idx}`}
                  className={`w-9 h-9 rounded-md font-mono text-xs font-semibold flex items-center justify-center border tabular-nums ${
                    d.isCorrect
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300'
                  }`}
                >
                  {idx + 1}
                </a>
              ))}
            </div>
          </div>
        </section>

        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Correction détaillée question par question
          </h2>
          {evaluation.details.map((d, idx) => (
            <div
              id={`exam-corr-${idx}`}
              key={d.item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Question {idx + 1} · {d.item.title} {d.wasFlagged ? '· Marquée' : ''}
                </span>
                <span className={`font-semibold font-mono tabular-nums ${d.isCorrect ? 'text-emerald-500' : 'text-red-500'}`}>
                  {d.earnedPoints}/{d.maxPoints} pts
                </span>
              </div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">{d.item.prompt}</p>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Votre réponse :{' '}
                <span className="font-mono">{formatExerciseAnswer(d.item, d.userAnswer)}</span>
              </div>
              {!d.isCorrect && (
                <div className="text-xs text-emerald-600 dark:text-emerald-400">
                  Réponse correcte :{' '}
                  <span className="font-mono">
                    {formatExerciseAnswer(
                      d.item,
                      d.item.type === 'qcm-multi' && d.item.correctMulti
                        ? d.item.correctMulti.join(',')
                        : d.item.correctAnswer
                    )}
                  </span>
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{d.item.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Moteur d’examens chronométrés
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configurez votre session : format, spécialité, niveau, durée et barème transparent. Le résultat complet s’affiche immédiatement en haut à la fin de l’épreuve.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Format d’évaluation
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ExamFormat)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white"
              >
                <option value="examen-blanc">Examen blanc</option>
                <option value="chapitre">Évaluation de chapitre</option>
                <option value="niveau">Examen de niveau</option>
                <option value="final">Examen final</option>
                <option value="pratique">Évaluation pratique</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Spécialité
              <select
                value={specialtyId}
                onChange={(e) => setSpecialtyId(e.target.value as SpecialtyId | 'all')}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white"
              >
                <option value="all">Toutes les spécialités</option>
                {SPECIALTIES.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Niveau ciblé
              <select
                value={levelId}
                onChange={(e) => setLevelId(e.target.value as LevelId | 'all')}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white"
              >
                <option value="all">Tous les niveaux</option>
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>{l.title}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Durée (minutes)
              <input
                type="number"
                min={5}
                max={120}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Math.max(5, Math.min(120, Number(e.target.value) || 15)))}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Nombre de questions (dispo : {candidatePool.length})
              <input
                type="number"
                min={1}
                max={Math.max(1, candidatePool.length)}
                value={Math.min(questionCount, Math.max(1, candidatePool.length))}
                onChange={(e) => setQuestionCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </label>

            <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              Seuil de réussite (%)
              <input
                type="number"
                min={50}
                max={95}
                value={passThreshold}
                onChange={(e) => setPassThreshold(Math.max(50, Math.min(95, Number(e.target.value) || 70)))}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </label>
          </div>

          {format === 'final' && (
            <div
              className={`rounded-lg border p-4 space-y-3 text-xs ${
                isFinalBlocked
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
              }`}
            >
              <div className="font-semibold flex items-center gap-2">
                {isFinalBlocked ? <Lock className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                {specialtyId === 'all'
                  ? 'Sélectionnez une filière précise (Réseaux, Cisco Packet Tracer, Web ou Mobile) pour passer un examen final certifiant.'
                  : isFinalBlocked
                  ? 'Examen final verrouillé — terminez les prérequis de la filière'
                  : 'Tous les prérequis sont validés — cet examen débloque votre certificat PDF !'}
              </div>

              {trackReadiness && isFinalBlocked && (
                <div className="space-y-2.5">
                  <ul className="list-disc pl-5 space-y-1">
                    {trackReadiness.missingRequirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {!trackReadiness.isEnrolled && specialtyId !== 'all' && (
                      <button
                        type="button"
                        disabled={enrollBusy}
                        onClick={async () => {
                          setEnrollBusy(true);
                          try {
                            await enrollInSpecialty(specialtyId);
                          } finally {
                            setEnrollBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        S’inscrire à cette filière
                      </button>
                    )}
                    {onNavigate && !trackReadiness.chaptersOk && specialtyId !== 'all' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('specialty', { specialtyId })}
                        className="px-3 py-1.5 rounded-md border border-current/30 font-medium cursor-pointer"
                      >
                        Continuer les cours
                      </button>
                    )}
                    {onNavigate && !trackReadiness.exercisesOk && specialtyId !== 'all' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('exercises', { specialtyId })}
                        className="px-3 py-1.5 rounded-md border border-current/30 font-medium cursor-pointer"
                      >
                        Faire les exercices
                      </button>
                    )}
                    {onNavigate && !trackReadiness.labsOk && specialtyId !== 'all' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('labs', { specialtyId })}
                        className="px-3 py-1.5 rounded-md border border-current/30 font-medium cursor-pointer"
                      >
                        Réaliser un TP
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Questions mélangées aléatoirement · Correction masquée durant l’épreuve.
            </span>
            <button
              type="button"
              disabled={candidatePool.length === 0 || isFinalBlocked}
              onClick={startExam}
              className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {format === 'final' ? 'Démarrer l’examen final' : 'Démarrer l’examen'}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4 h-fit">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Derniers examens
              </h2>
            </div>
            {onNavigate && examResults.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="text-xs text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                Tout voir
              </button>
            )}
          </div>
          {examResults.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aucun examen enregistré pour le moment. Lancez votre premier examen blanc ci-contre.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {examResults.slice(0, 6).map((res) => (
                <div key={res.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{res.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(res.createdAtIso).toLocaleDateString('fr-FR')} · {res.correctCount}/{res.totalQuestions}
                    </div>
                  </div>
                  <span className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${res.passed ? 'text-emerald-500' : 'text-red-500'}`}>
                    {res.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
