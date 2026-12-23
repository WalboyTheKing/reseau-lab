import { ArrowLeft, Compass } from 'lucide-react';
import { AppPage } from '../types/lms.ts';

interface NotFoundPageProps {
  onNavigate: (page: AppPage) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="max-w-lg mx-auto py-16 text-center space-y-5">
      <Compass className="w-10 h-10 text-blue-600 dark:text-cyan-400 mx-auto" />
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Page introuvable (404)
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        L’adresse demandée ne correspond à aucun cours, laboratoire ou espace de RéseauLab.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Accueil
        </button>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
        >
          Ouvrir le catalogue
        </button>
      </div>
    </div>
  );
}
