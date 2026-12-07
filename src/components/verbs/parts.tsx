"use client";

import { AnimatePresence, motion } from "motion/react";
import { analyze } from "@/lib/conjugate";
import { spring } from "@/lib/motion";
import type { VerbStat } from "@/lib/progress";
import type { Verb } from "@/lib/types";

const KIND_CLS = {
  pronoun: "text-ink-3",
  stem: "",
  ending: "text-blue",
  irregular: "rounded-[0.25em] bg-amber/18 px-[1px] text-amber",
} as const;

/** A conjugated form with its ending and irregular letters colour-coded. */
export function ColoredForm({ verb, person, className = "" }: { verb: Pick<Verb, "es" | "forms">; person: number; className?: string }) {
  return (
    <span className={className}>
      {analyze(verb, person).map((s, i) => (
        <span key={i} className={KIND_CLS[s.kind]}>
          {s.text}
        </span>
      ))}
    </span>
  );
}

export function FormLegend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-ink-3">
      <span>
        <span className="font-semibold text-blue">-ending</span> regular ending
      </span>
      <span>
        <span className="rounded bg-amber/18 px-1 font-semibold text-amber">ie</span> irregular / stem change
      </span>
    </div>
  );
}

export function Stars({ value, size = 16, animate = false }: { value: number; size?: number; animate?: boolean }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <motion.svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          initial={animate ? { scale: 0, rotate: -60 } : false}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ ...spring.bouncy, delay: animate ? 0.25 + i * 0.18 : 0 }}
          className={i < value ? "text-amber" : "text-line-strong"}
        >
          <path
            fill="currentColor"
            d="M12 2.8l2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 16.83l-5.5 2.89 1.05-6.12L3.1 9.27l6.15-.9L12 2.8z"
          />
        </motion.svg>
      ))}
    </span>
  );
}

export function Hearts({ lives, max = 3 }: { lives: number; max?: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${lives} lives left`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="relative inline-flex h-6 w-6 items-center justify-center">
          <span className="absolute text-[18px] opacity-25 grayscale">❤️</span>
          <AnimatePresence>
            {i < lives && (
              <motion.span
                key="h"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: [1, 1.6, 0], rotate: [0, -20, 30], opacity: [1, 1, 0] }}
                transition={{ duration: 0.45 }}
                className="absolute text-[18px]"
              >
                ❤️
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function ComboBadge({ combo }: { combo: number }) {
  return (
    <AnimatePresence>
      {combo >= 3 && (
        <motion.span
          key={combo}
          initial={{ scale: 1.5, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={spring.bouncy}
          className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-sm font-bold tabular-nums ${
            combo >= 10 ? "bg-red/12 text-red" : combo >= 5 ? "bg-amber/14 text-amber" : "bg-surface-2 text-ink-2"
          }`}
          title="Correct in a row"
        >
          🔥 {combo}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** Higher = needs more practice. Unplayed verbs sit in the middle. */
export function weakness(stat: VerbStat | undefined): number {
  if (!stat || stat.plays === 0) return 1.5;
  return stat.misses.reduce((a, b) => a + b, 0) / stat.plays + (3 - stat.stars) * 0.6;
}

export function needsWork(stat: VerbStat | undefined): boolean {
  return !!stat && stat.plays > 0 && weakness(stat) >= 1.2;
}

export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Random pick, biased towards verbs that need work, avoiding the most recent ones. */
export function pickWeighted(verbs: Verb[], stats: Record<string, VerbStat>, avoid: string[] = []): Verb {
  const pool = verbs.length > avoid.length ? verbs.filter((v) => !avoid.includes(v.id)) : verbs;
  const weights = pool.map((v) => 0.6 + weakness(stats[v.id]));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function starsFor(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes === 1) return 2;
  if (mistakes <= 3) return 1;
  return 0;
}
