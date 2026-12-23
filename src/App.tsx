import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AIContextPayload, AIMode, AppPage, LevelId, SpecialtyId } from './types/lms.ts';
import { LMSProvider, useLMS } from './context/LMSContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AppShell, NavigateOptions } from './components/AppShell.tsx';
import { ReseauLabAI } from './components/ReseauLabAI.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AuthPage } from './pages/AuthPages.tsx';
import { CatalogPage, SpecialtyPage } from './pages/CatalogPages.tsx';
import { CourseReaderPage } from './pages/CourseReaderPage.tsx';
import { ExercisesPage } from './pages/ExercisesPage.tsx';
import { IPLabPage } from './pages/IPLabPage.tsx';
import { ExamsPage } from './pages/ExamsPage.tsx';
import { LabsPage } from './pages/LabsPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ResultsPage } from './pages/ResultsPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CompetenciesPage } from './pages/CompetenciesPage.tsx';
import { RevisionsPage } from './pages/RevisionsPage.tsx';
import { CertificatesPage, VerifyCertificatePage } from './pages/CertificatesPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { buildPath, parseRoute, PROTECTED_PAGES, RouteState } from './utils/router.ts';

const PAGE_TITLES: Record<AppPage, string> = {
  home: 'RéseauLab — Apprendre. Pratiquer. Maîtriser.',
  login: 'Connexion — RéseauLab',
  register: 'Inscription — RéseauLab',
  dashboard: 'Tableau de bord — RéseauLab',
  catalog: 'Catalogue des formations — RéseauLab',
  specialty: 'Spécialité — RéseauLab',
  course: 'Cours — RéseauLab',
  exercises: 'Exercices — RéseauLab',
  'ip-lab': 'Calculateur IPv4/CIDR/VLSM/IPv6 — RéseauLab',
  exams: 'Examens chronométrés — RéseauLab',
  labs: 'Laboratoires & TP Packet Tracer — RéseauLab',
  projects: 'Mini-projets — RéseauLab',
  competencies: 'Compétences — RéseauLab',
  revisions: 'Révisions intelligentes — RéseauLab',
  certificates: 'Attestations PDF — RéseauLab',
  'verify-certificate': 'Vérifier une attestation — RéseauLab',
  results: 'Résultats & historique — RéseauLab',
  profile: 'Profil étudiant — RéseauLab',
  admin: 'Administration — RéseauLab',
  'not-found': 'Page introuvable — RéseauLab',
};

function ReseauLabRouter() {
  const { authReady, user } = useLMS();
  const [route, setRoute] = useState<RouteState>(() =>
    parseRoute(window.location.pathname, window.location.search)
  );
  const [examActive, setExamActive] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AIMode>('apprendre');
  const [aiContext, setAiContext] = useState<AIContextPayload>({});

  const currentPage: AppPage = route.page;
  const selectedSpecialty: SpecialtyId = route.specialtyId ?? 'reseaux';
  const exerciseSpecialty: SpecialtyId | 'all' = route.specialtyId ?? 'all';
  const labSpecialty: SpecialtyId | 'all' = route.specialtyId ?? 'all';
  const selectedChapterId: string = route.chapterId ?? 'net-f-01';
  const selectedLabId: string | undefined = route.labId;
  const certCode: string = route.certCode ?? '';

  const applyRoute = useCallback((nextPath: string, replace = false) => {
    const url = new URL(nextPath, window.location.origin);
    if (replace) {
      window.history.replaceState(null, '', url.pathname + url.search);
    } else if (window.location.pathname + window.location.search !== url.pathname + url.search) {
      window.history.pushState(null, '', url.pathname + url.search);
    }
    setRoute(parseRoute(url.pathname, url.search));
  }, []);

  const handleNavigate = useCallback(
    (page: AppPage, opts?: NavigateOptions) => {
      if (page !== 'exams') {
        setExamActive(false);
      }
      const path = buildPath(page, opts);
      applyRoute(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [applyRoute]
  );

  const handleAuthSuccess = useCallback(
    (redirect?: string) => {
      if (redirect && redirect.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('\\')) {
        applyRoute(redirect, true);
      } else {
        applyRoute(buildPath('dashboard'), true);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [applyRoute]
  );

  const openAI = useCallback(
    (mode: AIMode = 'apprendre', context: AIContextPayload = {}) => {
      if (examActive) return;
      setAiMode(mode);
      setAiContext(context);
      setAiOpen(true);
    },
    [examActive]
  );

  // Sync browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Protect private routes once Firebase Auth is ready
  useEffect(() => {
    if (!authReady) return;
    if (!user && PROTECTED_PAGES.has(currentPage)) {
      const target = window.location.pathname + window.location.search;
      applyRoute(buildPath('login', { redirectAfterAuth: target }), true);
    }
  }, [authReady, user, currentPage, applyRoute]);

  // Close AI drawer automatically if an exam starts
  useEffect(() => {
    if (examActive && aiOpen) {
      setAiOpen(false);
    }
  }, [examActive, aiOpen]);

  // Update HTML document title per route
  useEffect(() => {
    document.title = PAGE_TITLES[currentPage] ?? 'RéseauLab';
  }, [currentPage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (aiOpen) {
          setAiOpen(false);
        } else if (currentPage === 'login' || currentPage === 'register') {
          handleNavigate('home');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiOpen, currentPage, handleNavigate]);

  let content = <HomePage onNavigate={handleNavigate} />;
  switch (currentPage) {
    case 'home':
      content = <HomePage onNavigate={handleNavigate} />;
      break;
    case 'login':
      content = (
        <AuthPage
          mode="login"
          redirectAfterAuth={route.redirectAfterAuth}
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
        />
      );
      break;
    case 'register':
      content = (
        <AuthPage
          mode="register"
          redirectAfterAuth={route.redirectAfterAuth}
          onNavigate={handleNavigate}
          onAuthSuccess={handleAuthSuccess}
        />
      );
      break;
    case 'dashboard':
      content = <DashboardPage onNavigate={handleNavigate} onOpenAI={openAI} />;
      break;
    case 'catalog':
      content = <CatalogPage onNavigate={handleNavigate} />;
      break;
    case 'specialty':
      content = (
        <SpecialtyPage
          specialtyId={selectedSpecialty}
          onNavigate={handleNavigate}
        />
      );
      break;
    case 'course':
      content = (
        <CourseReaderPage
          chapterId={selectedChapterId}
          onNavigate={handleNavigate}
          onOpenAI={openAI}
        />
      );
      break;
    case 'exercises':
      content = (
        <ExercisesPage
          initialSpecialty={exerciseSpecialty}
          onNavigate={handleNavigate}
          onOpenAI={openAI}
        />
      );
      break;
    case 'ip-lab':
      content = <IPLabPage />;
      break;
    case 'exams':
      content = (
        <ExamsPage
          initialSpecialty={route.specialtyId ?? 'all'}
          onNavigate={handleNavigate}
          onExamActiveChange={setExamActive}
        />
      );
      break;
    case 'labs':
      content = (
        <LabsPage
          mode="labs"
          initialLabId={selectedLabId}
          initialSpecialty={labSpecialty}
          onSelectLab={(labId) => applyRoute(buildPath('labs', { labId }))}
          onOpenAI={openAI}
        />
      );
      break;
    case 'projects':
      content = (
        <LabsPage
          mode="projects"
          initialLabId={selectedLabId}
          initialSpecialty={labSpecialty}
          onSelectLab={(labId) => applyRoute(buildPath('projects', { labId }))}
          onOpenAI={openAI}
        />
      );
      break;
    case 'competencies':
      content = (
        <CompetenciesPage
          initialSpecialty={route.specialtyId ?? 'all'}
          onNavigate={handleNavigate}
        />
      );
      break;
    case 'revisions':
      content = <RevisionsPage onNavigate={handleNavigate} />;
      break;
    case 'certificates':
      content = <CertificatesPage onNavigate={handleNavigate} />;
      break;
    case 'verify-certificate':
      content = <VerifyCertificatePage initialCode={certCode} onNavigate={handleNavigate} />;
      break;
    case 'results':
      content = <ResultsPage onNavigate={handleNavigate} />;
      break;
    case 'profile':
      content = <ProfilePage onNavigate={handleNavigate} />;
      break;
    case 'admin':
      content = <AdminPage />;
      break;
    case 'not-found':
      content = <NotFoundPage onNavigate={handleNavigate} />;
      break;
  }

  // Keep TS happy if levelId is ever used for future route enhancements
  const _levelId: LevelId | undefined = route.levelId;
  void _levelId;

  const showFloatingAI =
    !examActive &&
    !aiOpen &&
    currentPage !== 'login' &&
    currentPage !== 'register' &&
    currentPage !== 'verify-certificate' &&
    currentPage !== 'admin';

  const floatingDefaultMode: AIMode =
    currentPage === 'labs' || currentPage === 'projects'
      ? 'tp'
      : currentPage === 'exercises'
      ? 'erreur'
      : currentPage === 'revisions'
      ? 'reviser'
      : 'apprendre';

  return (
    <>
      <AppShell
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenAI={() => openAI(floatingDefaultMode, {})}
        examActive={examActive}
      >
        {content}
      </AppShell>
      {showFloatingAI && (
        <button
          type="button"
          onClick={() => openAI(floatingDefaultMode, {})}
          aria-label="Ouvrir RéseauLab AI"
          title="Ouvrir RéseauLab AI"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center justify-center gap-2 h-12 w-12 sm:w-auto sm:px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-950/35 border border-cyan-400/25 transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
        >
          <Sparkles className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline text-xs font-semibold tracking-wide">
            RéseauLab AI
          </span>
        </button>
      )}
      <ReseauLabAI
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        defaultMode={aiMode}
        context={aiContext}
        examActive={examActive}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LMSProvider>
        <ReseauLabRouter />
      </LMSProvider>
    </ErrorBoundary>
  );
}
