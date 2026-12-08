"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { burst, celebrate } from "@/lib/confetti";
import { PERSONS } from "@/lib/conjugate";
import { fadeUp, spring, stagger } from "@/lib/motion";
import { getProgress, recordActivity, recordVerbRecord, recordVerbRound } from "@/lib/progress";
import { sfx } from "@/lib/sounds";
import { speak } from "@/lib/speech";
import type { Verb } from "@/lib/types";
import { Button } from "../ui/Button";
import { Kbd } from "../ui/controls";
import { IconLightbulb, IconSpeaker } from "../ui/icons";
import { ResultScreen, StudyStage, StudyTopBar, useKeys } from "../study/StudyChrome";
import { ColoredForm, ComboBadge, FormLegend, Hearts, pickWeighted, Stars, starsFor } from "./parts";
import { ConjugationTable, type TableOutcome } from "./ConjugationTable";

const LIVES = 3;

interface Played {
  verb: Verb;
  stars: number;
}

export function ConjugationGame({
  mode,
  queue: initialQueue,
  pool,
  backHref = "/verbs",
}: {
  mode: "practice" | "marathon";
  /** Practice: verbs to go through in order. Marathon: ignored (picked as you go). */
  queue: Verb[];
  /** Where "another verb" / marathon picks come from. */
  pool: Verb[];
  backHref?: string;
}) {
  const marathon = mode === "marathon";
  const [queue, setQueue] = useState<Verb[]>(() =>
    marathon ? [pickWeighted(pool, getProgress().verbs)] : initialQueue,
  );
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0); // remounts the table on retry
  const [phase, setPhase] = useState<"play" | "summary" | "done" | "over">("play");
  const [rowsDone, setRowsDone] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [formsRight, setFormsRight] = useState(0);
  const [played, setPlayed] = useState<Played[]>([]);
  const [lastOutcome, setLastOutcome] = useState<{ stars: number; missed: number[] } | null>(null);
  const [newRecord, setNewRecord] = useState(false);
  const livesRef = useRef(LIVES);

  const verb = queue[index];
  const singleVerb = !marathon && initialQueue.length === 1;

  const onAnswer = (correct: boolean) => {
    recordActivity();
    setRowsDone((n) => n + 1);
    if (correct) {
      setFormsRight((n) => n + 1);
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      if (nextCombo % 10 === 0) burst({ x: 0.5, y: 0.25 });
    } else {
      setCombo(0);
      if (marathon) {
        livesRef.current -= 1;
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
          const score = played.length;
          const rec = score > 0 && recordVerbRecord("marathon", score);
          setNewRecord(rec);
          setTimeout(() => {
            sfx.complete();
            if (rec) celebrate();
            setPhase("over");
          }, 900);
        }
      }
    }
  };

  const onComplete = (o: TableOutcome) => {
    if (marathon && livesRef.current <= 0) return;
    const stars = starsFor(o.mistakes);
    recordVerbRound(verb.id, stars, o.missed);
    setPlayed((p) => [...p, { verb, stars }]);
    setLastOutcome({ stars, missed: o.missed });
    if (stars === 3) {
      sfx.complete();
      if (marathon) burst({ x: 0.5, y: 0.35 });
      else celebrate();
    } else sfx.pop();
    setPhase("summary");
  };

  const next = () => {
    setRowsDone(0);
    if (marathon) {
      const recent = [...played.slice(-4).map((p) => p.verb.id), verb.id];
      setQueue((q) => [...q, pickWeighted(pool, getProgress().verbs, recent)]);
      setIndex((i) => i + 1);
      setPhase("play");
      return;
    }
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      setPhase("play");
    } else if (singleVerb) {
      const sameGroup = pool.filter((v) => v.group === verb.group);
      const recent = queue.slice(-3).map((v) => v.id);
      setQueue((q) => [...q, pickWeighted(sameGroup.length > 1 ? sameGroup : pool, getProgress().verbs, recent)]);
      setIndex((i) => i + 1);
      setPhase("play");
    } else {
      sfx.complete();
      setPhase("done");
    }
  };

  const retry = () => {
    setRowsDone(0);
    setRound((r) => r + 1);
    setPhase("play");
  };

  const restart = () => {
    livesRef.current = LIVES;
    setLives(LIVES);
    setPlayed([]);
    setCombo(0);
    setBestCombo(0);
    setFormsRight(0);
    setRowsDone(0);
    setNewRecord(false);
    setIndex(0);
    setRound((r) => r + 1);
    setQueue(marathon ? [pickWeighted(pool, getProgress().verbs)] : initialQueue);
    setPhase("play");
  };

  useKeys(
    (e) => {
      if (e.key !== "Enter") return;
      if (phase === "summary") {
        e.preventDefault();
        next();
      }
    },
    [phase, index, queue, played],
  );

  const progress = marathon
    ? undefined
    : phase === "done"
      ? 1
      : singleVerb
        ? rowsDone / 6
        : (index + (phase === "summary" ? 1 : rowsDone / 6)) / queue.length;

  const title = marathon ? (
    <span>
      Maratón · <span className="tabular-nums">{played.length}</span>
    </span>
  ) : singleVerb || queue.length > initialQueue.length ? (
    "Conjugar"
  ) : (
    <span>
      Conjugar · <span className="tabular-nums">{Math.min(index + 1, queue.length)}</span>/{queue.length}
    </span>
  );

  return (
    <>
      <StudyTopBar
        backHref={backHref}
        title={title}
        progress={progress}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            {marathon && <Hearts lives={lives} max={LIVES} />}
          </div>
        }
      />
      <StudyStage>
        <AnimatePresence mode="wait">
          {phase === "play" && verb && (
            <motion.div
              key={`${index}-${round}`}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={spring.gentle}
            >
              <ConjugationTable verb={verb} onAnswer={onAnswer} onComplete={onComplete} frozen={marathon && lives <= 0} />
            </motion.div>
          )}

          {phase === "summary" && verb && lastOutcome && (
            <motion.div key={`sum-${index}-${round}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <VerbSummary
                verb={verb}
                stars={lastOutcome.stars}
                missed={lastOutcome.missed}
                actions={
                  <>
                    {!marathon && (
                      <Button size="lg" onClick={retry}>
                        Try again
                      </Button>
                    )}
                    <Button variant="primary" size="lg" onClick={next} className="min-w-44">
                      {marathon ? "Next verb" : index + 1 < queue.length || singleVerb ? "Next verb" : "Finish"}
                      <span className="ml-1 hidden opacity-70 sm:inline">
                        <Kbd>↵</Kbd>
                      </span>
                    </Button>
                  </>
                }
                badge={marathon ? <span className="font-display text-lg font-bold text-purple">+1 · {played.length} in a row</span> : undefined}
              />
            </motion.div>
          )}

          {phase === "done" && (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ResultScreen
                emoji={avgStars(played) >= 2.5 ? "🏆" : avgStars(played) >= 1.5 ? "💪" : "📚"}
                title={avgStars(played) >= 2.5 ? "¡Perfecto!" : "¡Terminado!"}
                subtitle={`${played.length} verbs · ${formsRight} forms right first time · best streak ${bestCombo}`}
                actions={
                  <>
                    <Link href={backHref}>
                      <Button size="lg" className="w-full">
                        {backHref === "/crash" ? "Back to crash course" : "Back to verbs"}
                      </Button>
                    </Link>
                    <Button variant="primary" size="lg" onClick={restart}>
                      Practise again
                    </Button>
                  </>
                }
              >
                <PlayedList played={played} />
              </ResultScreen>
            </motion.div>
          )}

          {phase === "over" && (
            <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ResultScreen
                emoji={newRecord ? "🏆" : "💔"}
                title={newRecord ? "New record!" : "Game over"}
                subtitle={
                  <>
                    <b className="text-ink">{played.length}</b> {played.length === 1 ? "table" : "tables"} · {formsRight} forms · best
                    streak {bestCombo}
                    <br />
                    <span className="text-base">Personal best: {Math.max(getProgress().verbRecords?.marathon ?? 0, played.length)}</span>
                  </>
                }
                actions={
                  <>
                    <Link href={backHref}>
                      <Button size="lg" className="w-full">
                        {backHref === "/crash" ? "Back to crash course" : "Back to verbs"}
                      </Button>
                    </Link>
                    <Button variant="primary" size="lg" onClick={restart}>
                      Play again
                    </Button>
                  </>
                }
              >
                {verb && (
                  <div className="mx-auto max-w-md text-left">
                    <div className="mb-2 text-center text-sm font-medium text-ink-3">
                      The one that got you: <b className="text-ink">{verb.es}</b>
                    </div>
                    <MiniTable verb={verb} />
                  </div>
                )}
                {played.length > 0 && (
                  <div className="mt-6">
                    <PlayedList played={played} />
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

function avgStars(p: Played[]) {
  return p.length ? p.reduce((n, x) => n + x.stars, 0) / p.length : 0;
}

const VERDICT = ["Keep practising", "¡Bien!", "¡Muy bien!", "¡Perfecto!"];

function VerbSummary({
  verb,
  stars,
  missed,
  actions,
  badge,
}: {
  verb: Verb;
  stars: number;
  missed: number[];
  actions: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="flex flex-col items-center text-center">
      <Stars value={stars} size={44} animate />
      <motion.h1 variants={fadeUp} className="mt-3 font-display text-4xl font-bold tracking-[-0.03em]">
        {VERDICT[stars]}
      </motion.h1>
      {badge && <motion.div variants={fadeUp} className="mt-1">{badge}</motion.div>}
      <motion.div variants={fadeUp} className="mt-6 w-full max-w-lg text-left">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-display text-xl font-bold">{verb.es}</span>
          <Button variant="ghost" size="sm" onClick={() => speak(verb.forms.join(", "), "es", 0.85)}>
            <IconSpeaker size={16} /> Listen to all
          </Button>
        </div>
        <MiniTable verb={verb} missed={missed} />
        <div className="mt-3">
          <FormLegend />
        </div>
        {verb.note && (
          <div className="mt-4 flex gap-2 rounded-[1.1rem] bg-amber/10 px-4 py-3 text-[14px] leading-snug text-ink-2">
            <IconLightbulb size={17} className="mt-0.5 shrink-0 text-amber" />
            {verb.note}
          </div>
        )}
      </motion.div>
      <motion.div variants={fadeUp} className="mt-7 flex w-full flex-col justify-center gap-3 sm:flex-row">
        {actions}
      </motion.div>
    </motion.div>
  );
}

function MiniTable({ verb, missed = [] }: { verb: Verb; missed?: number[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      {PERSONS.map((p, i) => (
        <button
          key={i}
          type="button"
          onClick={() => speak(verb.forms[i], "es")}
          className={`grid w-full grid-cols-[6.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2 sm:grid-cols-[10rem_1fr_auto] ${
            i > 0 ? "border-t border-line" : ""
          } ${missed.includes(i) ? "bg-red/[0.05]" : ""}`}
        >
          <span className="truncate text-sm font-medium text-ink-3">{p.es}</span>
          <ColoredForm verb={verb} person={i} className="text-lg font-semibold tracking-tight" />
          <span className="text-[13px] text-ink-3">{verb.pl_forms[i]}</span>
        </button>
      ))}
    </div>
  );
}

function PlayedList({ played }: { played: Played[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {played.map((p, i) => (
        <span key={i} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold shadow-card">
          {p.verb.es} <Stars value={p.stars} size={13} />
        </span>
      ))}
    </div>
  );
}

