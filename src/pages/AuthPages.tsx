import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { AppPage } from '../types/lms.ts';

interface AuthPageProps {
  mode: 'login' | 'register';
  redirectAfterAuth?: string;
  onNavigate: (page: AppPage) => void;
  onAuthSuccess?: (redirect?: string) => void;
}

export function AuthPage({ mode, redirectAfterAuth, onNavigate, onAuthSuccess }: AuthPageProps) {
  const { signInWithGoogle, signInWithEmail, registerWithEmail, sendPasswordReset } = useLMS();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const finishAuth = () => {
    if (onAuthSuccess) {
      onAuthSuccess(redirectAfterAuth);
    } else {
      onNavigate('dashboard');
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      finishAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de connexion Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (resetMode) {
        await sendPasswordReset(email);
        setInfo('Un lien de réinitialisation a été envoyé si ce compte existe.');
      } else if (mode === 'register') {
        await registerWithEmail(displayName, email, password);
        setInfo('Compte créé. Un e-mail de vérification a été envoyé à votre adresse (vérifiez vos spams).');
        window.setTimeout(() => finishAuth(), 1400);
      } else {
        await signInWithEmail(email, password);
        finishAuth();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur d’authentification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à l’accueil
        </button>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-7 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {resetMode
                ? 'Récupération du mot de passe'
                : mode === 'register'
                ? 'Créer un compte RéseauLab'
                : 'Connexion à RéseauLab'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Synchronisez votre progression, vos résultats d’examens et vos soumissions de TP sur tous vos appareils.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {!resetMode && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Continuer avec Google
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                <span>ou par e-mail</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && !resetMode && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nom complet
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex. Amine Benali"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Adresse e-mail
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="etudiant@ecole.fr"
              />
            </div>

            {!resetMode && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Mot de passe
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Minimum 6 caractères"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              {resetMode
                ? 'Envoyer le lien de réinitialisation'
                : mode === 'register'
                ? 'Créer mon compte'
                : 'Se connecter avec e-mail'}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => setResetMode((v) => !v)} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">
                  {resetMode ? 'Retour à la connexion' : 'Mot de passe oublié ?'}
                </button>
                <button type="button" onClick={() => { setResetMode(false); onNavigate('register'); }} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer font-medium">
                  Créer un compte
                </button>
              </>
            ) : (
              <button type="button" onClick={() => onNavigate('login')} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer font-medium">
                Déjà inscrit ? Se connecter
              </button>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Aucun mot de passe n’est stocké en clair côté client. L’authentification Google est prête immédiatement ; la méthode e-mail/mot de passe nécessite l’activation du fournisseur « Email/Password » dans la console Firebase Authentication.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
