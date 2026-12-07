import type { Metadata } from "next";
import { Suspense } from "react";
import { VerbPlayEntry } from "@/components/verbs/VerbPlayEntry";
import { getAllVerbs } from "@/lib/verbs";

export const metadata: Metadata = { title: "Conjugar" };

export default function VerbPlayPage() {
  return (
    <Suspense>
      <VerbPlayEntry verbs={getAllVerbs()} />
    </Suspense>
  );
}
