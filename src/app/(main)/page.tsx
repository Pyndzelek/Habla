import { Dashboard } from "@/components/home/Dashboard";
import { getExam, isMockPart } from "@/lib/exam";
import { getAllSets, summarize } from "@/lib/sets";
import { getAllVerbs } from "@/lib/verbs";

export default function Home() {
  return (
    <Dashboard
      sets={getAllSets().map(summarize)}
      verbIds={getAllVerbs().map((v) => v.id)}
      examTasks={getExam().sections.filter((s) => isMockPart(s.part)).length}
    />
  );
}
