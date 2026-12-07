import type { Metadata } from "next";
import { ExamHub } from "@/components/exam/ExamHub";
import { getExam } from "@/lib/exam";

export const metadata: Metadata = { title: "Examen" };

export default function ExamPage() {
  return <ExamHub exam={getExam()} />;
}
