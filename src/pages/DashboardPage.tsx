import { useMemo } from 'react';
import { ArrowRight, Award, BookOpen, CheckCircle2, Clock, GraduationCap, Sparkles, Target } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLMS } from '../context/LMSContext.tsx';
import { LABS_CATALOG, SPECIALTIES } from '../data/curriculum.ts';
import { AIContextPayload, AIMode, AppPage, SpecialtyId } from '../types/lms.ts';
import { evaluateTrackReadiness } from '../utils/schoolEngine.ts';

interface DashboardPageProps {
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string; labId?: string }) => void;
  onOpenAI?: (mode: AIMode, context: AIContextPayload) => void;
}

export function DashboardPage({ onNavigate, onOpenAI }: DashboardPageProps) {
  const {
    user,
    profile,
    syncMode,
    chapters,
    exercises,
    progressMap,
    attempts,
    examResults,
    labSubmissions,
    enrollments,
    certificates,
  } = useLMS();

  const enrolledTracks = useMemo(
    () =>
      SPECIALTIES.filter((sp) => enrollments.some((e) => e.specialtyId === sp.id)).map((sp) => ({
        specialty: sp,
        readiness: evaluateTrackReadiness({
          specialtyId: sp.id,
          enrollments,
          chapters,
          exercises,
          labs: LABS_CATALOG,
          progressMap,
          attempts,
          labSubmissions,
          examResults,
          certificates,
        }),
      })),
    [enrollments, chapters, exercises, progressMap, attempts, labSubmissions, examResults, certificates]
  );

  const stats = useMemo(() => {
    const progressValues = Object.values(progressMap);
    const completedChapters = progressValues.filter((p) => p.status === 'completed').length;
    const startedChapters = progressValues.filter((p) => p.status === 'started').length;
    const overallPct = chapters.length > 0 ? Math.round((completedChapters / chapters.length) * 100) : 0;
    const totalMinutes = progressValues.reduce((sum, p) => sum + (p.timeSpentMinutes || 0), 0);

    const correctAttempts = attempts.filter((a) => a.isCorrect).length;
    const successRate = attempts.length > 0 ? Math.round((correctAttempts / attempts.length) * 100) : 0;

    const currentLevelLabel =
      completedChapters >= 12 ? 'Niveau 4 — Expert'
      : completedChapters >= 7 ? 'Niveau 3 — Avancé'
      : completedChapters >= 3 ? 'Niveau 2 — Intermédiaire'
      : 'Niveau 1 — Fondamentaux';

    const bySpecialty = SPECIALTIES.map((sp) => {
      const spCh = chapters.filter((c) => c.specialtyId === sp.id);
      const spDone = spCh.filter((c) => progressMap[c.id]?.status === 'completed').length;
      const pct = spCh.length > 0 ? Math.round((spDone / spCh.length) * 100) : 0;
      const spAttempts = attempts.filter((a) => a.specialtyId === sp.id);
      const spRate = spAttempts.length > 0 ? Math.round((spAttempts.filter((a) => a.isCorrect).length / spAttempts.length) * 100) : null;
      return {
        id: sp.id,
        name: sp.shortTitle,
        progression: pct,
        done: spDone,
        total: spCh.length,
        rate: spRate,
      };
    });

    const strengths = bySpecialty.filter((s) => (s.rate !== null && s.rate >= 70) || s.progression >= 50);
    const gaps = bySpecialty.filter((s) => (s.rate !== null && s.rate < 70) || s.progression < 50);

    const resumeChapter =
      chapters.find((c) => progressMap[c.id]?.status === 'started') ??
      chapters.find((c) => !progressMap[c.id]) ??
      chapters[0];

    const submittedLabs = Object.values(labSubmissions).length;

    return {
      completedChapters,
      startedChapters,
      overallPct,
      totalMinutes,
      successRate,
      currentLevelLabel,
      bySpecialty,
      strengths,
      gaps,
      resumeChapter,
      submittedLabs,
    };
  }, [chapters, progressMap, attempts, labSubmissions]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Bonjour{profile?.displayName ? `, ${profile.displayName}` : ''}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {stats.currentLevelLabel} · {syncMode === 'cloud' ? 'Progression synchronisée sur Cloud Firestore' : 'Mode local — connectez-vous pour synchroniser entre appareils'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenAI && (
            <button
              type="button"
              onClick={() => onOpenAI('reviser', {})}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 text-blue-700 dark:text-cyan-300 text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Réviser avec l’IA
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('revisions')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Mes révisions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('competencies')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Compétences
          </button>
          {!user && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
            >
              Synchroniser mon compte
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Progression générale</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.overallPct} %
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.completedChapters}/{chapters.length} chapitres terminés
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Exercices réalisés</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {attempts.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Taux de réussite : {attempts.length > 0 ? `${stats.successRate} %` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Temps d’apprentissage</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.totalMinutes} min
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Objectif : {profile?.weeklyGoalHours ?? 6} h / semaine
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cours en cours / TP</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {stats.startedChapters} / {stats.submittedLabs}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {examResults.length} examen(s) passé(s)
          </div>
        </div>
      </div>

      {/* Resume Learning Anchor */}
      {stats.resumeChapter && (
        <section className="rounded-xl border border-blue-500/30 bg-blue-600/5 dark:bg-[#0D1A33] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
              Reprendre mon apprentissage
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {stats.resumeChapter.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {stats.resumeChapter.moduleTitle} · {stats.resumeChapter.durationMinutes} min · {stats.resumeChapter.difficulty}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('course', { chapterId: stats.resumeChapter.id })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 self-start md:self-auto"
          >
            Ouvrir le chapitre
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Enrolled School Tracks */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
            Mes inscriptions ({enrolledTracks.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            Voir toutes les filières
          </button>
        </div>
        {enrolledTracks.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-400">
            <p>Vous n’êtes encore inscrit à aucune filière (Cisco Packet Tracer, Développement Web, Réseaux ou Mobile).</p>
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-auto"
            >
              Choisir ma filière
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrolledTracks.map(({ specialty, readiness }) => (
              <div
                key={specialty.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080E1A]/60 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{specialty.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      Cours {readiness.chaptersDone}/{readiness.chaptersRequired} · Exercices {readiness.exercisesCorrect}/{readiness.exercisesRequired} · TP {readiness.labsDone}/{readiness.labsRequired}
                    </div>
                  </div>
                  <span className={`font-mono text-xs font-semibold tabular-nums ${readiness.isGraduated ? 'text-emerald-500' : 'text-blue-600 dark:text-cyan-400'}`}>
                    {readiness.isGraduated ? 'Certifié' : `${readiness.overallProgressPct} %`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${readiness.isGraduated ? 'bg-emerald-500' : 'bg-blue-600 dark:bg-cyan-500'}`}
                    style={{ width: `${readiness.isGraduated ? 100 : readiness.overallProgressPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {readiness.isGraduated ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('certificates')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" /> Certificat PDF
                    </button>
                  ) : readiness.finalExamUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('exams', { specialtyId: specialty.id })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" /> Passer l’examen final
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('specialty', { specialtyId: specialty.id })}
                      className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Continuer la filière
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chart + Competencies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Progression par spécialité (%)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bySpecialty} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="progression" name="Progression (%)" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Compétences acquises
            </h3>
            {stats.strengths.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terminez vos premiers chapitres et exercices pour identifier vos points forts.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {stats.strengths.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.name}</span>
                    <span className="font-mono text-emerald-500 tabular-nums">{s.progression}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-500" />
              Compétences à renforcer
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              {stats.gaps.slice(0, 4).map((g) => (
                <li key={g.id} className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => onNavigate('specialty', { specialtyId: g.id })}
                    className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
                  >
                    {g.name}
                  </button>
                  <span className="font-mono text-amber-500 tabular-nums">{g.done}/{g.total}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Recent Results & Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Derniers résultats d’examen
            </h2>
            <button type="button" onClick={() => onNavigate('results')} className="text-xs text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer">
              Tout voir
            </button>
          </div>
          {examResults.length === 0 ? (
            <div className="py-4 space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Aucun examen passé pour l’instant.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Lancer un examen blanc
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {examResults.slice(0, 4).map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{r.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(r.createdAtIso).toLocaleDateString('fr-FR')} · {r.correctCount}/{r.totalQuestions}
                    </div>
                  </div>
                  <span className={`font-mono text-sm font-semibold tabular-nums ${r.passed ? 'text-emerald-500' : 'text-red-500'}`}>
                    {r.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Activités récentes
          </h2>
          {Object.keys(progressMap).length === 0 && attempts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Vos lectures de chapitres et exercices réalisés apparaîtront ici automatiquement.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.values(progressMap)
                .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
                .slice(0, 5)
                .map((p) => {
                  const ch = chapters.find((c) => c.id === p.chapterId);
                  return (
                    <div key={p.chapterId} className="flex items-start justify-between gap-3 text-sm">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <BookOpen className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-white truncate">{ch?.title ?? p.chapterId}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <span>{p.status === 'completed' ? 'Terminé' : 'En cours'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="w-3 h-3" /> {p.timeSpentMinutes} min
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('course', { chapterId: p.chapterId })}
                        className="text-xs text-blue-600 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer"
                      >
                        Ouvrir
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
