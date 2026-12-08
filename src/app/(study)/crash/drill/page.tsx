import type { Metadata } from "next";
import { Suspense } from "react";
import { CrashDrillEntry } from "@/components/crash/CrashDrillEntry";
import { CORE_SET_SLUGS } from "@/lib/crash";
import { getAllSets } from "@/lib/sets";

export const metadata: Metadata = { title: "Core words" };

export default function CrashDrillPage() {
  return (
    <Suspense>
      <CrashDrillEntry sets={getAllSets().filter((s) => CORE_SET_SLUGS.includes(s.slug))} />
    </Suspense>
  );
}
