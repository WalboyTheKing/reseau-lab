import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Trash2 } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import { AnnouncementItem, DifficultyLabel, LevelId, SpecialtyId } from '../types/lms.ts';

export function AdminPage() {
  const {
    isAdmin,
    chapters,
    exercises,
    announcements,
    adminUsers,
    adminLabs,
    loadAdminOverview,
    saveCustomChapter,
    deleteCustomChapter,
    saveCustomExercise,
    deleteCustomExercise,
    publishAnnouncement,
    updateLabReviewStatus,
  } = useLMS();

  const [tab, setTab] = useState<'overview' | 'chapters' | 'exercises' | 'labs' | 'announcements'>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Chapter form state
  const [chTitle, setChTitle] = useState('');
  const [chModule, setChModule] = useState('Module complémentaire');
  const [chSpec, setChSpec] = useState<SpecialtyId>('reseaux');
  const [chLevel, setChLevel] = useState<LevelId>('intermediaire');
  const [chDiff, setChDiff] = useState<DifficultyLabel>('Intermédiaire');
  const [chDuration, setChDuration] = useState(35);
  const [chSummary, setChSummary] = useState('');
  const [chContent, setChContent] = useState('');

  // Exercise form state
  const [exSpec, setExSpec] = useState<SpecialtyId>('reseaux');
  const [exLevel, setExLevel] = useState<LevelId>('fondamentaux');
  const [exType, setExType] = useState<'qcm' | 'vrai-faux' | 'texte'>('qcm');
  const [exPrompt, setExPrompt] = useState('');
  const [exOptions, setExOptions] = useState('Option A\nOption B\nOption C\nOption D');
  const [exCorrect, setExCorrect] = useState('Option A');
  const [exExpl, setExExpl] = useState('');
  const [exPoints, setExPoints] = useState(3);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState<AnnouncementItem['category']>('Nouveau cours');

  useEffect(() => {
    if (isAdmin) {
      void loadAdminOverview();
    }
  }, [isAdmin, loadAdminOverview]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-center space-y-3">
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Espace réservé aux administrateurs
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Les règles de sécurité Firestore bloquent toute modification de contenu sans rôle administrateur vérifié.
        </p>
      </div>
    );
  }

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCustomChapter({
      id: `ch_${Date.now()}`,
      specialtyId: chSpec,
      levelId: chLevel,
      moduleTitle: chModule,
      title: chTitle,
      difficulty: chDiff,
      durationMinutes: chDuration,
      summary: chSummary,
      detailedContent: chContent,
      objectives: [chSummary.slice(0, 120)],
    });
    setChTitle('');
    setChSummary('');
    setChContent('');
    notify('Chapitre publié dans Firestore et disponible immédiatement dans le catalogue.');
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = exType === 'qcm'
      ? exOptions.split('\n').map((s) => s.trim()).filter(Boolean)
      : exType === 'vrai-faux'
      ? ['Vrai', 'Faux']
      : [];
    await saveCustomExercise({
      id: `ex_${Date.now()}`,
      specialtyId: exSpec,
      levelId: exLevel,
      type: exType,
      prompt: exPrompt,
      options: opts,
      correctAnswer: exCorrect,
      explanation: exExpl,
      points: exPoints,
    });
    setExPrompt('');
    setExExpl('');
    notify('Exercice ajouté à la banque de questions.');
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await publishAnnouncement({ title: annTitle, body: annBody, category: annCat });
    setAnnTitle('');
    setAnnBody('');
    notify('Annonce publiée dans le panneau de notifications.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Administration RéseauLab
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ajoutez des cours, exercices, annonces et validez les TP soumis sans modifier le code source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {[
            { id: 'overview', label: 'Vue globale' },
            { id: 'chapters', label: 'Chapitres' },
            { id: 'exercises', label: 'Exercices' },
            { id: 'labs', label: 'Revue TP' },
            { id: 'announcements', label: 'Annonces' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Utilisateurs inscrits</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{adminUsers.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Chapitres totaux</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{chapters.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Questions en banque</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{exercises.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">TP soumis</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{adminLabs.length}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
              Annuaire des comptes
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Nom</th>
                  <th className="px-4 py-2.5">E-mail</th>
                  <th className="px-4 py-2.5">Spécialité cible</th>
                  <th className="px-4 py-2.5">Rôle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {adminUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-4 py-2.5 font-medium">{u.displayName}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{u.email}</td>
                    <td className="px-4 py-2.5 text-xs">{u.targetSpecialty}</td>
                    <td className="px-4 py-2.5 text-xs font-medium">{u.role === 'admin' ? 'Administrateur' : 'Étudiant'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'chapters' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateChapter} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Ajouter un chapitre</h2>
            <input required value={chTitle} onChange={(e) => setChTitle(e.target.value)} placeholder="Titre du chapitre" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <input required value={chModule} onChange={(e) => setChModule(e.target.value)} placeholder="Nom du module" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={chSpec} onChange={(e) => setChSpec(e.target.value as SpecialtyId)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {SPECIALTIES.map((s) => <option key={s.id} value={s.id}>{s.shortTitle}</option>)}
              </select>
              <select value={chLevel} onChange={(e) => setChLevel(e.target.value as LevelId)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.difficulty}</option>)}
              </select>
              <select value={chDiff} onChange={(e) => setChDiff(e.target.value as DifficultyLabel)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                <option value="Débutant">Débutant</option>
                <option value="Intermédiaire">Intermédiaire</option>
                <option value="Avancé">Avancé</option>
                <option value="Expert">Expert</option>
              </select>
              <input type="number" min={5} max={600} value={chDuration} onChange={(e) => setChDuration(Number(e.target.value) || 30)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-mono" />
            </div>
            <textarea required minLength={10} rows={2} value={chSummary} onChange={(e) => setChSummary(e.target.value)} placeholder="Introduction / résumé pédagogique (min. 10 caractères)" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <textarea required minLength={20} rows={5} value={chContent} onChange={(e) => setChContent(e.target.value)} placeholder="Contenu détaillé du cours (séparez les paragraphes par une ligne vide)" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer">
              Publier le chapitre
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Chapitres personnalisés (Firestore)</h2>
            {chapters.filter((c) => c.isCustom).length === 0 ? (
              <p className="text-xs text-slate-500">Aucun chapitre ajouté dynamiquement pour le moment.</p>
            ) : (
              chapters.filter((c) => c.isCustom).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{c.title}</div>
                    <div className="text-xs text-slate-500">{c.specialtyId} · {c.difficulty}</div>
                  </div>
                  <button type="button" onClick={() => void deleteCustomChapter(c.id)} className="p-2 text-slate-400 hover:text-red-500 cursor-pointer" aria-label="Supprimer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'exercises' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateExercise} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Ajouter une question</h2>
            <div className="grid grid-cols-3 gap-2">
              <select value={exSpec} onChange={(e) => setExSpec(e.target.value as SpecialtyId)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {SPECIALTIES.map((s) => <option key={s.id} value={s.id}>{s.shortTitle}</option>)}
              </select>
              <select value={exLevel} onChange={(e) => setExLevel(e.target.value as LevelId)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.difficulty}</option>)}
              </select>
              <select value={exType} onChange={(e) => setExType(e.target.value as 'qcm' | 'vrai-faux' | 'texte')} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                <option value="qcm">QCM</option>
                <option value="vrai-faux">Vrai / Faux</option>
                <option value="texte">Réponse texte</option>
              </select>
            </div>
            <textarea required minLength={5} rows={2} value={exPrompt} onChange={(e) => setExPrompt(e.target.value)} placeholder="Énoncé de la question" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            {exType === 'qcm' && (
              <textarea rows={3} value={exOptions} onChange={(e) => setExOptions(e.target.value)} placeholder="Une option par ligne" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-mono" />
            )}
            <div className="grid grid-cols-3 gap-3">
              <input required value={exCorrect} onChange={(e) => setExCorrect(e.target.value)} placeholder="Réponse exacte" className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
              <input type="number" min={1} max={50} value={exPoints} onChange={(e) => setExPoints(Number(e.target.value) || 2)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm font-mono" />
            </div>
            <textarea required minLength={5} rows={2} value={exExpl} onChange={(e) => setExExpl(e.target.value)} placeholder="Explication détaillée de la correction" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer">
              Enregistrer l’exercice
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Exercices personnalisés</h2>
            {exercises.filter((e) => e.isCustom).length === 0 ? (
              <p className="text-xs text-slate-500">Aucun exercice ajouté via l’administration.</p>
            ) : (
              exercises.filter((e) => e.isCustom).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{e.prompt}</div>
                    <div className="text-xs text-slate-500">{e.specialtyId} · {e.points} pts</div>
                  </div>
                  <button type="button" onClick={() => void deleteCustomExercise(e.id)} className="p-2 text-slate-400 hover:text-red-500 cursor-pointer" aria-label="Supprimer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'labs' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">TP</th>
                <th className="px-4 py-3">Étudiant (UID)</th>
                <th className="px-4 py-3">Fichier / Preuve</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {adminLabs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">Aucune soumission de TP pour le moment.</td></tr>
              ) : (
                adminLabs.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 font-medium">{sub.labId}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{sub.userId.slice(0, 10)}…</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-mono">{sub.pktFileName || 'Aucun fichier'}</div>
                      <div className="text-slate-500 truncate max-w-[220px]">{sub.evidenceNotes}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{sub.status}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void updateLabReviewStatus(sub.id, sub.status === 'verified' ? 'submitted_for_review' : 'verified')}
                        className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
                      >
                        {sub.status === 'verified' ? 'Remettre en revue' : 'Valider le TP'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateAnnouncement} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Publier une annonce</h2>
            <input required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Titre" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <select value={annCat} onChange={(e) => setAnnCat(e.target.value as AnnouncementItem['category'])} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm">
              <option value="Nouveau cours">Nouveau cours</option>
              <option value="Mise à jour TP">Mise à jour TP</option>
              <option value="Examen">Examen</option>
              <option value="Information">Information</option>
            </select>
            <textarea required minLength={5} rows={4} value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Message destiné aux apprenants" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer">
              Diffuser l’annonce
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Annonces actives</h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune annonce publiée.</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="text-xs text-cyan-500">{a.category}</div>
                  <div className="text-sm font-medium">{a.title}</div>
                  <p className="text-xs text-slate-500">{a.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
