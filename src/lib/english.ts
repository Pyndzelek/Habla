"use client";

/**
 * English-speaker mode (Settings → "I speak", default English).
 *
 * The app is built around a "native language" slot called `pl`. For English speakers we swap the
 * English text into that slot when a set or verb has it, so every study mode works unchanged.
 * Sets without English (everything but the crash-course `core-*` sets) are hidden from lists.
 */

import { useMemo } from "react";
import { useSettings, type Settings } from "./progress";
import { englishSet, englishVerb, hasEnglish } from "./translate";
import type { Lang, StudySet, Verb } from "./types";

export type Native = Settings["native"];

export function useNative(): Native {
  return useSettings().native;
}

/** Label and flag of a card side for the current speaker ("pl" is the native slot). */
export function useLangNames() {
  const native = useNative();
  return useMemo(
    () => ({
      label: { es: "Spanish", pl: native === "en" ? "English" : "Polish" } as Record<Lang, string>,
      flag: { es: "🇪🇸", pl: native === "en" ? "🇬🇧" : "🇵🇱" } as Record<Lang, string>,
    }),
    [native],
  );
}

/** Sets as the current speaker sees them; English mode keeps only sets that have English. */
export function useLocalSets(sets: StudySet[], { keepAll = false } = {}): StudySet[] {
  const native = useNative();
  return useMemo(
    () => (native === "pl" ? sets : (keepAll ? sets : sets.filter(hasEnglish)).map(englishSet)),
    [native, sets, keepAll],
  );
}

export function useLocalSet(set: StudySet): StudySet {
  return useLocalSets([set], { keepAll: true })[0];
}

export function useLocalVerbs(verbs: Verb[]): Verb[] {
  const native = useNative();
  return useMemo(() => (native === "pl" ? verbs : verbs.map(englishVerb)), [native, verbs]);
}
