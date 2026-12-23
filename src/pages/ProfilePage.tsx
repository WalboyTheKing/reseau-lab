import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { SPECIALTIES } from '../data/curriculum.ts';
import { AppPage, SpecialtyId } from '../types/lms.ts';

interface ProfilePageProps {
  onNavigate: (page: AppPage) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, profile, isAdmin, syncMode, updateUserProfile } = useLMS();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [targetSpecialty, setTargetSpecialty] = useState<SpecialtyId>(profile?.targetSpecialty ?? 'reseaux');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(profile?.weeklyGoalHours ?? 6);
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saved, setSaved] = useState(false);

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
    </div>
  );
}
