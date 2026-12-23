import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Search, X } from 'lucide-react';
import { LEVELS, SPECIALTIES, getSpecialtyById } from '../data/curriculum.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { AppPage, LevelId, SpecialtyId } from '../types/lms.ts';

interface CatalogPageProps {
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string }) => void;
}

export function CatalogPage({ onNavigate }: CatalogPageProps) {
  const { chapters, progressMap } = useLMS();
  const [selectedLevel, setSelectedLevel] = useState<LevelId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {sp.standards.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('specialty', { specialtyId: sp.id })}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Parcourir
                    <ArrowRight className="w-4 h-4" />
                  </button>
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
  const { chapters, progressMap } = useLMS();
  const specialty = getSpecialtyById(specialtyId);
  const [activeLevel, setActiveLevel] = useState<LevelId | 'all'>('all');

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
            <button
              type="button"
              onClick={() => onNavigate('exercises', { specialtyId })}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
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
