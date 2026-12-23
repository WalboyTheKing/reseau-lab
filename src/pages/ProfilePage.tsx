import React, { useEffect, useState } from 'react';
import { AlertCircle, Award, CheckCircle2, Mail, RefreshCw, Target } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { SPECIALTIES } from '../data/curriculum.ts';
import { AppPage, SpecialtyId } from '../types/lms.ts';

interface ProfilePageProps {
  onNavigate: (page: AppPage) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const {
    user,
    profile,
    isAdmin,
    syncMode,
    updateUserProfile,
    sendVerificationEmailToUser,
    refreshAuthUser,
  } = useLMS();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [targetSpecialty, setTargetSpecialty] = useState<SpecialtyId>(profile?.targetSpecialty ?? 'reseaux');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(profile?.weeklyGoalHours ?? 6);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saved, setSaved] = useState(false);
  const [verifMessage, setVerifMessage] = useState<string | null>(null);
  const [verifError, setVerifError] = useState<string | null>(null);
  const [sendingVerif, setSendingVerif] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setTargetSpecialty(profile.targetSpecialty);
    setWeeklyGoalHours(profile.weeklyGoalHours);
    setBio(profile.bio ?? '');
  }, [profile]);

  if (!user || !profile) {
    return (
      <div className="max-w-lg mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Profil étudiant
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Vous êtes actuellement en mode local. Connectez-vous pour enregistrer votre profil et synchroniser vos progrès.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
        >
          Se connecter
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await updateUserProfile({ displayName, targetSpecialty, weeklyGoalHours, bio });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleResendVerification = async () => {
    setVerifMessage(null);
    setVerifError(null);
    setSendingVerif(true);
    try {
      await sendVerificationEmailToUser();
      setVerifMessage('E-mail de vérification envoyé. Vérifiez votre boîte de réception et vos courriers indésirables.');
    } catch (err) {
      setVerifError(err instanceof Error ? err.message : 'Impossible d’envoyer l’e-mail de vérification.');
    } finally {
      setSendingVerif(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifMessage(null);
    setVerifError(null);
    try {
      await refreshAuthUser();
      setVerifMessage(
        user.emailVerified
          ? 'Votre adresse e-mail est confirmée.'
          : 'Adresse toujours non vérifiée. Cliquez sur le lien reçu par e-mail puis actualisez.'
      );
    } catch (err) {
      setVerifError(err instanceof Error ? err.message : 'Erreur lors de la vérification du compte.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Profil étudiant
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {profile.email} · Rôle : {isAdmin ? 'Administrateur' : 'Étudiant'} · Synchronisation : {syncMode === 'cloud' ? 'Active (Cloud Firestore)' : 'Locale'}
        </p>
      </div>

      {/* Email Verification Block */}
      <div
        className={`rounded-xl border p-5 space-y-3 ${
          user.emailVerified
            ? 'border-emerald-500/30 bg-emerald-500/5'
            : 'border-amber-500/30 bg-amber-500/5'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
            {user.emailVerified ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-500" />
            )}
            <span>
              {user.emailVerified
                ? 'Adresse e-mail vérifiée'
                : 'Adresse e-mail non vérifiée'}
            </span>
          </div>
          {!user.emailVerified && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={sendingVerif}
                onClick={() => void handleResendVerification()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                Renvoyer l’e-mail
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshVerification()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-medium cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                J’ai vérifié mon e-mail
              </button>
            </div>
          )}
        </div>
        {!user.emailVerified && (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            La vérification de votre adresse e-mail renforce la sécurité de votre compte et facilite la récupération de vos attestations.
          </p>
        )}
        {verifMessage && <p className="text-xs text-emerald-700 dark:text-emerald-300">{verifMessage}</p>}
        {verifError && <p className="text-xs text-red-600 dark:text-red-400">{verifError}</p>}
      </div>

      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Nom affiché
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="prof-spec" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Spécialité principale
            </label>
            <select
              id="prof-spec"
              value={targetSpecialty}
              onChange={(e) => setTargetSpecialty(e.target.value as SpecialtyId)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm"
            >
              {SPECIALTIES.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prof-goal" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Objectif hebdomadaire (heures)
            </label>
            <input
              id="prof-goal"
              type="number"
              min={1}
              max={60}
              value={weeklyGoalHours}
              onChange={(e) => setWeeklyGoalHours(Number(e.target.value) || 6)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-bio" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Objectif professionnel
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ex. Préparation CCNA 200-301 et développement d’applications Full-Stack."
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-500">
              <CheckCircle2 className="w-4 h-4" /> Profil mis à jour
            </span>
          ) : <span />}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
          >
            Enregistrer les modifications
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('competencies')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-blue-500/50 p-5 space-y-1.5 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Target className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            Mes compétences validées
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Consultez votre maîtrise réelle par spécialité et par évaluation.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('certificates')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-blue-500/50 p-5 space-y-1.5 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Mes attestations PDF
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Téléchargez et partagez vos attestations internes vérifiables par QR code.
          </p>
        </button>
      </div>
    </div>
  );
}
