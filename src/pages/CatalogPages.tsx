import { useMemo, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, Clock, GraduationCap, Lock, Search, X } from 'lucide-react';
import { LABS_CATALOG, LEVELS, SPECIALTIES, getSpecialtyById } from '../data/curriculum.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { AppPage, LevelId, SpecialtyId } from '../types/lms.ts';
import { evaluateTrackReadiness } from '../utils/schoolEngine.ts';

interface CatalogPageProps {
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string }) => void;
}

export function CatalogPage({ onNavigate }: CatalogPageProps) {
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
  } = useLMS();
  const [selectedLevel, setSelectedLevel] = useState<LevelId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busySpecialty, setBusySpecialty] = useState<SpecialtyId | null>(null);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return chapters.filter((c) => {
      if (selectedLevel !== 'all' && c.levelId !== selectedLevel) return false;
      return (
        c.title.toLowerCase().includes(q) ||
        c.moduleTitle.toLowerCase().includes(q) ||
        c.introduction.toLowerCase().includes(q)
      );
    });
  }, [chapters, searchQuery, selectedLevel]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Catalogue des formations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Quatre spécialités structurées en quatre niveaux progressifs avec suivi de complétion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedLevel('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedLevel === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Tous niveaux
          </button>
          {LEVELS.map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => setSelectedLevel(lvl.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedLevel === lvl.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lvl.difficulty}
            </button>
          ))}
        </div>
      </div>

      {/* Instant Course Search */}
      <div className="relative max-w-xl">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher un chapitre, protocole ou technologie (ex. VLSM, OSPF, React, Expo…)"
          aria-label="Rechercher dans le catalogue"
          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Effacer la recherche"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {searchQuery.trim().length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {searchMatches.length} chapitre(s) trouvé(s) pour « {searchQuery.trim()} »
          </div>
          {searchMatches.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              Aucun chapitre ne correspond à cette recherche. Essayez un mot-clé plus large (ex. VLAN, IPv6, REST, Git).
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {searchMatches.map((ch) => {
                const sp = getSpecialtyById(ch.specialtyId);
                const done = progressMap[ch.id]?.status === 'completed';
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onNavigate('course', { chapterId: ch.id })}
                    className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {ch.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {sp.shortTitle} · {ch.difficulty} · {ch.moduleTitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      <span>{ch.durationMinutes} min</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {SPECIALTIES.map((sp) => {
          const spChapters = chapters.filter(
            (c) => c.specialtyId === sp.id && (selectedLevel === 'all' || c.levelId === selectedLevel)
          );
          const completed = spChapters.filter((c) => progressMap[c.id]?.status === 'completed').length;
          const pct = spChapters.length > 0 ? Math.round((completed / spChapters.length) * 100) : 0;
          const readiness = evaluateTrackReadiness({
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
          });

          return (
            <div
              key={sp.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col"
            >
              <div className="aspect-[21/9] relative overflow-hidden bg-slate-900">
                <img
                  src={sp.image}
                  alt={sp.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080E1A]/85 via-[#080E1A]/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                  <h2 className="font-display text-xl font-bold text-white">{sp.title}</h2>
                  <span className="font-mono text-xs text-cyan-300 tabular-nums shrink-0">
                    {completed}/{spChapters.length} validés
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <p className="text-sm text-slate-600 dark:text-slate-400">{sp.description}</p>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-cyan-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    {spChapters.slice(0, 3).map((ch) => {
                      const done = progressMap[ch.id]?.status === 'completed';
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onNavigate('course', { chapterId: ch.id })}
                          className="w-full flex items-center justify-between gap-3 py-1.5 text-left text-sm hover:text-blue-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 ml-1 mr-1.5" />
                            )}
                            <span className="truncate">{ch.title}</span>
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                            {ch.durationMinutes} min
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {readiness.isGraduated ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <Award className="w-3.5 h-3.5" /> Filière certifiée
                      </span>
                    ) : readiness.isEnrolled ? (
                      <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-cyan-400 font-semibold">
                        <GraduationCap className="w-3.5 h-3.5" /> Inscrit · {readiness.overallProgressPct} %
                      </span>
                    ) : (
                      sp.standards.join(' · ')
                    )}
                  </span>
                  <div className="flex items-center gap-3">
                    {!readiness.isEnrolled && (
                      <button
                        type="button"
                        disabled={busySpecialty === sp.id}
                        onClick={async () => {
                          setBusySpecialty(sp.id);
                          try {
                            await enrollInSpecialty(sp.id);
                          } finally {
                            setBusySpecialty(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        {busySpecialty === sp.id ? 'Inscription…' : 'S’inscrire'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('specialty', { specialtyId: sp.id })}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer"
                    >
                      {readiness.isEnrolled ? 'Continuer' : 'Parcourir'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SpecialtyPageProps {
  specialtyId: SpecialtyId;
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string; labId?: string }) => void;
}

export function SpecialtyPage({ specialtyId, onNavigate }: SpecialtyPageProps) {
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
    unenrollFromSpecialty,
  } = useLMS();
  const specialty = getSpecialtyById(specialtyId);
  const [activeLevel, setActiveLevel] = useState<LevelId | 'all'>('all');
  const [enrollBusy, setEnrollBusy] = useState(false);

  const readiness = useMemo(
    () =>
      evaluateTrackReadiness({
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
      }),
    [specialtyId, enrollments, chapters, exercises, progressMap, attempts, labSubmissions, examResults, certificates]
  );

  const spChapters = useMemo(
    () =>
      chapters.filter(
        (c) => c.specialtyId === specialtyId && (activeLevel === 'all' || c.levelId === activeLevel)
      ),
    [chapters, specialtyId, activeLevel]
  );

  const groupedByLevel = LEVELS.filter((l) => activeLevel === 'all' || l.id === activeLevel).map((lvl) => ({
    level: lvl,
    items: spChapters.filter((c) => c.levelId === lvl.id),
  }));

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden grid grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Retour au catalogue
            </button>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              {specialty.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {specialty.description}
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Références : {specialty.standards.join(' · ')}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {readiness.isEnrolled ? (
              <button
                type="button"
                disabled={enrollBusy}
                onClick={async () => {
                  setEnrollBusy(true);
                  try {
                    await unenrollFromSpecialty(specialtyId);
                  } finally {
                    setEnrollBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                Inscrit · Se désinscrire
              </button>
            ) : (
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <GraduationCap className="w-4 h-4" />
                S’inscrire à cette filière
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('exercises', { specialtyId })}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
            >
              S’entraîner sur cette matière
            </button>
            <button
              type="button"
              onClick={() => onNavigate('labs', { specialtyId })}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
            >
              Voir les TP associés
            </button>
          </div>
        </div>
        <div className="relative min-h-[200px] bg-slate-900">
          <img
            src={specialty.image}
            alt={specialty.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* School Track Certification Progress Card */}
      <section className="rounded-xl border border-blue-500/25 bg-blue-600/5 dark:bg-[#0D1A33] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-blue-600 dark:text-cyan-400 inline-flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              Parcours certifiant · {specialty.shortTitle}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {readiness.isGraduated
                ? 'Félicitations ! Vous avez validé cette filière'
                : readiness.finalExamUnlocked
                ? 'Examen final débloqué — prêt pour la certification'
                : `Progression vers l’examen final : ${readiness.overallProgressPct} %`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {readiness.isGraduated ? (
              <button
                type="button"
                onClick={() => onNavigate('certificates')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Award className="w-4 h-4" />
                Voir mon certificat PDF
              </button>
            ) : readiness.finalExamUnlocked ? (
              <button
                type="button"
                onClick={() => onNavigate('exams', { specialtyId })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Award className="w-4 h-4" />
                Passer l’examen final
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 text-xs font-medium text-slate-600 dark:text-slate-300">
                <Lock className="w-3.5 h-3.5" />
                Examen final verrouillé
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className={`rounded-lg border p-3 ${readiness.isEnrolled ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'}`}>
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              {readiness.isEnrolled ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              1. Inscription
            </div>
            <div className="text-slate-600 dark:text-slate-300 mt-1">
              {readiness.isEnrolled ? 'Inscrit à la filière' : 'Non inscrit'}
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${readiness.chaptersOk ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'}`}>
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              {readiness.chaptersOk ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              2. Cours validés
            </div>
            <div className="font-mono text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              {readiness.chaptersDone}/{readiness.chaptersRequired} requis ({readiness.chaptersTotal} total)
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${readiness.exercisesOk ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'}`}>
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              {readiness.exercisesOk ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              3. Exercices réussis
            </div>
            <div className="font-mono text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              {readiness.exercisesCorrect}/{readiness.exercisesRequired} distinct(s)
            </div>
          </div>

          <div className={`rounded-lg border p-3 ${readiness.labsOk ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50'}`}>
            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              {readiness.labsOk ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
              4. TP / Projet pratique
            </div>
            <div className="font-mono text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              {readiness.labsDone}/{readiness.labsRequired} soumis
            </div>
          </div>
        </div>
      </section>

      {/* Level filter tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        <button
          type="button"
          onClick={() => setActiveLevel('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
            activeLevel === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Tous les niveaux
        </button>
        {LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            type="button"
            onClick={() => setActiveLevel(lvl.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
              activeLevel === lvl.id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            0{lvl.order}. {lvl.difficulty}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {groupedByLevel.map(({ level, items }) => (
          <section key={level.id} className="space-y-4">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                {level.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{level.summary}</p>
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                Aucun chapitre publié pour ce niveau actuellement.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
                {items.map((ch) => {
                  const prog = progressMap[ch.id];
                  return (
                    <div key={ch.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span>{ch.moduleTitle}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="w-3 h-3" /> {ch.durationMinutes} min
                          </span>
                          {ch.isCustom && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-cyan-500">Ajouté via administration</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                          {ch.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 max-w-2xl">
                          {ch.introduction}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-xs font-medium text-right">
                          {prog?.status === 'completed' ? (
                            <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Terminé
                            </span>
                          ) : prog?.status === 'started' ? (
                            <span className="text-amber-600 dark:text-amber-400">En cours</span>
                          ) : (
                            <span className="text-slate-400">À commencer</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('course', { chapterId: ch.id })}
                          className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {prog?.status === 'completed' ? 'Relire' : prog ? 'Continuer' : 'Ouvrir'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
