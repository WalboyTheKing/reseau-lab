import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Download, ExternalLink, Search, ShieldAlert, XCircle } from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { AppPage, CertificateRecord, ExamResult } from '../types/lms.ts';
import { buildVerificationUrl, generateCertificatePdf } from '../utils/certificatePdf.ts';

interface CertificatesPageProps {
  onNavigate: (page: AppPage, opts?: { certCode?: string }) => void;
}

export function CertificatesPage({ onNavigate }: CertificatesPageProps) {
  const { user, examResults, certificates, issueCertificateFromExam } = useLMS();
  const [issuingId, setIssuingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifyInput, setVerifyInput] = useState('');

  const eligibleExams: ExamResult[] = examResults.filter(
    (r) => r.format === 'final' && r.passed
  );

  const handleIssue = async (exam: ExamResult) => {
    setError(null);
    setIssuingId(exam.id);
    try {
      const cert = await issueCertificateFromExam(exam);
      await generateCertificatePdf(cert);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de générer l’attestation.');
    } finally {
      setIssuingId(null);
    }
  };

  const handleDownload = async (cert: CertificateRecord) => {
    setDownloadingId(cert.id);
    try {
      await generateCertificatePdf(cert);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleGoVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = verifyInput.trim().toUpperCase();
    if (cleaned) onNavigate('verify-certificate', { certCode: cleaned });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Attestations de réussite
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Générez une attestation PDF avec identifiant unique et QR code de vérification après la réussite d’un <strong>examen final</strong>. Ces documents attestent votre réussite sur RéseauLab (ce ne sont pas des accréditations officielles Cisco).
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Verify any certificate code */}
      <form
        onSubmit={handleGoVerify}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            placeholder="Vérifier un code d’attestation (ex. RL-AB12-CD34-EF)"
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-xs uppercase"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          Vérifier l’authenticité
        </button>
      </form>

      {/* Issued certificates */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Mes attestations émises ({certificates.length})
        </h2>
        {certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-8 text-sm text-slate-500">
            Aucune attestation émise pour le moment. Réussissez un examen au format <strong>Examen final</strong> ci-dessous pour débloquer votre attestation PDF vérifiable.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-blue-600 dark:text-cyan-400">{cert.code}</div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {cert.trainingTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cert.specialtyTitle} · {cert.levelTitle} · Score : {cert.percentage} %
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${
                      cert.status === 'valid'
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-500/10 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {cert.status === 'valid' ? 'Valide' : 'Révoquée'}
                  </span>
                </div>

                <div className="text-xs text-slate-500">
                  Émise le {new Date(cert.issuedAtIso).toLocaleDateString('fr-FR')} pour <strong>{cert.recipientName}</strong>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={downloadingId === cert.id}
                    onClick={() => void handleDownload(cert)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {downloadingId === cert.id ? 'Génération…' : 'Télécharger le PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('verify-certificate', { certCode: cert.code })}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Page de vérification
                  </button>
                </div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  {buildVerificationUrl(cert.code)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Eligible passed final exams */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Examens finaux réussis éligibles ({eligibleExams.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            Passer un examen final
          </button>
        </div>

        {!user && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
            Connectez-vous à votre compte RéseauLab pour enregistrer et vérifier vos attestations en ligne.
          </div>
        )}

        {eligibleExams.length === 0 ? (
          <p className="text-sm text-slate-500">
            Aucun examen final réussi pour le moment. Lancez une évaluation au format « Examen final » et atteignez le seuil requis.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
            {eligibleExams.map((exam) => {
              const issued = certificates.find((c) => c.examResultId === exam.id);
              return (
                <div key={exam.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{exam.title}</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      Score : {exam.percentage} % ({exam.score}/{exam.maxScore} pts) · {new Date(exam.createdAtIso).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  {issued ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Émise ({issued.code})
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!user || issuingId === exam.id}
                      onClick={() => void handleIssue(exam)}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      {issuingId === exam.id ? 'Création…' : 'Émettre et télécharger le PDF'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

interface VerifyCertificatePageProps {
  initialCode?: string;
  onNavigate: (page: AppPage, opts?: { certCode?: string }) => void;
}

export function VerifyCertificatePage({ initialCode = '', onNavigate }: VerifyCertificatePageProps) {
  const { verifyCertificateByCode } = useLMS();
  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(Boolean(initialCode));
  const [result, setResult] = useState<CertificateRecord | null>(null);

  useEffect(() => {
    if (!initialCode) return;
    setCodeInput(initialCode);
    setLoading(true);
    setSearched(true);
    void verifyCertificateByCode(initialCode)
      .then((res) => setResult(res))
      .finally(() => setLoading(false));
  }, [initialCode, verifyCertificateByCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) return;
    onNavigate('verify-certificate', { certCode: cleaned });
    setLoading(true);
    setSearched(true);
    try {
      const res = await verifyCertificateByCode(cleaned);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Vérification d’attestation RéseauLab
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Saisissez l’identifiant unique figurant sur une attestation PDF RéseauLab pour vérifier son statut en direct dans Firestore.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="Ex. RL-AB12-CD34-EF"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] font-mono text-sm uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          {loading ? 'Vérification…' : 'Vérifier'}
        </button>
      </form>

      {searched && !loading && (
        <div
          className={`rounded-xl border p-6 space-y-4 ${
            !result
              ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A]'
              : result.status === 'valid'
              ? 'border-emerald-500/40 bg-emerald-500/5 dark:bg-[#0C1F1C]'
              : 'border-red-500/40 bg-red-500/5 dark:bg-[#231218]'
          }`}
        >
          {!result ? (
            <div className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
              <XCircle className="w-6 h-6 text-slate-400 shrink-0" />
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">Attestation introuvable</h2>
                <p className="text-sm mt-1">
                  Aucun enregistrement ne correspond au code <span className="font-mono">{codeInput.toUpperCase()}</span>.
                </p>
              </div>
            </div>
          ) : result.status === 'revoked' ? (
            <div className="flex items-start gap-3 text-red-700 dark:text-red-300">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <div>
                <h2 className="font-semibold">Attestation révoquée</h2>
                <p className="text-sm mt-1">
                  L’attestation <span className="font-mono">{result.code}</span> a été révoquée par l’administration RéseauLab.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                Attestation valide et authentifiée
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Titulaire</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{result.recipientName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Code unique</dt>
                  <dd className="font-mono text-slate-900 dark:text-white">{result.code}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Évaluation validée</dt>
                  <dd className="font-medium text-slate-900 dark:text-white">{result.trainingTitle}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Spécialité / Niveau</dt>
                  <dd className="text-slate-700 dark:text-slate-300">{result.specialtyTitle} · {result.levelTitle}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Score obtenu</dt>
                  <dd className="font-mono text-slate-900 dark:text-white">{result.percentage} % ({result.score}/{result.maxScore} pts)</dd>
                </div>
              </dl>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                Émise le {new Date(result.issuedAtIso).toLocaleDateString('fr-FR')} par {result.issuer}. Ce document atteste une réussite sur la plateforme RéseauLab uniquement.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
