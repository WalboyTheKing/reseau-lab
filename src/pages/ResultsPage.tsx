import { useMemo, useState } from 'react';
import { Award, RotateCcw } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { formatSecondsMMSS } from '../utils/examEngine.ts';
import { AppPage } from '../types/lms.ts';

interface ResultsPageProps {
  onNavigate?: (page: AppPage) => void;
}

export function ResultsPage({ onNavigate }: ResultsPageProps) {
  const { examResults, attempts, exercises } = useLMS();
  const [filter, setFilter] = useState<'all' | 'exams' | 'exercises'>('all');

  const stats = useMemo(() => {
    const avgExam =
      examResults.length > 0
        ? Math.round(examResults.reduce((s, r) => s + r.percentage, 0) / examResults.length)
        : null;
    const bestExam =
      examResults.length > 0 ? Math.max(...examResults.map((r) => r.percentage)) : null;
    const correctEx = attempts.filter((a) => a.isCorrect).length;
    const exRate = attempts.length > 0 ? Math.round((correctEx / attempts.length) * 100) : null;
    return { avgExam, bestExam, correctEx, exRate };
  }, [examResults, attempts]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Résultats et historique
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Retrouvez ici l’ensemble de vos évaluations passées après chaque examen ou série d’exercices.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
          {[
            { id: 'all', label: 'Tout' },
            { id: 'exams', label: `Examens (${examResults.length})` },
            { id: 'exercises', label: `Exercices (${attempts.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id as 'all' | 'exams' | 'exercises')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                filter === t.id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Moyenne examens</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {stats.avgExam !== null ? `${stats.avgExam} %` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Meilleur score</div>
          <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {stats.bestExam !== null ? `${stats.bestExam} %` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Réussite exercices</div>
          <div className="font-mono text-2xl font-bold text-blue-600 dark:text-cyan-400 tabular-nums mt-1">
            {stats.exRate !== null ? `${stats.exRate} %` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tentatives totales</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {attempts.length + examResults.length}
          </div>
        </div>
      </div>

      {(filter === 'all' || filter === 'exams') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Examens chronométrés ({examResults.length})
            </h2>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Lancer un examen
              </button>
            )}
          </div>
          {examResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-sm text-slate-500 dark:text-slate-400">
              Aucun examen enregistré pour le moment. Les résultats apparaîtront ici automatiquement après chaque épreuve.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Examen</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium text-right">Durée</th>
                    <th className="px-4 py-3 font-medium text-right">Score</th>
                    <th className="px-4 py-3 font-medium text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {examResults.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.title}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {new Date(r.createdAtIso).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-mono tabular-nums">
                        {formatSecondsMMSS(r.durationSeconds)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {r.score}/{r.maxScore} ({r.percentage}%)
                      </td>
                      <td className={`px-4 py-3 text-right text-xs font-semibold ${r.passed ? 'text-emerald-500' : 'text-red-500'}`}>
                        {r.passed ? 'Réussi' : 'À reprendre'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {(filter === 'all' || filter === 'exercises') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Tentatives d’exercices ({attempts.length})
            </h2>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('exercises')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                S’entraîner
              </button>
            )}
          </div>
          {attempts.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-sm text-slate-500 dark:text-slate-400">
              Aucune tentative d’exercice enregistrée pour le moment.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Exercice</th>
                    <th className="px-4 py-3 font-medium">Réponse soumise</th>
                    <th className="px-4 py-3 font-medium text-right">Points</th>
                    <th className="px-4 py-3 font-medium text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {attempts.slice(0, 40).map((a) => {
                    const ex = exercises.find((e) => e.id === a.exerciseId);
                    return (
                      <tr key={a.id}>
                        <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">
                          {ex?.title ?? a.exerciseId}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                          {a.userAnswer || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          {a.score}/{a.maxScore}
                        </td>
                        <td className={`px-4 py-3 text-right text-xs font-semibold ${a.isCorrect ? 'text-emerald-500' : 'text-red-500'}`}>
                          {a.isCorrect ? 'Exact' : 'Erreur'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
