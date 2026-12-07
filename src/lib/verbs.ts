import fs from "node:fs";
import path from "node:path";
import { VERB_GROUPS, type Verb } from "./types";

const FILE = path.join(process.cwd(), "content", "verbs.json");

function fail(msg: string): never {
  throw new Error(`[content/verbs.json] ${msg}`);
}

let cache: Verb[] | null = null;

export function getAllVerbs(): Verb[] {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as Verb[];
  if (!Array.isArray(raw) || raw.length === 0) fail("must be a non-empty array");
  const ids = new Set<string>();
  raw.forEach((v, i) => {
    if (!v.id || !/^[a-z0-9-]+$/.test(v.id)) fail(`verb #${i} has an invalid id "${v.id}"`);
    if (ids.has(v.id)) fail(`duplicate verb id "${v.id}"`);
    ids.add(v.id);
    if (!v.es || !v.pl) fail(`verb "${v.id}" needs "es" and "pl"`);
    if (!(VERB_GROUPS as readonly string[]).includes(v.group)) fail(`verb "${v.id}": group must be one of ${VERB_GROUPS.join(", ")}`);
    if (v.tense !== "presente") fail(`verb "${v.id}": unknown tense "${v.tense}"`);
    for (const key of ["forms", "pl_forms"] as const) {
      const f = v[key];
      if (!Array.isArray(f) || f.length !== 6 || f.some((x) => typeof x !== "string" || !x.trim()))
        fail(`verb "${v.id}": "${key}" needs exactly 6 non-empty strings (yo … ellos)`);
    }
  });
  cache = raw;
  return raw;
}
