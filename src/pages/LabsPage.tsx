import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Download, FileCode, Upload } from 'lucide-react';
import { LABS_CATALOG, SPECIALTIES } from '../data/curriculum.ts';
import { useLMS } from '../context/LMSContext.tsx';
import { NetworkDiagram } from '../components/NetworkDiagram.tsx';
import { LabItem, SpecialtyId } from '../types/lms.ts';

interface LabsPageProps {
  mode: 'labs' | 'projects';
  initialLabId?: string;
  initialSpecialty?: SpecialtyId | 'all';
}

export function LabsPage({ mode, initialLabId, initialSpecialty = 'all' }: LabsPageProps) {
  const { labSubmissions, saveLabSubmission } = useLMS();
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

  const activeLab: LabItem | undefined =
    filteredLabs.find((l) => l.id === selectedId) ?? filteredLabs[0];

  const existing = activeLab ? labSubmissions[activeLab.id] : undefined;
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean[]>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pktFiles, setPktFiles] = useState<Record<string, string>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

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

  const handleSave = async (status: 'in_progress' | 'submitted_for_review') => {
    setSavedFeedback(null);
    await saveLabSubmission({
      labId: activeLab.id,
      specialtyId: activeLab.specialtyId,
      levelId: activeLab.levelId,
      status,
      completedStepsCount: completedCount,
      totalStepsCount: activeLab.verificationChecklist.length,
      evidenceNotes: currentNote,
      pktFileName: currentPktName || undefined,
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
              : 'Travaux pratiques guidés, plans d’adressage, scripts IOS et soumission de vérifications.'}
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
                onClick={() => { setSelectedId(lab.id); setSavedFeedback(null); }}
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
            <div className="space-y-2">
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

            {activeLab.requiresExternalSoftware && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {activeLab.requiresExternalSoftware} RéseauLab ne simule pas l’exécution binaire `.pkt` dans le navigateur et ne valide jamais automatiquement un TP sans vérification réelle.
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
          </div>

          {/* Checklist & Honest Verification Submission */}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label htmlFor="lab-pkt" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Référence de fichier .pkt / dépôt (optionnel)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="lab-pkt"
                    type="text"
                    value={currentPktName}
                    onChange={(e) => setPktFiles((prev) => ({ ...prev, [activeLab.id]: e.target.value }))}
                    placeholder="Ex. tp01_prenom_nom.pkt"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Choisir
                    <input
                      type="file"
                      accept=".pkt,.txt,.zip,.md"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setPktFiles((prev) => ({ ...prev, [activeLab.id]: file.name }));
                      }}
                    />
                  </label>
                </div>
              </div>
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
                <CheckCircle2 className="w-4 h-4" />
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
