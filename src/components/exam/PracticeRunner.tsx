"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { burst, celebrate } from "@/lib/confetti";
import { emptyValue, isAnswered, isSelfCheck, scoreItem, type ItemResult, type ItemValue } from "@/lib/exam-grade";
import { spring } from "@/lib/motion";
import { examKey, recordExamRound } from "@/lib/progress";
import { sfx } from "@/lib/sounds";
import type { ExamItem, ExamSection } from "@/lib/types";
import { Button } from "../ui/Button";
import { Kbd } from "../ui/controls";
import { ResultScreen, StudyStage, StudyTopBar, useKeys } from "../study/StudyChrome";
import type { ExamBack } from "./ExamPlayEntry";
import { FamilyTree } from "./figures";
import { ItemView } from "./ItemView";
import { AccentBar, Feedback, isPerfect, MistakeList, SectionHeader, TipBox } from "./parts";

type Phase = "answer" | "mark" | "feedback";

const TYPED = new Set(["gap", "ask", "build", "picture", "clock", "open", "writing"]);

export function PracticeRunner({ section, queue, back, onRestart }: { section: ExamSection; queue: ExamItem[]; back: ExamBack; onRestart: (missedOnly: boolean) => void }) {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState<ItemValue>(() => emptyValue(queue[0]));
  const [marks, setMarks] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<Phase>("answer");
  const [result, setResult] = useState<ItemResult | null>(null);
  const [done, setDone] = useState<{ item: ExamItem; result: ItemResult }[]>([]);
  const [finished, setFinished] = useState<{ score: number; best: boolean } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const item = queue[index];
  const self = item ? isSelfCheck(item) : false;
  const answered = item ? isAnswered(item, value) : false;
  const canMark = item?.kind === "open" ? marks[0] !== undefined : true;

  const check = (giveUp = false) => {
    if (phase !== "answer") return;
    if (self) {
      if (!answered && !giveUp) return;
      setMarks(item.kind === "writing" ? item.points.map(() => false) : []);
      setPhase("mark");
      return;
    }
    if (!answered && !giveUp) return;
    const r = scoreItem(item, giveUp ? emptyValue(item) : value);
    setResult(r);
    setPhase("feedback");
    if (isPerfect(r)) sfx.correct();
    else if (r.score > 0) sfx.almost();
    else sfx.wrong();
  };

  const next = (r: ItemResult) => {
    const all = [...done, { item, result: r }];
    setDone(all);
    if (index + 1 >= queue.length) {
      const score = all.reduce((n, d) => n + d.result.score, 0) / all.length;
      const best = recordExamRound(
        section.id,
        score,
        all.map((d) => ({ key: examKey(section.id, d.item.id), ok: d.result.score === 1 })),
      );
      setFinished({ score, best });
      sfx.complete();
      if (score >= 0.8) celebrate();
      else if (score >= 0.5) burst();
      return;
    }
    const n = queue[index + 1];
    setIndex(index + 1);
    setValue(emptyValue(n));
    setMarks([]);
    setResult(null);
    setPhase("answer");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const proceed = () => {
    if (phase === "feedback" && result) next(result);
    else if (phase === "mark" && canMark) next(scoreItem(item, value, marks));
  };

  const onEnter = () => (phase === "answer" ? check() : proceed());

  useKeys(
    (e) => {
      if (finished) return;
      if (e.key === "Enter") {
        e.preventDefault();
        onEnter();
      } else if (item?.kind === "choice" && phase === "answer" && /^[1-4]$/.test(e.key)) {
        // number keys pick the n-th option as displayed — ItemView handles the order, so click it
        const btn = document.querySelectorAll<HTMLButtonElement>("[data-choice] button")[Number(e.key) - 1];
        btn?.click();
      }
    },
    [phase, value, marks, result, index, finished],
  );

  if (finished) {
    const pct = Math.round(finished.score * 100);
    const missed = done.filter((d) => d.result.score < 1).length;
    return (
      <>
        <StudyTopBar backHref={back.href} title={`Task ${section.number}`} progress={1} />
        <StudyStage>
          <ResultScreen
            emoji={pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : pct >= 50 ? "💪" : "📚"}
            title={pct >= 90 ? "¡Excelente!" : pct >= 70 ? "¡Muy bien!" : pct >= 50 ? "¡Bien!" : "Keep going"}
            subtitle={
              <>
                {pct}% on task {section.number}
                {section.points > 0 && ` — about ${Math.round(finished.score * section.points * 2) / 2} / ${section.points} points in the exam`}
                {finished.best && " · new best!"}
              </>
            }
            actions={
              <>
                {missed > 0 && (
                  <Button variant="primary" size="lg" onClick={() => onRestart(true)}>
                    Redo my {missed} mistake{missed === 1 ? "" : "s"}
                  </Button>
                )}
                <Button variant={missed > 0 ? "secondary" : "primary"} size="lg" onClick={() => onRestart(false)}>
                  New round
                </Button>
                <Link href={back.href}>
                  <Button variant="ghost" size="lg" className="w-full">
                    {back.label}
                  </Button>
                </Link>
              </>
            }
          >
            <MistakeList rows={done} />
          </ResultScreen>
        </StudyStage>
      </>
    );
  }

  return (
    <>
      <StudyTopBar
        backHref={back.href}
        title={
          <>
            Task {section.number} <span className="text-ink-3">· {index + 1} of {queue.length}</span>
          </>
        }
        progress={index / queue.length}
      />
      <StudyStage>
        <div ref={topRef} className="scroll-mt-20 space-y-4">
          <SectionHeader section={section} />
          {section.example && (
            <p className="rounded-2xl bg-surface-2 px-4 py-2.5 text-sm text-ink-2" lang="es">
              <b>Por ejemplo:</b> {section.example}
            </p>
          )}
          {section.tip && <TipBox tip={section.tip} />}
          {section.figure === "family" && (
            <div className="rounded-2xl border border-line bg-surface p-3">
              <FamilyTree />
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${item.id}-${index}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={spring.gentle}
            className="mt-6 rounded-card border border-line bg-surface p-5 shadow-card sm:p-7"
            data-choice={item.kind === "choice" ? "" : undefined}
          >
            {item.source !== "exam" && (
              <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                {item.source === "fill" ? "Not on the exam photos — our stand-in" : "Extra practice"}
              </div>
            )}
            <ItemView
              item={item}
              section={section}
              value={value}
              onChange={setValue}
              result={result}
              marking={phase === "mark"}
              marks={marks}
              onMarks={setMarks}
              onEnter={onEnter}
              autoFocus
            />
          </motion.div>
        </AnimatePresence>

        {TYPED.has(item.kind) && phase === "answer" && <AccentBar className="mt-4" />}

        <div className="mt-5 space-y-4">
          {phase === "feedback" && result && <Feedback item={item} result={result} />}
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            {phase === "answer" && (
              <>
                <Button variant="ghost" onClick={() => check(true)}>
                  {self ? "Show model answer" : "I don't know"}
                </Button>
                <Button variant="primary" size="lg" disabled={!answered} onClick={() => check()}>
                  {self ? "Compare" : "Check"} <Kbd>↵</Kbd>
                </Button>
              </>
            )}
            {phase !== "answer" && (
              <Button variant="primary" size="lg" disabled={phase === "mark" && !canMark} onClick={proceed}>
                {index + 1 >= queue.length ? "See results" : "Continue"} <Kbd>↵</Kbd>
              </Button>
            )}
          </div>
        </div>
      </StudyStage>
    </>
  );
}
