"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { burst, celebrate } from "@/lib/confetti";
import { emptyValue, isAnswered, isMockPart, isSelfCheck, mockItems, scoreItem, sectionPoints, type ItemResult, type ItemValue } from "@/lib/exam-grade";
import { fadeUp, spring } from "@/lib/motion";
import { examKey, getProgress, recordMock } from "@/lib/progress";
import { sfx } from "@/lib/sounds";
import type { Exam, ExamItem, ExamSection } from "@/lib/types";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/controls";
import { IconChevronLeft, IconChevronRight } from "../ui/icons";
import { ResultScreen, StudyStage, StudyTopBar } from "../study/StudyChrome";
import type { ExamBack } from "./ExamPlayEntry";
import { FamilyTree } from "./figures";
import { ItemView } from "./ItemView";
import { AccentBar, MistakeList, SectionBadge, SectionHeader } from "./parts";

interface Page {
  section: ExamSection;
  items: ExamItem[];
}

interface SectionScore {
  section: ExamSection;
  got: number;
  rows: { item: ExamItem; result: ItemResult }[];
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

function Timer({ start }: { start: number }) {
  const [now, setNow] = useState(start);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[13px] tabular-nums text-ink-2">{fmt(now - start)}</span>;
}

export function MockRunner({ exam, back }: { exam: Exam; back: ExamBack }) {
  const pages: Page[] = useMemo(
    () => exam.sections.filter((s) => isMockPart(s.part)).map((s) => ({ section: s, items: mockItems(s) })),
    [exam],
  );
  const [start] = useState(() => Date.now());
  const [page, setPage] = useState(0);
  const [values, setValues] = useState<Record<string, ItemValue>>({});
  const [marks, setMarks] = useState<Record<string, boolean[]>>({});
  const [marking, setMarking] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<{ total: number; scores: SectionScore[]; best: boolean; prevBest: number; ms: number } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const { section, items } = pages[page];
  const key = (s: ExamSection, i: ExamItem) => examKey(s.id, i.id);
  const valueOf = (s: ExamSection, i: ExamItem) => values[key(s, i)] ?? emptyValue(i);
  const selfItems = items.filter(isSelfCheck);
  const isMarking = !!marking[section.id];
  const unanswered = items.filter((i) => !isAnswered(i, valueOf(section, i))).length;
  const allMarked = selfItems.every((i) => i.kind === "writing" || marks[key(section, i)]?.[0] !== undefined);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const finish = () => {
    const scores: SectionScore[] = pages.map(({ section: s, items: its }) => {
      const rows = its.map((i) => ({ item: i, result: scoreItem(i, valueOf(s, i), marks[key(s, i)] ?? []) }));
      return { section: s, rows, got: sectionPoints(s.points, rows.map((r) => r.result.score)) };
    });
    const total = scores.reduce((n, s) => n + s.got, 0);
    const prevBest = getProgress().exam?.mockBest ?? 0;
    const best = recordMock(
      total,
      scores.flatMap((s) => s.rows.map((r) => ({ key: key(s.section, r.item), ok: r.result.score === 1 }))),
    );
    setResult({ total, scores, best, prevBest, ms: Date.now() - start });
    sfx.complete();
    if (total >= 64) celebrate();
    else if (total >= 40) burst();
    window.scrollTo({ top: 0 });
  };

  const forward = () => {
    if (selfItems.length && !isMarking) {
      setMarking((m) => ({ ...m, [section.id]: true }));
      setMarks((m) => {
        const next = { ...m };
        for (const i of selfItems) if (i.kind === "writing" && !next[key(section, i)]) next[key(section, i)] = i.points.map(() => false);
        return next;
      });
      return;
    }
    if (page + 1 >= pages.length) return finish();
    setPage(page + 1);
    scrollTop();
  };

  if (result) return <MockResult {...result} back={back} />;

  return (
    <>
      <StudyTopBar
        backHref={back.href}
        title={
          <>
            Mock exam <span className="text-ink-3">· task {page + 1} of {pages.length}</span>
          </>
        }
        progress={page / pages.length}
        right={<Timer start={start} />}
      />
      <StudyStage>
        <div ref={topRef} className="scroll-mt-20">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-3">
            {section.part === "escrita" ? "IV. Expresión escrita · 10 puntos" : "III. Uso de la lengua · 70 puntos"}
          </div>
          <SectionHeader section={section} showPoints />
          {section.example && (
            <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-2.5 text-sm text-ink-2" lang="es">
              <b>Por ejemplo:</b> {section.example}
            </p>
          )}
          {section.figure === "family" && (
            <div className="mt-4 rounded-2xl border border-line bg-surface p-3">
              <FamilyTree />
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={section.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring.gentle} className="mt-5 space-y-3">
            {items.map((i, n) => (
              <div key={i.id} className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
                <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 text-xs text-ink-2">{n + 1}</span>
                  {i.source === "fill" && "not on the exam photos — our stand-in"}
                </div>
                <ItemView
                  item={i}
                  section={section}
                  value={valueOf(section, i)}
                  onChange={(v) => setValues((s) => ({ ...s, [key(section, i)]: v }))}
                  marking={isMarking && isSelfCheck(i)}
                  marks={marks[key(section, i)]}
                  onMarks={(m) => setMarks((s) => ({ ...s, [key(section, i)]: m }))}
                />
              </div>
            ))}
          </motion.div>
        </AnimatePresence>

        {!isMarking && <AccentBar className="sticky bottom-3 z-10 mx-auto mt-4 w-fit rounded-2xl border border-line bg-glass p-2 shadow-card backdrop-blur" />}

        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="ghost" disabled={page === 0} onClick={() => (setPage(page - 1), scrollTop())}>
            <IconChevronLeft size={18} /> Back
          </Button>
          <div className="flex items-center gap-3">
            {unanswered > 0 && !isMarking && <span className="hidden text-sm text-ink-3 sm:inline">{unanswered} unanswered</span>}
            <Button variant="primary" size="lg" disabled={isMarking && !allMarked} onClick={forward}>
              {selfItems.length && !isMarking ? "Check my answers" : page + 1 >= pages.length ? "Finish exam" : "Next task"} <IconChevronRight size={18} />
            </Button>
          </div>
        </div>
        {isMarking && !allMarked && <p className="mt-2 text-right text-sm text-ink-3">Mark each answer as correct or not to continue.</p>}
      </StudyStage>
    </>
  );
}

function MockResult({ total, scores, best, prevBest, ms, back }: { total: number; scores: SectionScore[]; best: boolean; prevBest: number; ms: number; back: ExamBack }) {
  const pct = total / 80;
  const [open, setOpen] = useState<string | null>(null);
  const weakest = [...scores].filter((s) => s.section.points > 0).sort((a, b) => a.got / a.section.points - b.got / b.section.points)[0];

  return (
    <>
      <StudyTopBar backHref={back.href} title="Mock exam · results" progress={1} />
      <StudyStage>
        <ResultScreen
          emoji={pct >= 0.9 ? "🏆" : pct >= 0.75 ? "🎉" : pct >= 0.5 ? "💪" : "📚"}
          title={`${total} / 80`}
          subtitle={
            <>
              {Math.round(pct * 100)}% in {fmt(ms)}
              {best ? (prevBest > 0 ? ` · new best (was ${prevBest})` : " · your first mock!") : prevBest > 0 ? ` · best so far ${prevBest}` : ""}
            </>
          }
          actions={
            <>
              {weakest && weakest.got < weakest.section.points && (
                <Link href={`/exam/play?section=${weakest.section.id}${back.from}`}>
                  <Button variant="primary" size="lg" className="w-full">
                    Practise task {weakest.section.number} (weakest)
                  </Button>
                </Link>
              )}
              <Link href={back.href}>
                <Button variant="secondary" size="lg" className="w-full">
                  {back.label}
                </Button>
              </Link>
            </>
          }
        >
          <motion.ul variants={fadeUp} className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-card">
            {scores.map((s) => {
              const ratio = s.section.points ? s.got / s.section.points : 0;
              const isOpen = open === s.section.id;
              const wrong = s.rows.filter((r) => r.result.score < 1).length;
              return (
                <li key={s.section.id}>
                  <button
                    onClick={() => setOpen(isOpen ? null : s.section.id)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
                  >
                    <SectionBadge section={s.section} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-semibold">{s.section.title}</div>
                      <ProgressBar value={ratio} className="mt-1.5 max-w-xs" color={ratio >= 0.8 ? "bg-green" : ratio >= 0.5 ? "bg-amber" : "bg-red"} />
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-display text-lg font-bold tabular-nums">
                        {s.got}
                        <span className="text-ink-3">/{s.section.points}</span>
                      </div>
                      {wrong > 0 && <div className="text-xs text-ink-3">{wrong} to review</div>}
                    </div>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="px-4 pb-4">
                          <MistakeList rows={s.rows} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </motion.ul>
          <p className="mt-3 text-sm text-ink-3">Tap a task to see your mistakes. Task 4 isn&apos;t on the exam photos, so its 5 points come from our stand-in.</p>
        </ResultScreen>
      </StudyStage>
    </>
  );
}
