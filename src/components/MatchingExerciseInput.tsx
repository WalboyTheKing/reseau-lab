import { useMemo } from 'react';
import { ExerciseItem } from '../types/lms.ts';

interface MatchingExerciseInputProps {
  item: ExerciseItem;
  value: string;
  disabled?: boolean;
  showCorrection?: boolean;
  onChange: (nextValue: string) => void;
}

function deterministicShuffleIndices(seed: string, length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash ^= i + 17;
    hash = Math.imul(hash, 16777619);
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure the order is not trivially identical when length >= 2
  if (arr.length >= 2 && arr.every((v, idx) => v === idx)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function MatchingExerciseInput({
  item,
  value,
  disabled = false,
  showCorrection = false,
  onChange,
}: MatchingExerciseInputProps) {
  const pairs = item.matchingPairs ?? [];

  const rightOrder = useMemo(
    () => deterministicShuffleIndices(item.id, pairs.length),
    [item.id, pairs.length]
  );

  const currentMap = useMemo(() => {
    const map = new Map<number, number>();
    if (!value) return map;
    for (const entry of value.split(',')) {
      const [lStr, rStr] = entry.trim().split(':');
      if (lStr !== undefined && rStr !== undefined && lStr !== '' && rStr !== '') {
        const l = Number(lStr);
        const r = Number(rStr);
        if (!Number.isNaN(l) && !Number.isNaN(r)) {
          map.set(l, r);
        }
      }
    }
    return map;
  }, [value]);

  const handleSelect = (leftIdx: number, rawRightIdx: string) => {
    const next = new Map(currentMap);
    if (rawRightIdx === '') {
      next.delete(leftIdx);
    } else {
      next.set(leftIdx, Number(rawRightIdx));
    }
    const serialized = Array.from(next.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([l, r]) => `${l}:${r}`)
      .join(',');
    onChange(serialized);
  };

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Sélectionnez la correspondance exacte pour chaque élément de gauche.
      </p>
      <div className="space-y-2">
        {pairs.map((pair, leftIdx) => {
          const selectedRight = currentMap.has(leftIdx) ? String(currentMap.get(leftIdx)) : '';
          const isPairCorrect = selectedRight !== '' && Number(selectedRight) === leftIdx;

          return (
            <div
              key={`${item.id}-left-${leftIdx}`}
              className={`grid grid-cols-1 md:grid-cols-2 gap-2.5 items-center rounded-lg border p-3 ${
                showCorrection
                  ? isPairCorrect
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-red-500/50 bg-red-500/5'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#080E1A]'
              }`}
            >
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                {pair.left}
              </div>
              <select
                disabled={disabled}
                value={selectedRight}
                onChange={(e) => handleSelect(leftIdx, e.target.value)}
                aria-label={`Association pour ${pair.left}`}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-75"
              >
                <option value="">Choisir une correspondance…</option>
                {rightOrder.map((rightIdx) => (
                  <option key={`${item.id}-right-${rightIdx}`} value={String(rightIdx)}>
                    {pairs[rightIdx].right}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
