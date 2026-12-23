import { AppPage, LevelId, SpecialtyId } from '../types/lms.ts';

export interface RouteState {
  page: AppPage;
  specialtyId?: SpecialtyId;
  levelId?: LevelId;
  chapterId?: string;
  labId?: string;
  certCode?: string;
  moduleSlug?: string;
  redirectAfterAuth?: string;
}

const VALID_SPECIALTIES = new Set<SpecialtyId>(['reseaux', 'web', 'mobile', 'packet-tracer']);
const VALID_LEVELS = new Set<LevelId>(['fondamentaux', 'intermediaire', 'avance', 'expert']);

export const PROTECTED_PAGES = new Set<AppPage>(['profile', 'admin']);

export function buildPath(page: AppPage, opts?: {
  specialtyId?: SpecialtyId;
  levelId?: LevelId;
  chapterId?: string;
  labId?: string;
  certCode?: string;
  redirectAfterAuth?: string;
}): string {
  const qs = new URLSearchParams();
  if (opts?.redirectAfterAuth) {
    qs.set('redirect', opts.redirectAfterAuth);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';

  switch (page) {
    case 'home':
      return '/';
    case 'login':
      return `/connexion${suffix}`;
    case 'register':
      return `/inscription${suffix}`;
    case 'dashboard':
      return '/tableau-de-bord';
    case 'catalog':
      if (opts?.levelId) return `/catalogue/niveaux/${encodeURIComponent(opts.levelId)}`;
      return '/catalogue';
    case 'specialty':
      if (opts?.specialtyId && opts?.levelId) {
        return `/specialites/${encodeURIComponent(opts.specialtyId)}/${encodeURIComponent(opts.levelId)}`;
      }
      return `/specialites/${encodeURIComponent(opts?.specialtyId ?? 'reseaux')}`;
    case 'course':
      return `/cours/${encodeURIComponent(opts?.chapterId ?? 'net-f-01')}`;
    case 'exercises':
      return opts?.specialtyId
        ? `/exercices/${encodeURIComponent(opts.specialtyId)}`
        : '/exercices';
    case 'ip-lab':
      return '/calculateur-ip';
    case 'exams':
      return opts?.specialtyId
        ? `/examens/${encodeURIComponent(opts.specialtyId)}`
        : '/examens';
    case 'labs':
      if (opts?.labId) return `/laboratoires/tp/${encodeURIComponent(opts.labId)}`;
      if (opts?.specialtyId) return `/laboratoires/${encodeURIComponent(opts.specialtyId)}`;
      return '/laboratoires';
    case 'projects':
      if (opts?.labId) return `/projets/${encodeURIComponent(opts.labId)}`;
      return '/projets';
    case 'competencies':
      return opts?.specialtyId
        ? `/competences/${encodeURIComponent(opts.specialtyId)}`
        : '/competences';
    case 'revisions':
      return '/revisions';
    case 'certificates':
      return '/certificats';
    case 'verify-certificate':
      return opts?.certCode
        ? `/certificats/verifier/${encodeURIComponent(opts.certCode.toUpperCase())}`
        : '/certificats/verifier';
    case 'results':
      return '/resultats';
    case 'profile':
      return '/profil';
    case 'admin':
      return '/administration';
    case 'not-found':
      return '/introuvable';
  }
}

export function parseRoute(pathname: string, search = ''): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const redirectRaw = params.get('redirect') ?? undefined;
  const safeRedirect =
    redirectRaw &&
    redirectRaw.startsWith('/') &&
    !redirectRaw.startsWith('//') &&
    !redirectRaw.includes('\\')
      ? redirectRaw
      : undefined;

  if (clean === '/' || clean === '/accueil') return { page: 'home' };
  if (clean === '/connexion' || clean === '/login') {
    return { page: 'login', redirectAfterAuth: safeRedirect };
  }
  if (clean === '/inscription' || clean === '/register') {
    return { page: 'register', redirectAfterAuth: safeRedirect };
  }
  if (clean === '/tableau-de-bord' || clean === '/dashboard') return { page: 'dashboard' };
  if (clean === '/catalogue' || clean === '/catalog') return { page: 'catalog' };
  if (clean === '/calculateur-ip' || clean === '/ip-lab') return { page: 'ip-lab' };
  if (clean === '/revisions') return { page: 'revisions' };
  if (clean === '/resultats' || clean === '/results') return { page: 'results' };
  if (clean === '/profil' || clean === '/profile') return { page: 'profile' };
  if (clean === '/administration' || clean === '/admin') return { page: 'admin' };
  if (clean === '/certificats' || clean === '/certificates') return { page: 'certificates' };
  if (clean === '/certificats/verifier') return { page: 'verify-certificate' };
  if (clean === '/projets' || clean === '/projects') return { page: 'projects' };
  if (clean === '/laboratoires' || clean === '/labs') return { page: 'labs' };
  if (clean === '/exercices' || clean === '/exercises') return { page: 'exercises' };
  if (clean === '/examens' || clean === '/exams') return { page: 'exams' };
  if (clean === '/competences' || clean === '/competencies') return { page: 'competencies' };

  const parts = clean.split('/').filter(Boolean).map(decodeURIComponent);

  if (parts[0] === 'catalogue' && parts[1] === 'niveaux' && parts[2] && VALID_LEVELS.has(parts[2] as LevelId)) {
    return { page: 'catalog', levelId: parts[2] as LevelId };
  }
  if ((parts[0] === 'specialites' || parts[0] === 'specialty') && parts[1] && VALID_SPECIALTIES.has(parts[1] as SpecialtyId)) {
    const lvl = parts[2] && VALID_LEVELS.has(parts[2] as LevelId) ? (parts[2] as LevelId) : undefined;
    return { page: 'specialty', specialtyId: parts[1] as SpecialtyId, levelId: lvl };
  }
  if ((parts[0] === 'cours' || parts[0] === 'modules') && parts[1]) {
    return { page: 'course', chapterId: parts[1], moduleSlug: parts[0] === 'modules' ? parts[1] : undefined };
  }
  if (parts[0] === 'exercices' && parts[1] && VALID_SPECIALTIES.has(parts[1] as SpecialtyId)) {
    return { page: 'exercises', specialtyId: parts[1] as SpecialtyId };
  }
  if (parts[0] === 'examens' && parts[1] && VALID_SPECIALTIES.has(parts[1] as SpecialtyId)) {
    return { page: 'exams', specialtyId: parts[1] as SpecialtyId };
  }
  if (parts[0] === 'competences' && parts[1] && VALID_SPECIALTIES.has(parts[1] as SpecialtyId)) {
    return { page: 'competencies', specialtyId: parts[1] as SpecialtyId };
  }
  if (parts[0] === 'laboratoires' && parts[1] === 'tp' && parts[2]) {
    return { page: 'labs', labId: parts[2] };
  }
  if (parts[0] === 'laboratoires' && parts[1] && VALID_SPECIALTIES.has(parts[1] as SpecialtyId)) {
    return { page: 'labs', specialtyId: parts[1] as SpecialtyId };
  }
  if (parts[0] === 'projets' && parts[1]) {
    return { page: 'projects', labId: parts[1] };
  }
  if (parts[0] === 'certificats' && parts[1] === 'verifier' && parts[2]) {
    return { page: 'verify-certificate', certCode: parts[2].toUpperCase() };
  }

  return { page: 'not-found' };
}
