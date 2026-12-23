import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useLMS } from '../context/LMSContext.tsx';
import { getSpecialtyById } from '../data/curriculum.ts';
import { NetworkDiagram } from '../components/NetworkDiagram.tsx';
import { formatFileSize } from '../lib/storage.ts';
import { AIContextPayload, AIMode, AppPage, SpecialtyId } from '../types/lms.ts';

interface CourseReaderPageProps {
  chapterId: string;
  onNavigate: (page: AppPage, opts?: { specialtyId?: SpecialtyId; chapterId?: string }) => void;
  onOpenAI?: (mode: AIMode, context: AIContextPayload) => void;
}

export function CourseReaderPage({ chapterId, onNavigate, onOpenAI }: CourseReaderPageProps) {
  const { chapters, courseResources, progressMap, recordChapterProgress } = useLMS();
  const chapter = chapters.find((c) => c.id === chapterId) ?? chapters[0];
  const sameSpecialty = chapters.filter((c) => c.specialtyId === chapter.specialtyId);
  const currentIndex = sameSpecialty.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIndex > 0 ? sameSpecialty[currentIndex - 1] : undefined;
  const nextChapter = currentIndex >= 0 ? sameSpecialty[currentIndex + 1] : undefined;
  const specialty = getSpecialtyById(chapter.specialtyId);
  const progress = progressMap[chapter.id];

  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [revealedApp, setRevealedApp] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setRevealedApp({});
    if (!progressMap[chapter.id]) {
      void recordChapterProgress({
        chapterId: chapter.id,
        specialtyId: chapter.specialtyId,
        levelId: chapter.levelId,
        status: 'started',
        timeSpentMinutes: 2,
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [chapter.id]);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // Clipboard API indisponible dans certains contextes restreints
    }
  };

  const handleMarkCompleted = async () => {
    await recordChapterProgress({
      chapterId: chapter.id,
      specialtyId: chapter.specialtyId,
      levelId: chapter.levelId,
      status: 'completed',
      timeSpentMinutes: Math.max(5, Math.round(chapter.durationMinutes / 3)),
    });
  };

  const handleValidateQuiz = async () => {
    if (chapter.quiz.length === 0) return;
    setQuizSubmitted(true);
    const correct = chapter.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
    const scorePct = Math.round((correct / chapter.quiz.length) * 100);
    await recordChapterProgress({
      chapterId: chapter.id,
      specialtyId: chapter.specialtyId,
      levelId: chapter.levelId,
      status: scorePct >= 50 ? 'completed' : 'started',
      timeSpentMinutes: 5,
      quizScore: scorePct,
    });
  };

  const quizCorrectCount = chapter.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12">
      {/* Header & Meta */}
      <div className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <button
          type="button"
          onClick={() => onNavigate('specialty', { specialtyId: chapter.specialtyId })}
          className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {specialty.shortTitle}
        </button>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>{chapter.moduleTitle}</span>
          <span aria-hidden="true">·</span>
          <span>Difficulté : {chapter.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5" /> {chapter.durationMinutes} min estimées
          </span>
          {progress?.status === 'completed' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Chapitre validé
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight max-w-3xl">
            {chapter.title}
          </h1>
          {onOpenAI && (
            <button
              type="button"
              onClick={() =>
                onOpenAI('apprendre', {
                  specialtyTitle: specialty.title,
                  moduleTitle: chapter.moduleTitle,
                  chapterTitle: chapter.title,
                  chapterSummary: chapter.introduction.slice(0, 260),
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 text-blue-700 dark:text-cyan-300 text-xs font-semibold hover:bg-blue-600/15 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Expliquer avec l’IA
            </button>
          )}
        </div>
      </div>

      {/* Objectives & Prerequisites */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6">
        <div className="space-y-2.5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Objectifs pédagogiques
          </h2>
          <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            {chapter.objectives.map((obj) => (
              <li key={obj} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2.5 md:border-l md:border-slate-200 dark:md:border-slate-800 md:pl-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Prérequis
          </h2>
          <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            {chapter.prerequisites.map((pre) => {
              const matched = chapters.find((c) => c.id === pre);
              if (matched) {
                return (
                  <li key={pre}>
                    ·{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('course', { chapterId: matched.id })}
                      className="text-blue-600 dark:text-cyan-400 hover:underline text-left cursor-pointer"
                    >
                      {matched.title}
                    </button>
                  </li>
                );
              }
              return <li key={pre}>· {pre}</li>;
            })}
          </ul>
        </div>
      </div>

      {/* Introduction */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Introduction
        </h2>
        <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-[75ch]">
          {chapter.introduction}
        </p>
      </section>

      {/* Detailed Explanations */}
      <section className="space-y-8">
        {chapter.detailedExplanation.map((block) => (
          <div key={block.heading} className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {block.heading}
            </h2>
            {block.paragraphs.map((p, idx) => (
              <p key={idx} className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed max-w-[75ch]">
                {p}
              </p>
            ))}
            {block.bullets && block.bullets.length > 0 && (
              <ul className="space-y-2 pt-1 text-sm text-slate-700 dark:text-slate-300">
                {block.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <span className="text-blue-600 dark:text-cyan-400 font-bold">·</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      {/* Definitions */}
      {chapter.definitions.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Définitions importantes
          </h2>
          <dl className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
            {chapter.definitions.map((def) => (
              <div key={def.term} className="p-4 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-sm font-semibold text-slate-900 dark:text-white">{def.term}</dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300 mt-1 sm:mt-0 sm:col-span-2">{def.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Diagram */}
      {chapter.diagram && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Schéma explicatif
          </h2>
          <NetworkDiagram diagram={chapter.diagram} />
        </section>
      )}

      {/* Examples */}
      {chapter.examples.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Exemples pratiques
          </h2>
          {chapter.examples.map((ex, idx) => (
            <div key={ex.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{ex.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{ex.description}</p>
                </div>
                {ex.code && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(ex.code!, idx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedIdx === idx ? 'Copié' : 'Copier'}
                  </button>
                )}
              </div>
              {ex.code && (
                <pre className="p-5 overflow-x-auto bg-[#080E1A] text-cyan-100 font-mono text-xs sm:text-[13px] leading-relaxed">
                  <code>{ex.code}</code>
                </pre>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Case Study */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
        <div className="text-xs font-semibold text-blue-600 dark:text-cyan-400">Étude de cas</div>
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          {chapter.caseStudy.title}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="text-slate-900 dark:text-white">Contexte :</strong> {chapter.caseStudy.context}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="text-slate-900 dark:text-white">Analyse et résolution :</strong> {chapter.caseStudy.solution}
        </p>
      </section>

      {/* Common Errors & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Erreurs fréquentes
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {chapter.commonErrors.map((err) => (
              <li key={err} className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Résumé à retenir
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {chapter.summary.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Application Exercises */}
      {chapter.applicationExercises.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Exercices d’application
          </h2>
          {chapter.applicationExercises.map((ae, idx) => (
            <div key={ae.prompt} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{ae.prompt}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Indice : {ae.hint}</p>
              <button
                type="button"
                onClick={() => setRevealedApp((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                {revealedApp[idx] ? 'Masquer la correction' : 'Afficher la correction'}
              </button>
              {revealedApp[idx] && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 font-mono">
                  {ae.expected}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Validation Quiz */}
      {chapter.quiz.length > 0 && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                Quiz de validation du chapitre
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Votre meilleur score est enregistré dans votre tableau de bord.
              </p>
            </div>
            {quizSubmitted && (
              <span className="font-mono text-sm font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                Score : {quizCorrectCount}/{chapter.quiz.length}
              </span>
            )}
          </div>

          {quizSubmitted && (
            <div
              className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                quizCorrectCount / chapter.quiz.length >= 0.5
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
              }`}
            >
              <div className="space-y-0.5">
                <div className="text-sm font-semibold tabular-nums">
                  Résultat du quiz : {Math.round((quizCorrectCount / chapter.quiz.length) * 100)} % ({quizCorrectCount}/{chapter.quiz.length})
                </div>
                <div className="text-xs opacity-90">
                  {quizCorrectCount / chapter.quiz.length >= 0.5
                    ? 'Chapitre validé et enregistré dans votre progression.'
                    : 'Score insuffisant pour valider automatiquement — relisez les explications ci-dessous.'}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); }}
                  className="px-3.5 py-2 rounded-lg border border-current/25 text-xs font-medium cursor-pointer"
                >
                  Recommencer
                </button>
                {nextChapter && (
                  <button
                    type="button"
                    onClick={() => onNavigate('course', { chapterId: nextChapter.id })}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Chapitre suivant
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {chapter.quiz.map((q, qIdx) => {
              const selected = quizAnswers[q.id];
              const isCorrect = selected === q.correctIndex;
              return (
                <div key={q.id} className="space-y-3">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const active = selected === optIdx;
                      let stateStyle = 'border-slate-200 dark:border-slate-700 hover:border-blue-500';
                      if (quizSubmitted) {
                        if (optIdx === q.correctIndex) {
                          stateStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
                        } else if (active && !isCorrect) {
                          stateStyle = 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300';
                        }
                      } else if (active) {
                        stateStyle = 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${stateStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 p-3 rounded-lg">
                      {isCorrect ? 'Correct. ' : 'À revoir. '}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={Object.keys(quizAnswers).length < chapter.quiz.length}
                onClick={() => void handleValidateQuiz()}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Vérifier et voir mon résultat
              </button>
            </div>
          )}
        </section>
      )}

      {/* Admin-uploaded Storage Resources linked to this chapter */}
      {courseResources.filter((r) => r.linkedChapterId === chapter.id).length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Supports téléchargeables associés
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
            {courseResources
              .filter((r) => r.linkedChapterId === chapter.id)
              .map((res) => (
                <a
                  key={res.id}
                  href={res.downloadURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{res.name}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {res.format} · {formatFileSize(res.sizeBytes)}
                      </div>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-slate-400 shrink-0" />
                </a>
              ))}
          </div>
        </section>
      )}

      {/* Official Resources */}
      {chapter.resources.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Ressources officielles complémentaires
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
            {chapter.resources.map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{res.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{res.source}</div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Footer Navigation */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {prevChapter && (
            <button
              type="button"
              onClick={() => onNavigate('course', { chapterId: prevChapter.id })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Précédent
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleMarkCompleted()}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              progress?.status === 'completed'
                ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {progress?.status === 'completed' ? 'Chapitre terminé' : 'Marquer comme terminé'}
          </button>
        </div>

        {nextChapter ? (
          <button
            type="button"
            onClick={() => onNavigate('course', { chapterId: nextChapter.id })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Chapitre suivant : {nextChapter.title.slice(0, 34)}{nextChapter.title.length > 34 ? '…' : ''}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Passer un examen de synthèse
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
