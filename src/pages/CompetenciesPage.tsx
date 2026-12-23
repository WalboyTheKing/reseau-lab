import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Target } from 'lucide-react';
import { COMPETENCIES_CATALOG } from '../data/competencies.ts';
import { SPECIALTIES } from '../data/curriculum.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { evaluateAllCompetencies } from '../utils/competencyEngine.ts';
import { AppPage, CompetencyStatus, SpecialtyId } from '../types/lms.ts';

interface CompetenciesPageProps {
  initialSpecialty?: SpecialtyId | 'all';
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string; labId?: string }) => void;
}

const STATUS_META: Record<
  CompetencyStatus,
  { label: string; badgeClass: string; icon: typeof CheckCircle2 }
> = {
  maitrisee: {
    label: 'Maîtrisée',
    badgeClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    icon: CheckCircle2,
  },
  'en-cours': {
    label: 'En cours',
    badgeClass: 'text-blue-700 dark:text-cyan-300 bg-blue-500/10 border-blue-500/30',
    icon: Clock,
  },
  'a-renforcer': {
    label: 'À renforcer',
    badgeClass: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30',
    icon: AlertTriangle,
  },
  'non-commencee': {
    label: 'Non commencée',
    badgeClass: 'text-slate-600 dark:text-slate-400 bg-slate-500/10 border-slate-500/20',
    icon: Target,
  },
};

export function CompetenciesPage({ initialSpecialty = 'all', onNavigate }: CompetenciesPageProps) {
  const { progressMap, attempts, examResults, labSubmissions } = useLMS();
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>(initialSpecialty);
  const [statusFilter, setStatusFilter] = useState<CompetencyStatus | 'all'>('all');

  const evaluations = useMemo(
    () =>
      evaluateAllCompetencies(
        COMPETENCIES_CATALOG,
        progressMap,
        attempts,
        examResults,
        labSubmissions
      ),
    [progressMap, attempts, examResults, labSubmissions]
  );

  const counts = useMemo(() => {
    const res: Record<CompetencyStatus, number> = {
      maitrisee: 0,
      'en-cours': 0,
      'a-renforcer': 0,
      'non-commencee': 0,
    };
    evaluations.forEach((ev) => {
      res[ev.status] += 1;
    });
    return res;
  }, [evaluations]);

  const filtered = useMemo(
    () =>
      evaluations.filter(
        (ev) =>
          (specialtyFilter === 'all' || ev.definition.specialtyId === specialtyFilter) &&
          (statusFilter === 'all' || ev.status === statusFilter)
      ),
    [evaluations, specialtyFilter, statusFilter]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Référentiel de compétences
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Une compétence n’est déclarée <strong>Maîtrisée</strong> qu’après des exercices évalués (taux de réussite ≥ 75 %) et, pour le niveau Expert, un examen réussi. Les simples visites de cours ne valident jamais une compétence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value as SpecialtyId | 'all')}
            aria-label="Filtrer par spécialité"
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium"
          >
            <option value="all">Toutes les spécialités</option>
            {SPECIALTIES.map((s) => (
              <option key={s.id} value={s.id}>{s.shortTitle}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CompetencyStatus | 'all')}
            aria-label="Filtrer par statut"
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium"
          >
            <option value="all">Tous les statuts</option>
            <option value="maitrisee">Maîtrisées ({counts.maitrisee})</option>
            <option value="en-cours">En cours ({counts['en-cours']})</option>
            <option value="a-renforcer">À renforcer ({counts['a-renforcer']})</option>
            <option value="non-commencee">Non commencées ({counts['non-commencee']})</option>
          </select>
        </div>
      </div>

      {/* Real KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">Maîtrisées</div>
          <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {counts.maitrisee}/{evaluations.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">En cours</div>
          <div className="font-mono text-2xl font-bold text-blue-600 dark:text-cyan-400 tabular-nums mt-1">
            {counts['en-cours']}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">À renforcer</div>
          <div className="font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {counts['a-renforcer']}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
          <div className="text-xs text-slate-500">Non commencées</div>
          <div className="font-mono text-2xl font-bold text-slate-500 tabular-nums mt-1">
            {counts['non-commencee']}
          </div>
        </div>
      </div>

      {/* Competency Table / List */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-slate-500 text-center">
            Aucune compétence ne correspond aux filtres sélectionnés.
          </p>
        ) : (
          filtered.map((ev) => {
            const meta = STATUS_META[ev.status];
            const Icon = meta.icon;
            const sp = SPECIALTIES.find((s) => s.id === ev.definition.specialtyId);
            return (
              <div key={ev.definition.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{sp?.shortTitle ?? ev.definition.specialtyId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{ev.definition.levelId}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {ev.definition.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {ev.definition.description}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 pt-1">
                    Critères : {ev.evidenceSummary}
                  </p>
                </div>

                <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold ${meta.badgeClass}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {meta.label}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ev.definition.chapterIds[0] && (
                      <button
                        type="button"
                        onClick={() => onNavigate('course', { chapterId: ev.definition.chapterIds[0] })}
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cours
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('exercises', { specialtyId: ev.definition.specialtyId })}
                      className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
                    >
                      S’entraîner
                    </button>
                    {ev.definition.labIds[0] && (
                      <button
                        type="button"
                        onClick={() => onNavigate('labs', { labId: ev.definition.labIds[0] })}
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        TP
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
