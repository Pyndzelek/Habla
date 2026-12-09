"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { ItemResult, PartResult } from "@/lib/exam-grade";
import { spring } from "@/lib/motion";
import type { ExamItem, ExamSection } from "@/lib/types";
import { IconLightbulb } from "../ui/icons";
import { Diff } from "../study/TypedQuestion";

export const PART_LABEL: Record<ExamSection["part"], string> = {
  uso: "III. Uso de la lengua",
  escrita: "IV. Expresión escrita",
  unidad5: "Unidad 5 · gustar & co.",
  practica: "Grammar drills",
};

export function SectionBadge({ section, className = "" }: { section: ExamSection; className?: string }) {
  const color = section.part === "unidad5" || section.part === "practica" ? "bg-green/12 text-green" : section.part === "escrita" ? "bg-blue/12 text-blue" : "bg-purple/12 text-purple";
  return (
    <span className={`inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl px-2 font-display text-[15px] font-bold tabular-nums ${color} ${className}`}>
      {section.number}
    </span>
  );
}

export function SectionHeader({ section, showPoints = false }: { section: ExamSection; showPoints?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <SectionBadge section={section} />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-lg font-bold leading-snug tracking-tight sm:text-xl">{section.title}</h2>
        <p className="mt-0.5 text-sm text-ink-3">{section.en}</p>
      </div>
      {showPoints && section.points > 0 && (
        <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2">{section.points} pts</span>
      )}
    </div>
  );
}

export function TipBox({ tip, defaultOpen = false }: { tip: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-amber/25 bg-amber/[0.07]">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-amber">
        <IconLightbulb size={16} /> Grammar tip
        <span className="ml-auto text-xs font-medium opacity-70">{open ? "hide" : "show"}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.p
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="overflow-hidden px-4 text-[14px] leading-relaxed text-ink-2"
          >
            <span className="block pb-3">{tip}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Bank({ words, label = "Word bank" }: { words: string[]; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-ink-3">{label}</span>
      {words.map((w) => (
        <span key={w} className="rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-sm font-medium italic text-ink-2">
          {w}
        </span>
      ))}
    </div>
  );
}

const SPANISH = ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"];

/** Insert a character into whichever input / textarea has focus (works with React-controlled fields). */
function insertIntoFocused(ch: string) {
  const el = document.activeElement;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || el.readOnly) return;
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? start;
  const next = el.value.slice(0, start) + ch + el.value.slice(end);
  const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, next);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  requestAnimationFrame(() => el.setSelectionRange(start + ch.length, start + ch.length));
}

export function AccentBar({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap justify-center gap-1.5 ${className}`}>
      {SPANISH.map((k) => (
        <motion.button
          key={k}
          type="button"
          tabIndex={-1}
          whileTap={{ scale: 0.88, y: 2 }}
          transition={spring.snappy}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => insertIntoFocused(k)}
          className="h-9 w-9 rounded-xl border border-line bg-surface text-base font-medium text-ink-2 shadow-[0_1px_0_var(--line-strong)] transition-colors hover:text-ink"
        >
          {k}
        </motion.button>
      ))}
    </div>
  );
}

export function isPerfect(r: ItemResult) {
  return r.score === 1 && r.parts.every((p) => p.verdict === "correct");
}

/** Practice feedback under an auto-graded item. */
export function Feedback({ item, result }: { item: ExamItem; result: ItemResult }) {
  const perfect = isPerfect(result);
  const right = result.parts.filter((p) => p.ok).length;
  const multi = result.parts.length > 1;
  const cfg = perfect
    ? { title: pick(["¡Correcto!", "¡Muy bien!", "¡Perfecto!", "¡Genial!"]), cls: "bg-green/10 text-green" }
    : result.score === 1
      ? { title: "Correct — check the details", cls: "bg-amber/12 text-amber" }
      : result.score > 0
        ? { title: `${right} of ${result.parts.length} right`, cls: "bg-amber/12 text-amber" }
        : { title: "Not quite", cls: "bg-red/10 text-red" };

  const single = !multi ? result.parts[0] : null;
  const others = otherAnswers(item, single);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={spring.gentle} className={`rounded-[1.25rem] px-5 py-4 ${cfg.cls}`}>
      <div className="font-display text-lg font-bold tracking-tight">{cfg.title}</div>
      {single && !perfect && (
        <div className="mt-2 text-ink">
          <div className="text-[13px] font-medium text-ink-3">{single.ok ? "Correct spelling" : "Correct answer"}</div>
          <div className="mt-0.5 text-xl font-semibold tracking-tight">
            {single.ok && single.diff ? <Diff segments={single.diff} /> : single.expected}
          </div>
          {single.message && <div className="mt-1 text-sm font-medium text-ink-2">{single.message}</div>}
        </div>
      )}
      {multi && !perfect && item.kind !== "label" && (
        <ul className="mt-2 space-y-1 text-[15px] text-ink">
          {result.parts.map((p, i) =>
            p.verdict === "correct" ? null : (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                <span className="w-5 text-right text-xs font-bold text-ink-3">{i + 1}.</span>
                {p.given ? <span className={p.ok ? "text-ink-2" : "text-red line-through decoration-2"}>{p.given}</span> : <span className="text-ink-3">—</span>}
                <span className="text-ink-3">→</span>
                <span className="font-semibold">{p.expected}</span>
                {p.message && <span className="text-xs text-ink-3">({p.message})</span>}
              </li>
            ),
          )}
        </ul>
      )}
      {others.length > 0 && (
        <div className="mt-2 text-sm text-ink-2">
          <span className="font-medium text-ink-3">Also correct: </span>
          {others.join(" · ")}
        </div>
      )}
      {item.note && (
        <div className="mt-3 flex gap-2 text-[14px] leading-snug text-ink-2">
          <IconLightbulb size={17} className="mt-0.5 shrink-0 text-amber" />
          {item.note}
        </div>
      )}
    </motion.div>
  );
}

function otherAnswers(item: ExamItem, part: PartResult | null): string[] {
  const shown = (part?.expected ?? "").toLowerCase();
  const clean = (s: string) => s.replace(/[()]/g, "");
  if (item.kind === "ask") return item.accepted.filter((a) => a.toLowerCase() !== shown).slice(0, 3);
  if (item.kind === "build") return item.accepted.map(clean).filter((a) => a.toLowerCase() !== shown).slice(0, 2);
  return [];
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Short text describing an item, for mistake lists. */
export function itemPrompt(item: ExamItem): string {
  switch (item.kind) {
    case "open":
      return item.prompt;
    case "ask":
      return `→ ${item.answer}`;
    case "gap":
    case "choice":
      return item.text.length > 120 ? `${item.text.slice(0, 117)}…` : item.text;
    case "build":
      return item.prompt;
    case "picture":
      return item.icon.startsWith("svg:") ? "Picture" : item.icon;
    case "clock":
      return `🕒 ${item.time}`;
    case "label":
      return "House drawing";
    case "writing":
      return "Email";
  }
}

export function MistakeList({ rows }: { rows: { item: ExamItem; result: ItemResult }[] }) {
  const wrong = rows.filter((r) => r.result.score < 1);
  if (!wrong.length) return <p className="text-center text-sm text-ink-3">No mistakes — nothing to review.</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-card">
      {wrong.map(({ item, result }) => (
        <li key={item.id} className="px-4 py-3">
          <div className="text-[13px] text-ink-3">{itemPrompt(item)}</div>
          <div className="mt-1 space-y-0.5">
            {result.parts
              .filter((p) => !p.ok)
              .slice(0, 6)
              .map((p, i) => (
                <div key={i} className="flex flex-wrap items-baseline gap-x-2 text-[15px]">
                  {item.kind === "writing" ? (
                    <span className="text-ink-2">
                      ✗ {p.expected}
                      {p.given && <span className="text-ink-3"> (you wrote {p.given})</span>}
                    </span>
                  ) : (
                    <>
                      {p.given ? <span className="text-red line-through decoration-2">{p.given}</span> : <span className="text-ink-3">(blank)</span>}
                      <span className="text-ink-3">→</span>
                      <span className="font-semibold text-ink">{p.expected}</span>
                    </>
                  )}
                </div>
              ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
