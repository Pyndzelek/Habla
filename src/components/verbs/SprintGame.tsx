"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "@/lib/confetti";
import { gradeForm, PERSONS } from "@/lib/conjugate";
import { spring } from "@/lib/motion";
import { getProgress, recordActivity, recordVerbRecord } from "@/lib/progress";
import { sfx } from "@/lib/sounds";
import type { Verb } from "@/lib/types";
import { Button } from "../ui/Button";
import { Kbd } from "../ui/controls";
import { ResultScreen, StudyStage, StudyTopBar } from "../study/StudyChrome";
import { AccentKeys } from "../study/TypedQuestion";
import { ColoredForm, ComboBadge, pickWeighted } from "./parts";

const DURATION = 60_000;

interface Item {
  verb: Verb;
  person: number;
}

function multiplier(combo: number) {
  return combo >= 10 ? 3 : combo >= 5 ? 2 : 1;
}

export function SprintGame({ pool, backHref = "/verbs" }: { pool: Verb[]; backHref?: string }) {
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [item, setItem] = useState<Item>(() => newItem(pool));
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState<Item[]>([]);
  const [reveal, setReveal] = useState<Item | null>(null);
  const [flash, setFlash] = useState<{ id: number; pts: number; accent: boolean } | null>(null);
  const [remaining, setRemaining] = useState(DURATION);
  const [newRecord, setNewRecord] = useState(false);
  const [prevBest, setPrevBest] = useState(0);
  const endAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [scope, animate] = useAnimate();
  const scoreRef = useRef(0);

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => {
      const left = Math.max(0, endAt.current - Date.now());
      setRemaining(left);
      if (left === 0) {
        clearInterval(t);
        const best = getProgress().verbRecords?.sprint ?? 0;
        setPrevBest(best);
        const rec = recordVerbRecord("sprint", scoreRef.current);
        setNewRecord(rec);
        sfx.complete();
        if (rec) celebrate();
        setPhase("over");
      }
    }, 100);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "play" && !reveal) inputRef.current?.focus({ preventScroll: true });
  }, [phase, reveal, item]);

  const start = () => {
    endAt.current = Date.now() + DURATION;
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setAnswered(0);
    setRight(0);
    setMissed([]);
    setReveal(null);
    setInput("");
    setRemaining(DURATION);
    setItem(newItem(pool));
    setPhase("play");
  };

  const submit = () => {
    if (phase !== "play" || reveal) return;
    if (!input.trim()) {
      void animate(scope.current, { x: [0, -8, 7, -4, 0] }, { duration: 0.3 });
      return;
    }
    recordActivity();
    setAnswered((n) => n + 1);
    const g = gradeForm(input, item.verb, item.person);
    if (g.accepted) {
      const nextCombo = combo + 1;
      const pts = multiplier(nextCombo);
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setRight((n) => n + 1);
      setFlash({ id: Date.now(), pts, accent: g.verdict !== "correct" });
      if (g.verdict === "correct") sfx.correct();
      else sfx.almost();
      setInput("");
      setItem(newItem(pool, item));
    } else {
      sfx.wrong();
      void animate(scope.current, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.4 });
      setCombo(0);
      setMissed((m) => [...m, item]);
      setReveal(item);
      setTimeout(() => {
        setReveal(null);
        setInput("");
        setItem((cur) => newItem(pool, cur));
      }, 1300);
    }
  };

  const insert = (ch: string) => {
    const el = inputRef.current;
    const s = el?.selectionStart ?? input.length;
    const e = el?.selectionEnd ?? input.length;
    setInput(input.slice(0, s) + ch + input.slice(e));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(s + ch.length, s + ch.length);
    });
  };

  const secs = Math.ceil(remaining / 1000);
  const mult = multiplier(combo);

  return (
    <>
      <StudyTopBar
        backHref={backHref}
        title="Contrarreloj"
        progress={phase === "play" ? remaining / DURATION : undefined}
        right={phase === "play" ? <ComboBadge combo={combo} /> : undefined}
      />
      <StudyStage>
        <AnimatePresence mode="wait">
          {phase === "ready" && (
            <motion.div key="ready" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
              <div className="text-7xl">⏱️</div>
              <h1 className="mt-4 font-display text-4xl font-bold tracking-[-0.03em]">60 seconds</h1>
              <p className="mx-auto mt-3 max-w-md text-lg text-ink-3">
                A verb and a person — type the form, fast. 5 in a row doubles your points, 10 in a row triples them.
              </p>
              <p className="mt-4 text-sm font-semibold text-ink-3">
                Personal best: <span className="text-ink">{getProgress().verbRecords?.sprint ?? 0}</span>
              </p>
              <Button variant="green" size="lg" onClick={start} className="mt-8 min-w-48" autoFocus>
                Start
              </Button>
            </motion.div>
          )}

          {phase === "play" && (
            <motion.div key="play" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-ink-3">Score</div>
                  <div className="relative font-display text-4xl font-bold tabular-nums">
                    {score}
                    <AnimatePresence>
                      {flash && (
                        <motion.span
                          key={flash.id}
                          initial={{ opacity: 1, y: 0 }}
                          animate={{ opacity: 0, y: -28 }}
                          transition={{ duration: 0.8 }}
                          className={`absolute left-full ml-2 text-xl ${flash.accent ? "text-amber" : "text-green"}`}
                        >
                          +{flash.pts}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                {mult > 1 && (
                  <motion.span
                    key={mult}
                    initial={{ scale: 1.8 }}
                    animate={{ scale: 1 }}
                    transition={spring.bouncy}
                    className="rounded-full bg-purple/12 px-3 py-1 font-display text-lg font-bold text-purple"
                  >
                    ×{mult}
                  </motion.span>
                )}
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-wider text-ink-3">Time</div>
                  <div className={`font-display text-4xl font-bold tabular-nums ${secs <= 10 ? "text-red" : ""}`}>{secs}</div>
                </div>
              </div>

              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`${item.verb.id}-${item.person}-${answered}`}
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -18, scale: 0.96 }}
                  transition={spring.snappy}
                  className="mt-8 rounded-card border border-line bg-surface p-6 text-center shadow-card"
                >
                  <div className="text-sm font-semibold uppercase tracking-wider text-ink-3">{PERSONS[item.person].es}</div>
                  <div className="mt-1 font-display text-5xl font-bold tracking-[-0.03em]">{item.verb.es}</div>
                  <div className="mt-1 text-ink-3">{item.verb.pl_forms[item.person]}</div>
                </motion.div>
              </AnimatePresence>

              <div ref={scope} className="mt-5">
                <div
                  className={`rounded-[1.25rem] border-2 bg-surface transition-colors ${
                    reveal ? "border-red" : "border-line-strong focus-within:border-blue"
                  }`}
                >
                  <input
                    ref={inputRef}
                    autoFocus
                    value={reveal ? "" : input}
                    readOnly={!!reveal}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        submit();
                      }
                    }}
                    placeholder={reveal ? "" : "Type the form…"}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    lang="es"
                    className="h-16 w-full bg-transparent px-5 text-center text-2xl font-medium outline-none placeholder:text-ink-3/60"
                  />
                </div>
                <div className="mt-3 h-9 text-center">
                  {reveal && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-semibold">
                      <ColoredForm verb={reveal.verb} person={reveal.person} />
                    </motion.div>
                  )}
                </div>
                <AccentKeys onKey={insert} />
                <div className="mt-4 text-center text-sm text-ink-3">
                  <Kbd>↵</Kbd> to check
                </div>
              </div>
            </motion.div>
          )}

          {phase === "over" && (
            <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ResultScreen
                emoji={newRecord ? "🏆" : score >= 15 ? "⚡" : "⏱️"}
                title={newRecord ? "New record!" : `${score} ${score === 1 ? "point" : "points"}`}
                subtitle={
                  <>
                    {newRecord && <b className="text-ink">{score} {score === 1 ? "point" : "points"} · </b>}
                    {right}/{answered} right · best streak {bestCombo}
                    <br />
                    <span className="text-base">Personal best: {Math.max(prevBest, score)}</span>
                  </>
                }
                actions={
                  <>
                    <Link href={backHref}>
                      <Button size="lg" className="w-full">
                        {backHref === "/crash" ? "Back to crash course" : "Back to verbs"}
                      </Button>
                    </Link>
                    <Button variant="green" size="lg" onClick={start}>
                      Play again
                    </Button>
                  </>
                }
              >
                {missed.length > 0 && (
                  <div className="mx-auto max-w-md">
                    <div className="mb-2 text-sm font-medium text-ink-3">Worth another look</div>
                    <div className="overflow-hidden rounded-card border border-line bg-surface text-left shadow-card">
                      {dedupe(missed).map((m, i) => (
                        <div key={i} className={`flex items-center justify-between gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-line" : ""}`}>
                          <span className="text-sm text-ink-3">
                            {m.verb.es} · {PERSONS[m.person].es}
                          </span>
                          <ColoredForm verb={m.verb} person={m.person} className="text-lg font-semibold" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </ResultScreen>
            </motion.div>
          )}
        </AnimatePresence>
      </StudyStage>
    </>
  );
}

function newItem(pool: Verb[], prev?: Item): Item {
  const verb = pickWeighted(pool, getProgress().verbs, prev ? [prev.verb.id] : []);
  return { verb, person: Math.floor(Math.random() * 6) };
}

function dedupe(items: Item[]): Item[] {
  const seen = new Set<string>();
  return items.filter((m) => {
    const k = `${m.verb.id}:${m.person}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
