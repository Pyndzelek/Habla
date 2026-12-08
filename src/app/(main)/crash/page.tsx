import type { Metadata } from "next";
import { CrashCourse, type ExamRef } from "@/components/crash/CrashCourse";
import { CORE_SET_SLUGS, CRASH_PLAN, CRASH_STEPS } from "@/lib/crash";
import { getExam } from "@/lib/exam";
import { getAllSets, summarize } from "@/lib/sets";
import { getAllVerbs } from "@/lib/verbs";

export const metadata: Metadata = { title: "Exam in 24h" };

export default function CrashPage() {
  const sets = getAllSets();
  const exam = getExam();
  const verbs = new Set(getAllVerbs().map((v) => v.id));
  // a typo in the plan should fail the build, not show a dead link
  for (const step of CRASH_STEPS) {
    for (const slug of step.sets ?? []) if (!sets.some((s) => s.slug === slug)) throw new Error(`[crash] step "${step.id}": unknown set "${slug}"`);
    for (const id of step.exam ?? []) if (!exam.sections.some((s) => s.id === id)) throw new Error(`[crash] step "${step.id}": unknown exam section "${id}"`);
    for (const id of step.verbs ?? []) if (!verbs.has(id)) throw new Error(`[crash] step "${step.id}": unknown verb "${id}"`);
  }
  const examRefs: Record<string, ExamRef> = Object.fromEntries(
    exam.sections.map((s) => [s.id, { id: s.id, number: s.number, points: s.points, en: s.en, part: s.part }]),
  );
  return (
    <CrashCourse
      plan={CRASH_PLAN}
      sets={sets.filter((s) => CORE_SET_SLUGS.includes(s.slug)).map(summarize)}
      exam={examRefs}
    />
  );
}
