/**
 * Verb conjugation helpers: the regular ("expected") form of each person, which parts of a real
 * form are ending / stem / irregular, and grading a typed form.
 */
import { diffAgainst, grade, normalize, type GradeResult } from "./grade.ts";
import type { Verb, VerbGroup } from "./types";

export const PERSONS = [
  { es: "yo", pl: "ja" },
  { es: "tú", pl: "ty" },
  { es: "él / ella / usted", pl: "on / ona / Pan(i)" },
  { es: "nosotros/as", pl: "my" },
  { es: "vosotros/as", pl: "wy" },
  { es: "ellos / ellas / ustedes", pl: "oni / one / Państwo" },
] as const;

export const GROUP_LABEL: Record<VerbGroup, { title: string; short: string; emoji: string }> = {
  "regular-ar": { title: "Regular -ar", short: "-ar", emoji: "🟦" },
  "regular-er": { title: "Regular -er", short: "-er", emoji: "🟪" },
  "regular-ir": { title: "Regular -ir", short: "-ir", emoji: "🟩" },
  yo: { title: "Irregular yo", short: "irregular yo", emoji: "🙋" },
  "e-ie": { title: "Stem change e → ie", short: "e → ie", emoji: "🥾" },
  "o-ue": { title: "Stem change o → ue", short: "o → ue", emoji: "👢" },
  "e-i": { title: "Stem change e → i", short: "e → i", emoji: "🩴" },
  irregular: { title: "Fully irregular", short: "irregular", emoji: "🌀" },
  reflexive: { title: "Reflexive", short: "reflexive", emoji: "🪞" },
};

const REFLEXIVE = ["me", "te", "se", "nos", "os", "se"];
const ENDINGS = {
  ar: ["o", "as", "a", "amos", "áis", "an"],
  er: ["o", "es", "e", "emos", "éis", "en"],
  ir: ["o", "es", "e", "imos", "ís", "en"],
} as const;

type Conj = keyof typeof ENDINGS;

function parse(infinitive: string) {
  const reflexive = /se$/.test(infinitive) && infinitive.length > 4;
  const base = reflexive ? infinitive.slice(0, -2) : infinitive;
  const conj = base.slice(-2) as Conj;
  return { reflexive, conj: conj in ENDINGS ? conj : "ar", stem: base.slice(0, -2) };
}

/** The ending a regular verb of this type would take, e.g. ("hablar", 4) → "áis". */
export function regularEnding(infinitive: string, person: number): string {
  return ENDINGS[parse(infinitive).conj][person];
}

/** What the form would be if the verb were regular: ("tener", 0) → "teno", ("ducharse", 0) → "me ducho". */
export function regularForm(infinitive: string, person: number): string {
  const { reflexive, conj, stem } = parse(infinitive);
  const body = stem + ENDINGS[conj][person];
  return reflexive ? `${REFLEXIVE[person]} ${body}` : body;
}

/** "-ar: -o, -as, -a, -amos, -áis, -an" */
export function endingPattern(infinitive: string): string {
  const { conj } = parse(infinitive);
  return `-${conj}: ${ENDINGS[conj].map((e) => `-${e}`).join(", ")}`;
}

export type SegmentKind = "pronoun" | "stem" | "ending" | "irregular";
export interface FormSegment {
  text: string;
  kind: SegmentKind;
}

/** Split a real form into pronoun / stem / ending / irregular letters, for colour-coding. */
export function analyze(verb: Pick<Verb, "es" | "forms">, person: number): FormSegment[] {
  const form = verb.forms[person];
  const { reflexive } = parse(verb.es);
  const out: FormSegment[] = [];
  const push = (text: string, kind: SegmentKind) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ text, kind });
  };

  let body = form;
  const pron = REFLEXIVE[person] + " ";
  if (reflexive && form.startsWith(pron)) {
    push(pron, "pronoun");
    body = form.slice(pron.length);
  }
  const regular = regularForm(verb.es, person);
  const regBody = reflexive ? regular.slice(regular.indexOf(" ") + 1) : regular;
  const ending = regularEnding(verb.es, person);

  const marks: boolean[] = [];
  for (const seg of diffAgainst(regBody, body)) marks.push(...[...seg.text].map(() => seg.ok));
  const chars = [...body];
  const endsRegular = body.endsWith(ending);
  const endingStart = endsRegular ? chars.length - [...ending].length : chars.length;
  chars.forEach((ch, k) => push(ch, !marks[k] ? "irregular" : k >= endingStart ? "ending" : "stem"));
  return out;
}

export function isIrregularForm(verb: Pick<Verb, "es" | "forms">, person: number): boolean {
  return analyze(verb, person).some((s) => s.kind === "irregular");
}

const SUBJECTS = new Set([
  "yo", "tú", "tu", "él", "el", "ella", "usted", "ud", "vd",
  "nosotros", "nosotras", "vosotros", "vosotras", "ellos", "ellas", "ustedes", "uds", "/",
]);

/** Drop a leading subject pronoun the user may have typed: "yo tengo" → "tengo". */
export function stripSubject(input: string): string {
  const tokens = normalize(input).split(" ");
  while (tokens.length > 1 && SUBJECTS.has(tokens[0])) tokens.shift();
  return tokens.join(" ");
}

export interface FormGrade extends GradeResult {
  /** Reflexive verb typed without me/te/se… */
  missingPronoun?: boolean;
}

/**
 * Conjugation is graded strictly: a one-letter slip is often a different person (hablas / hablan)
 * or a missed stem change (tenes / tienes), so only accents are forgiven.
 */
export function gradeForm(input: string, verb: Pick<Verb, "es" | "forms">, person: number): FormGrade {
  const expected = verb.forms[person];
  const clean = stripSubject(input);
  const r = grade(clean, expected, { strictness: "strict", lang: "es" });
  if (!r.accepted && parse(verb.es).reflexive) {
    const body = expected.replace(/^\S+ /, "");
    if (grade(clean, body, { strictness: "strict", lang: "es" }).accepted) return { ...r, missingPronoun: true };
  }
  return r;
}
