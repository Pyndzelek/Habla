import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyze, gradeForm, isIrregularForm, regularForm, stripSubject } from "./conjugate.ts";

const tener = { es: "tener", forms: ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"] };
const hablar = { es: "hablar", forms: ["hablo", "hablas", "habla", "hablamos", "habláis", "hablan"] };
const ducharse = { es: "ducharse", forms: ["me ducho", "te duchas", "se ducha", "nos duchamos", "os ducháis", "se duchan"] };

test("regular forms", () => {
  assert.equal(regularForm("hablar", 4), "habláis");
  assert.equal(regularForm("comer", 3), "comemos");
  assert.equal(regularForm("vivir", 4), "vivís");
  assert.equal(regularForm("tener", 0), "teno");
  assert.equal(regularForm("ducharse", 0), "me ducho");
  assert.equal(regularForm("vestirse", 5), "se vesten");
});

test("analyze marks endings and irregular letters", () => {
  assert.deepEqual(analyze(hablar, 0), [
    { text: "habl", kind: "stem" },
    { text: "o", kind: "ending" },
  ]);
  assert.ok(!isIrregularForm(hablar, 4));
  assert.ok(isIrregularForm(tener, 0));
  assert.ok(isIrregularForm(tener, 1));
  assert.ok(!isIrregularForm(tener, 3));
  const tienes = analyze(tener, 1);
  assert.equal(tienes.map((s) => s.text).join(""), "tienes");
  assert.ok(tienes.some((s) => s.kind === "irregular" && s.text.includes("i")));
  assert.equal(tienes[tienes.length - 1].kind, "ending");
  assert.deepEqual(analyze(ducharse, 1)[0], { text: "te ", kind: "pronoun" });
  assert.ok(!isIrregularForm(ducharse, 5));
});

test("grading", () => {
  assert.equal(gradeForm("tengo", tener, 0).verdict, "correct");
  assert.equal(gradeForm("Yo tengo", tener, 0).verdict, "correct");
  assert.equal(gradeForm("teneis", tener, 4).verdict, "accent");
  assert.equal(gradeForm("teno", tener, 0).verdict, "wrong");
  assert.equal(gradeForm("tenes", tener, 1).verdict, "wrong"); // missed stem change is not a typo
  assert.equal(gradeForm("hablan", hablar, 1).verdict, "wrong"); // another person is not a typo
  assert.equal(gradeForm("me ducho", ducharse, 0).verdict, "correct");
  const noPron = gradeForm("ducho", ducharse, 0);
  assert.equal(noPron.accepted, false);
  assert.equal(noPron.missingPronoun, true);
  assert.equal(stripSubject("ellos / ellas van"), "van");
  assert.equal(stripSubject("yo"), "yo");
});

test("verbs.json: all non-irregular-group verbs follow the regular pattern", () => {
  const verbs = JSON.parse(fs.readFileSync(new URL("../../content/verbs.json", import.meta.url), "utf8"));
  for (const v of verbs) {
    if (!v.group.startsWith("regular-")) continue;
    v.forms.forEach((f: string, i: number) => assert.equal(f, regularForm(v.es, i), `${v.id} #${i}`));
  }
});
