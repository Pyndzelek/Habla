import { Dashboard } from "@/components/home/Dashboard";
import { getExam } from "@/lib/exam";
import { getAllSets, summarize } from "@/lib/sets";
import { getAllVerbs } from "@/lib/verbs";

export default function Home() {
  return (
    <Dashboard
      sets={getAllSets().map(summarize)}
      verbIds={getAllVerbs().map((v) => v.id)}
      examTasks={getExam().sections.filter((s) => s.part !== "unidad5").length}
    />
  );
}
