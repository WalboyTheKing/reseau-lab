import { useCallback, useEffect, useState } from 'react';
import { AppPage, SpecialtyId } from './types/lms.ts';
import { LMSProvider } from './context/LMSContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AppShell } from './components/AppShell.tsx';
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

function ReseauLabRouter() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [selectedSpecialty, setSelectedSpecialty] = useState<SpecialtyId>('reseaux');
  const [exerciseSpecialty, setExerciseSpecialty] = useState<SpecialtyId | 'all'>('all');
  const [labSpecialty, setLabSpecialty] = useState<SpecialtyId | 'all'>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('net-f-01');
  const [selectedLabId, setSelectedLabId] = useState<string | undefined>(undefined);

  const handleNavigate = useCallback(
    (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string; labId?: string }) => {
      if (opts?.specialtyId) {
        setSelectedSpecialty(opts.specialtyId);
        if (page === 'exercises') {
          setExerciseSpecialty(opts.specialtyId);
        }
        if (page === 'labs' || page === 'projects') {
          setLabSpecialty(opts.specialtyId);
        }
      } else if (page === 'exercises') {
        setExerciseSpecialty('all');
      } else if (page === 'labs' || page === 'projects') {
        setLabSpecialty('all');
      }
      if (opts?.chapterId) {
        setSelectedChapterId(opts.chapterId);
      }
      if (opts?.labId) {
        setSelectedLabId(opts.labId);
      }
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (currentPage === 'login' || currentPage === 'register')) {
        handleNavigate('home');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, handleNavigate]);

  let content = <HomePage onNavigate={handleNavigate} />;
  switch (currentPage) {
    case 'home':
      content = <HomePage onNavigate={handleNavigate} />;
      break;
    case 'login':
      content = <AuthPage mode="login" onNavigate={handleNavigate} />;
      break;
    case 'register':
      content = <AuthPage mode="register" onNavigate={handleNavigate} />;
      break;
    case 'dashboard':
      content = <DashboardPage onNavigate={handleNavigate} />;
      break;
    case 'catalog':
      content = <CatalogPage onNavigate={handleNavigate} />;
      break;
    case 'specialty':
      content = <SpecialtyPage specialtyId={selectedSpecialty} onNavigate={handleNavigate} />;
      break;
    case 'course':
      content = <CourseReaderPage chapterId={selectedChapterId} onNavigate={handleNavigate} />;
      break;
    case 'exercises':
      content = <ExercisesPage initialSpecialty={exerciseSpecialty} onNavigate={handleNavigate} />;
      break;
    case 'ip-lab':
      content = <IPLabPage />;
      break;
    case 'exams':
      content = <ExamsPage onNavigate={handleNavigate} />;
      break;
    case 'labs':
      content = <LabsPage mode="labs" initialLabId={selectedLabId} initialSpecialty={labSpecialty} />;
      break;
    case 'projects':
      content = <LabsPage mode="projects" initialLabId={selectedLabId} initialSpecialty={labSpecialty} />;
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
  }

  return (
    <AppShell currentPage={currentPage} onNavigate={handleNavigate}>
      {content}
    </AppShell>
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
