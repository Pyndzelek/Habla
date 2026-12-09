"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Cheat, CrashBlock, CrashStep } from "@/lib/crash";
import { SURVIVAL_SHEET } from "@/lib/crash";
import { fadeUp, spring, stagger } from "@/lib/motion";
import { toggleCrashStep, useHydrated, useProgress, type ProgressState } from "@/lib/progress";
import { emptyStats, setStats, type SetStats } from "@/lib/stats";
import type { ExamPart, SetSummary } from "@/lib/types";
import { MasteryBar } from "../MasteryBar";
import { ProgressRing } from "../ui/controls";
import { IconCheck, IconChevronRight, IconLightbulb, IconTimer } from "../ui/icons";

/** The exam is fixed: 9 December 2026, 16:00 local time. */
const EXAM_AT = "2026-12-09T16:00";

export interface ExamRef {
  id: string;
  number: string;
  points: number;
  en: string;
  part: ExamPart;
}

type Stats = Record<string, SetStats>;

/** `**bold**` → <strong>. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-ink">
            {p}
          </strong>
        ) : (
          p
        ),
      )}
    </>
  );
}

function fmtMinutes(m: number) {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`;
}

/** The time, rounded to 30 s so the snapshot is stable; 0 while prerendering. */
const TICK = 30_000;
const subscribeTick = (cb: () => void) => {
  const t = setInterval(cb, TICK);
  return () => clearInterval(t);
};
function useNow(): number {
  return useSyncExternalStore(subscribeTick, () => Math.floor(Date.now() / TICK) * TICK, () => 0);
}

/** sessionStorage key: the step whose link was followed last, so returning to /crash lands back on it. */
const LAST_STEP = "habla:crash-step";

function rememberStep(id: string) {
  try {
    sessionStorage.setItem(LAST_STEP, id);
  } catch {}
}

export function CrashCourse({ plan, sets, exam }: { plan: CrashBlock[]; sets: SetSummary[]; exam: Record<string, ExamRef> }) {
  const p = useProgress();
  const hydrated = useHydrated();
  const done = hydrated ? p.crash.done : {};
  const steps = plan.flatMap((b) => b.steps);
  const next = steps.find((s) => !done[s.id]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? id === next?.id;

  // Coming back from a set, drill or exam task opened inside a step: reopen that step and scroll to it.
  useEffect(() => {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(LAST_STEP);
      sessionStorage.removeItem(LAST_STEP);
    } catch {}
    if (!id || !steps.some((s) => s.id === id)) return;
    const stepId = id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the step comes from sessionStorage, unknown while prerendering
    setOpen((o) => ({ ...o, [stepId]: true }));
    requestAnimationFrame(() => document.getElementById(`step-${stepId}`)?.scrollIntoView({ block: "start" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const per: Stats = {};
    let due = 0;
    let mastered = 0;
    let total = 0;
    for (const s of sets) {
      const st = hydrated ? setStats(p.cards, s.slug, s.cardIds) : emptyStats(s.cardCount);
      per[s.slug] = st;
      due += st.due;
      mastered += st.mastered + st.familiar;
      total += st.total;
    }
    return { per, due, mastered, total };
  }, [p.cards, sets, hydrated]);

  const doneCount = steps.filter((s) => done[s.id]).length;
  const minutesLeft = steps.filter((s) => !done[s.id]).reduce((n, s) => n + s.minutes, 0);
  const bySlug = useMemo(() => Object.fromEntries(sets.map((s) => [s.slug, s])), [sets]);

  return (
    <motion.div variants={stagger(0.06)} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <div className="text-sm font-semibold uppercase tracking-wider text-purple">⚡ Crash course · A1 exam</div>
        <h1 className="mt-2 font-display text-[2.6rem] font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
          <span className="text-gradient">24 horas para el examen</span>
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-3">
          Only what earns points. {steps.length} steps in exam-task order: read a one-screen cheat sheet, learn 5–10 core words, then
          do the real exam task straight away. Tick each step off, take the mock, sleep, review.
        </p>
      </motion.div>

      <motion.div variants={fadeUp} className="mt-8 grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <Hero next={next} doneCount={doneCount} total={steps.length} minutesLeft={minutesLeft} hydrated={hydrated} />
        <Countdown examAt={EXAM_AT} minutesLeft={minutesLeft} hydrated={hydrated} />
      </motion.div>

      <motion.div variants={fadeUp} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <QuickTile href="/crash/drill?mode=learn" emoji="🧠" title="Learn all" detail={`${stats.total} core words`} />
        <QuickTile href="/crash/drill?mode=write" emoji="⌨️" title="Write test" detail={hydrated ? `${stats.mastered}/${stats.total} known` : "type every word"} />
        <QuickTile
          href="/crash/drill?mode=review"
          emoji="🔁"
          title="Review"
          detail={hydrated ? (stats.due ? `${stats.due} due now` : "nothing due") : "spaced repetition"}
          highlight={hydrated && stats.due > 0}
        />
        <QuickTile
          href="/exam/play?mode=mock&from=crash"
          emoji="📝"
          title="Mock exam"
          detail={hydrated && p.exam.mockBest ? `best ${p.exam.mockBest}/80` : "scored /80"}
        />
      </motion.div>

      <motion.div variants={fadeUp} className="mt-3 rounded-card border border-line bg-surface p-5 shadow-card">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-2">
          <IconLightbulb size={16} className="text-amber" /> The method in every step
        </div>
        <ol className="mt-3 grid gap-3 text-sm text-ink-3 sm:grid-cols-4">
          {[
            ["Read", "the cheat sheet — 2 minutes, out loud."],
            ["Learn", "the core words: multiple choice, then typing."],
            ["Apply", "in the real exam task right away."],
            ["Repeat", "Review tonight & tomorrow morning, mock twice."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple/12 text-xs font-bold text-purple">{i + 1}</span>
              <span>
                <strong className="font-semibold text-ink">{t}</strong> {d}
              </span>
            </li>
          ))}
        </ol>
      </motion.div>

      {plan.map((block) => (
        <motion.section key={block.title} variants={fadeUp} className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight">{block.title}</h2>
            <span className="text-sm text-ink-3">
              {block.steps.filter((s) => done[s.id]).length}/{block.steps.length} done ·{" "}
              {fmtMinutes(block.steps.reduce((n, s) => n + s.minutes, 0))}
            </span>
          </div>
          <p className="mt-1 text-ink-3">{block.en}</p>
          <div className="mt-4 grid gap-3">
            {block.steps.map((step) => (
              <StepCard
                key={step.id}
                step={step}
                index={steps.indexOf(step) + 1}
                done={!!done[step.id]}
                current={step.id === next?.id}
                open={isOpen(step.id)}
                toggleOpen={() => setOpen((o) => ({ ...o, [step.id]: !isOpen(step.id) }))}
                sets={(step.sets ?? []).map((slug) => bySlug[slug])}
                stats={stats.per}
                exam={exam}
                examProgress={hydrated ? p.exam : null}
                verbProgress={hydrated ? p.verbs : {}}
                hydrated={hydrated}
              />
            ))}
          </div>
        </motion.section>
      ))}

      <motion.section id="survival" variants={fadeUp} className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-bold tracking-tight">🛟 Survival sheet</h2>
        <p className="mt-1 text-ink-3">Read this the night before and on the way to the exam.</p>
        <ul className="mt-4 grid gap-2 rounded-card border border-line bg-surface p-5 shadow-card sm:grid-cols-2" lang="es">
          {SURVIVAL_SHEET.map((line) => (
            <li key={line} className="flex gap-2 text-[15px] leading-snug text-ink-2">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-purple" />
              <span>
                <Rich text={line} />
              </span>
            </li>
          ))}
        </ul>
      </motion.section>
    </motion.div>
  );
}

function Hero({
  next,
  doneCount,
  total,
  minutesLeft,
  hydrated,
}: {
  next?: CrashStep;
  doneCount: number;
  total: number;
  minutesLeft: number;
  hydrated: boolean;
}) {
  const finished = hydrated && !next;
  return (
    <div className={`relative overflow-hidden rounded-card p-6 text-white shadow-lift ${finished ? "bg-brand-green" : "bg-brand"}`}>
      <div
        aria-hidden
        className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-2xl"
      />
      <div className="relative flex items-center justify-between gap-6">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white/80">{finished ? "Plan complete" : "Next up"}</div>
          {!hydrated ? (
            <div className="h-16" />
          ) : finished ? (
            <>
              <div className="mt-1 font-display text-3xl font-bold tracking-tight">¡Estás listo! ✓</div>
              <p className="mt-1 text-white/85">Keep Review at zero and read the survival sheet before you go in. ¡Suerte!</p>
            </>
          ) : (
            next && (
              <button
                type="button"
                className="mt-1 text-left"
                onClick={() => document.getElementById(`step-${next.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                <div className="font-display text-3xl font-bold tracking-tight">{next.title}</div>
                <p className="mt-1 text-white/85">
                  {next.minutes ? `${next.minutes} min · ` : ""}
                  {next.why}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-sm font-semibold backdrop-blur">
                  Go to step <IconChevronRight size={16} />
                </span>
              </button>
            )
          )}
        </div>
        <div className="shrink-0 text-center">
          <ProgressRing value={hydrated ? doneCount / total : 0} size={84} stroke={8} color="white" track="rgb(255 255 255 / 0.25)">
            <span className="font-display text-xl font-bold tabular-nums">
              {hydrated ? doneCount : 0}
              <span className="text-sm text-white/70">/{total}</span>
            </span>
          </ProgressRing>
          <div className="mt-1.5 text-xs font-medium text-white/75">{hydrated && minutesLeft ? `${fmtMinutes(minutesLeft)} left` : "steps"}</div>
        </div>
      </div>
    </div>
  );
}

function Countdown({ examAt, minutesLeft, hydrated }: { examAt: string; minutesLeft: number; hydrated: boolean }) {
  const now = useNow();
  const at = examAt ? new Date(examAt).getTime() : NaN;
  const ms = at - now;
  const valid = hydrated && Number.isFinite(at);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  // leave 8 h for sleep when the exam is more than half a day away
  const awake = valid ? ms / 60_000 - (ms > 12 * 3_600_000 ? 8 * 60 : 0) : 0;
  const tight = valid && ms > 0 && minutesLeft > awake;

  return (
    <div className="flex flex-col justify-between gap-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink-2">
        <IconTimer size={16} className="text-purple" /> Exam countdown
      </div>
      <div>
        {!valid ? (
          <p className="text-ink-3">Counting down…</p>
        ) : ms <= 0 ? (
          <div className="font-display text-3xl font-bold tracking-tight">¡Es la hora! 🍀</div>
        ) : (
          <>
            <div className="font-display text-4xl font-bold tabular-nums tracking-tight">
              {h} h {String(m).padStart(2, "0")} min
            </div>
            <p className={`mt-1 text-sm ${tight ? "font-medium text-red" : "text-ink-3"}`}>
              {tight
                ? "Tight — do the high-point steps first: 2 (yo + questions), 11 (email), 9 (ser/estar), then the rest."
                : `${fmtMinutes(minutesLeft)} of study left — you have time (with ${ms > 12 * 3_600_000 ? "8 h of sleep" : "no sleep planned"}).`}
            </p>
          </>
        )}
      </div>
      <div className="text-sm font-medium text-ink-3">Exam: Wed 9 Dec 2026, 16:00</div>
    </div>
  );
}

function QuickTile({ href, emoji, title, detail, highlight }: { href: string; emoji: string; title: string; detail: string; highlight?: boolean }) {
  return (
    <Link href={href} className="block">
      <motion.div
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.97 }}
        transition={spring.snappy}
        className={`flex h-full items-center gap-3 rounded-card border p-4 shadow-card transition-shadow hover:shadow-lift ${
          highlight ? "border-purple/40 bg-purple/8" : "border-line bg-surface"
        }`}
      >
        <span className="text-2xl">{emoji}</span>
        <div className="min-w-0">
          <div className="font-semibold leading-tight">{title}</div>
          <div className={`truncate text-xs ${highlight ? "font-semibold text-purple" : "text-ink-3"}`}>{detail}</div>
        </div>
      </motion.div>
    </Link>
  );
}

function CheatBlock({ cheat }: { cheat: Cheat }) {
  return (
    <div className="min-w-0">
      {cheat.title && <div className="mb-2 text-sm font-semibold text-ink-2">{cheat.title}</div>}
      {cheat.table && (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm" lang="es">
            <thead className="bg-surface-2 text-xs uppercase tracking-wider text-ink-3">
              <tr>
                {cheat.table[0].map((c, i) => (
                  <th
                    key={i}
                    className={`px-3 py-2 font-semibold max-sm:px-2.5 ${i === 0 ? "max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:bg-surface-2" : ""}`}
                  >
                    <Rich text={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cheat.table.slice(1).map((row, r) => (
                <tr key={r} className="border-t border-line">
                  {row.map((c, i) => (
                    <td
                      key={i}
                      className={`px-3 py-2 max-sm:px-2.5 ${
                        i === 0
                          ? "whitespace-nowrap text-ink-3 max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:whitespace-normal max-sm:bg-surface max-sm:shadow-[1px_0_0_var(--color-line)]"
                          : "text-ink-2"
                      }`}
                    >
                      <Rich text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cheat.lines && (
        <ul className="grid gap-1.5" lang="es">
          {cheat.lines.map((l) => (
            <li key={l} className="flex gap-2 text-[15px] leading-relaxed text-ink-2">
              <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-line-strong" />
              <span>
                <Rich text={l} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StepCard({
  step,
  index,
  done,
  current,
  open,
  toggleOpen,
  sets,
  stats,
  exam,
  examProgress,
  verbProgress,
  hydrated,
}: {
  step: CrashStep;
  index: number;
  done: boolean;
  current: boolean;
  open: boolean;
  toggleOpen: () => void;
  sets: SetSummary[];
  stats: Stats;
  exam: Record<string, ExamRef>;
  examProgress: ProgressState["exam"] | null;
  verbProgress: ProgressState["verbs"];
  hydrated: boolean;
}) {
  return (
    <div
      id={`step-${step.id}`}
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a")) rememberStep(step.id);
      }}
      className={`min-w-0 scroll-mt-24 rounded-card border bg-surface shadow-card transition-colors ${
        current ? "border-purple/50 ring-2 ring-purple/15" : "border-line"
      }`}
    >
      <div className="flex items-center gap-3 p-4 sm:p-5">
        <motion.button
          type="button"
          aria-label={done ? `Mark step ${index} as not done` : `Mark step ${index} as done`}
          onClick={() => toggleCrashStep(step.id)}
          whileTap={{ scale: 0.85 }}
          transition={spring.bouncy}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-display font-bold tabular-nums transition-colors ${
            done ? "border-green bg-green text-white" : current ? "border-purple text-purple" : "border-line-strong text-ink-3"
          }`}
        >
          {done ? <IconCheck size={18} /> : index}
        </motion.button>
        <button type="button" onClick={toggleOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
          <div className="min-w-0 flex-1">
            <div className={`font-display text-lg font-bold leading-tight tracking-tight ${done ? "text-ink-3 line-through decoration-2" : ""}`}>
              {step.title}
            </div>
            <div className="mt-0.5 truncate text-sm text-ink-3">
              <span lang="es" className="italic">
                {step.es}
              </span>{" "}
              · {step.why}
            </div>
            {hydrated && <StepProgress step={step} sets={sets} stats={stats} examProgress={examProgress} verbProgress={verbProgress} />}
          </div>
          {step.minutes > 0 && (
            <span className="hidden shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2 sm:inline">
              {step.minutes} min
            </span>
          )}
          <motion.span animate={{ rotate: open ? 90 : 0 }} transition={spring.snappy} className="shrink-0 text-ink-3">
            <IconChevronRight size={20} />
          </motion.span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 border-t border-line p-4 sm:p-5">
              <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
                {step.cheat.map((c, i) => (
                  <CheatBlock key={i} cheat={c} />
                ))}
              </div>

              {sets.length > 0 && (
                <div>
                  <Label n={1}>Learn the core words</Label>
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
                    {sets.map((s) => (
                      <SetRow key={s.slug} set={s} stats={stats[s.slug]} hydrated={hydrated} />
                    ))}
                  </div>
                </div>
              )}

              {step.verbs && (
                <div>
                  <Label n={sets.length ? 2 : 1}>Drill the verbs</Label>
                  <Link
                    href={`/verbs/play?mode=practice&v=${step.verbs.join(",")}&from=crash`}
                    className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface-2/60 p-3 transition-colors hover:border-amber/50"
                  >
                    <span className="text-xl">🔤</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-2" lang="es">
                      {step.verbs.join(" · ")}
                    </span>
                    <span className="shrink-0 rounded-full bg-amber/15 px-3 py-1 text-xs font-semibold text-amber">Conjugate →</span>
                  </Link>
                </div>
              )}

              {step.exam && (
                <div>
                  <Label n={(sets.length ? 1 : 0) + (step.verbs ? 1 : 0) + 1}>Do the exam task</Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {step.exam.map((id) => {
                      const e = exam[id];
                      const best = examProgress?.sections[id]?.best;
                      return (
                        <Link
                          key={id}
                          href={`/exam/play?section=${id}&from=crash`}
                          className="flex max-w-full items-center gap-2.5 rounded-2xl border border-line bg-surface-2/60 py-2 pl-2 pr-3.5 transition-colors hover:border-purple/50"
                        >
                          <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-purple/12 px-1.5 font-display text-sm font-bold text-purple">
                            {e.number}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">
                              {e.part === "escrita" ? "Writing" : e.part === "unidad5" ? "Unidad 5" : e.part === "practica" ? "Drill" : `Task ${e.number}`}
                              {e.points > 0 && <span className="font-normal text-ink-3"> · {e.points} pts</span>}
                              {best !== undefined && (
                                <span className={`font-semibold ${best >= 0.8 ? "text-green" : "text-amber"}`}> · best {Math.round(best * 100)}%</span>
                              )}
                            </span>
                            <span className="block max-w-72 truncate text-xs text-ink-3">{e.en}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {step.links && (
                <div className="flex flex-wrap gap-2">
                  {step.links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className={`inline-flex h-11 items-center gap-1.5 rounded-2xl px-5 text-[15px] font-semibold ${
                        l.primary ? "bg-brand text-white shadow-[0_8px_24px_-8px_rgb(110_80_250/0.6)]" : "border border-line bg-surface shadow-card"
                      }`}
                    >
                      {l.label} <IconChevronRight size={16} />
                    </Link>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => toggleCrashStep(step.id)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors ${
                    done ? "bg-surface-2 text-ink-2 hover:text-ink" : "bg-brand-green text-white"
                  }`}
                >
                  {done ? "Mark as not done" : (
                    <>
                      <IconCheck size={16} /> Done — next step
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Label({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-ink-2">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple/12 text-[11px] font-bold text-purple">{n}</span>
      {children}
    </div>
  );
}

function SetRow({ set, stats, hydrated }: { set: SetSummary; stats: SetStats; hydrated: boolean }) {
  const base = `/sets/${set.slug}`;
  return (
    <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
      <div className="flex items-center gap-3">
        <span className="text-xl">{set.emoji}</span>
        <Link href={`${base}?from=crash`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:underline">
          {set.title.replace(/^Core: /, "")} <span className="font-normal text-ink-3">· {set.cardCount}</span>
        </Link>
        <Link href={`${base}/learn?from=crash`} className="shrink-0 rounded-full bg-purple/12 px-3 py-1 text-xs font-semibold text-purple hover:bg-purple/20">
          Learn
        </Link>
        <Link href={`${base}/match?from=crash`} className="shrink-0 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink-2 hover:text-ink">
          Match
        </Link>
      </div>
      <MasteryBar
        className="mt-2.5 h-1.5"
        stats={hydrated ? stats : { ...stats, new: stats.total, learning: 0, familiar: 0, mastered: 0 }}
      />
    </div>
  );
}

/** What's been done inside a step, shown on its header even while collapsed. */
function StepProgress({
  step,
  sets,
  stats,
  examProgress,
  verbProgress,
}: {
  step: CrashStep;
  sets: SetSummary[];
  stats: Stats;
  examProgress: ProgressState["exam"] | null;
  verbProgress: ProgressState["verbs"];
}) {
  const words = sets.reduce(
    (a, s) => {
      const st = stats[s.slug];
      return { known: a.known + st.familiar + st.mastered, total: a.total + st.total, started: a.started + st.total - st.new };
    },
    { known: 0, total: 0, started: 0 },
  );
  const tasks = (step.exam ?? []).map((id) => examProgress?.sections[id]?.best);
  const tried = tasks.filter((b) => b !== undefined) as number[];
  const verbs = step.verbs ?? [];
  const stars = verbs.reduce((n, id) => n + (verbProgress[id]?.stars ?? 0), 0);

  const chips: { label: string; full: boolean }[] = [];
  if (words.total && words.started) chips.push({ label: `${words.known}/${words.total} words known`, full: words.known === words.total });
  if (verbs.length && stars) chips.push({ label: `★ ${stars}/${verbs.length * 3} verbs`, full: stars === verbs.length * 3 });
  if (tried.length)
    chips.push({
      label: tasks.length === 1 ? `task best ${Math.round(tried[0] * 100)}%` : `${tried.length}/${tasks.length} tasks · best ${Math.round(Math.max(...tried) * 100)}%`,
      full: tried.length === tasks.length && tried.every((b) => b >= 0.8),
    });
  if (!chips.length) return null;

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {words.total > 0 && words.started > 0 && (
        <div className="w-16">
          <MasteryBar className="h-1.5" stats={sets.reduce((a, s) => sumStats(a, stats[s.slug]), emptyStats(0))} />
        </div>
      )}
      {chips.map((c) => (
        <span
          key={c.label}
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.full ? "bg-green/12 text-green" : "bg-purple/10 text-purple"}`}
        >
          {c.full && "✓ "}
          {c.label}
        </span>
      ))}
    </div>
  );
}

function sumStats(a: SetStats, b: SetStats): SetStats {
  return {
    total: a.total + b.total,
    new: a.new + b.new,
    learning: a.learning + b.learning,
    familiar: a.familiar + b.familiar,
    mastered: a.mastered + b.mastered,
    due: a.due + b.due,
  };
}
