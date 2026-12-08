"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { GROUP_LABEL } from "@/lib/conjugate";
import { useLocalVerbs } from "@/lib/english";
import { fadeUp, spring, stagger } from "@/lib/motion";
import { useHydrated, useProgress } from "@/lib/progress";
import { VERB_GROUPS, type Verb, type VerbGroup } from "@/lib/types";
import { IconChevronRight, IconTimer } from "../ui/icons";
import { needsWork, Stars } from "./parts";

const GROUP_HINT: Record<VerbGroup, string> = {
  "regular-ar": "-o, -as, -a, -amos, -áis, -an",
  "regular-er": "-o, -es, -e, -emos, -éis, -en",
  "regular-ir": "-o, -es, -e, -imos, -ís, -en",
  yo: "Only yo changes: hago, salgo, conozco, sé",
  "e-ie": "quiero, quieres, quiere… but queremos, queréis",
  "o-ue": "puedo, puedes, puede… but podemos, podéis",
  "e-i": "pido, pides, pide… but pedimos, pedís",
  irregular: "soy, estoy, tengo, voy — learn them by heart",
  reflexive: "me, te, se, nos, os, se + the verb",
};

export function VerbHub({ verbs: raw }: { verbs: Verb[] }) {
  const verbs = useLocalVerbs(raw);
  const p = useProgress();
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<VerbGroup | "all">("all");
  const stats = hydrated ? p.verbs ?? {} : {};
  const records = hydrated ? p.verbRecords : { marathon: 0, sprint: 0 };

  const groups = useMemo(() => VERB_GROUPS.filter((g) => verbs.some((v) => v.group === g)), [verbs]);
  const shown = filter === "all" ? groups : [filter];
  const totalStars = verbs.reduce((n, v) => n + (stats[v.id]?.stars ?? 0), 0);
  const perfect = verbs.filter((v) => stats[v.id]?.stars === 3).length;
  const weakCount = verbs.filter((v) => needsWork(stats[v.id])).length;
  const scope = filter === "all" ? "" : `&group=${filter}`;
  const scopeLabel = filter === "all" ? "All verbs" : GROUP_LABEL[filter].title;

  return (
    <motion.div variants={stagger(0.06)} initial="hidden" animate="show">
      <motion.div variants={fadeUp}>
        <h1 className="font-display text-[2.6rem] font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
          <span className="text-gradient">¡A conjugar!</span>
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-3">
          Conjugate each verb through all six persons — yo, tú, él, nosotros, vosotros, ellos. Endings light up in blue,
          irregular letters in amber.
        </p>
      </motion.div>

      {/* Modes */}
      <motion.div variants={fadeUp} className="mt-8 grid gap-3 sm:grid-cols-3">
        <ModeCard
          href={`/verbs/play?mode=practice${scope}`}
          className="border border-line bg-surface text-ink shadow-card"
          icon="⚡"
          title={filter === "all" ? "Quick 5" : "Practise group"}
          text={filter === "all" ? "Five random verbs, every person." : `Every ${GROUP_LABEL[filter].short} verb, one by one.`}
          foot={scopeLabel}
        />
        <ModeCard
          href={`/verbs/play?mode=marathon${scope}`}
          className="bg-brand text-white shadow-lift"
          icon="❤️❤️❤️"
          title="Maratón"
          text="Three lives. How many full tables can you do in a row?"
          foot={hydrated && records.marathon > 0 ? `Best: ${records.marathon} tables` : scopeLabel}
        />
        <ModeCard
          href={`/verbs/play?mode=sprint${scope}`}
          className="bg-brand-green text-white shadow-lift"
          icon={<IconTimer size={26} />}
          title="Contrarreloj"
          text="60 seconds, random verb + person. Streaks multiply points."
          foot={hydrated && records.sprint > 0 ? `Best: ${records.sprint} points` : scopeLabel}
        />
      </motion.div>

      {/* Progress + weak verbs */}
      <motion.div variants={fadeUp} className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold shadow-card">
          <span className="text-amber">★</span>
          <span className="tabular-nums">
            {totalStars}
            <span className="text-ink-3">/{verbs.length * 3}</span>
          </span>
          <span className="text-ink-3">· {perfect} perfect</span>
        </div>
        {weakCount > 0 && (
          <Link
            href={`/verbs/play?mode=practice&weak=1${scope}`}
            className="flex items-center gap-1.5 rounded-full bg-red/10 px-4 py-2 text-sm font-semibold text-red transition-transform hover:scale-[1.03] active:scale-95"
          >
            <span className="h-2 w-2 rounded-full bg-red" /> {weakCount} need work — practise them
            <IconChevronRight size={15} />
          </Link>
        )}
      </motion.div>

      {/* Filter */}
      <motion.div variants={fadeUp} className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>
          All · {verbs.length}
        </Chip>
        {groups.map((g) => (
          <Chip key={g} active={filter === g} onClick={() => setFilter(g)}>
            {GROUP_LABEL[g].emoji} {GROUP_LABEL[g].short}
          </Chip>
        ))}
      </motion.div>

      {/* Groups */}
      <div className="mt-6 space-y-10">
        {shown.map((g) => {
          const list = verbs.filter((v) => v.group === g);
          return (
            <motion.section key={g} variants={fadeUp} initial="hidden" animate="show" layout>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight">
                    {GROUP_LABEL[g].emoji} {GROUP_LABEL[g].title}
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-3">{GROUP_HINT[g]}</p>
                </div>
                <Link
                  href={`/verbs/play?mode=practice&group=${g}`}
                  className="flex items-center gap-1 rounded-full bg-purple/10 px-3.5 py-1.5 text-sm font-semibold text-purple transition-transform hover:scale-[1.03] active:scale-95"
                >
                  Practise all {list.length} <IconChevronRight size={15} />
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {list.map((v) => (
                  <VerbTile key={v.id} verb={v} stars={stats[v.id]?.stars ?? 0} played={!!stats[v.id]} weak={needsWork(stats[v.id])} />
                ))}
              </div>
            </motion.section>
          );
        })}
      </div>
    </motion.div>
  );
}

function ModeCard({
  href,
  className,
  icon,
  title,
  text,
  foot,
}: {
  href: string;
  className: string;
  icon: React.ReactNode;
  title: string;
  text: string;
  foot: string;
}) {
  return (
    <Link href={href} className="block">
      <motion.div
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.97 }}
        transition={spring.snappy}
        className={`relative flex h-full min-h-44 flex-col justify-between overflow-hidden rounded-card p-5 ${className}`}
      >
        <div className="text-2xl leading-none">{icon}</div>
        <div className="mt-5">
          <div className="font-display text-2xl font-bold tracking-tight">{title}</div>
          <p className="mt-1 text-[15px] leading-snug opacity-80">{text}</p>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider opacity-70">
            {foot} <IconChevronRight size={16} />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
        active ? "text-white" : "bg-surface-2 text-ink-2 hover:text-ink"
      }`}
    >
      {active && <motion.span layoutId="verb-chip" transition={spring.snappy} className="bg-brand absolute inset-0 -z-0 rounded-full" />}
      <span className="relative">{children}</span>
    </button>
  );
}

function VerbTile({ verb, stars, played, weak }: { verb: Verb; stars: number; played: boolean; weak: boolean }) {
  return (
    <Link href={`/verbs/play?mode=practice&v=${verb.id}`} prefetch={false}>
      <motion.div
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.97 }}
        transition={spring.snappy}
        className={`relative h-full rounded-2xl border bg-surface px-4 py-3 shadow-card transition-shadow hover:shadow-lift ${
          stars === 3 ? "border-amber/40" : "border-line"
        }`}
      >
        {weak && <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-red" title="Needs work" />}
        <div className="truncate font-display text-lg font-bold tracking-tight">{verb.es}</div>
        <div className="truncate text-[13px] text-ink-3">{verb.pl}</div>
        <div className="mt-2 flex h-4 items-center">
          {played ? <Stars value={stars} size={14} /> : <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">new</span>}
        </div>
      </motion.div>
    </Link>
  );
}
