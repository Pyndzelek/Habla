/**
 * Grading for exam-style items. Built on the forgiving grader in grade.ts, but stricter where the
 * exam tests grammar: gaps and sentences forgive accents only (gusta ≠ gustan), pictures need the
 * right article (EL / LA), and the time is checked against every way of saying it.
 */
import { answerVariants, grade, normalize, stripAccents, type DiffSegment, type GradeResult, type Verdict } from "./grade.ts";
import type { ExamItem, ExamSection, LabelItem, OpenItem, WritingItem } from "./types";
import { HOUSE_SPOTS } from "./exam-figures.ts";

/** One answer per blank / input; choice = option index as a string; label = word id per spot. */
export type ItemValue = string[];

export interface PartResult {
  ok: boolean;
  verdict: Verdict;
  given: string;
  expected: string;
  diff?: DiffSegment[];
  /** Short explanation (wrong article, missing accent…). */
  message?: string;
}

export interface ItemResult {
  /** 0–1 */
  score: number;
  parts: PartResult[];
}

export const BLANK = "___";

export function blankCount(text: string): number {
  return text.split(BLANK).length - 1;
}

export function isSelfCheck(item: ExamItem): item is OpenItem | WritingItem {
  return item.kind === "open" || item.kind === "writing";
}

/** How many inputs an item has. */
export function valueSize(item: ExamItem): number {
  if (item.kind === "gap") return item.answers.length;
  if (item.kind === "label") return item.words.length;
  return 1;
}

export function emptyValue(item: ExamItem): ItemValue {
  return new Array<string>(valueSize(item)).fill("");
}

export function isAnswered(item: ExamItem, value: ItemValue): boolean {
  if (item.kind === "label") return value.some(Boolean);
  return value.some((v) => v.trim() !== "");
}

function fromGrade(r: GradeResult, given: string): PartResult {
  return {
    ok: r.accepted,
    verdict: r.verdict,
    given,
    expected: r.verdict === "wrong" ? r.expected : r.matched,
    diff: r.diff,
    message: r.verdict === "accent" ? "Mind the accents" : r.verdict === "typo" ? "Accepted with a typo" : undefined,
  };
}

/** A gap is grammar: only accents are forgiven. */
export function gradeBlank(input: string, answer: string): PartResult {
  return fromGrade(grade(input, answer, { strictness: "strict", lang: "es" }), input);
}

export function gradeAsk(input: string, accepted: string[]): PartResult {
  return fromGrade(grade(input, accepted[0], { alts: accepted.slice(1), strictness: "normal", lang: "es" }), input);
}

export function gradeBuild(input: string, accepted: string[]): PartResult {
  return fromGrade(grade(input, accepted[0], { alts: accepted.slice(1), strictness: "strict", lang: "es" }), input);
}

// --- pictures: noun + article --------------------------------------------------

const ARTICLES = ["el", "la", "los", "las"];

function splitArticle(s: string): [string, string] {
  const [first, ...rest] = s.split(" ");
  return ARTICLES.includes(first) && rest.length ? [first, rest.join(" ")] : ["", s];
}

export function gradePicture(input: string, answer: string, alts: string[] = []): PartResult {
  const user = normalize(input);
  const [art, noun] = splitArticle(user);
  const variants = answerVariants(answer, alts).map(splitArticle);

  let best: { r: GradeResult; article: string } | null = null;
  for (const [va, vn] of variants) {
    const r = grade(noun, vn, { strictness: "normal", lang: "es" });
    if (!r.accepted) continue;
    const rank = (x: { r: GradeResult; article: string }) => (x.article === art ? 0 : 1) * 10 + ["correct", "accent", "typo"].indexOf(x.r.verdict);
    const cand = { r, article: va };
    if (!best || rank(cand) < rank(best)) best = cand;
  }

  if (!best) {
    return { ok: false, verdict: "wrong", given: input, expected: answer, diff: grade(input, answer, { alts }).diff };
  }
  const full = `${best.article} ${best.r.matched}`;
  if (!art) return { ok: false, verdict: "wrong", given: input, expected: full, message: `Don't forget the article: ${full}` };
  if (art !== best.article) {
    const gender = best.article === "la" || best.article === "las" ? "feminine" : "masculine";
    return { ok: false, verdict: "wrong", given: input, expected: full, message: `Wrong article — ${best.r.matched} is ${gender}` };
  }
  return { ...fromGrade(best.r, input), expected: full };
}

// --- the time ------------------------------------------------------------------

const HOURS = ["doce", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
const PAST: Record<number, string> = { 5: "cinco", 10: "diez", 15: "cuarto", 20: "veinte", 25: "veinticinco", 30: "media" };
const DIGITAL: Record<number, string> = {
  5: "cinco", 10: "diez", 15: "quince", 20: "veinte", 25: "veinticinco", 30: "treinta",
  35: "treinta y cinco", 40: "cuarenta", 45: "cuarenta y cinco", 50: "cincuenta", 55: "cincuenta y cinco",
};

export function parseTime(time: string): { h: number; m: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 1 || h > 12 || m < 0 || m > 55 || m % 5 !== 0) return null;
  return { h, m };
}

const base = (h: number) => (h === 1 ? "es la una" : `son las ${HOURS[h]}`);

/** Every accepted way to say the time, the usual one first: "3:45" → son las cuatro menos cuarto, … */
export function clockAnswers(time: string): string[] {
  const t = parseTime(time);
  if (!t) throw new Error(`bad time "${time}"`);
  const { h, m } = t;
  const next = (h % 12) + 1;
  let out: string[];
  if (m === 0) out = [base(h)];
  else if (m <= 30) out = [`${base(h)} y ${PAST[m]}`, `${base(h)} y ${DIGITAL[m]}`];
  else out = [`${base(next)} menos ${PAST[60 - m]}`, `${base(h)} y ${DIGITAL[m]}`];
  return [...new Set(out)];
}

const TIME_TAIL = /\s+(en punto|de la mañana|de la manana|de la tarde|de la noche|de la madrugada|del mediodia|del mediodía)$/;

export function gradeClock(input: string, time: string): PartResult {
  let user = normalize(input);
  while (TIME_TAIL.test(user)) user = user.replace(TIME_TAIL, "");
  const [first, ...rest] = clockAnswers(time);
  const r = fromGrade(grade(user, first, { alts: rest, strictness: "strict", lang: "es" }), input);
  if (r.ok && !/^(es|son)\b/.test(user)) r.message = "Start with Es la una… / Son las…";
  return { ...r, given: input };
}

// --- self-checked items ----------------------------------------------------------

function plain(s: string): string {
  return ` ${stripAccents(normalize(s))} `;
}

/** Which automatic checks of an open item the answer passes. */
export function checkHits(text: string, checks: { label: string; any: string[] }[] = []): boolean[] {
  const t = plain(text);
  return checks.map((c) => c.any.some((w) => t.includes(plain(w))));
}

export function wordCount(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

// --- whole items -------------------------------------------------------------------

function labelFor(id: string): string {
  return HOUSE_SPOTS.find((s) => s.id === id)?.label ?? id;
}

function gradeLabel(item: LabelItem, value: ItemValue): PartResult[] {
  return item.words.map((w, i) => {
    const ok = value[i] === w;
    return { ok, verdict: ok ? "correct" : "wrong", given: value[i] ? labelFor(value[i]) : "", expected: labelFor(w) };
  });
}

/**
 * Score an item. Self-checked items (open, writing) need `marks`: open → [mine was right],
 * writing → one per required point.
 */
export function scoreItem(item: ExamItem, value: ItemValue, marks: boolean[] = []): ItemResult {
  let parts: PartResult[];
  switch (item.kind) {
    case "gap":
      parts = item.answers.map((a, i) => gradeBlank(value[i] ?? "", a));
      break;
    case "choice": {
      const i = value[0] === "" || value[0] === undefined ? -1 : Number(value[0]);
      const ok = i === item.answer;
      parts = [{ ok, verdict: ok ? "correct" : "wrong", given: item.options[i] ?? "", expected: item.options[item.answer] }];
      break;
    }
    case "ask":
      parts = [gradeAsk(value[0] ?? "", item.accepted)];
      break;
    case "build":
      parts = [gradeBuild(value[0] ?? "", item.accepted)];
      break;
    case "picture":
      parts = [gradePicture(value[0] ?? "", item.answer, item.alt)];
      break;
    case "clock":
      parts = [gradeClock(value[0] ?? "", item.time)];
      break;
    case "label":
      parts = gradeLabel(item, value);
      break;
    case "open": {
      const ok = !!marks[0];
      parts = [{ ok, verdict: ok ? "correct" : "wrong", given: value[0] ?? "", expected: item.models[0] }];
      break;
    }
    case "writing": {
      const words = wordCount(value[0] ?? "");
      const lengthOk = words >= item.min && words <= item.max;
      parts = [
        ...item.points.map((p, i) => ({ ok: !!marks[i], verdict: (marks[i] ? "correct" : "wrong") as Verdict, given: "", expected: p })),
        { ok: lengthOk, verdict: lengthOk ? "correct" : "wrong", given: `${words} words`, expected: `${item.min}–${item.max} words` },
      ];
      break;
    }
  }
  const score = parts.length ? parts.filter((p) => p.ok).length / parts.length : 0;
  return { score, parts };
}

/** Exam points for a section, rounded to half points. */
export function sectionPoints(points: number, scores: number[]): number {
  if (!scores.length) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(points * avg * 2) / 2;
}

/** Sections of these parts are scored in the mock exam (out of 80); the rest are practice only. */
export function isMockPart(part: ExamSection["part"]): boolean {
  return part === "uso" || part === "escrita";
}

/** Items that make up the mock exam: what's on the sheet plus our stand-ins for the missing parts. */
export function mockItems(s: ExamSection): ExamItem[] {
  return s.items.filter((i) => i.source !== "extra");
}
