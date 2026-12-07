import { Dashboard } from "@/components/home/Dashboard";
import { getAllSets, summarize } from "@/lib/sets";
import { getAllVerbs } from "@/lib/verbs";

export default function Home() {
  return <Dashboard sets={getAllSets().map(summarize)} verbIds={getAllVerbs().map((v) => v.id)} />;
}
