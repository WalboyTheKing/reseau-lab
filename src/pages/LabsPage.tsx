import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode,
  FileText,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { LABS_CATALOG, SPECIALTIES } from '../data/curriculum.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { NetworkDiagram } from '../components/NetworkDiagram.tsx';
import {
  deleteFileFromStorage,
  formatFileSize,
  sanitizeStorageFileName,
  uploadFileToStorage,
} from '../lib/storage.ts';
import { AIContextPayload, AIMode, LabItem, SpecialtyId } from '../types/lms.ts';

interface LabsPageProps {
  mode: 'labs' | 'projects';
  initialLabId?: string;
  initialSpecialty?: SpecialtyId | 'all';
  onSelectLab?: (labId: string) => void;
  onOpenAI?: (mode: AIMode, context: AIContextPayload) => void;
}

export function LabsPage({
  mode,
  initialLabId,
  initialSpecialty = 'all',
  onSelectLab,
  onOpenAI,
}: LabsPageProps) {
  const { user, isAdmin, labSubmissions, courseResources, saveLabSubmission } = useLMS();
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>(initialSpecialty);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    setSpecialtyFilter(initialSpecialty);
  }, [initialSpecialty, mode]);

  const filteredLabs = useMemo(
    () =>
      LABS_CATALOG.filter((l) => {
        const matchesMode = mode === 'projects' ? l.kind === 'project' : l.kind !== 'project';
        const matchesSpec = specialtyFilter === 'all' || l.specialtyId === specialtyFilter;
        return matchesMode && matchesSpec;
      }),
    [mode, specialtyFilter]
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialLabId && filteredLabs.some((l) => l.id === initialLabId)
      ? initialLabId
      : filteredLabs[0]?.id ?? ''
  );

  useEffect(() => {
    if (initialLabId && filteredLabs.some((l) => l.id === initialLabId)) {
      setSelectedId(initialLabId);
    }
  }, [initialLabId, filteredLabs]);

  const activeLab: LabItem | undefined =
    filteredLabs.find((l) => l.id === selectedId) ?? filteredLabs[0];

  const existing = activeLab ? labSubmissions[activeLab.id] : undefined;
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean[]>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pktFiles, setPktFiles] = useState<Record<string, string>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Firebase Storage upload state
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingFile, setDeletingFile] = useState(false);

  const linkedResources = useMemo(() => {
    if (!activeLab) return [];
    return courseResources.filter((r) => r.linkedLabId === activeLab.id);
  }, [courseResources, activeLab]);

  const handleCopyCommand = async (label: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedCmd(label);
      window.setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      // Clipboard API indisponible dans certains navigateurs restreints
    }
  };

  const availableSpecialties = useMemo(() => {
    const ids = new Set(
      LABS_CATALOG.filter((l) => (mode === 'projects' ? l.kind === 'project' : l.kind !== 'project')).map(
        (l) => l.specialtyId
      )
    );
    return SPECIALTIES.filter((s) => ids.has(s.id));
  }, [mode]);

  if (!activeLab) {
    return (
      <div className="space-y-4">
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-center space-y-3 text-sm text-slate-500">
          <p>Aucun laboratoire ne correspond au filtre sélectionné.</p>
          <button
            type="button"
            onClick={() => setSpecialtyFilter('all')}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Afficher tous les laboratoires
          </button>
        </div>
      </div>
    );
  }

  const stepStates =
    checkedSteps[activeLab.id] ??
    activeLab.verificationChecklist.map((_, idx) =>
      existing ? idx < existing.completedStepsCount : false
    );
  const completedCount = stepStates.filter(Boolean).length;
  const currentNote = notes[activeLab.id] ?? existing?.evidenceNotes ?? '';
  const currentPktName = pktFiles[activeLab.id] ?? existing?.pktFileName ?? '';

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => {
      const next = [...stepStates];
      next[idx] = !next[idx];
      return { ...prev, [activeLab.id]: next };
    });
  };

  const handleDownloadTemplate = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleStorageUpload = async (file: File) => {
    setUploadError(null);
    setSavedFeedback(null);
    if (!user) {
      setUploadError(
        'Connectez-vous à votre compte RéseauLab pour téléverser un fichier dans Firebase Storage.'
      );
      return;
    }
    if (existing?.status === 'verified') {
      setUploadError('Ce TP a déjà été validé par un formateur et ne peut plus être modifié.');
      return;
    }

    const safeName = `${Date.now()}_${sanitizeStorageFileName(file.name)}`;
    const storagePath = `labs/${user.uid}/${activeLab.id}/${safeName}`;

    try {
      setUploadProgress(0);
      const uploaded = await uploadFileToStorage({
        file,
        category: 'pkt',
        storagePath,
        onProgress: (pct) => setUploadProgress(pct),
      });

      // Supprimer l'ancien fichier propriétaire s'il existe
      if (existing?.pktStoragePath && existing.pktStoragePath !== uploaded.storagePath) {
        try {
          await deleteFileFromStorage(existing.pktStoragePath);
        } catch {
          // Ne pas bloquer la mise à jour si l'ancien objet a déjà été supprimé
        }
      }

      setPktFiles((prev) => ({ ...prev, [activeLab.id]: uploaded.fileName }));
      await saveLabSubmission({
        labId: activeLab.id,
        specialtyId: activeLab.specialtyId,
        levelId: activeLab.levelId,
        status: existing?.status === 'submitted_for_review' ? 'submitted_for_review' : 'in_progress',
        completedStepsCount: completedCount,
        totalStepsCount: activeLab.verificationChecklist.length,
        evidenceNotes: currentNote,
        pktFileName: uploaded.fileName,
        pktStoragePath: uploaded.storagePath,
        pktDownloadURL: uploaded.downloadURL,
        pktFileSize: uploaded.sizeBytes,
      });

      setUploadProgress(null);
      setSavedFeedback(
        `Fichier « ${uploaded.fileName} » (${formatFileSize(uploaded.sizeBytes)}) téléversé dans Firebase Storage et associé à ce TP.`
      );
      window.setTimeout(() => setSavedFeedback(null), 5000);
    } catch (err) {
      setUploadProgress(null);
      setUploadError(
        err instanceof Error ? err.message : 'Échec du téléversement dans Firebase Storage.'
      );
    }
  };

  const handleDeleteUploadedFile = async () => {
    if (!existing?.pktStoragePath) return;
    if (!user && !isAdmin) {
      setUploadError('Vous devez être connecté pour supprimer ce fichier.');
      return;
    }
    if (existing.status === 'verified' && !isAdmin) {
      setUploadError('Impossible de supprimer un fichier d’un TP déjà validé.');
      return;
    }
    setDeletingFile(true);
    setUploadError(null);
    setSavedFeedback(null);
    try {
      await deleteFileFromStorage(existing.pktStoragePath);
      setPktFiles((prev) => ({ ...prev, [activeLab.id]: '' }));
      await saveLabSubmission({
        labId: activeLab.id,
        specialtyId: activeLab.specialtyId,
        levelId: activeLab.levelId,
        status: existing.status === 'submitted_for_review' ? 'submitted_for_review' : 'in_progress',
        completedStepsCount: completedCount,
        totalStepsCount: activeLab.verificationChecklist.length,
        evidenceNotes: currentNote,
        pktFileName: undefined,
        pktStoragePath: undefined,
        pktDownloadURL: undefined,
        pktFileSize: undefined,
      });
      setSavedFeedback('Fichier supprimé de Firebase Storage.');
      window.setTimeout(() => setSavedFeedback(null), 4000);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Impossible de supprimer le fichier.');
    } finally {
      setDeletingFile(false);
    }
  };

  const handleSave = async (status: 'in_progress' | 'submitted_for_review') => {
    setSavedFeedback(null);
    setUploadError(null);
    await saveLabSubmission({
      labId: activeLab.id,
      specialtyId: activeLab.specialtyId,
      levelId: activeLab.levelId,
      status,
      completedStepsCount: completedCount,
      totalStepsCount: activeLab.verificationChecklist.length,
      evidenceNotes: currentNote,
      pktFileName: currentPktName || undefined,
      pktStoragePath: existing?.pktStoragePath,
      pktDownloadURL: existing?.pktDownloadURL,
      pktFileSize: existing?.pktFileSize,
    });
    setSavedFeedback(
      status === 'submitted_for_review'
        ? 'Travail soumis pour relecture (la validation finale reste effectuée par un formateur).'
        : 'Progression du TP enregistrée.'
    );
    setTimeout(() => setSavedFeedback(null), 4000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {mode === 'projects' ? 'Mini-projets pratiques' : 'Laboratoires et TP Cisco Packet Tracer'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {mode === 'projects'
              ? 'Projets concrets Web et Mobile avec critères de réussite et livrables.'
              : 'Travaux pratiques guidés, plans d’adressage, scripts IOS et dépôt réel de fichiers .pkt.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setSpecialtyFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
              specialtyFilter === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Toutes
          </button>
          {availableSpecialties.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSpecialtyFilter(s.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                specialtyFilter === s.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {s.shortTitle}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Selector List */}
        <div className="lg:col-span-1 space-y-2.5">
          {filteredLabs.map((lab) => {
            const sub = labSubmissions[lab.id];
            const active = lab.id === activeLab.id;
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => {
                  setSelectedId(lab.id);
                  setSavedFeedback(null);
                  setUploadError(null);
                  onSelectLab?.(lab.id);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'border-blue-600 bg-blue-600/10 dark:bg-blue-500/15'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lab.difficulty} · {lab.durationMinutes} min
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                  {lab.title}
                </div>
                {sub && (
                  <div className={`text-xs font-medium ${
                    sub.status === 'verified'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : sub.status === 'submitted_for_review'
                      ? 'text-cyan-600 dark:text-cyan-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}>
                    {sub.status === 'verified'
                      ? 'Validé par formateur'
                      : sub.status === 'submitted_for_review'
                      ? 'En attente de revue'
                      : 'En cours'}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Lab Detail */}
        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {activeLab.difficulty} · {activeLab.durationMinutes} min estimées
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeLab.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeLab.context}
                </p>
              </div>
              {onOpenAI && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenAI('tp', {
                      specialtyTitle: SPECIALTIES.find((s) => s.id === activeLab.specialtyId)?.title,
                      labTitle: activeLab.title,
                      labObjective: activeLab.objective,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 text-blue-700 dark:text-cyan-300 text-xs font-semibold hover:bg-blue-600/15 cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Aide au TP (IA)
                </button>
              )}
            </div>

            {activeLab.requiresExternalSoftware && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {activeLab.requiresExternalSoftware} L’ouverture et la validation technique d’un fichier `.pkt` nécessitent Cisco Packet Tracer installé localement. RéseauLab ne simule pas l’exécution binaire `.pkt` dans le navigateur et ne valide jamais automatiquement un TP sans vérification réelle.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Objectif</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{activeLab.objective}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Matériel / Environnement</h3>
                <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                  {activeLab.hardwareOrEnv.map((h) => (
                    <li key={h}>· {h}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {activeLab.topologyDiagram && (
            <NetworkDiagram diagram={activeLab.topologyDiagram} />
          )}

          {activeLab.addressingPlan && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-900 dark:text-white">
                Plan d’adressage IP
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Équipement</th>
                    <th className="px-4 py-2.5 font-medium">Interface</th>
                    <th className="px-4 py-2.5 font-medium">Adresse IP</th>
                    <th className="px-4 py-2.5 font-medium">Masque</th>
                    <th className="px-4 py-2.5 font-medium">Passerelle</th>
                    <th className="px-4 py-2.5 font-medium">VLAN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {activeLab.addressingPlan.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 font-sans font-medium text-slate-900 dark:text-white">{row.device}</td>
                      <td className="px-4 py-2.5">{row.interface}</td>
                      <td className="px-4 py-2.5 text-blue-600 dark:text-cyan-400">{row.ip}</td>
                      <td className="px-4 py-2.5">{row.mask}</td>
                      <td className="px-4 py-2.5">{row.gateway}</td>
                      <td className="px-4 py-2.5">{row.vlan ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Instructions & Useful Commands */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Consignes numérotées</h3>
            <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
              {activeLab.instructions.map((step) => (
                <li key={step} className="leading-relaxed">{step}</li>
              ))}
            </ol>

            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Commandes utiles</h4>
              {activeLab.usefulCommands.map((cmd) => (
                <div key={cmd.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{cmd.label}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCommand(cmd.label, cmd.command)}
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      {copiedCmd === cmd.label ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCmd === cmd.label ? 'Copié' : 'Copier'}
                    </button>
                  </div>
                  <pre className="p-3.5 rounded-lg bg-[#080E1A] text-cyan-100 font-mono text-xs overflow-x-auto">
                    <code>{cmd.command}</code>
                  </pre>
                </div>
              ))}
            </div>

            {activeLab.pktDownloadTemplate && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-2.5 max-w-xl">
                  <FileCode className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {activeLab.pktDownloadTemplate.fileName}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeLab.pktDownloadTemplate.note}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadTemplate(
                      activeLab.pktDownloadTemplate!.fileName,
                      activeLab.pktDownloadTemplate!.startupConfig
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Télécharger le script IOS
                </button>
              </div>
            )}

            {/* Admin-uploaded Firebase Storage resources linked to this TP */}
            {linkedResources.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Ressources et fichiers Packet Tracer associés
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
                  {linkedResources.map((res) => (
                    <div key={res.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-white truncate">{res.name}</div>
                          <div className="text-slate-500 font-mono">
                            {res.format} · {formatFileSize(res.sizeBytes)}
                          </div>
                        </div>
                      </div>
                      <a
                        href={res.downloadURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Télécharger
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Checklist & Real Firebase Storage Submission */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Auto-contrôle et soumission de preuve
              </h3>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {completedCount}/{activeLab.verificationChecklist.length} vérifications cochées
              </span>
            </div>

            <div className="space-y-2.5">
              {activeLab.verificationChecklist.map((check, idx) => (
                <label key={check} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(stepStates[idx])}
                    onChange={() => toggleStep(idx)}
                    className="mt-1 rounded"
                  />
                  <span>{check}</span>
                </label>
              ))}
            </div>

            {/* Real Firebase Storage File Upload */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="lab-pkt" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Fichier .pkt, .pka, .zip ou .txt (Firebase Storage · max 15 Mo)
                </label>
                {!user && (
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">
                    Connexion requise pour le dépôt cloud
                  </span>
                )}
              </div>

              {existing?.pktDownloadURL && existing.pktFileName ? (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono font-semibold text-slate-900 dark:text-white truncate">
                      {existing.pktFileName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 font-mono">
                      {existing.pktFileName.split('.').pop()?.toUpperCase() || 'PKT'}
                      {existing.pktFileSize ? ` · ${formatFileSize(existing.pktFileSize)}` : ''} · Stocké sur Firebase Storage
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={existing.pktDownloadURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Télécharger
                    </a>
                    {(existing.status !== 'verified' || isAdmin) && (
                      <button
                        type="button"
                        disabled={deletingFile}
                        onClick={() => void handleDeleteUploadedFile()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                        aria-label="Supprimer le fichier"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="lab-pkt"
                  type="text"
                  value={currentPktName}
                  onChange={(e) => setPktFiles((prev) => ({ ...prev, [activeLab.id]: e.target.value }))}
                  placeholder="Nom de référence (ex. tp01_prenom_nom.pkt)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-xs"
                />
                <label className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold whitespace-nowrap ${
                  uploadProgress !== null || existing?.status === 'verified'
                    ? 'opacity-50 pointer-events-none'
                    : 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}>
                  <Upload className="w-3.5 h-3.5" />
                  {existing?.pktDownloadURL ? 'Remplacer le fichier' : 'Téléverser (.pkt/.zip/.txt)'}
                  <input
                    type="file"
                    accept=".pkt,.pka,.zip,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void handleStorageUpload(file);
                    }}
                  />
                </label>
              </div>

              {uploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>Téléversement vers Firebase Storage…</span>
                    <span>{uploadProgress} %</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lab-notes" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Résultats de vérification (sorties ping, show ip route, observations)
              </label>
              <textarea
                id="lab-notes"
                rows={3}
                value={currentNote}
                onChange={(e) => setNotes((prev) => ({ ...prev, [activeLab.id]: e.target.value }))}
                placeholder="Collez ici les résultats de vos tests réellement exécutés..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm font-mono"
              />
            </div>

            {savedFeedback && (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{savedFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowSolution((prev) => ({ ...prev, [activeLab.id]: !prev[activeLab.id] }))}
                className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                {showSolution[activeLab.id] ? 'Masquer la solution guidée' : 'Voir la solution détaillée'}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={existing?.status === 'verified'}
                  onClick={() => void handleSave('in_progress')}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  Enregistrer le brouillon
                </button>
                <button
                  type="button"
                  disabled={existing?.status === 'verified' || completedCount === 0}
                  onClick={() => void handleSave('submitted_for_review')}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  Soumettre pour relecture
                </button>
              </div>
            </div>

            {showSolution[activeLab.id] && (
              <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <p><strong>Solution :</strong> {activeLab.detailedSolution}</p>
                <p><strong>Erreurs fréquentes :</strong> {activeLab.commonErrors.join(' · ')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
