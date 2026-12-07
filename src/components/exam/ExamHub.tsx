"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { examKey, useHydrated, useProgress, type ExamProgress } from "@/lib/progress";
import { fadeUp, spring, stagger } from "@/lib/motion";
import type { Exam, ExamPart, ExamSection } from "@/lib/types";
import { ProgressBar } from "../ui/controls";
import { IconChevronRight } from "../ui/icons";
import { PART_LABEL, SectionBadge } from "./parts";

const EMPTY: ExamProgress = { sections: {}, missed: {}, mockBest: 0, mocks: [] };

const PART_NOTE: Record<ExamPart, string> = {
  uso: "70 points · tasks 1–12",
  escrita: "10 points · a 60–80 word email",
  unidad5: "Exercises from the Unidad 5 sheet — not part of the mock exam",
};

export function ExamHub({ exam }: { exam: Exam }) {
  const p = useProgress();
  const hydrated = useHydrated();
  const progress = hydrated ? (p.exam ?? EMPTY) : EMPTY;
  const parts: ExamPart[] = ["uso", "escrita", "unidad5"];
  const mockTasks = exam.sections.filter((s) => s.part !== "unidad5").length;
  const recent = progress.mocks.slice(-8);

  return (
    <motion.div variants={stagger(0.06)} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <h1 className="font-display text-[2.6rem] font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
          <span className="text-gradient">¡A por el examen!</span>
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-3">
          {exam.title}. Practise every task the way it looks on the sheet — with extra questions so you learn the grammar, not the
          answers — then sit the full mock exam, marked out of 80.
        </p>
      </motion.div>

      {/* Mock exam */}
      <motion.div variants={fadeUp} className="mt-8">
        <Link href="/exam/play?mode=mock" className="block">
          <motion.div
            whileHover={{ y: -3, scale: 1.005 }}
            whileTap={{ scale: 0.98 }}
            transition={spring.snappy}
            className="bg-brand relative overflow-hidden rounded-card p-6 text-white shadow-lift sm:p-7"
          >
            <motion.div
              aria-hidden
              className="absolute -right-16 -top-20 h-60 w-60 rounded-full bg-white/15 blur-2xl"
              animate={{ scale: [1, 1.15, 1], x: [0, -16, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div>
                <div className="text-sm font-semibold text-white/80">📝 Simulacro de examen</div>
                <div className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Take the mock exam</div>
                <p className="mt-1 max-w-md text-white/85">
                  {mockTasks} tasks in exam order, no hints, marked at the end like the real thing. Takes about an hour.
                </p>
              </div>
              <div className="flex items-end gap-5">
                {recent.length > 1 && (
                  <div className="flex h-12 items-end gap-1" title="Your last mock exams">
                    {recent.map((m, i) => (
                      <div key={i} className="w-2.5 rounded-sm bg-white/70" style={{ height: `${Math.max(8, (m.score / 80) * 100)}%` }} />
                    ))}
                  </div>
                )}
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/70">{progress.mockBest > 0 ? "Best" : "Not taken yet"}</div>
                  <div className="font-display text-4xl font-bold tabular-nums">
                    {progress.mockBest > 0 ? progress.mockBest : "—"}
                    <span className="text-xl text-white/70">/80</span>
                  </div>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur">
                  <IconChevronRight size={22} />
                </span>
              </div>
            </div>
          </motion.div>
        </Link>
      </motion.div>

      {parts.map((part) => {
        const list = exam.sections.filter((s) => s.part === part);
        if (!list.length) return null;
        return (
          <motion.section key={part} variants={fadeUp} className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-display text-2xl font-bold tracking-tight">{PART_LABEL[part]}</h2>
              <span className="text-sm text-ink-3">{PART_NOTE[part]}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {list.map((s) => (
                <SectionCard key={s.id} section={s} progress={progress} hydrated={hydrated} />
              ))}
            </div>
          </motion.section>
        );
      })}
    </motion.div>
  );
}

function SectionCard({ section, progress, hydrated }: { section: ExamSection; progress: ExamProgress; hydrated: boolean }) {
  const stat = progress.sections[section.id];
  const missed = section.items.filter((i) => progress.missed[examKey(section.id, i.id)]).length;
  const best = stat ? Math.round(stat.best * 100) : null;
  const guess = section.items.every((i) => i.source !== "exam");

  return (
    <div className="relative flex h-full flex-col rounded-card border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-lift">
      <Link href={`/exam/play?section=${section.id}`} className="absolute inset-0 rounded-card" aria-label={`Practise task ${section.number}`} />
      <div className="flex items-start gap-3">
        <SectionBadge section={section} />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 font-semibold leading-snug" lang="es">
            {section.title}
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-ink-3">{section.en}</p>
        </div>
      </div>
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {section.points > 0 && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-ink-2">{section.points} pts</span>}
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-ink-2">{section.items.length} questions</span>
          {guess && <span className="rounded-full bg-amber/12 px-2 py-0.5 text-amber">not on the photos</span>}
          {hydrated && missed > 0 && (
            <Link
              href={`/exam/play?section=${section.id}&missed=1`}
              className="relative z-10 rounded-full bg-red/10 px-2 py-0.5 text-red transition-transform hover:scale-105"
            >
              {missed} to redo →
            </Link>
          )}
          <span className="ml-auto tabular-nums text-ink-3">{hydrated && best !== null ? `best ${best}%` : "new"}</span>
        </div>
        <ProgressBar
          value={hydrated && best !== null ? best / 100 : 0}
          className="mt-2.5"
          color={best !== null && best >= 80 ? "bg-green" : best !== null && best >= 50 ? "bg-amber" : "bg-brand"}
        />
      </div>
    </div>
  );
}
