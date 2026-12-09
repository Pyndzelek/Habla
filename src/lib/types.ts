export type Lang = "es" | "pl";

export type Accent = "blue" | "purple" | "green";

export interface Card {
  /** Stable id — never change it once published, progress is keyed by it. */
  id: string;
  es: string;
  pl: string;
  /** English translation, used in place of `pl` for English speakers (core sets). */
  en?: string;
  /** Additional accepted answers per language. */
  alt?: Partial<Record<Lang | "en", string[]>>;
  /** Disambiguation shown under the prompt, per prompt language (e.g. być → "stan, położenie"). */
  hint?: Partial<Record<Lang | "en", string>>;
  /** Short hint shown after answering (grammar, register, gender…). */
  note?: string;
  /** Replaces `note` for English speakers when the note mentions Polish. */
  note_en?: string;
  example?: { es: string; pl: string; en?: string };
}

export interface StudySet {
  slug: string;
  title: string;
  description: string;
  emoji: string;
  accent: Accent;
  unit?: string;
  cards: Card[];
}

export type SetSummary = Omit<StudySet, "cards"> & {
  cardCount: number;
  /** Every card has an English translation. */
  english: boolean;
  cardIds: string[];
};

/** Which side is shown as the prompt. "es-pl": Spanish prompt, answer in Polish. */
export type Direction = "es-pl" | "pl-es";
export type DirectionSetting = Direction | "mixed";

export const LANG_LABEL: Record<Lang, string> = { es: "Spanish", pl: "Polish" };
export const LANG_FLAG: Record<Lang, string> = { es: "🇪🇸", pl: "🇵🇱" };

export function promptLang(d: Direction): Lang {
  return d === "es-pl" ? "es" : "pl";
}
export function answerLang(d: Direction): Lang {
  return d === "es-pl" ? "pl" : "es";
}

// --- verb conjugation ----------------------------------------------------------

export const VERB_GROUPS = ["regular-ar", "regular-er", "regular-ir", "yo", "e-ie", "o-ue", "e-i", "irregular", "reflexive"] as const;
export type VerbGroup = (typeof VERB_GROUPS)[number];

export interface Verb {
  /** Stable id — progress is keyed by it. */
  id: string;
  es: string;
  pl: string;
  group: VerbGroup;
  tense: "presente";
  /** yo, tú, él, nosotros, vosotros, ellos — in that order. */
  forms: string[];
  pl_forms: string[];
  /** English infinitive ("to get up"); English forms are generated from it. */
  en?: string;
  note?: string;
  note_en?: string;
}

// --- exam practice -------------------------------------------------------------

/** uso + escrita make up the mock exam; unidad5 and practica are practice only. */
export type ExamPart = "uso" | "escrita" | "unidad5" | "practica";
/** exam = printed on the sheet · fill = our stand-in for a part missing from the photos · extra = practice only */
export type ExamSource = "exam" | "fill" | "extra";

interface ExamItemBase {
  /** Stable id within its section — progress is keyed by `section:id`. */
  id: string;
  source: ExamSource;
  /** Grammar tip shown after answering. */
  note?: string;
}

/** Free answer, checked by the user against model answers. */
export interface OpenItem extends ExamItemBase {
  kind: "open";
  prompt: string;
  models: string[];
  /** Automatic hints: "uses desayuno" is ticked when any of `any` appears in the answer. */
  checks?: { label: string; any: string[] }[];
}

/** Given an answer, write the question. */
export interface AskItem extends ExamItemBase {
  kind: "ask";
  answer: string;
  accepted: string[];
}

/** Text with one or more `___` blanks. */
export interface GapItem extends ExamItemBase {
  kind: "gap";
  text: string;
  /** One per blank; ` / ` separates alternatives. */
  answers: string[];
  /** Shown next to the sentence, e.g. "(encantar)". */
  hint?: string;
  /** Word bank for this item (e.g. verbs of a passage, some unused). */
  bank?: string[];
}

export interface ChoiceItem extends ExamItemBase {
  kind: "choice";
  /** Contains one `___`. */
  text: string;
  options: string[];
  answer: number;
  /** Show options in the given order (e.g. este / ese / aquel). */
  keepOrder?: boolean;
}

/** "Mis padres / encantar / ver series" → full sentence. */
export interface BuildItem extends ExamItemBase {
  kind: "build";
  prompt: string;
  accepted: string[];
}

/** Picture → noun with its article. */
export interface PictureItem extends ExamItemBase {
  kind: "picture";
  /** Emoji, or `svg:<name>` for a drawn icon. */
  icon: string;
  answer: string;
  alt?: string[];
}

/** Put the words on the drawing. */
export interface LabelItem extends ExamItemBase {
  kind: "label";
  figure: "house";
  words: string[];
}

/** Analogue clock → the time in words. */
export interface ClockItem extends ExamItemBase {
  kind: "clock";
  /** "h:mm", 12-hour, minutes in steps of 5. */
  time: string;
}

export interface WritingItem extends ExamItemBase {
  kind: "writing";
  prompt: string;
  to?: string;
  subject?: string;
  start?: string;
  points: string[];
  min: number;
  max: number;
  phrases?: string[];
  models: string[];
}

export type ExamItem = OpenItem | AskItem | GapItem | ChoiceItem | BuildItem | PictureItem | LabelItem | ClockItem | WritingItem;
export type ExamItemKind = ExamItem["kind"];

export interface ExamSection {
  id: string;
  /** As printed: "1", "IV", "U5·I". */
  number: string;
  part: ExamPart;
  /** Instruction as printed (Spanish). */
  title: string;
  /** What to do, in English. */
  en: string;
  /** Points in the real exam (0 for Unidad 5 exercises). */
  points: number;
  /** Grammar refresher. */
  tip?: string;
  /** Reference words shown with every item (e.g. tener / hay / estar). */
  bank?: string[];
  figure?: "family";
  example?: string;
  /** Items per practice round (default 10). */
  round?: number;
  items: ExamItem[];
}

export interface Exam {
  title: string;
  sections: ExamSection[];
}
