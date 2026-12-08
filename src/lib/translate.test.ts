import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { grade } from "./grade.ts";
import { englishCard, englishForms } from "./translate.ts";
import type { Card, Verb } from "./types.ts";

const dir = path.join(process.cwd(), "content", "sets");
const sets = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { slug: string; cards: Card[] });

test("every English card accepts its own English answer and alternatives", () => {
  for (const s of sets) {
    for (const raw of s.cards) {
      if (!raw.en) continue;
      const c = englishCard(raw);
      for (const answer of [raw.en, ...(raw.alt?.en ?? [])]) {
        const r = grade(answer, c.pl, { alts: c.alt?.pl, lang: "pl", strictness: "strict" });
        assert.equal(r.verdict, "correct", `${s.slug}:${raw.id} rejects "${answer}"`);
      }
    }
  }
});

test("the crash-course sets are fully translated to English", () => {
  for (const s of sets.filter((s) => s.slug.startsWith("core-"))) {
    for (const c of s.cards) assert.ok(c.en, `${s.slug}:${c.id} has no "en"`);
  }
});

test("English verb forms", () => {
  assert.deepEqual(englishForms("to be (who / what someone is like)"), ["I am", "you are", "he/she is", "we are", "you all are", "they are"]);
  assert.equal(englishForms("to have")[2], "he/she has");
  assert.equal(englishForms("to go")[2], "he/she goes");
  assert.equal(englishForms("to study")[2], "he/she studies");
  assert.equal(englishForms("to play")[2], "he/she plays");
  assert.equal(englishForms("to get up")[2], "he/she gets up");
  assert.equal(englishForms("to be called")[0], "I am called");
  assert.equal(englishForms("can / be able to")[2], "he/she can");
  assert.equal(englishForms("to know (facts, how to)")[1], "you know");
  const verbs = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "verbs.json"), "utf8")) as Verb[];
  for (const v of verbs) assert.ok(v.en, `verb "${v.id}" has no "en"`);
});
