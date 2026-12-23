import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Code2,
  FileBadge2,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sun,
  Target,
  UserCircle,
  X,
} from 'lucide-react';
import { AppPage, LevelId, SpecialtyId } from '../types/lms.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { LABS_CATALOG, SPECIALTIES } from '../data/curriculum.ts';

export interface NavigateOptions {
  specialtyId?: SpecialtyId;
  levelId?: LevelId;
  chapterId?: string;
  labId?: string;
  certCode?: string;
  redirectAfterAuth?: string;
}

interface AppShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage, opts?: NavigateOptions) => void;
  onOpenAI?: () => void;
  examActive?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'catalog', label: 'Formations', icon: BookOpen },
  { id: 'exercises', label: 'Exercices', icon: ClipboardCheck },
  { id: 'ip-lab', label: 'Calculateur IP', icon: Calculator },
  { id: 'exams', label: 'Examens', icon: Award },
  { id: 'labs', label: 'Laboratoires & TP', icon: FlaskConical },
  { id: 'projects', label: 'Projets', icon: Code2 },
  { id: 'competencies', label: 'Compétences', icon: Target },
  { id: 'revisions', label: 'Mes révisions', icon: RotateCcw },
  { id: 'certificates', label: 'Attestations', icon: FileBadge2 },
  { id: 'results', label: 'Résultats', icon: BarChart3 },
];

export function AppShell({ currentPage, onNavigate, onOpenAI, examActive = false, children }: AppShellProps) {
  const { user, profile, isAdmin, syncMode, theme, toggleTheme, logout, chapters, announcements, exercises } = useLMS();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const isPublicChrome =
    currentPage === 'home' ||
    currentPage === 'login' ||
    currentPage === 'register' ||
    (currentPage === 'verify-certificate' && !user);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { chapters: [], labs: [], exercises: [] };
    return {
      chapters: chapters.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.moduleTitle.toLowerCase().includes(q) ||
          c.introduction.toLowerCase().includes(q)
      ).slice(0, 5),
      labs: LABS_CATALOG.filter(
        (l) => l.title.toLowerCase().includes(q) || l.objective.toLowerCase().includes(q)
      ).slice(0, 4),
      exercises: exercises.filter(
        (e) => e.title.toLowerCase().includes(q) || e.prompt.toLowerCase().includes(q)
      ).slice(0, 4),
    };
  }, [searchQuery, chapters, exercises]);

  const handleNav = (page: AppPage, opts?: NavigateOptions) => {
    setSidebarOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    onNavigate(page, opts);
  };

  if (isPublicChrome) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F6F8FB] dark:bg-[#080E1A] text-slate-900 dark:text-slate-100">
        {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F6F8FB]/90 dark:bg-[#080E1A]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              RéseauLab
            </button>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <button type="button" onClick={() => handleNav('catalog')} className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                Formations
              </button>
              <button type="button" onClick={() => handleNav('labs')} className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                Packet Tracer
              </button>
              <button type="button" onClick={() => handleNav('exercises')} className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                Exercices
              </button>
              <button type="button" onClick={() => handleNav('exams')} className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                Examens
              </button>
              <button type="button" onClick={() => handleNav('ip-lab')} className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                Calculateur IP
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNav(user ? 'dashboard' : 'login')}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? 'Mon espace' : 'Se connecter'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-[#0B1220]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">RéseauLab</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Apprendre. Pratiquer. Maîtriser. · Réseaux, Télécoms, Web, Mobile et Cisco Packet Tracer.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              <button type="button" onClick={() => handleNav('catalog')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">Catalogue</button>
              <button type="button" onClick={() => handleNav('ip-lab')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">Calculateur IPv4/VLSM</button>
              <button type="button" onClick={() => handleNav('exams')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">Examens blancs</button>
              <button type="button" onClick={() => handleNav('verify-certificate')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">Vérifier une attestation</button>
              <button type="button" onClick={() => handleNav('register')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">Créer un compte</button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-[#080E1A] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Workspace Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0B1220] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white cursor-pointer"
          >
            RéseauLab
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <nav className="space-y-1" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                currentPage === item.id ||
                (item.id === 'catalog' && (currentPage === 'specialty' || currentPage === 'course'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-cyan-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="px-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Spécialités
            </p>
            <div className="space-y-1">
              {SPECIALTIES.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => handleNav('specialty', { specialtyId: sp.id })}
                  className="w-full text-left px-2 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors truncate cursor-pointer"
                >
                  {sp.shortTitle}
                </button>
              ))}
            </div>
          </div>

          <div className="px-3 pt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-1">
            <button
              type="button"
              onClick={() => handleNav('profile')}
              className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentPage === 'profile'
                  ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <UserCircle className="w-4 h-4 shrink-0" />
              <span>Profil étudiant</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  currentPage === 'admin'
                    ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Administration</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Stockage : <span className="font-medium text-slate-700 dark:text-slate-200">{syncMode === 'cloud' ? 'Cloud Firestore synchronisé' : 'Local (navigateur)'}</span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => { void logout().then(() => handleNav('home')); }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Se déconnecter
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="w-full px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Connexion / Synchroniser
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#080E1A]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              {NAV_ITEMS.find((n) => n.id === currentPage)?.label ??
                (currentPage === 'specialty'
                  ? 'Spécialité'
                  : currentPage === 'course'
                  ? 'Lecture du cours'
                  : currentPage === 'profile'
                  ? 'Profil'
                  : currentPage === 'admin'
                  ? 'Administration'
                  : currentPage === 'verify-certificate'
                  ? 'Vérification d’attestation'
                  : currentPage === 'not-found'
                  ? 'Page introuvable'
                  : 'RéseauLab')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenAI && !examActive && (
              <button
                type="button"
                onClick={onOpenAI}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:bg-blue-600/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">RéseauLab AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Rechercher</span>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              aria-label="Annonces pédagogiques"
            >
              <Bell className="w-4 h-4" />
              {announcements.length > 0 && (
                <span className="sr-only">{announcements.length} annonces</span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => handleNav('profile')}
                className="hidden sm:inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <span className="max-w-[140px] truncate">{profile?.displayName || user.displayName || 'Profil'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Global Search Modal */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-16 px-4" onClick={() => setSearchOpen(false)}>
            <div
              className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un cours, un TP Packet Tracer, OSPF, VLAN, React..."
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto p-4 space-y-5">
                {searchQuery.trim() === '' ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                    Tapez un mot-clé technique pour explorer les chapitres, exercices et travaux pratiques.
                  </p>
                ) : searchResults.chapters.length === 0 && searchResults.labs.length === 0 && searchResults.exercises.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                    Aucun résultat pour « {searchQuery} ».
                  </p>
                ) : (
                  <>
                    {searchResults.chapters.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-2">Cours et chapitres</p>
                        <div className="space-y-1">
                          {searchResults.chapters.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleNav('course', { chapterId: c.id })}
                              className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                            >
                              <div className="text-sm font-medium text-slate-900 dark:text-white">{c.title}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">{c.moduleTitle} · {c.difficulty}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {searchResults.labs.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-2">Laboratoires et TP</p>
                        <div className="space-y-1">
                          {searchResults.labs.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => handleNav('labs', { labId: l.id })}
                              className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                            >
                              <div className="text-sm font-medium text-slate-900 dark:text-white">{l.title}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">{l.difficulty} · {l.durationMinutes} min</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {searchResults.exercises.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 mb-2">Exercices</p>
                        <div className="space-y-1">
                          {searchResults.exercises.map((e) => (
                            <button
                              key={e.id}
                              type="button"
                              onClick={() => handleNav('exercises', { specialtyId: e.specialtyId })}
                              className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                            >
                              <div className="text-sm font-medium text-slate-900 dark:text-white">{e.title}</div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{e.prompt}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Notifications / Announcements Panel */}
        {notifOpen && (
          <div className="fixed right-4 top-18 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Annonces pédagogiques</h3>
              <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                Aucune annonce publiée par l’équipe pédagogique pour le moment.
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {announcements.map((a) => (
                  <div key={a.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                    <div className="text-xs text-blue-600 dark:text-cyan-400 font-medium">{a.category}</div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">{a.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{a.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
