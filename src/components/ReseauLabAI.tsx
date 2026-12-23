import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, BookOpen, FlaskConical, HelpCircle, RotateCcw, Send, Sparkles, Target, X } from 'lucide-react';
import { AIContextPayload, AIMessage, AIMode } from '../types/lms.ts';

interface ReseauLabAIProps {
  open: boolean;
  onClose: () => void;
  defaultMode?: AIMode;
  context?: AIContextPayload;
  examActive?: boolean;
}

const MODE_META: {
  id: AIMode;
  label: string;
  description: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
  suggestions: (ctx?: AIContextPayload) => string[];
}[] = [
  {
    id: 'apprendre',
    label: 'Apprendre',
    description: 'Explication progressive avec exemples concrets.',
    placeholder: 'Ex. Explique-moi la différence entre un VLAN et un sous-réseau.',
    icon: BookOpen,
    suggestions: (ctx) =>
      ctx?.chapterTitle
        ? [
            `Résume les idées clés de « ${ctx.chapterTitle} ».`,
            'Donne-moi une analogie concrète pour mieux retenir cette notion.',
          ]
        : [
            'Explique le rôle de la passerelle par défaut avec un exemple simple.',
            'Quelle différence entre HTTP/2 et HTTP/3 ?',
          ],
  },
  {
    id: 'erreur',
    label: 'Comprendre une erreur',
    description: 'Indice progressif et analyse du malentendu.',
    placeholder: 'Décrivez votre erreur ou ce que vous aviez répondu…',
    icon: HelpCircle,
    suggestions: (ctx) =>
      ctx?.exercisePrompt
        ? [
            'Explique pourquoi mon raisonnement peut échouer sur cet exercice.',
            'Donne-moi un indice sans révéler directement la réponse finale.',
          ]
        : [
            'Pourquoi mon ping entre deux VLAN échoue malgré un trunk configuré ?',
            'Pourquoi React ne met pas à jour ma liste après push() ?',
          ],
  },
  {
    id: 'entrainer',
    label: 'S’entraîner',
    description: 'Mini-questions adaptées à votre niveau.',
    placeholder: 'Ex. Pose-moi une question VLSM niveau intermédiaire.',
    icon: Target,
    suggestions: () => [
      'Pose-moi 2 questions rapides sur les masques CIDR /24 à /30.',
      'Propose un mini-cas de dépannage Cisco IOS.',
    ],
  },
  {
    id: 'reviser',
    label: 'Réviser',
    description: 'Synthèse structurée et pièges fréquents.',
    placeholder: 'Ex. Fais une fiche de révision sur OSPF zone 0.',
    icon: RotateCcw,
    suggestions: () => [
      'Fais une fiche de révision express sur TCP vs UDP.',
      'Quels pièges reviennent souvent en examen sur le routage statique ?',
    ],
  },
  {
    id: 'tp',
    label: 'Aide au TP',
    description: 'Méthodologie, adressage et vérifications Packet Tracer.',
    placeholder: 'Décrivez votre blocage sur le TP ou la commande à vérifier…',
    icon: FlaskConical,
    suggestions: (ctx) =>
      ctx?.labTitle
        ? [
            `Quelles commandes show vérifier en priorité pour « ${ctx.labTitle} » ?`,
            'Aide-moi à contrôler mon plan d’adressage étape par étape.',
          ]
        : [
            'Quelle checklist suivre quand DHCP ne distribue pas d’adresse derrière un routeur ?',
            'Comment vérifier un port trunk 802.1Q sur un switch Cisco ?',
          ],
  },
];

export function ReseauLabAI({
  open,
  onClose,
  defaultMode = 'apprendre',
  context,
  examActive = false,
}: ReseauLabAIProps) {
  const [mode, setMode] = useState<AIMode>(defaultMode);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ configured: boolean; model?: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode, open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean; model?: string } | null) => {
        if (active && data) {
          setStatus({ configured: Boolean(data.configured), model: data.model });
        }
      })
      .catch(() => {
        if (active) setStatus({ configured: false });
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const activeMeta = MODE_META.find((m) => m.id === mode) ?? MODE_META[0];
  const suggestions = activeMeta.suggestions(context);

  const sendMessage = async (textRaw?: string) => {
    const text = (textRaw ?? input).trim();
    if (!text || loading || examActive) return;

    setError(null);
    const userMsg: AIMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      mode,
      createdAtIso: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          message: text,
          context,
          examActive,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        setError(
          data.error ||
            'Le service RéseauLab AI est temporairement indisponible. Réessayez dans un instant.'
        );
        return;
      }

      const aiMsg: AIMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        mode,
        createdAtIso: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setError('Impossible de joindre le serveur RéseauLab AI. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="w-full max-w-md h-full bg-white dark:bg-[#0B1220] border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label="Assistant pédagogique RéseauLab AI"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                RéseauLab AI
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {context?.chapterTitle || context?.labTitle || context?.specialtyTitle || 'Tuteur pédagogique contextuel'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => { setMessages([]); setError(null); }}
                className="px-2 py-1 rounded text-[11px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Effacer
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fermer RéseauLab AI"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {MODE_META.map((m) => {
              const Icon = m.icon;
              const active = m.id === mode;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {m.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeMeta.description}</p>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {examActive && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>RéseauLab AI est désactivé pendant un examen chronométré en cours.</span>
            </div>
          )}

          {status && !status.configured && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>
                L’assistant serveur n’est pas encore configuré (`GEMINI_API_KEY` absente dans l’environnement serveur). Aucune réponse simulée n’est générée.
              </span>
            </div>
          )}

          {messages.length === 0 && !examActive && (
            <div className="space-y-3 py-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Exemples de questions pour démarrer :
              </p>
              <div className="space-y-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendMessage(s)}
                    className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] hover:border-blue-500 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'ml-6 bg-blue-600 text-white'
                  : 'mr-4 bg-slate-100 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
              }`}
            >
              {msg.text}
            </div>
          ))}

          {loading && (
            <div className="mr-4 rounded-xl px-4 py-3 bg-slate-100 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              Réflexion pédagogique en cours…
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              disabled={examActive || loading}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={activeMeta.placeholder}
              className="flex-1 resize-none px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={examActive || loading || !input.trim()}
              className="p-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white cursor-pointer shrink-0"
              aria-label="Envoyer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Réponses assistées par IA : vérifiez toujours les commandes IOS et calculs critiques avant mise en production.
          </p>
        </form>
      </aside>
    </div>
  );
}
