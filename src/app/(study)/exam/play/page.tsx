import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamPlayEntry } from "@/components/exam/ExamPlayEntry";
import { getExam } from "@/lib/exam";

export const metadata: Metadata = { title: "Examen" };

export default function ExamPlayPage() {
  return (
    <Suspense>
      <ExamPlayEntry exam={getExam()} />
    </Suspense>
  );
}
