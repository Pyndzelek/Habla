"use client";

import { useSearchParams } from "next/navigation";
import type { StudySet } from "@/lib/types";
import { StudySession, type Mode } from "../study/StudySession";

const TITLE: Record<Mode, string> = { learn: "Learn · core words", write: "Write · core words", review: "Review · core words" };

/** /crash/drill?mode=learn|write|review — every core set of the crash course in one session. */
export function CrashDrillEntry({ sets }: { sets: StudySet[] }) {
  const param = useSearchParams().get("mode");
  const mode: Mode = param === "write" || param === "review" ? param : "learn";
  return <StudySession key={mode} mode={mode} sets={sets} backHref="/crash" title={TITLE[mode]} />;
}
