"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useLocalVerbs, useNative } from "@/lib/english";
import { getProgress } from "@/lib/progress";
import type { Verb } from "@/lib/types";
import { ClientOnly } from "../study/StudyChrome";
import { ConjugationGame } from "./ConjugationGame";
import { shuffled, weakness } from "./parts";
import { SprintGame } from "./SprintGame";

/**
 * /verbs/play?mode=practice|marathon|sprint
 *   &v=tener,ser   — specific verbs (practice)
 *   &group=e-ie    — limit to one group
 *   &weak=1        — the verbs that need most work (practice)
 *   &from=crash    — opened from /crash: back buttons return there
 */
export function VerbPlayEntry({ verbs: raw }: { verbs: Verb[] }) {
  const params = useSearchParams();
  const verbs = useLocalVerbs(raw);
  const native = useNative();
  return (
    <ClientOnly>
      <Play key={`${native}|${params}`} verbs={verbs} params={params} />
    </ClientOnly>
  );
}

function Play({ verbs, params }: { verbs: Verb[]; params: URLSearchParams }) {
  const mode = params.get("mode") ?? "practice";
  const group = params.get("group");
  const ids = params.get("v")?.split(",").filter(Boolean) ?? [];
  const pool = group ? verbs.filter((v) => v.group === group) : verbs;
  const safePool = pool.length ? pool : verbs;
  const backHref = params.get("from") === "crash" ? "/crash" : "/verbs";

  const [queue] = useState<Verb[]>(() => {
    if (ids.length) {
      const picked = ids.map((id) => verbs.find((v) => v.id === id)).filter((v): v is Verb => !!v);
      if (picked.length) return picked;
    }
    if (params.get("weak")) {
      const stats = getProgress().verbs;
      return [...safePool].sort((a, b) => weakness(stats[b.id]) - weakness(stats[a.id])).slice(0, 6);
    }
    return group ? shuffled(safePool) : shuffled(safePool).slice(0, 5);
  });

  if (mode === "sprint") return <SprintGame pool={safePool} backHref={backHref} />;
  if (mode === "marathon") return <ConjugationGame mode="marathon" queue={[]} pool={safePool} backHref={backHref} />;
  return <ConjugationGame mode="practice" queue={queue} pool={safePool} backHref={backHref} />;
}
