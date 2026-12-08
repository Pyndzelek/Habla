"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { endingPattern, GROUP_LABEL, gradeForm, PERSONS, type FormGrade } from "@/lib/conjugate";
import { spring } from "@/lib/motion";
import { useSettings } from "@/lib/progress";
import { sfx } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import type { Verb } from "@/lib/types";
import { Button, IconButton } from "../ui/Button";
import { Kbd } from "../ui/controls";
import { IconCheck, IconLightbulb, IconSpeaker, IconX } from "../ui/icons";
import { AccentKeys, Diff } from "../study/TypedQuestion";
import { ColoredForm } from "./parts";

type RowStatus = "ok" | "accent" | "wrong";
interface RowResult {
  status: RowStatus;
  typed: string;
}

export interface TableOutcome {
  /** Wrong answers + hints used. */
  mistakes: number;
  /** Persons answered wrong or with a hint. */
  missed: number[];
}

export function ConjugationTable({
  verb,
  onAnswer,
  onComplete,
  frozen = false,
}: {
  verb: Verb;
  /** Called once per person, on the first attempt. */
  onAnswer: (correct: boolean, person: number) => void;
  onComplete: (o: TableOutcome) => void;
  /** Stop accepting input (e.g. game over). */
  frozen?: boolean;
}) {
  const settings = useSettings();
  const [results, setResults] = useState<(RowResult | null)[]>(() => Array(6).fill(null));
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<"answer" | "retype">("answer");
  const [input, setInput] = useState("");
  const [retype, setRetype] = useState("");
  const [typed, setTyped] = useState("");
  const [lastGrade, setLastGrade] = useState<FormGrade | null>(null);
  const [hinted, setHinted] = useState<boolean[]>(() => Array(6).fill(false));
  const inputRef = useRef<HTMLInputElement>(null);
  const [scope, animate] = useAnimate();
  const done = active >= 6;

  useEffect(() => {
    if (!done && !frozen) inputRef.current?.focus({ preventScroll: true });
  }, [active, phase, done, frozen]);

  const shake = () => {
    const row = scope.current?.querySelector("[data-active-row]");
    if (row) void animate(row, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.4 });
  };

  const advance = (nextResults: (RowResult | null)[]) => {
    const next = active + 1;
    setActive(next);
    setPhase("answer");
    setInput("");
    setRetype("");
    setTyped("");
    setLastGrade(null);
    if (next >= 6) {
      const missed = nextResults.flatMap((r, i) => (r?.status === "wrong" || hinted[i] ? [i] : []));
      setTimeout(() => onComplete({ mistakes: missed.length, missed }), 650);
    }
  };

  const submit = (dontKnow = false) => {
    if (done || frozen || phase !== "answer") return;
    if (!dontKnow && !input.trim()) return shake();
    const g = dontKnow ? null : gradeForm(input, verb, active);
    if (g?.accepted) {
      const status: RowStatus = g.verdict === "correct" ? "ok" : "accent";
      const nextResults = results.map((r, i) => (i === active ? { status, typed: input } : r));
      setResults(nextResults);
      if (status === "ok") sfx.correct();
      else sfx.almost();
      if (settings.autoSpeak) speak(verb.forms[active], "es", 1);
      onAnswer(true, active);
      advance(nextResults);
    } else {
      sfx.wrong();
      shake();
      setTyped(dontKnow ? "" : input);
      setLastGrade(g ?? gradeForm("", verb, active));
      setPhase("retype");
      if (settings.autoSpeak) speak(verb.forms[active], "es");
      onAnswer(false, active);
    }
  };

  const submitRetype = () => {
    if (frozen) return;
    if (!gradeForm(retype, verb, active).accepted) {
      sfx.wrong();
      return shake();
    }
    sfx.pop();
    const nextResults = results.map((r, i) => (i === active ? { status: "wrong" as const, typed } : r));
    setResults(nextResults);
    advance(nextResults);
  };

  const takeHint = () => {
    if (done || hinted[active]) return;
    sfx.tap();
    setHinted((h) => h.map((x, i) => (i === active ? true : x)));
    inputRef.current?.focus();
  };

  const insert = (ch: string) => {
    const el = inputRef.current;
    const value = phase === "answer" ? input : retype;
    const set = phase === "answer" ? setInput : setRetype;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    set(value.slice(0, start) + ch + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const group = GROUP_LABEL[verb.group];

  return (
    <div ref={scope}>
      {/* Verb card */}
      <div className="flex flex-col items-center text-center">
        <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink-3">
          {group.emoji} {group.short} · presente
        </span>
        <div className="mt-3 flex items-center gap-1">
          <h1 className="font-display text-5xl font-bold tracking-[-0.03em] sm:text-6xl">{verb.es}</h1>
          <IconButton label="Listen" onClick={() => speak(verb.es, "es")}>
            <IconSpeaker />
          </IconButton>
        </div>
        <p className="mt-1 text-lg text-ink-3">{verb.pl}</p>
      </div>

      {/* Table */}
      <div className="mt-7 overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {PERSONS.map((p, i) => {
          const r = results[i];
          const isActive = i === active && !done;
          return (
            <div
              key={i}
              data-active-row={isActive ? "" : undefined}
              className={`grid grid-cols-[6.5rem_1fr] items-center gap-3 border-line px-4 py-3 sm:grid-cols-[10rem_1fr] sm:px-5 ${
                i > 0 ? "border-t" : ""
              } ${isActive ? "bg-blue/[0.04]" : ""}`}
            >
              <div className={`min-w-0 transition-opacity ${!r && !isActive ? "opacity-45" : ""}`}>
                <div className="truncate text-[15px] font-semibold sm:text-base">{p.es}</div>
                <div className="truncate text-[13px] text-ink-3">{verb.pl_forms[i]}</div>
              </div>

              <div className="min-w-0">
                {r ? (
                  <DoneRow verb={verb} person={i} result={r} />
                ) : isActive ? (
                  <ActiveRow
                    phase={phase}
                    value={phase === "answer" ? input : retype}
                    onChange={phase === "answer" ? setInput : setRetype}
                    onEnter={phase === "answer" ? () => submit() : submitRetype}
                    inputRef={inputRef}
                    expected={verb.forms[i]}
                    grade={lastGrade}
                    typed={typed}
                    disabled={frozen}
                  />
                ) : (
                  <div className="h-3 w-28 rounded-full bg-surface-2" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hint */}
      <AnimatePresence>
        {!done && hinted[active] && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex gap-2 rounded-[1.1rem] bg-amber/10 px-4 py-3 text-[14px] leading-snug text-ink-2">
              <IconLightbulb size={17} className="mt-0.5 shrink-0 text-amber" />
              <div>
                <div className="font-semibold text-ink">{endingPattern(verb.es)}</div>
                {verb.note && <div className="mt-0.5">{verb.note}</div>}
                <div className="mt-0.5">
                  Starts with <b className="text-ink">{hintStart(verb.forms[active])}…</b>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!done && !frozen && (
        <>
          <AccentKeys onKey={insert} />
          <div className="mt-5 flex items-center justify-between gap-3 max-sm:gap-2">
            {phase === "answer" ? (
              <div className="flex gap-1">
                <Button variant="ghost" onClick={takeHint} disabled={hinted[active]}>
                  <IconLightbulb size={17} /> Hint
                </Button>
                <Button variant="ghost" onClick={() => submit(true)}>
                  Don&apos;t know
                </Button>
              </div>
            ) : (
              <span className="text-sm font-medium text-ink-3">Type it once to lock it in</span>
            )}
            <Button variant="primary" size="lg" onClick={phase === "answer" ? () => submit() : submitRetype} className="min-w-32 shrink-0 max-sm:min-w-0 max-sm:px-6">
              {phase === "answer" ? "Check" : "Continue"}
              <span className="ml-1 hidden opacity-70 sm:inline">
                <Kbd>↵</Kbd>
              </span>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/** Letter highlights help with near-misses; for a completely different word they're just noise. */
function closeEnough(g: FormGrade, expected: string) {
  const wrong = g.diff.filter((d) => !d.ok).reduce((n, d) => n + d.text.length, 0);
  return wrong / Math.max(1, expected.length) <= 0.4;
}

/** "me despierto" → "me desp", "tienes" → "ti" */
function hintStart(form: string): string {
  const m = form.match(/^((?:\S+ )?)(.*)$/)!;
  return m[1] + m[2].slice(0, Math.max(1, Math.floor(m[2].length / 3)));
}

function DoneRow({ verb, person, result }: { verb: Verb; person: number; result: RowResult }) {
  const tone = result.status === "ok" ? "bg-green" : result.status === "accent" ? "bg-amber" : "bg-red";
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={spring.snappy}
      className="flex items-center gap-3"
    >
      <div className="min-w-0 flex-1">
        {result.status === "wrong" && result.typed && (
          <div className="truncate text-sm text-ink-3 line-through decoration-red/60">{result.typed}</div>
        )}
        <ColoredForm verb={verb} person={person} className="text-xl font-semibold tracking-tight sm:text-2xl" />
        {result.status === "accent" && <div className="text-xs font-semibold text-amber">Mind the accent</div>}
      </div>
      <motion.span
        initial={{ scale: 0, rotate: -45 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={spring.bouncy}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${tone}`}
      >
        {result.status === "wrong" ? <IconX size={15} strokeWidth={3} /> : <IconCheck size={16} strokeWidth={3} />}
      </motion.span>
    </motion.div>
  );
}

function ActiveRow({
  phase,
  value,
  onChange,
  onEnter,
  inputRef,
  expected,
  grade,
  typed,
  disabled,
}: {
  phase: "answer" | "retype";
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  expected: string;
  grade: FormGrade | null;
  typed: string;
  disabled: boolean;
}) {
  const wrong = phase === "retype";
  return (
    <div>
      <AnimatePresence initial={false}>
        {wrong && grade && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="overflow-hidden"
          >
            <div className="mb-2 rounded-xl bg-red/10 px-3 py-2">
              {typed && <div className="text-sm text-ink-3 line-through decoration-red/60">{typed}</div>}
              <div className="text-xl font-semibold tracking-tight text-ink">
                <Diff segments={typed && closeEnough(grade, expected) ? grade.diff : [{ text: expected, ok: true }]} />
              </div>
              {grade.missingPronoun && (
                <div className="mt-0.5 text-xs font-semibold text-red">Reflexive — don&apos;t forget me / te / se / nos / os / se</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        className={`rounded-2xl border-2 bg-surface transition-[border-color,box-shadow] ${
          wrong
            ? "border-red/60 focus-within:border-red"
            : "border-line-strong focus-within:border-blue focus-within:shadow-[0_0_0_4px_rgb(10_132_255/0.15)]"
        }`}
      >
        <input
          ref={inputRef}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onEnter();
            }
          }}
          placeholder={wrong ? expected : "…"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          lang="es"
          className="h-12 w-full bg-transparent px-4 text-xl font-medium outline-none placeholder:text-ink-3/50"
        />
      </div>
    </div>
  );
}
