/**
 * Pure helpers for English-speaker mode (see `english.ts` for the hooks): English text is swapped
 * into the `pl` "native language" slot so every study mode works unchanged.
 */

import type { Card, StudySet, Verb } from "./types";

export function hasEnglish(set: StudySet): boolean {
  return set.cards.every((c) => !!c.en);
}

export function englishCard(c: Card): Card {
  if (!c.en) return c;
  return {
    ...c,
    pl: c.en,
    alt: { ...c.alt, pl: c.alt?.en },
    hint: { ...c.hint, pl: c.hint?.en },
    note: c.note_en ?? c.note,
    example: c.example?.en ? { es: c.example.es, pl: c.example.en } : undefined,
  };
}

export function englishSet(set: StudySet): StudySet {
  return { ...set, cards: set.cards.map(englishCard) };
}

// --- verbs ----------------------------------------------------------------------

const PERSONS = ["I", "you", "he/she", "we", "you all", "they"];

function thirdPerson(word: string): string {
  if (word === "be") return "is";
  if (word === "have") return "has";
  if (word === "can") return "can";
  if (/(s|sh|ch|x|z|o)$/.test(word)) return word + "es";
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + "ies";
  return word + "s";
}

/** "to get up" → I get up, you get up, he/she gets up, … (first meaning, no brackets). */
export function englishForms(en: string): string[] {
  const base = en
    .replace(/\s*\(.*?\)/g, "")
    .split(" / ")[0]
    .replace(/^to /, "")
    .trim();
  const [head, ...rest] = base.split(" ");
  const tail = rest.length ? " " + rest.join(" ") : "";
  return PERSONS.map((p, i) => {
    let verb = head;
    if (head === "be") verb = i === 0 ? "am" : i === 2 ? "is" : "are";
    else if (i === 2) verb = thirdPerson(head);
    return `${p} ${verb}${tail}`;
  });
}

export function englishVerb(v: Verb): Verb {
  if (!v.en) return v;
  return { ...v, pl: v.en, pl_forms: englishForms(v.en), note: v.note_en ?? v.note };
}

