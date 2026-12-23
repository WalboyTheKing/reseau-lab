import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, TrendingUp, XCircle } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import { checkExerciseAnswer, formatExerciseAnswer } from '../utils/examEngine.ts';
import { AppPage, ExerciseItem, LevelId, SpecialtyId } from '../types/lms.ts';
import { MatchingExerciseInput } from '../components/MatchingExerciseInput.tsx';

interface RevisionsPageProps {
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string }) => void;
}

export function RevisionsPage({ onNavigate }: RevisionsPageProps) {
  const { attempts, exercises, chapters, recordExerciseAttempt } = useLMS();
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [retryId, setRetryId] = useState<string | null>(null);
  const [retryAnswer, setRetryAnswer] = useState('');
  const [retryResult, setRetryResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Build unique exercise revision queue from real attempts
  const revisionItems = useMemo(() => {
    const byExercise = new Map<
      string,
      {
        latestAttempt: (typeof attempts)[number];
        firstCorrect: boolean | null;
        totalTries: number;
        failedTries: number;
        exercise?: ExerciseItem;
      }
    >();

    // attempts are sorted newest first
    const chrono = [...attempts].reverse();
    for (const a of chrono) {
      const existing = byExercise.get(a.exerciseId);
      if (!existing) {
        byExercise.set(a.exerciseId, {
          latestAttempt: a,
          firstCorrect: a.isCorrect,
          totalTries: 1,
          failedTries: a.isCorrect ? 0 : 1,
          exercise: exercises.find((e) => e.id === a.exerciseId),
        });
      } else {
        existing.latestAttempt = a;
        existing.totalTries += 1;
        if (!a.isCorrect) existing.failedTries += 1;
      }
    }

    return Array.from(byExercise.values())
      .filter((item) => item.failedTries > 0)
      .filter((item) => {
        if (specialtyFilter !== 'all' && item.latestAttempt.specialtyId !== specialtyFilter) return false;
        if (levelFilter !== 'all' && item.latestAttempt.levelId !== levelFilter) return false;
        if (chapterFilter !== 'all' && item.latestAttempt.chapterId !== chapterFilter) return false;
        return true;
      })
      .sort((a, b) => Number(a.latestAttempt.isCorrect) - Number(b.latestAttempt.isCorrect));
  }, [attempts, exercises, specialtyFilter, levelFilter, chapterFilter]);

  const stillToFix = revisionItems.filter((i) => !i.latestAttempt.isCorrect).length;
  const recovered = revisionItems.filter((i) => i.latestAttempt.isCorrect && i.firstCorrect === false).length;

  // Recommendations strictly computed from failed specialties
  const recommendations = useMemo(() => {
    const failCount = new Map<SpecialtyId, number>();
    revisionItems
      .filter((i) => !i.latestAttempt.isCorrect)
      .forEach((i) => {
        failCount.set(i.latestAttempt.specialtyId, (failCount.get(i.latestAttempt.specialtyId) ?? 0) + 1);
      });
    return Array.from(failCount.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([spId, count]) => {
        const sp = SPECIALTIES.find((s) => s.id === spId);
        const firstCh = chapters.find((c) => c.specialtyId === spId);
        return { spId, title: sp?.title ?? spId, count, chapterId: firstCh?.id };
      });
  }, [revisionItems, chapters]);

  const handleValidateRetry = async (item: ExerciseItem) => {
    if (!retryAnswer.trim()) return;
    const isCorrect = checkExerciseAnswer(item, retryAnswer);
    await recordExerciseAttempt({
      exerciseId: item.id,
      specialtyId: item.specialtyId,
      levelId: item.levelId,
      chapterId: item.chapterId,
      isCorrect,
      score: isCorrect ? item.points : 0,
      maxScore: item.points,
      userAnswer: retryAnswer,
      durationSeconds: 15,
    });
    setRetryResult({
      ok: isCorrect,
      msg: isCorrect
        ? 'Notion validée ! Cette erreur passe en statut « Corrigée ».'
        : `Encore incorrect. ${item.explanation}`,
    });
  };

  const chapterOptions = useMemo(() => {
    const ids = new Set<string>();
    attempts.forEach((a) => {
      if (a.chapterId) ids.add(a.chapterId);
    });
    return chapters.filter((c) => ids.has(c.id));
  }, [attempts, chapters]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Mes révisions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Retrouvez automatiquement vos questions échouées, comparez vos corrections et mesurez vos progrès réels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value as SpecialtyId | 'all')}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium"
          >
            <option value="all">Toutes spécialités</option>
            {SPECIALTIES.map((s) => (
              <option key={s.id} value={s.id}>{s.shortTitle}</option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LevelId | 'all')}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium"
          >
            <option value="all">Tous niveaux</option>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>{l.difficulty}</option>
            ))}
          </select>

          {chapterOptions.length > 0 && (
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium"
            >
              <option value="all">Tous chapitres</option>
              {chapterOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">Notions à corriger</div>
          <div className="font-mono text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums mt-1">
            {stillToFix}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">Erreurs maîtrisées depuis</div>
          <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {recovered}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">Tentatives analysées</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {attempts.length}
          </div>
        </div>
      </div>

      {/* Recommendations derived strictly from real failures */}
      {recommendations.length > 0 && (
        <section className="rounded-xl border border-blue-500/30 bg-blue-600/5 dark:bg-[#0D1A33] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-cyan-300">
            <TrendingUp className="w-4 h-4" />
            Priorités recommandées d’après vos résultats
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recommendations.slice(0, 4).map((rec) => (
              <div
                key={rec.spId}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{rec.title}</div>
                  <div className="text-xs text-slate-500">{rec.count} question(s) encore à consolider</div>
                </div>
                <div className="flex gap-2">
                  {rec.chapterId && (
                    <button
                      type="button"
                      onClick={() => onNavigate('course', { chapterId: rec.chapterId })}
                      className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Revoir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('exercises', { specialtyId: rec.spId })}
                    className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Exercer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Revision Queue */}
      {revisionItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-10 text-center space-y-3">
          <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Aucune erreur à réviser pour ce filtre.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Faites une série d’exercices ou un examen blanc pour alimenter automatiquement votre carnet de révisions.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('exercises')}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            Ouvrir les exercices
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {revisionItems.map((entry) => {
            const ex = entry.exercise;
            const isRetrying = retryId === entry.latestAttempt.exerciseId;
            return (
              <div
                key={entry.latestAttempt.exerciseId}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {entry.latestAttempt.specialtyId} · {entry.latestAttempt.levelId} · {entry.totalTries} tentative(s) ({entry.failedTries} échec(s))
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      entry.latestAttempt.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {entry.latestAttempt.isCorrect ? (
                      <><CheckCircle2 className="w-3.5 h-3.5" /> Corrigée</>
                    ) : (
                      <><XCircle className="w-3.5 h-3.5" /> À revoir</>
                    )}
                  </span>
                </div>

                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {ex?.prompt ?? entry.latestAttempt.exerciseId}
                </h2>

                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div>
                    Dernière réponse :{' '}
                    <span className="font-mono">
                      {ex ? formatExerciseAnswer(ex, entry.latestAttempt.userAnswer) : entry.latestAttempt.userAnswer}
                    </span>
                  </div>
                  {ex && (
                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                      <strong>Explication :</strong> {ex.explanation}
                    </div>
                  )}
                </div>

                {ex && !isRetrying && (
                  <button
                    type="button"
                    onClick={() => {
                      setRetryId(ex.id);
                      setRetryAnswer('');
                      setRetryResult(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Recommencer cette question
                  </button>
                )}

                {ex && isRetrying && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    {ex.options && ex.type !== 'qcm-multi' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ex.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setRetryAnswer(opt)}
                            className={`text-left px-3.5 py-2 rounded-lg border text-xs cursor-pointer ${
                              retryAnswer === opt
                                ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                    {ex.type === 'matching' && ex.matchingPairs && (
                      <MatchingExerciseInput
                        item={ex}
                        value={retryAnswer}
                        onChange={setRetryAnswer}
                      />
                    )}
                    {(ex.type === 'ip-calc' || ex.type === 'fill-blank') && (
                      <input
                        type="text"
                        value={retryAnswer}
                        onChange={(e) => setRetryAnswer(e.target.value)}
                        placeholder="Votre nouvelle réponse"
                        className="w-full max-w-md px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-xs"
                      />
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleValidateRetry(ex)}
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Valider la reprise
                      </button>
                      <button
                        type="button"
                        onClick={() => setRetryId(null)}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Fermer
                      </button>
                    </div>

                    {retryResult && (
                      <div
                        className={`p-3 rounded-lg text-xs ${
                          retryResult.ok
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/10 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {retryResult.msg}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
