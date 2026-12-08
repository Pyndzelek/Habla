"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { getProgress, examKey } from "@/lib/progress";
import type { Exam, ExamItem, ExamSection } from "@/lib/types";
import { ClientOnly } from "../study/StudyChrome";
import { shuffled } from "../verbs/parts";
import { MockRunner } from "./MockRunner";
import { PracticeRunner } from "./PracticeRunner";

/**
 * /exam/play?mode=mock               — the whole exam, scored /80
 * /exam/play?section=t8[&missed=1]   — practise one task (only last round's mistakes)
 *   &from=crash                      — opened from /crash: back buttons return there
 */
export function ExamPlayEntry({ exam }: { exam: Exam }) {
  const params = useSearchParams();
  return (
    <ClientOnly>
      <Play key={params.toString()} exam={exam} params={params} />
    </ClientOnly>
  );
}

export type ExamBack = { href: string; label: string; from: string };
const BACK_EXAM: ExamBack = { href: "/exam", label: "All tasks", from: "" };
const BACK_CRASH: ExamBack = { href: "/crash", label: "Back to crash course", from: "&from=crash" };

/** Mistakes first, then the sheet's own items and extras alternately, so a round mixes both. */
function buildQueue(section: ExamSection, missedOnly: boolean): ExamItem[] {
  const missed = getProgress().exam?.missed ?? {};
  const isMissed = (i: ExamItem) => !!missed[examKey(section.id, i.id)];
  const size = section.round ?? 10;
  const wrong = shuffled(section.items.filter(isMissed));
  if (missedOnly && wrong.length) return wrong.slice(0, Math.max(size, 10));
  const sheet = shuffled(section.items.filter((i) => !isMissed(i) && i.source !== "extra"));
  const extra = shuffled(section.items.filter((i) => !isMissed(i) && i.source === "extra"));
  const mixed: ExamItem[] = [];
  while (sheet.length || extra.length) {
    if (sheet.length) mixed.push(sheet.shift()!);
    if (extra.length) mixed.push(extra.shift()!);
  }
  return [...wrong, ...mixed].slice(0, size);
}

function Play({ exam, params }: { exam: Exam; params: URLSearchParams }) {
  const section = exam.sections.find((s) => s.id === params.get("section"));
  const back = params.get("from") === "crash" ? BACK_CRASH : BACK_EXAM;
  const [round, setRound] = useState(0);
  const [roundQueue, setRoundQueue] = useState(() => (section ? buildQueue(section, params.get("missed") === "1") : []));

  if (params.get("mode") === "mock" || !section) return <MockRunner exam={exam} back={back} />;

  return (
    <PracticeRunner
      key={round}
      section={section}
      back={back}
      queue={roundQueue}
      onRestart={(missedOnly) => {
        setRoundQueue(buildQueue(section, missedOnly));
        setRound((r) => r + 1);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}
