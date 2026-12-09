import fs from "node:fs";
import path from "node:path";
import { HOUSE_IDS, SVG_ICONS } from "./exam-figures.ts";
import { blankCount, clockAnswers, isMockPart, parseTime } from "./exam-grade.ts";
import type { Exam, ExamItem, ExamSection } from "./types";

export { isMockPart, mockItems } from "./exam-grade.ts";

const FILE = path.join(process.cwd(), "content", "exam.json");

function fail(msg: string): never {
  throw new Error(`[content/exam.json] ${msg}`);
}

const PARTS = ["uso", "escrita", "unidad5", "practica"];
const SOURCES = ["exam", "fill", "extra"];
const ID = /^[a-z0-9-]+$/;

const nonEmpty = (s: unknown): s is string => typeof s === "string" && s.trim() !== "";
const strings = (a: unknown, min = 1): a is string[] => Array.isArray(a) && a.length >= min && a.every(nonEmpty);

function checkItem(item: ExamItem, where: string) {
  const need = (ok: boolean, msg: string) => ok || fail(`${where}: ${msg}`);
  switch (item.kind) {
    case "open":
      need(nonEmpty(item.prompt) && strings(item.models), `needs "prompt" and "models"`);
      item.checks?.forEach((c) => need(nonEmpty(c.label) && strings(c.any), `each check needs "label" and "any"`));
      break;
    case "ask":
      need(nonEmpty(item.answer) && strings(item.accepted), `needs "answer" and "accepted"`);
      break;
    case "gap":
      need(nonEmpty(item.text) && strings(item.answers), `needs "text" and "answers"`);
      need(blankCount(item.text) === item.answers.length, `has ${blankCount(item.text)} blanks but ${item.answers.length} answers`);
      if (item.bank) need(strings(item.bank), `"bank" must be a list of words`);
      break;
    case "choice":
      need(nonEmpty(item.text) && blankCount(item.text) === 1, `"text" needs exactly one ___`);
      need(strings(item.options, 2), `needs at least 2 "options"`);
      need(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length, `"answer" must be an option index`);
      break;
    case "build":
      need(nonEmpty(item.prompt) && strings(item.accepted), `needs "prompt" and "accepted"`);
      break;
    case "picture":
      need(nonEmpty(item.icon) && nonEmpty(item.answer), `needs "icon" and "answer"`);
      if (item.icon.startsWith("svg:")) need((SVG_ICONS as readonly string[]).includes(item.icon.slice(4)), `unknown icon ${item.icon}`);
      need(/^(el|la|los|las) /.test(item.answer), `"answer" must start with el / la / los / las`);
      break;
    case "label":
      need(item.figure === "house", `unknown figure "${item.figure}"`);
      need(strings(item.words) && item.words.every((w) => HOUSE_IDS.has(w)), `"words" must be house spots: ${[...HOUSE_IDS].join(", ")}`);
      break;
    case "clock":
      need(!!parseTime(item.time), `"time" must be h:mm (1–12, minutes in 5s)`);
      clockAnswers(item.time);
      break;
    case "writing":
      need(nonEmpty(item.prompt) && strings(item.points) && strings(item.models), `needs "prompt", "points" and "models"`);
      need(item.min > 0 && item.max >= item.min, `needs "min" ≤ "max"`);
      break;
    default:
      fail(`${where}: unknown kind "${(item as { kind: string }).kind}"`);
  }
}

function checkSection(s: ExamSection, i: number) {
  if (!nonEmpty(s.id) || !ID.test(s.id)) fail(`section #${i} has an invalid id "${s.id}"`);
  const where = `section "${s.id}"`;
  if (!nonEmpty(s.number) || !nonEmpty(s.title) || !nonEmpty(s.en)) fail(`${where} needs "number", "title" and "en"`);
  if (!PARTS.includes(s.part)) fail(`${where}: part must be one of ${PARTS.join(", ")}`);
  if (typeof s.points !== "number" || s.points < 0) fail(`${where}: "points" must be a number`);
  if (!Array.isArray(s.items) || s.items.length === 0) fail(`${where} has no items`);
  const ids = new Set<string>();
  s.items.forEach((item, k) => {
    if (!nonEmpty(item.id) || !ID.test(item.id)) fail(`${where}: item #${k} has an invalid id "${item.id}"`);
    if (ids.has(item.id)) fail(`${where}: duplicate item id "${item.id}"`);
    ids.add(item.id);
    if (!SOURCES.includes(item.source)) fail(`${where}/${item.id}: source must be one of ${SOURCES.join(", ")}`);
    checkItem(item, `${where}/${item.id}`);
  });
  if (isMockPart(s.part) && !s.items.some((it) => it.source !== "extra")) fail(`${where} has no exam items for the mock exam`);
}

let cache: Exam | null = null;

export function getExam(): Exam {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as Exam;
  if (!raw || !Array.isArray(raw.sections) || raw.sections.length === 0) fail(`needs a non-empty "sections" list`);
  const ids = new Set<string>();
  raw.sections.forEach((s, i) => {
    checkSection(s, i);
    if (ids.has(s.id)) fail(`duplicate section id "${s.id}"`);
    ids.add(s.id);
  });
  const total = raw.sections.filter((s) => isMockPart(s.part)).reduce((n, s) => n + s.points, 0);
  if (total !== 80) fail(`exam sections must add up to 80 points (got ${total})`);
  cache = raw;
  return raw;
}

