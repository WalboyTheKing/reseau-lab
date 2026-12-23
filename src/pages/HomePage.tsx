import { ArrowRight, BookOpen, Calculator, FlaskConical, ShieldCheck } from 'lucide-react';
import { HERO_IMAGE, LABS_CATALOG, LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import { AppPage, SpecialtyId } from '../types/lms.ts';
import { useLMS } from '../context/LMSContext.tsx';

interface HomePageProps {
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string; labId?: string }) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { user, chapters, exercises } = useLMS();

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 bg-[#080E1A]">
        <img
          src={HERO_IMAGE}
          alt="Salle réseau structurée avec baies fibre optique RéseauLab"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080E1A] via-[#080E1A]/90 to-[#080E1A]/45" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-cyan-400">
              Plateforme de formation technique · 4 niveaux progressifs
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-white leading-[1.08]">
              Apprendre. Pratiquer. Maîtriser.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              RéseauLab structure votre montée en compétences en réseaux et télécommunications, Cisco Packet Tracer, développement web et mobile grâce à des cours rigoureux, des travaux pratiques guidés et des examens chronométrés.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(user ? 'dashboard' : 'catalog')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {user ? 'Accéder au tableau de bord' : 'Explorer les formations'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ip-lab')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-600 text-slate-100 hover:border-cyan-400 hover:text-cyan-300 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Ouvrir le calculateur IP / VLSM
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-14 pt-8 border-t border-slate-800/90 max-w-3xl">
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">4</div>
              <div className="text-xs text-slate-400 mt-1">Spécialités complètes</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">{chapters.length}</div>
              <div className="text-xs text-slate-400 mt-1">Chapitres structurés</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">{exercises.length}</div>
              <div className="text-xs text-slate-400 mt-1">Exercices corrigés</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">{LABS_CATALOG.length}</div>
              <div className="text-xs text-slate-400 mt-1">Laboratoires et projets</div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Specialties */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Quatre parcours d’ingénierie technique
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-2">
              Chaque spécialité est adossée aux documentations officielles (RFC IETF, Cisco IOS, MDN Web Docs, React Native, Expo).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline self-start md:self-auto cursor-pointer whitespace-nowrap"
          >
            Voir tout le catalogue
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {SPECIALTIES.map((sp) => {
            const count = chapters.filter((c) => c.specialtyId === sp.id).length;
            return (
              <article
                key={sp.id}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                  <img
                    src={sp.image}
                    alt={sp.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080E1A]/80 via-transparent to-transparent" />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span>{count} chapitres</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>4 niveaux</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{sp.standards[0]}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                      {sp.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {sp.description}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{sp.subtitle}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('specialty', { specialtyId: sp.id })}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      Ouvrir
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Four Progression Levels */}
      <section className="border-y border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B1220]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Une progression claire en 4 niveaux
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-2">
              Des notions fondamentales jusqu’à l’audit et la conception d’architectures d’entreprise.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {LEVELS.map((lvl) => (
              <div key={lvl.id} className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="font-mono text-xs text-blue-600 dark:text-cyan-400 tabular-nums">
                  0{lvl.order}
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {lvl.title.replace(/^Niveau \d+ — /, '')}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lvl.summary}
                </p>
                <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  {lvl.competencies.map((comp) => (
                    <li key={comp}>· {comp}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core LMS Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-2">
          <BookOpen className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Cours complets</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Objectifs, prérequis, schémas vectoriels, exemples CLI/code, études de cas, erreurs fréquentes et quiz de validation.
          </p>
        </div>
        <div className="space-y-2">
          <Calculator className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Moteur IPv4 / VLSM</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Calculateur fiable conforme RFC (CIDR, masques, wildcards, découpage et allocation VLSM) couvert par des tests automatisés.
          </p>
        </div>
        <div className="space-y-2">
          <FlaskConical className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">TP Packet Tracer réalistes</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Plans d’adressage et scripts IOS téléchargeables. Les fichiers .pkt s’ouvrent et se valident dans le logiciel Cisco Packet Tracer.
          </p>
        </div>
        <div className="space-y-2">
          <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Synchronisation & RBAC</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Progression, historique d’examens et espace d’administration sécurisés par Firebase Authentication et règles Firestore.
          </p>
        </div>
      </section>
    </div>
  );
}
