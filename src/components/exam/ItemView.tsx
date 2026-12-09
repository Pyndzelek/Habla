"use client";

import { motion } from "motion/react";
import { Fragment, useMemo, useRef, useState } from "react";
import { BLANK, checkHits, clockAnswers, wordCount, type ItemResult, type ItemValue, type PartResult } from "@/lib/exam-grade";
import { HOUSE_SPOTS } from "@/lib/exam-figures";
import { spring } from "@/lib/motion";
import type {
  AskItem, BuildItem, ChoiceItem, ClockItem, ExamItem, ExamSection, GapItem, LabelItem, OpenItem, PictureItem, WritingItem,
} from "@/lib/types";
import { IconCheck, IconX } from "../ui/icons";
import { Bank } from "./parts";
import { ClockFace, HouseDrawing, PictureIcon } from "./figures";

export interface ItemViewProps {
  item: ExamItem;
  section: ExamSection;
  value: ItemValue;
  onChange: (v: ItemValue) => void;
  /** Graded: show right / wrong in place and lock the inputs. */
  result?: ItemResult | null;
  /** Self-checked items: show the model answers and the marking controls. */
  marking?: boolean;
  marks?: boolean[];
  onMarks?: (m: boolean[]) => void;
  /** Enter in the last input. */
  onEnter?: () => void;
  autoFocus?: boolean;
}

export function ItemView(props: ItemViewProps) {
  switch (props.item.kind) {
    case "gap":
      return <Gap {...props} item={props.item} />;
    case "choice":
      return <Choice {...props} item={props.item} />;
    case "ask":
      return <Ask {...props} item={props.item} />;
    case "build":
      return <Build {...props} item={props.item} />;
    case "picture":
      return <Picture {...props} item={props.item} />;
    case "clock":
      return <Clock {...props} item={props.item} />;
    case "label":
      return <Label {...props} item={props.item} />;
    case "open":
      return <Open {...props} item={props.item} />;
    case "writing":
      return <Writing {...props} item={props.item} />;
  }
}

type P<T> = Omit<ItemViewProps, "item"> & { item: T };

// --- shared ------------------------------------------------------------------------

function stateClass(part: PartResult | undefined, base: string) {
  if (!part) return `${base} border-line-strong focus:border-purple`;
  if (part.ok && part.verdict === "correct") return `${base} border-green bg-green/10 text-green`;
  if (part.ok) return `${base} border-amber bg-amber/10 text-amber`;
  return `${base} border-red bg-red/10 text-red`;
}

function setAt(value: ItemValue, i: number, v: string): ItemValue {
  const next = [...value];
  next[i] = v;
  return next;
}

function TextAnswer({
  value,
  onChange,
  part,
  placeholder,
  onEnter,
  autoFocus,
  large = false,
}: {
  value: string;
  onChange: (v: string) => void;
  part?: PartResult;
  placeholder: string;
  onEnter?: () => void;
  autoFocus?: boolean;
  large?: boolean;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter?.();
        }
      }}
      readOnly={!!part}
      autoFocus={autoFocus}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      lang="es"
      placeholder={placeholder}
      className={stateClass(
        part,
        `w-full rounded-2xl border-2 bg-surface px-4 font-medium outline-none transition-colors placeholder:text-ink-3/60 ${large ? "h-16 text-2xl" : "h-14 text-lg"}`,
      )}
    />
  );
}

// --- gap -----------------------------------------------------------------------------

function Gap({ item, section, value, onChange, result, onEnter, autoFocus }: P<GapItem>) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const pieces = item.text.split(BLANK);
  const bank = item.bank ?? section.bank;
  const long = item.text.length > 160;

  return (
    <div className="space-y-4">
      {bank && <Bank words={bank} label={item.bank ? "Verbs" : "Use"} />}
      <div className={`whitespace-pre-line leading-[2.6] ${long ? "text-[17px]" : "text-xl sm:text-2xl"}`} lang="es">
        {pieces.map((piece, i) => (
          <Fragment key={i}>
            {piece}
            {i < pieces.length - 1 && (
              <span className="inline-flex items-baseline">
                <input
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  value={value[i] ?? ""}
                  onChange={(e) => onChange(setAt(value, i, e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    const next = refs.current[i + 1];
                    if (next && !result) next.focus();
                    else onEnter?.();
                  }}
                  readOnly={!!result}
                  autoFocus={autoFocus && i === 0}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label={`Blank ${i + 1}`}
                  style={{ width: `${Math.max(6, (value[i] ?? "").length + 2)}ch` }}
                  className={stateClass(
                    result?.parts[i],
                    "mx-1 h-10 rounded-xl border-2 bg-surface px-2 text-center font-semibold outline-none transition-colors",
                  )}
                />
                {result && !result.parts[i].ok && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="mr-1 rounded-lg bg-green/12 px-1.5 text-[0.85em] font-semibold text-green"
                  >
                    {result.parts[i].expected}
                  </motion.span>
                )}
              </span>
            )}
          </Fragment>
        ))}
        {item.hint && <span className="ml-1 text-[0.8em] font-semibold italic text-ink-3">{item.hint}</span>}
      </div>
    </div>
  );
}

// --- choice --------------------------------------------------------------------------

function Choice({ item, value, onChange, result }: P<ChoiceItem>) {
  const [order] = useState(() => {
    const idx = item.options.map((_, i) => i);
    if (item.keepOrder) return idx;
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  });
  const picked = value[0] === "" || value[0] === undefined ? -1 : Number(value[0]);
  const [before, after] = item.text.split(BLANK);
  const fill = picked >= 0 ? item.options[picked] : null;

  return (
    <div className="space-y-6">
      <p className="text-xl leading-relaxed sm:text-2xl" lang="es">
        {before}
        <span
          className={`mx-1 inline-block min-w-16 rounded-xl border-b-2 px-2 text-center font-semibold ${
            result ? (result.score === 1 ? "border-green bg-green/10 text-green" : "border-red bg-red/10 text-red") : fill ? "border-purple bg-purple/10 text-purple" : "border-line-strong text-ink-3"
          }`}
        >
          {fill ?? "…"}
        </span>
        {after}
      </p>
      <div className={`grid gap-2.5 ${item.options.length === 3 || item.options.length >= 5 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {order.map((oi, k) => {
          const isPicked = picked === oi;
          const isAnswer = oi === item.answer;
          const cls = result
            ? isAnswer
              ? "border-green bg-green/10 text-green"
              : isPicked
                ? "border-red bg-red/10 text-red"
                : "border-line opacity-50"
            : isPicked
              ? "border-purple bg-purple/10 text-purple"
              : "border-line hover:border-line-strong";
          return (
            <motion.button
              key={oi}
              type="button"
              disabled={!!result}
              whileTap={result ? undefined : { scale: 0.97 }}
              transition={spring.snappy}
              onClick={() => onChange([String(oi)])}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-surface px-4 py-3 text-left text-lg font-semibold transition-colors ${cls}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-2 text-xs font-bold text-ink-3">{k + 1}</span>
              <span lang="es">{item.options[oi]}</span>
              {result && isAnswer && <IconCheck size={18} className="ml-auto" />}
              {result && isPicked && !isAnswer && <IconX size={18} className="ml-auto" />}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// --- ask / build / picture / clock ------------------------------------------------------

function Ask({ item, value, onChange, result, onEnter, autoFocus }: P<AskItem>) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-surface-2 px-5 py-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-ink-3">Respuesta</div>
        <div className="mt-1 text-xl font-medium italic sm:text-2xl" lang="es">
          {item.answer}
        </div>
      </div>
      <TextAnswer value={value[0] ?? ""} onChange={(v) => onChange([v])} part={result?.parts[0]} placeholder="¿…?" onEnter={onEnter} autoFocus={autoFocus} />
    </div>
  );
}

function Build({ item, value, onChange, result, onEnter, autoFocus }: P<BuildItem>) {
  const words = item.prompt.replace(/[¿?.]/g, "").split("/").map((w) => w.trim());
  const question = item.prompt.includes("¿");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" lang="es">
        {question && <span className="text-xl font-semibold text-ink-3">¿</span>}
        {words.map((w, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="text-ink-3">/</span>}
            <span className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-lg font-semibold">{w}</span>
          </Fragment>
        ))}
        {question && <span className="text-xl font-semibold text-ink-3">?</span>}
      </div>
      <TextAnswer value={value[0] ?? ""} onChange={(v) => onChange([v])} part={result?.parts[0]} placeholder="A … le gusta…" onEnter={onEnter} autoFocus={autoFocus} />
    </div>
  );
}

function Picture({ item, value, onChange, result, onEnter, autoFocus }: P<PictureItem>) {
  return (
    <div className="flex flex-col items-center gap-6">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={spring.bouncy}
        className="flex h-36 w-36 items-center justify-center rounded-[2rem] bg-surface-2 sm:h-40 sm:w-40"
      >
        <PictureIcon icon={item.icon} />
      </motion.div>
      <div className="w-full max-w-md">
        <TextAnswer value={value[0] ?? ""} onChange={(v) => onChange([v])} part={result?.parts[0]} placeholder="el / la …" onEnter={onEnter} autoFocus={autoFocus} large />
      </div>
    </div>
  );
}

function Clock({ item, value, onChange, result, onEnter, autoFocus }: P<ClockItem>) {
  const alts = useMemo(() => clockAnswers(item.time), [item.time]);
  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-xl font-semibold" lang="es">
        ¿Qué hora es?
      </p>
      <ClockFace time={item.time} />
      <div className="w-full max-w-md">
        <TextAnswer value={value[0] ?? ""} onChange={(v) => onChange([v])} part={result?.parts[0]} placeholder="Son las…" onEnter={onEnter} autoFocus={autoFocus} />
        {result && alts.length > 1 && (
          <p className="mt-2 text-center text-sm text-ink-3">
            Both work: {alts.map((a) => a[0].toUpperCase() + a.slice(1)).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

// --- label (house) ---------------------------------------------------------------------

function Label({ item, value, onChange, result }: P<LabelItem>) {
  const [selected, setSelected] = useState<string | null>(null);
  const spots = item.words.map((w) => HOUSE_SPOTS.find((s) => s.id === w)!);
  const number = (id: string) => item.words.indexOf(id) + 1;
  const placedAt = (id: string) => value.indexOf(id);

  const place = (spotIndex: number) => {
    if (result) return;
    if (!selected) {
      if (value[spotIndex]) onChange(setAt(value, spotIndex, ""));
      return;
    }
    const next = value.map((v) => (v === selected ? "" : v));
    next[spotIndex] = selected;
    onChange(next);
    setSelected(null);
  };

  return (
    <div className="space-y-4">
      <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface-2/50 p-1">
        <HouseDrawing />
        {spots.map((s, i) => {
          const placed = value[i];
          const part = result?.parts[i];
          const cls = part
            ? part.ok
              ? "border-green bg-green text-white"
              : "border-red bg-red text-white"
            : placed
              ? "border-purple bg-purple text-white"
              : selected
                ? "border-purple bg-surface text-purple animate-pulse"
                : "border-ink-3 bg-surface text-ink-3";
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => place(i)}
              aria-label={`Spot ${i + 1}`}
              style={{ left: `${(s.x / 400) * 100}%`, top: `${(s.y / 260) * 100}%` }}
              className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-bold shadow-card transition-colors sm:h-8 sm:w-8 sm:text-sm ${cls}`}
            >
              {placed ? number(placed) : ""}
              {part && !part.ok && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-green px-0.5 text-[10px] text-white">
                  {i + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-center text-sm text-ink-3">
        {result ? "Green badge = the number that belongs in the red circle." : selected ? "Now tap a circle on the drawing." : "Tap a word, then the circle where it belongs."}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {item.words.map((w, i) => {
          const at = placedAt(w);
          const isSel = selected === w;
          return (
            <motion.button
              key={w}
              type="button"
              disabled={!!result}
              whileTap={result ? undefined : { scale: 0.95 }}
              onClick={() => setSelected(isSel ? null : w)}
              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-[15px] font-semibold transition-colors ${
                isSel ? "border-purple bg-purple/10 text-purple" : at >= 0 ? "border-line bg-surface-2 text-ink-3" : "border-line bg-surface hover:border-line-strong"
              }`}
              lang="es"
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${at >= 0 ? "bg-purple text-white" : "bg-surface-2 text-ink-3"}`}>
                {i + 1}
              </span>
              {HOUSE_SPOTS.find((s) => s.id === w)?.label}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// --- self-checked: open questions and writing --------------------------------------------

function MarkButtons({ marks, onMarks }: { marks?: boolean[]; onMarks?: (m: boolean[]) => void }) {
  const v = marks?.[0];
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => onMarks?.([true])}
        className={`flex h-12 items-center justify-center gap-2 rounded-2xl border-2 font-semibold transition-colors ${
          v === true ? "border-green bg-green text-white" : "border-green/40 bg-green/10 text-green hover:border-green"
        }`}
      >
        <IconCheck size={18} /> Mine is correct
      </button>
      <button
        type="button"
        onClick={() => onMarks?.([false])}
        className={`flex h-12 items-center justify-center gap-2 rounded-2xl border-2 font-semibold transition-colors ${
          v === false ? "border-red bg-red text-white" : "border-red/40 bg-red/10 text-red hover:border-red"
        }`}
      >
        <IconX size={18} /> Needs work
      </button>
    </div>
  );
}

function Models({ models, title = "Model answers" }: { models: string[]; title?: string }) {
  return (
    <div className="rounded-2xl bg-blue/[0.07] px-4 py-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-blue">{title}</div>
      <ul className="mt-1.5 space-y-1.5">
        {models.map((m) => (
          <li key={m} className="whitespace-pre-line text-[16px] leading-snug text-ink" lang="es">
            {m}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Open({ item, value, onChange, marking, marks, onMarks, onEnter, autoFocus }: P<OpenItem>) {
  const hits = checkHits(value[0] ?? "", item.checks);
  return (
    <div className="space-y-4">
      <p className="text-xl font-semibold sm:text-2xl" lang="es">
        {item.prompt}
      </p>
      <textarea
        value={value[0] ?? ""}
        onChange={(e) => onChange([e.target.value])}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onEnter?.();
          }
        }}
        readOnly={marking}
        autoFocus={autoFocus}
        rows={2}
        lang="es"
        spellCheck={false}
        placeholder="Answer in a full sentence…"
        className="w-full resize-none rounded-2xl border-2 border-line-strong bg-surface px-4 py-3 text-lg outline-none transition-colors placeholder:text-ink-3/60 focus:border-purple read-only:bg-surface-2"
      />
      {marking && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring.gentle} className="space-y-3">
          {item.checks && item.checks.length > 0 && (
            <ul className="space-y-1">
              {item.checks.map((c, i) => (
                <li key={c.label} className={`flex items-center gap-2 text-sm font-medium ${hits[i] ? "text-green" : "text-amber"}`}>
                  {hits[i] ? <IconCheck size={16} /> : <IconX size={16} />} {c.label}
                </li>
              ))}
            </ul>
          )}
          <Models models={item.models} />
          {item.note && <p className="text-sm text-ink-2">💡 {item.note}</p>}
          <div>
            <div className="mb-2 text-sm font-medium text-ink-3">Compare: grammar right and it answers the question?</div>
            <MarkButtons marks={marks} onMarks={onMarks} />
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Writing({ item, value, onChange, marking, marks = [], onMarks, autoFocus }: P<WritingItem>) {
  const text = value[0] ?? "";
  const words = wordCount(text);
  const inRange = words >= item.min && words <= item.max;
  const [showPhrases, setShowPhrases] = useState(false);

  return (
    <div className="space-y-4">
      <p className="text-[16px] leading-relaxed text-ink-2" lang="es">
        {item.prompt}
      </p>
      <div>
        <div className="text-sm font-semibold text-ink">En el correo debes:</div>
        <ul className="mt-1.5 space-y-1">
          {item.points.map((p, i) => (
            <li key={p} className="flex gap-2 text-[15px] text-ink-2" lang="es">
              {marking ? (
                <button
                  type="button"
                  onClick={() => onMarks?.(item.points.map((_, k) => (k === i ? !marks[k] : !!marks[k])))}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                    marks[i] ? "border-green bg-green text-white" : "border-line-strong"
                  }`}
                  aria-label={`Covered: ${p}`}
                >
                  {marks[i] && <IconCheck size={13} />}
                </button>
              ) : (
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-3" />
              )}
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-hidden rounded-2xl border-2 border-line-strong bg-surface focus-within:border-purple">
        {(item.to || item.subject) && (
          <div className="border-b border-line bg-surface-2 px-4 py-2 text-[13px] text-ink-2">
            {item.to && (
              <>
                <b>Para:</b> {item.to}
                {item.subject && <span className="mx-2 text-ink-3">|</span>}
              </>
            )}
            {item.subject && (
              <>
                <b>Asunto:</b> {item.subject}
              </>
            )}
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => onChange([e.target.value])}
          readOnly={marking}
          autoFocus={autoFocus}
          rows={9}
          lang="es"
          spellCheck={false}
          placeholder={item.start ?? "Hola,"}
          className="block w-full resize-y bg-transparent px-4 py-3 text-[16px] leading-relaxed outline-none placeholder:text-ink-3/60"
        />
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-sm">
          <span className={`font-semibold tabular-nums ${inRange ? "text-green" : words > item.max ? "text-red" : "text-ink-3"}`}>
            {words} words
          </span>
          <span className="text-ink-3">
            aim {item.min}–{item.max}
          </span>
        </div>
      </div>
      {!marking && item.phrases && (
        <div>
          <button type="button" onClick={() => setShowPhrases((s) => !s)} className="text-sm font-semibold text-purple">
            {showPhrases ? "Hide" : "Show"} useful phrases
          </button>
          {showPhrases && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {item.phrases.map((p) => (
                <li key={p} className="rounded-lg bg-surface-2 px-2.5 py-1 text-sm text-ink-2" lang="es">
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {marking && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring.gentle} className="space-y-3">
          <p className="text-sm font-medium text-ink-2">
            Tick every point your email really covers{inRange ? "" : ` — and note the length: ${words} words (aim ${item.min}–${item.max})`}.
          </p>
          <Models models={item.models} title={item.models.length > 1 ? "Model emails" : "Model email"} />
        </motion.div>
      )}
    </div>
  );
}
