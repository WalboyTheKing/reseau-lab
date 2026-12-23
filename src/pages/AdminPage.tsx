import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLMS } from '../context/LMSContext.tsx';
import { LABS_CATALOG, LEVELS, SPECIALTIES } from '../data/curriculum.ts';
import {
  deleteFileFromStorage,
  formatFileSize,
  sanitizeStorageFileName,
  uploadFileToStorage,
} from '../lib/storage.ts';
import {
  AnnouncementItem,
  DifficultyLabel,
  LevelId,
  PublicationStatus,
  ResourceCategory,
  SpecialtyId,
} from '../types/lms.ts';

type AdminTab =
  | 'overview'
  | 'users'
  | 'enrollments'
  | 'chapters'
  | 'exercises'
  | 'labs'
  | 'resources'
  | 'certificates'
  | 'announcements';

function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const STATUS_LABELS: Record<PublicationStatus, string> = {
  draft: 'Brouillon',
  published: 'Publié',
  archived: 'Archivé',
};

export function AdminPage() {
  const {
    user,
    isAdmin,
    allChapters,
    allExercises,
    announcements,
    courseResources,
    adminUsers,
    adminLabs,
    adminCertificates,
    adminExamResults,
    adminEnrollments,
    adminStats,
    loadAdminOverview,
    saveCustomChapter,
    deleteCustomChapter,
    saveCustomExercise,
    deleteCustomExercise,
    publishAnnouncement,
    deleteAnnouncement,
    updateLabReviewStatus,
    updateUserRole,
    registerCourseResource,
    deleteCourseResource,
    updateCertificateStatus,
  } = useLMS();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<{ title: string; subtitle: string; body: string } | null>(null);

  // Chapter form state
  const [chTitle, setChTitle] = useState('');
  const [chModule, setChModule] = useState('Module complémentaire');
  const [chSpec, setChSpec] = useState<SpecialtyId>('reseaux');
  const [chLevel, setChLevel] = useState<LevelId>('intermediaire');
  const [chDiff, setChDiff] = useState<DifficultyLabel>('Intermédiaire');
  const [chDuration, setChDuration] = useState(35);
  const [chStatus, setChStatus] = useState<PublicationStatus>('draft');
  const [chSummary, setChSummary] = useState('');
  const [chContent, setChContent] = useState('');

  // Exercise form state
  const [exSpec, setExSpec] = useState<SpecialtyId>('reseaux');
  const [exLevel, setExLevel] = useState<LevelId>('fondamentaux');
  const [exType, setExType] = useState<'qcm' | 'vrai-faux' | 'texte'>('qcm');
  const [exStatus, setExStatus] = useState<PublicationStatus>('draft');
  const [exPrompt, setExPrompt] = useState('');
  const [exOptions, setExOptions] = useState('Option A\nOption B\nOption C\nOption D');
  const [exCorrect, setExCorrect] = useState('Option A');
  const [exExpl, setExExpl] = useState('');
  const [exPoints, setExPoints] = useState(3);

  // Resource upload state
  const [resCategory, setResCategory] = useState<ResourceCategory>('pdf');
  const [resLabId, setResLabId] = useState('');
  const [resChapterId, setResChapterId] = useState('');
  const [resPublic, setResPublic] = useState(true);
  const [resProgress, setResProgress] = useState<number | null>(null);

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
          Les règles de sécurité Firestore et Storage bloquent toute modification sans rôle administrateur vérifié.
        </p>
      </div>
    );
  }

  const notify = (msg: string) => {
    setErrorMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const notifyError = (err: unknown, fallback: string) => {
    setFeedback(null);
    setErrorMsg(err instanceof Error ? err.message : fallback);
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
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
        status: chStatus,
      });
      setChTitle('');
      setChSummary('');
      setChContent('');
      notify(`Chapitre enregistré avec le statut « ${STATUS_LABELS[chStatus]} ».`);
    } catch (err) {
      notifyError(err, 'Erreur lors de la sauvegarde du chapitre.');
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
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
        status: exStatus,
      });
      setExPrompt('');
      setExExpl('');
      notify(`Exercice enregistré avec le statut « ${STATUS_LABELS[exStatus]} ».`);
    } catch (err) {
      notifyError(err, 'Erreur lors de la sauvegarde de l’exercice.');
    }
  };

  const handleUploadResource = async (file: File) => {
    setErrorMsg(null);
    const safeName = `${Date.now()}_${sanitizeStorageFileName(file.name)}`;
    const storagePath =
      resCategory === 'image'
        ? `course-images/${safeName}`
        : `resources/${resCategory}/${safeName}`;
    try {
      setResProgress(0);
      const uploaded = await uploadFileToStorage({
        file,
        category: resCategory,
        storagePath,
        onProgress: (pct) => setResProgress(pct),
      });
      await registerCourseResource({
        name: uploaded.fileName,
        format: uploaded.format,
        sizeBytes: uploaded.sizeBytes,
        storagePath: uploaded.storagePath,
        downloadURL: uploaded.downloadURL,
        category: resCategory,
        linkedLabId: resLabId || undefined,
        linkedChapterId: resChapterId || undefined,
        isPublic: resPublic,
      });
      setResProgress(null);
      notify(`Ressource « ${uploaded.fileName} » (${formatFileSize(uploaded.sizeBytes)}) ajoutée.`);
    } catch (err) {
      setResProgress(null);
      notifyError(err, 'Échec du téléversement de la ressource.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await publishAnnouncement({ title: annTitle, body: annBody, category: annCat });
      setAnnTitle('');
      setAnnBody('');
      notify('Annonce publiée dans le panneau de notifications.');
    } catch (err) {
      notifyError(err, 'Impossible de publier l’annonce.');
    }
  };

  const customChapters = allChapters.filter((c) => c.isCustom);
  const customExercises = allExercises.filter((e) => e.isCustom);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Administration RéseauLab
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Statistiques Firestore réelles, rôles, CMS (brouillon/publié/archivé), Firebase Storage, TP et attestations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAdminOverview()}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Actualiser les données
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
          {[
            { id: 'overview', label: 'Vue & stats' },
            { id: 'users', label: `Utilisateurs (${adminUsers.length})` },
            { id: 'enrollments', label: `Inscriptions (${adminEnrollments.length})` },
            { id: 'chapters', label: 'Chapitres' },
            { id: 'exercises', label: 'Exercices' },
            { id: 'labs', label: `Revue TP (${adminLabs.length})` },
            { id: 'resources', label: `Storage (${courseResources.length})` },
            { id: 'certificates', label: `Attestations (${adminCertificates.length})` },
            { id: 'announcements', label: 'Annonces' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as AdminTab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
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

      {errorMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Utilisateurs inscrits</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{adminStats?.totalUsers ?? adminUsers.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Moyenne examens</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">
                {adminStats?.avgExamScore !== null && adminStats?.avgExamScore !== undefined ? `${adminStats.avgExamScore} %` : '—'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {adminStats?.passedExamResults ?? 0}/{adminStats?.totalExamResults ?? 0} réussis
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Tentatives d’exercices</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{adminStats?.totalExerciseAttempts ?? 0}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {adminStats?.correctExerciseAttempts ?? 0} correctes
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5">
              <div className="text-xs text-slate-500">Chapitres complétés (total)</div>
              <div className="font-mono text-2xl font-bold mt-1 tabular-nums">{adminStats?.totalCompletedChapters ?? 0}</div>
            </div>
          </div>

          {/* Real Firestore Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Chapitres complétés et examens par spécialité (Firestore)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={adminStats?.bySpecialty ?? []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="completedChapters" name="Chapitres terminés" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="examCount" name="Examens passés" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Apprenants en difficulté (&lt; 60 %)
              </h2>
              {!adminStats || adminStats.strugglingUsers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aucun compte sous le seuil de 60 % dans les résultats Firestore actuels.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {adminStats.strugglingUsers.map((su) => (
                    <div key={su.uid} className="pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white truncate">{su.displayName}</span>
                        <span className="font-mono text-red-500 tabular-nums">{su.avgScore} %</span>
                      </div>
                      <div className="text-slate-500 font-mono truncate">{su.email} · {su.attemptsCount} tentative(s)</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* CSV Exports */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Exports CSV administrateur</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'reseaulab_utilisateurs.csv',
                    ['UID', 'Nom', 'Email', 'Rôle', 'Spécialité'],
                    adminUsers.map((u) => [u.uid, u.displayName, u.email, u.role, u.targetSpecialty])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Utilisateurs
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'reseaulab_resultats_examens.csv',
                    ['UID', 'Titre', 'Spécialité', 'Score', 'Max', 'Pourcentage', 'Réussi', 'Date'],
                    adminExamResults.map((r) => [
                      r.userId,
                      r.title,
                      r.specialtyId,
                      r.score,
                      r.maxScore,
                      r.percentage,
                      r.passed ? 'Oui' : 'Non',
                      r.createdAtIso,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Examens
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'reseaulab_attestations.csv',
                    ['Code', 'Bénéficiaire', 'Formation', 'Score %', 'Statut', 'Date'],
                    adminCertificates.map((c) => [
                      c.code,
                      c.recipientName,
                      c.trainingTitle,
                      c.percentage,
                      c.status,
                      c.issuedAtIso,
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Attestations
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
            Gestion des utilisateurs et rôles
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Nom</th>
                <th className="px-4 py-2.5">E-mail</th>
                <th className="px-4 py-2.5">Spécialité cible</th>
                <th className="px-4 py-2.5">Rôle</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {adminUsers.map((u) => {
                const isSelf = u.uid === user?.uid;
                return (
                  <tr key={u.uid}>
                    <td className="px-4 py-2.5 font-medium">{u.displayName}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{u.email}</td>
                    <td className="px-4 py-2.5 text-xs">{u.targetSpecialty}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      {u.role === 'admin' ? 'Administrateur' : 'Étudiant'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={async () => {
                          try {
                            const nextRole = u.role === 'admin' ? 'student' : 'admin';
                            await updateUserRole(u.uid, nextRole);
                            notify(`Rôle de ${u.displayName} mis à jour : ${nextRole === 'admin' ? 'Administrateur' : 'Étudiant'}.`);
                          } catch (err) {
                            notifyError(err, 'Impossible de modifier le rôle.');
                          }
                        }}
                        className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        {isSelf ? 'Votre compte' : u.role === 'admin' ? 'Rétrograder étudiant' : 'Promouvoir admin'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'enrollments' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {SPECIALTIES.map((sp) => {
              const list = adminEnrollments.filter((e) => e.specialtyId === sp.id);
              const graduated = list.filter((e) => e.status === 'completed').length;
              return (
                <div key={sp.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 space-y-1">
                  <div className="text-xs text-slate-500 truncate">{sp.title}</div>
                  <div className="font-mono text-2xl font-bold tabular-nums">{list.length}</div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {graduated} diplômé(s)
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold">Suivi des élèves inscrits par filière</span>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    'reseaulab_inscriptions.csv',
                    ['UID', 'Nom', 'Email', 'Filière', 'Statut', 'Date inscription', 'Date réussite'],
                    adminEnrollments.map((enr) => {
                      const u = adminUsers.find((usr) => usr.uid === enr.userId);
                      return [
                        enr.userId,
                        u?.displayName ?? '—',
                        u?.email ?? '—',
                        SPECIALTIES.find((s) => s.id === enr.specialtyId)?.title ?? enr.specialtyId,
                        enr.status === 'completed' ? 'Diplômé' : 'En cours',
                        enr.enrolledAtIso,
                        enr.completedAtIso ?? '',
                      ];
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Exporter CSV
              </button>
            </div>
            {adminEnrollments.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">
                Aucune inscription de filière enregistrée pour le moment.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Élève</th>
                    <th className="px-4 py-2.5">E-mail</th>
                    <th className="px-4 py-2.5">Filière</th>
                    <th className="px-4 py-2.5">Statut</th>
                    <th className="px-4 py-2.5">Certificat</th>
                    <th className="px-4 py-2.5">Inscrit le</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminEnrollments.map((enr) => {
                    const student = adminUsers.find((usr) => usr.uid === enr.userId);
                    const spTitle = SPECIALTIES.find((s) => s.id === enr.specialtyId)?.shortTitle ?? enr.specialtyId;
                    const cert = adminCertificates.find(
                      (c) => c.userId === enr.userId && c.specialtyId === enr.specialtyId && c.status === 'valid'
                    );
                    return (
                      <tr key={enr.id}>
                        <td className="px-4 py-2.5 font-medium">{student?.displayName ?? enr.userId}</td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{student?.email ?? '—'}</td>
                        <td className="px-4 py-2.5 text-xs">{spTitle}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold">
                          {enr.status === 'completed' || cert ? (
                            <span className="text-emerald-600 dark:text-emerald-400">Diplômé</span>
                          ) : (
                            <span className="text-blue-600 dark:text-cyan-400">En cours</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500">
                          {cert ? cert.code : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">
                          {new Date(enr.enrolledAtIso).toLocaleDateString('fr-FR')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'chapters' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateChapter} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Ajouter un chapitre (CMS)</h2>
            <input required value={chTitle} onChange={(e) => setChTitle(e.target.value)} placeholder="Titre du chapitre" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <input required value={chModule} onChange={(e) => setChModule(e.target.value)} placeholder="Nom du module" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
              <select value={chStatus} onChange={(e) => setChStatus(e.target.value as PublicationStatus)} className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-medium">
                <option value="draft">Statut : Brouillon</option>
                <option value="published">Statut : Publié</option>
                <option value="archived">Statut : Archivé</option>
              </select>
            </div>
            <textarea required minLength={10} rows={2} value={chSummary} onChange={(e) => setChSummary(e.target.value)} placeholder="Introduction / résumé pédagogique (min. 10 caractères)" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <textarea required minLength={20} rows={5} value={chContent} onChange={(e) => setChContent(e.target.value)} placeholder="Contenu détaillé du cours (séparez les paragraphes par une ligne vide)" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm" />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer">
                Enregistrer le chapitre
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewItem({
                    title: chTitle || 'Prévisualisation du chapitre',
                    subtitle: `${chSpec} · ${chDiff} · ${STATUS_LABELS[chStatus]}`,
                    body: `${chSummary}\n\n${chContent}`,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Prévisualiser
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Chapitres personnalisés (Firestore)</h2>
            {customChapters.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun chapitre ajouté dynamiquement pour le moment.</p>
            ) : (
              customChapters.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{c.title}</div>
                    <div className="text-xs text-slate-500">
                      {c.specialtyId} · {c.difficulty} · <span className="font-semibold">{STATUS_LABELS[c.status ?? 'published']}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          title: c.title,
                          subtitle: `${c.specialtyId} · ${c.difficulty} · ${STATUS_LABELS[c.status ?? 'published']}`,
                          body: `${c.introduction}\n\n${c.detailedExplanation.map((b) => b.paragraphs.join('\n')).join('\n\n')}`,
                        })
                      }
                      className="p-2 text-slate-400 hover:text-blue-500 cursor-pointer"
                      aria-label="Prévisualiser"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => void deleteCustomChapter(c.id)} className="p-2 text-slate-400 hover:text-red-500 cursor-pointer" aria-label="Supprimer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'exercises' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateExercise} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Ajouter une question (CMS)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select value={exSpec} onChange={(e) => setExSpec(e.target.value as SpecialtyId)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {SPECIALTIES.map((s) => <option key={s.id} value={s.id}>{s.shortTitle}</option>)}
              </select>
              <select value={exLevel} onChange={(e) => setExLevel(e.target.value as LevelId)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.difficulty}</option>)}
              </select>
              <select value={exType} onChange={(e) => setExType(e.target.value as 'qcm' | 'vrai-faux' | 'texte')} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs">
                <option value="qcm">QCM</option>
                <option value="vrai-faux">Vrai / Faux</option>
                <option value="texte">Texte</option>
              </select>
              <select value={exStatus} onChange={(e) => setExStatus(e.target.value as PublicationStatus)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs font-medium">
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
                <option value="archived">Archivé</option>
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
            {customExercises.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun exercice ajouté via l’administration.</p>
            ) : (
              customExercises.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{e.prompt}</div>
                    <div className="text-xs text-slate-500">
                      {e.specialtyId} · {e.points} pts · <span className="font-semibold">{STATUS_LABELS[e.status ?? 'published']}</span>
                    </div>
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
                    <td className="px-4 py-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono">{sub.pktFileName || 'Aucun fichier'}</span>
                        {sub.pktFileSize ? (
                          <span className="text-slate-400 font-mono">({formatFileSize(sub.pktFileSize)})</span>
                        ) : null}
                        {sub.pktDownloadURL && (
                          <a
                            href={sub.pktDownloadURL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-cyan-400 hover:underline font-medium"
                          >
                            <Download className="w-3 h-3" /> Télécharger
                          </a>
                        )}
                      </div>
                      <div className="text-slate-500 truncate max-w-[260px]">{sub.evidenceNotes}</div>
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

      {tab === 'resources' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Téléverser une ressource (Firebase Storage)</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-slate-500">
                Catégorie
                <select
                  value={resCategory}
                  onChange={(e) => setResCategory(e.target.value as ResourceCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs text-slate-900 dark:text-white"
                >
                  <option value="pdf">Document PDF (max 20 Mo)</option>
                  <option value="pkt">Modèle Packet Tracer .pkt (max 15 Mo)</option>
                  <option value="support">Support pédagogique (max 20 Mo)</option>
                  <option value="image">Image de cours (max 5 Mo)</option>
                </select>
              </label>

              <label className="space-y-1 text-xs text-slate-500">
                Associer à un TP (optionnel)
                <select
                  value={resLabId}
                  onChange={(e) => setResLabId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Aucun TP</option>
                  {LABS_CATALOG.map((l) => (
                    <option key={l.id} value={l.id}>{l.id} — {l.title.slice(0, 34)}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs text-slate-500">
              Associer à un chapitre (optionnel)
              <select
                value={resChapterId}
                onChange={(e) => setResChapterId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-xs text-slate-900 dark:text-white"
              >
                <option value="">Aucun chapitre</option>
                {allChapters.map((c) => (
                  <option key={c.id} value={c.id}>{c.id} — {c.title.slice(0, 42)}</option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={resPublic}
                onChange={(e) => setResPublic(e.target.checked)}
                className="rounded"
              />
              Visible par tous les apprenants
            </label>

            <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold ${resProgress !== null ? 'opacity-50 pointer-events-none' : 'cursor-pointer hover:border-blue-500'}`}>
              <Upload className="w-4 h-4" />
              Choisir un fichier et téléverser
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleUploadResource(file);
                }}
              />
            </label>

            {resProgress !== null && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>Envoi en cours…</span>
                  <span>{resProgress} %</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-600 transition-all" style={{ width: `${resProgress}%` }} />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Ressources stockées</h2>
            {courseResources.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune ressource téléversée dans Firebase Storage.</p>
            ) : (
              courseResources.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">{r.name}</div>
                    <div className="text-slate-500 font-mono">
                      {r.format} · {formatFileSize(r.sizeBytes)}
                      {r.linkedLabId ? ` · TP: ${r.linkedLabId}` : ''}
                      {r.linkedChapterId ? ` · Ch: ${r.linkedChapterId}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a href={r.downloadURL} target="_blank" rel="noopener noreferrer" className="p-2 text-blue-600 dark:text-cyan-400" aria-label="Télécharger">
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteFileFromStorage(r.storagePath);
                        } catch {
                          // Continuer pour nettoyer la référence Firestore si l'objet est déjà absent
                        }
                        try {
                          await deleteCourseResource(r);
                          notify('Ressource supprimée.');
                        } catch (err) {
                          notifyError(err, 'Erreur lors de la suppression.');
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-red-500 cursor-pointer"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Bénéficiaire</th>
                <th className="px-4 py-3">Formation</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {adminCertificates.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">Aucune attestation émise pour le moment.</td></tr>
              ) : (
                adminCertificates.map((c) => (
                  <tr key={c.code}>
                    <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
                    <td className="px-4 py-3">{c.recipientName}</td>
                    <td className="px-4 py-3 text-xs">{c.trainingTitle}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{c.percentage} %</td>
                    <td className={`px-4 py-3 text-xs font-semibold ${c.status === 'valid' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                      {c.status === 'valid' ? 'Valide' : 'Révoquée'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateCertificateStatus(c.code, c.status === 'valid' ? 'revoked' : 'valid');
                            notify(`Attestation ${c.code} ${c.status === 'valid' ? 'révoquée' : 'rétablie'}.`);
                          } catch (err) {
                            notifyError(err, 'Impossible de modifier le statut.');
                          }
                        }}
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        {c.status === 'valid' ? 'Révoquer' : 'Rétablir'}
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
                <div key={a.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-cyan-500">{a.category}</div>
                    <div className="text-sm font-medium">{a.title}</div>
                    <p className="text-xs text-slate-500">{a.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteAnnouncement(a.id).then(() => notify('Annonce supprimée.'))}
                    className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    aria-label="Supprimer l'annonce"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewItem(null)}>
          <div className="max-w-2xl w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] p-6 space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-blue-600 dark:text-cyan-400">{previewItem.subtitle}</div>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">{previewItem.title}</h3>
              </div>
              <button type="button" onClick={() => setPreviewItem(null)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {previewItem.body || 'Aucun contenu saisi.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
