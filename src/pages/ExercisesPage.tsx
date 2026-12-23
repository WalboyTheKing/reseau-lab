import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, RotateCcw, Shuffle, Sparkles, XCircle } from 'lucide-react';
import { MatchingExerciseInput } from '../components/MatchingExerciseInput.tsx';
import { useLMS } from '../context/LMSContext.tsx';
import { LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import { AIContextPayload, AIMode, AppPage, ExerciseItem, ExerciseType, LevelId, SpecialtyId } from '../types/lms.ts';
import { checkExerciseAnswer, formatExerciseAnswer, formatSecondsMMSS } from '../utils/examEngine.ts';
import { generateIpIpv6Series } from '../utils/exerciseGenerator.ts';

interface ExercisesPageProps {
  initialSpecialty?: SpecialtyId | 'all';
  onNavigate?: (page: AppPage) => void;
  onOpenAI?: (mode: AIMode, context: AIContextPayload) => void;
}

const TYPE_LABELS: Record<ExerciseType, string> = {
  'qcm-single': 'QCM · Choix unique',
  'qcm-multi': 'QCM · Choix multiples',
  'true-false': 'Vrai / Faux',
  'fill-blank': 'Question à trous',
  matching: 'Association',
  'ip-calc': 'Calcul IP',
  'config-debug': 'Débogage config',
  code: 'Code & Sécurité',
  'case-study': 'Étude de cas',
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ExercisesPage({ initialSpecialty = 'all', onNavigate, onOpenAI }: ExercisesPageProps) {
  const { exercises, attempts, recordExerciseAttempt } = useLMS();
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>(initialSpecialty);
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [immediateMode, setImmediateMode] = useState(true);
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [revealedAll, setRevealedAll] = useState(false);
  const [questionStart, setQuestionStart] = useState<number>(() => Date.now());
  const [generatedSeries, setGeneratedSeries] = useState<ExerciseItem[] | null>(null);
  const [genCounter, setGenCounter] = useState(0);

  useEffect(() => {
    setSpecialtyFilter(initialSpecialty);
  }, [initialSpecialty]);

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerActive]);

  const errorExerciseIds = useMemo(() => {
    const latest = new Map<string, boolean>();
    for (const a of attempts) {
      if (!latest.has(a.exerciseId)) {
        latest.set(a.exerciseId, a.isCorrect);
      }
    }
    const set = new Set<string>();
    latest.forEach((ok, id) => {
      if (!ok) set.add(id);
    });
    return set;
  }, [attempts]);

  const list = useMemo(() => {
    if (generatedSeries) return generatedSeries;
    const filtered = exercises.filter(
      (ex) =>
        (specialtyFilter === 'all' || ex.specialtyId === specialtyFilter) &&
        (levelFilter === 'all' || ex.levelId === levelFilter) &&
        (!onlyErrors || errorExerciseIds.has(ex.id))
    );
    if (!shuffleOrder) return filtered;
    const indexMap = new Map(shuffleOrder.map((id, idx) => [id, idx]));
    return [...filtered].sort((a, b) => (indexMap.get(a.id) ?? 999) - (indexMap.get(b.id) ?? 999));
  }, [generatedSeries, exercises, specialtyFilter, levelFilter, onlyErrors, errorExerciseIds, shuffleOrder]);

  const handleGenerateSeries = () => {
    const nextCount = genCounter + 1;
    setGenCounter(nextCount);
    const fresh = generateIpIpv6Series(`${Date.now()}-${nextCount}`);
    setGeneratedSeries(fresh);
    setAnswers({});
    setChecked({});
    setRevealedAll(false);
    setElapsed(0);
    setQuestionStart(Date.now());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitGeneratedSeries = () => {
    setGeneratedSeries(null);
    setAnswers({});
    setChecked({});
    setRevealedAll(false);
    setElapsed(0);
    setQuestionStart(Date.now());
  };

  const handleToggleShuffle = () => {
    if (shuffleOrder) {
      setShuffleOrder(null);
    } else {
      setShuffleOrder(shuffleArray(list).map((e) => e.id));
    }
  };

  const handleAnswerChange = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleMultiToggle = (ex: ExerciseItem, idx: number) => {
    const curr = (answers[ex.id] ?? '')
      .split(',')
      .filter((v) => v !== '')
      .map(Number);
    const next = curr.includes(idx) ? curr.filter((x) => x !== idx) : [...curr, idx].sort((a, b) => a - b);
    handleAnswerChange(ex.id, next.join(','));
  };

  const isAnswerComplete = (ex: ExerciseItem, userAnswer: string): boolean => {
    if (!userAnswer.trim()) return false;
    if (ex.type === 'matching' && ex.matchingPairs) {
      const count = userAnswer
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.includes(':')).length;
      return count === ex.matchingPairs.length;
    }
    return true;
  };

  const handleCheck = async (ex: ExerciseItem) => {
    const userAnswer = answers[ex.id] ?? '';
    if (!isAnswerComplete(ex, userAnswer)) return;
    const isCorrect = checkExerciseAnswer(ex, userAnswer);
    setChecked((prev) => ({ ...prev, [ex.id]: true }));
    const duration = Math.max(1, Math.round((Date.now() - questionStart) / 1000));
    setQuestionStart(Date.now());
    await recordExerciseAttempt({
      exerciseId: ex.id,
      specialtyId: ex.specialtyId,
      levelId: ex.levelId,
      chapterId: ex.chapterId,
      isCorrect,
      score: isCorrect ? ex.points : 0,
      maxScore: ex.points,
      userAnswer,
      durationSeconds: duration,
    });
  };

  const handleCheckAll = async () => {
    setRevealedAll(true);
    setTimerActive(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    for (const ex of list) {
      if (answers[ex.id] && !checked[ex.id]) {
        await handleCheck(ex);
      }
    }
  };

  const handleReset = () => {
    setAnswers({});
    setChecked({});
    setRevealedAll(false);
    setElapsed(0);
    setQuestionStart(Date.now());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetrySessionErrors = () => {
    setGeneratedSeries(null);
    setOnlyErrors(true);
    setAnswers({});
    setChecked({});
    setRevealedAll(false);
    setElapsed(0);
    setQuestionStart(Date.now());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scoreSummary = useMemo(() => {
    let earned = 0;
    let total = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let checkedCount = 0;
    for (const ex of list) {
      const isDone = Boolean(checked[ex.id] || revealedAll);
      if (isDone) {
        checkedCount += 1;
        total += ex.points;
        const ans = answers[ex.id] ?? '';
        if (ans.trim() && checkExerciseAnswer(ex, ans)) {
          earned += ex.points;
          correctCount += 1;
        } else {
          wrongCount += 1;
        }
      }
    }
    const percentage = total > 0 ? Math.round((earned / total) * 100) : 0;
    const allComplete = list.length > 0 && checkedCount === list.length;
    return { earned, total, correctCount, wrongCount, checkedCount, percentage, allComplete };
  }, [list, checked, revealedAll, answers]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Exercices et entraînement
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            QCM, vrai/faux, questions à trous, calculs IP, débogage Cisco IOS et études de cas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateSeries}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generatedSeries ? 'Nouvelle série IP / IPv6 / VLSM' : 'Générer série IP / IPv6 / VLSM'}
          </button>
          <button
            type="button"
            onClick={() => setTimerActive((v) => !v)}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer tabular-nums ${
              timerActive
                ? 'border-cyan-500 text-cyan-700 dark:text-cyan-300 bg-cyan-500/10'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {timerActive ? formatSecondsMMSS(elapsed) : 'Chronomètre'}
          </button>
          {!generatedSeries && (
            <button
              type="button"
              onClick={handleToggleShuffle}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                shuffleOrder
                  ? 'border-blue-500 text-blue-700 dark:text-cyan-300 bg-blue-500/10'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              {shuffleOrder ? 'Ordre mélangé' : 'Mélanger'}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Recommencer
          </button>
        </div>
      </div>

      {generatedSeries && (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-cyan-900 dark:text-cyan-200">
            <strong>Série générée active (6 questions)</strong> · IPv4, broadcast, wildcard Cisco, hôtes utilisables, VLSM et compression IPv6 RFC 5952.
          </div>
          <button
            type="button"
            onClick={handleExitGeneratedSeries}
            className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-white dark:bg-[#0F172A] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Revenir à la banque complète
          </button>
        </div>
      )}

      {/* Filters */}
      {!generatedSeries && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={specialtyFilter}
              onChange={(e) => { setSpecialtyFilter(e.target.value as SpecialtyId | 'all'); setRevealedAll(false); }}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-medium"
              aria-label="Filtrer par spécialité"
            >
              <option value="all">Toutes les spécialités</option>
              {SPECIALTIES.map((s) => (
                <option key={s.id} value={s.id}>{s.shortTitle}</option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => { setLevelFilter(e.target.value as LevelId | 'all'); setRevealedAll(false); }}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-medium"
              aria-label="Filtrer par niveau"
            >
              <option value="all">Tous les niveaux</option>
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.difficulty}</option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyErrors}
                onChange={(e) => { setOnlyErrors(e.target.checked); setRevealedAll(false); }}
                className="rounded"
              />
              Refaire uniquement les erreurs ({errorExerciseIds.size})
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={immediateMode}
              onChange={(e) => setImmediateMode(e.target.checked)}
              className="rounded"
            />
            Correction immédiate
          </label>
        </div>
      )}

      {/* Prominent End-of-Series / Live Result Banner at the TOP */}
      {scoreSummary.checkedCount > 0 && (
        <section
          className={`rounded-xl border p-6 space-y-4 ${
            scoreSummary.allComplete
              ? scoreSummary.percentage >= 70
                ? 'border-emerald-500/40 bg-emerald-500/5 dark:bg-[#0C1F1C]'
                : 'border-amber-500/40 bg-amber-500/5 dark:bg-[#231B0E]'
              : 'border-blue-500/30 bg-blue-600/5 dark:bg-[#0D1A33]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-cyan-400">
                <Award className="w-4 h-4" />
                {scoreSummary.allComplete ? 'Bilan final de la série' : 'Progression en cours sur la série'}
              </div>
              <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {scoreSummary.percentage} %{' '}
                <span className="text-lg font-medium text-slate-500 dark:text-slate-400">
                  ({scoreSummary.earned}/{scoreSummary.total} pts)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {scoreSummary.correctCount} réussie(s) · {scoreSummary.wrongCount} erreur(s) · {scoreSummary.checkedCount}/{list.length} corrigée(s)
                {elapsed > 0 ? ` · Temps : ${formatSecondsMMSS(elapsed)}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {errorExerciseIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleRetrySessionErrors}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Revoir mes erreurs ({errorExerciseIds.size})
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
              >
                Recommencer
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('results')}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Historique complet
                </button>
              )}
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                scoreSummary.percentage >= 70 ? 'bg-emerald-500' : scoreSummary.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${scoreSummary.percentage}%` }}
            />
          </div>
        </section>
      )}

      {/* Exercise Cards */}
      {list.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Aucun exercice ne correspond aux filtres sélectionnés.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Modifiez la spécialité, le niveau ou désactivez « Refaire uniquement les erreurs ».
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {list.map((ex, idx) => {
            const isChecked = Boolean(checked[ex.id] || revealedAll);
            const userAnswer = answers[ex.id] ?? '';
            const isCorrect = isChecked && userAnswer.length > 0 && checkExerciseAnswer(ex, userAnswer);
            const selectedMulti = userAnswer ? userAnswer.split(',').map(Number) : [];

            return (
              <article
                key={ex.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {idx + 1}. {ex.title} · {ex.difficulty} · {ex.points} pts
                  </span>
                  <span>{TYPE_LABELS[ex.type] ?? ex.type}</span>
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-white">
                  {ex.prompt}
                </p>

                {ex.codeSnippet && (
                  <pre className="p-4 rounded-lg bg-[#080E1A] text-cyan-100 font-mono text-xs overflow-x-auto border border-slate-800">
                    <code>{ex.codeSnippet}</code>
                  </pre>
                )}

                {ex.hint && !isChecked && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">Indice : {ex.hint}</p>
                )}

                {(ex.type === 'qcm-single' || ex.type === 'true-false' || ex.type === 'config-debug' || ex.type === 'code' || ex.type === 'case-study') && ex.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ex.options.map((opt) => {
                      const active = userAnswer === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isChecked}
                          onClick={() => handleAnswerChange(ex.id, opt)}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                            isChecked && opt === ex.correctAnswer
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : isChecked && active && !isCorrect
                              ? 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300'
                              : active
                              ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300'
                              : 'border-slate-200 dark:border-slate-700 hover:border-blue-500'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {ex.type === 'qcm-multi' && ex.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ex.options.map((opt, optIdx) => {
                      const active = selectedMulti.includes(optIdx);
                      const isExpected = ex.correctMulti?.includes(optIdx);
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isChecked}
                          onClick={() => handleMultiToggle(ex, optIdx)}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer flex items-center gap-2.5 ${
                            isChecked && isExpected
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : isChecked && active && !isExpected
                              ? 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300'
                              : active
                              ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300'
                              : 'border-slate-200 dark:border-slate-700 hover:border-blue-500'
                          }`}
                        >
                          <span className="font-mono text-xs">{active ? '[x]' : '[ ]'}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {ex.type === 'matching' && ex.matchingPairs && (
                  <MatchingExerciseInput
                    item={ex}
                    value={userAnswer}
                    disabled={isChecked}
                    showCorrection={isChecked}
                    onChange={(nextVal) => handleAnswerChange(ex.id, nextVal)}
                  />
                )}

                {(ex.type === 'ip-calc' || ex.type === 'fill-blank') && (
                  <input
                    type="text"
                    disabled={isChecked}
                    value={userAnswer}
                    onChange={(e) => handleAnswerChange(ex.id, e.target.value)}
                    placeholder={ex.type === 'ip-calc' ? 'Ex. 192.168.10.128' : 'Saisissez votre réponse'}
                    className="w-full max-w-md px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}

                {immediateMode && !isChecked && (
                  <button
                    type="button"
                    disabled={!isAnswerComplete(ex, userAnswer)}
                    onClick={() => void handleCheck(ex)}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Valider la réponse
                  </button>
                )}

                {isChecked && (
                  <div
                    className={`p-4 rounded-lg border text-sm space-y-1 ${
                      isCorrect
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                        : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
                    }`}
                  >
                    <div className="font-semibold flex items-start gap-2">
                      {isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                      <span>
                        {isCorrect
                          ? 'Réponse exacte'
                          : `Réponse attendue : ${formatExerciseAnswer(
                              ex,
                              ex.type === 'qcm-multi' && ex.correctMulti
                                ? ex.correctMulti.join(',')
                                : ex.correctAnswer
                            )}`}
                      </span>
                    </div>
                    <p className="text-xs opacity-90">{ex.explanation}</p>
                    {!isCorrect && onOpenAI && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAI('erreur', {
                            specialtyTitle: SPECIALTIES.find((s) => s.id === ex.specialtyId)?.title,
                            exercisePrompt: ex.prompt,
                            userAttempt: userAnswer,
                          })
                        }
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Comprendre mon erreur avec RéseauLab AI
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {!immediateMode && !revealedAll && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleCheckAll()}
                className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Corriger toute la série et afficher le bilan
              </button>
            </div>
          )}

          {/* Mirror quick action at bottom after finishing in immediate mode */}
          {scoreSummary.allComplete && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                Série terminée : {scoreSummary.percentage} % ({scoreSummary.earned}/{scoreSummary.total} pts)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  Remonter au bilan complet
                </button>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('results')}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Voir l’historique
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
