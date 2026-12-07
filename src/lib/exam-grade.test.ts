import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  checkHits,
  clockAnswers,
  gradeAsk,
  gradeBlank,
  gradeBuild,
  gradeClock,
  gradePicture,
  scoreItem,
  sectionPoints,
  wordCount,
} from "./exam-grade.ts";
import type { Exam, ExamItem } from "./types";

test("gaps forgive accents but not grammar", () => {
  assert.equal(gradeBlank("están", "están").verdict, "correct");
  assert.equal(gradeBlank("estan", "están").verdict, "accent");
  assert.ok(gradeBlank("estan", "están").ok);
  assert.ok(!gradeBlank("tu", "tus").ok);
  assert.ok(!gradeBlank("le gusta", "les gusta").ok);
  assert.ok(gradeBlank("Hay", "hay").ok);
  assert.ok(gradeBlank("nos da lástima", "nos da pena / nos da lástima").ok);
});

test("questions accept any listed form and small typos", () => {
  assert.ok(gradeAsk("¿De dónde eres?", ["¿De dónde eres?", "¿De dónde es usted?"]).ok);
  assert.ok(gradeAsk("de donde es usted", ["¿De dónde eres?", "¿De dónde es usted?"]).ok);
  assert.ok(gradeAsk("Cuantos años tienes", ["¿Cuántos años tienes?"]).ok);
  assert.ok(!gradeAsk("¿Dónde vives?", ["¿Cuántos años tienes?"]).ok);
});

test("built sentences are strict about agreement", () => {
  const acc = ["A mis padres les encanta ver series en Netflix."];
  assert.ok(gradeBuild("A mis padres les encanta ver series en Netflix", acc).ok);
  assert.ok(!gradeBuild("A mis padres les encantan ver series en Netflix", acc).ok);
  const opt = ["(A nosotros) nos gusta ir a la playa, tomar el sol y nadar."];
  assert.ok(gradeBuild("Nos gusta ir a la playa, tomar el sol y nadar.", opt).ok);
  assert.ok(gradeBuild("A nosotros nos gusta ir a la playa tomar el sol y nadar", opt).ok);
});

test("pictures need the right article", () => {
  assert.ok(gradePicture("la leche", "la leche").ok);
  const missing = gradePicture("leche", "la leche");
  assert.ok(!missing.ok);
  assert.match(missing.message ?? "", /article/);
  const wrong = gradePicture("el leche", "la leche");
  assert.ok(!wrong.ok);
  assert.match(wrong.message ?? "", /feminine/);
  assert.ok(gradePicture("el lapiz", "el lápiz").ok);
  assert.ok(gradePicture("el veterinario", "la veterinaria", ["el veterinario"]).ok);
  assert.ok(gradePicture("el boli", "el bolígrafo", ["el boli"]).ok);
  assert.ok(!gradePicture("el coche", "la bicicleta").ok);
});

test("clock answers", () => {
  assert.deepEqual(clockAnswers("1:00"), ["es la una"]);
  assert.deepEqual(clockAnswers("3:15"), ["son las tres y cuarto", "son las tres y quince"]);
  assert.deepEqual(clockAnswers("10:30"), ["son las diez y media", "son las diez y treinta"]);
  assert.deepEqual(clockAnswers("7:45"), ["son las ocho menos cuarto", "son las siete y cuarenta y cinco"]);
  assert.deepEqual(clockAnswers("12:40"), ["es la una menos veinte", "son las doce y cuarenta"]);
  assert.ok(gradeClock("Son las nueve y cuarto de la mañana.", "9:15").ok);
  assert.ok(gradeClock("Es la una en punto", "1:00").ok);
  assert.ok(!gradeClock("son las doce y cuarto", "2:15").ok);
  assert.ok(!gradeClock("son las una", "1:00").ok);
});

test("open-answer checks and word count", () => {
  assert.deepEqual(checkHits("Normalmente desayuno café.", [{ label: "", any: ["desayuno"] }, { label: "", any: ["ceno"] }]), [true, false]);
  assert.deepEqual(checkHits("El ordenador está en la mesa", [{ label: "", any: ["esta"] }]), [true]);
  assert.equal(wordCount("Hola, Lucía:\nMe llamo Marek — y tengo 22 años."), 9);
});

test("section points round to halves", () => {
  assert.equal(sectionPoints(5, [1, 1, 0.5, 0, 1]), 3.5);
  assert.equal(sectionPoints(10, []), 0);
});

// --- content ---------------------------------------------------------------------

const exam = JSON.parse(fs.readFileSync(new URL("../../content/exam.json", import.meta.url), "utf8")) as Exam;

function perfectValue(item: ExamItem): string[] {
  switch (item.kind) {
    case "gap":
      return item.answers.map((a) => a.split(" / ")[0]);
    case "choice":
      return [String(item.answer)];
    case "ask":
    case "build":
      return [item.accepted[0].replace(/[()]/g, "")];
    case "picture":
      return [item.answer];
    case "clock":
      return [clockAnswers(item.time)[0]];
    case "label":
      return item.words;
    case "open":
      return [item.models[0]];
    case "writing":
      return [item.models[0]];
  }
}

test("every item accepts its own answer", () => {
  for (const s of exam.sections) {
    for (const item of s.items) {
      const marks = item.kind === "writing" ? item.points.map(() => true) : [true];
      const r = scoreItem(item, perfectValue(item), marks);
      assert.equal(r.score, 1, `${s.id}/${item.id}: ${JSON.stringify(r.parts.filter((p) => !p.ok))}`);
    }
  }
});

test("open-item model answers pass their own checks", () => {
  for (const s of exam.sections)
    for (const item of s.items)
      if (item.kind === "open" && item.checks)
        for (const m of item.models)
          assert.ok(checkHits(m, item.checks).every(Boolean), `${s.id}/${item.id}: "${m}"`);
});
