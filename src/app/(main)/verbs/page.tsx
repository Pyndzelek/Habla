import type { Metadata } from "next";
import { VerbHub } from "@/components/verbs/VerbHub";
import { getAllVerbs } from "@/lib/verbs";

export const metadata: Metadata = { title: "Conjugar" };

export default function VerbsPage() {
  return <VerbHub verbs={getAllVerbs()} />;
}
