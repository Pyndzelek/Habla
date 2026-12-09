/**
 * The "exam in 24 hours" crash course: an ordered plan that combines cheat sheets,
 * the small `core-*` vocabulary sets, verb drills and the matching exam tasks.
 * Slugs, exam section ids and verb ids are checked at build time by `/crash`.
 */

/** A cheat-sheet block. `**bold**` is supported in lines and cells. */
export interface Cheat {
  title?: string;
  /** First row is the header. */
  table?: string[][];
  lines?: string[];
}

export interface CrashStep {
  /** Permanent — progress is keyed by it. */
  id: string;
  title: string;
  es: string;
  minutes: number;
  /** Which exam points this step earns. */
  why: string;
  cheat: Cheat[];
  /** core sets to learn (slugs). */
  sets?: string[];
  /** Verb ids for a conjugation drill. */
  verbs?: string[];
  /** Exam section ids to practise. */
  exam?: string[];
  /** Extra links (drills, mock). */
  links?: { label: string; href: string; primary?: boolean }[];
}

export interface CrashBlock {
  title: string;
  en: string;
  steps: CrashStep[];
}

export const CRASH_PLAN: CrashBlock[] = [
  {
    title: "Bloque 1 · Lo básico",
    en: "Verbs, yourself, questions, time — the base of tasks 1–4 (30 points).",
    steps: [
      {
        id: "presente",
        title: "Present tense in 20 minutes",
        es: "El presente",
        minutes: 30,
        why: "Every task uses it · task 3 (5 pts) is pure conjugation",
        cheat: [
          {
            title: "Regular endings — drop -ar / -er / -ir, add:",
            table: [
              ["", "hablar", "comer", "vivir"],
              ["yo", "habl**o**", "com**o**", "viv**o**"],
              ["tú", "habl**as**", "com**es**", "viv**es**"],
              ["él / ella / usted", "habl**a**", "com**e**", "viv**e**"],
              ["nosotros", "habl**amos**", "com**emos**", "viv**imos**"],
              ["vosotros", "habl**áis**", "com**éis**", "viv**ís**"],
              ["ellos / ustedes", "habl**an**", "com**en**", "viv**en**"],
            ],
          },
          {
            title: "The 4 irregulars you can't avoid",
            table: [
              ["", "ser", "estar", "tener", "ir"],
              ["yo", "soy", "estoy", "tengo", "voy"],
              ["tú", "eres", "estás", "tienes", "vas"],
              ["él", "es", "está", "tiene", "va"],
              ["nosotros", "somos", "estamos", "tenemos", "vamos"],
              ["vosotros", "sois", "estáis", "tenéis", "vais"],
              ["ellos", "son", "están", "tienen", "van"],
            ],
          },
          {
            title: "Patterns",
            lines: [
              "Irregular **yo** only: hacer → **hago**, salir → **salgo**, poner → **pongo**, saber → **sé**, ver → **veo**, conocer → **conozco**.",
              "Stem change in all but nosotros/vosotros: **e→ie** querer → quiero, empezar → empieza · **o→ue** poder → puedo, dormir → duermo, volver → vuelvo · **u→ue** jugar → juego · **e→i** pedir → pido.",
              "Reflexive: pronoun first — **me** levanto, **te** levantas, **se** levanta, **nos** levantamos, **os** levantáis, **se** levantan.",
              "Exam trick (task 3): find the subject first. Two people (Adrián y Marta) → **-an / -en**.",
            ],
          },
        ],
        verbs: ["ser", "estar", "tener", "ir", "hablar", "comer", "vivir", "hacer", "querer", "poder", "jugar", "levantarse"],
        exam: ["t3"],
      },
      {
        id: "yo",
        title: "Introduce yourself & ask questions",
        es: "Preséntate y pregunta",
        minutes: 40,
        why: "Task 1 (10 pts) + task 2 (10 pts) — the two biggest grammar tasks",
        cheat: [
          {
            title: "Task 1 — answer with the yo form of the verb in the question",
            table: [
              ["Question (tú)", "Answer (yo)"],
              ["¿Cómo te **llamas**?", "**Me llamo** Ana."],
              ["¿De dónde **eres**?", "**Soy** de Polonia. Soy polaco/a."],
              ["¿Cuántos años **tienes**?", "**Tengo** veinte años."],
              ["¿Dónde **vives**?", "**Vivo** en Varsovia."],
              ["¿Qué **desayunas**?", "**Desayuno** café con leche."],
              ["¿**Tocas** algún instrumento?", "Sí, **toco** la guitarra. / No, no toco ningún instrumento."],
            ],
          },
          {
            title: "Task 2 — write the question: turn yo back into tú",
            lines: [
              "soy → **eres** · tengo → **tienes** · vivo → **vives** · me llamo → **te llamas** · mi → **tu**.",
              "Pick the question word from the answer: a place → **¿Dónde…?** · a time → **¿A qué hora…?** · a number → **¿Cuántos/as…?** · a description → **¿Cómo es…?** · a reason → **¿Por qué…?**",
              "Sí / No answer → no question word, just the verb: Sí, tengo dos gatos → **¿Tienes mascotas?**",
              "Always write both **¿ ?** and the accent on question words: qué, cómo, dónde, cuándo, cuántos.",
            ],
          },
        ],
        sets: ["core-presentarse", "core-preguntas"],
        exam: ["t1", "t2"],
      },
      {
        id: "hora",
        title: "Time & days",
        es: "La hora y los días",
        minutes: 25,
        why: "Task 4 (5 pts) + time questions in tasks 1 and 2",
        cheat: [
          {
            lines: [
              "**Es la una** (1:00) — every other hour is plural: **son las dos, son las tres…**",
              "Past the hour: **y cinco, y diez, y cuarto, y veinte, y veinticinco, y media**.",
              "After :30, go to the NEXT hour with **menos**: 7:45 → son las **ocho menos cuarto**, 9:50 → son las **diez menos diez**.",
              "«At» a time: **a las** ocho, **a la** una. Part of day: de la mañana / de la tarde / de la noche.",
              "Days are lowercase, with el: **el lunes** (on Monday), **los sábados** (on Saturdays). Hoy es miércoles.",
            ],
          },
        ],
        sets: ["core-hora", "core-dias"],
        exam: ["t4"],
      },
      {
        id: "rutina",
        title: "Your day",
        es: "Mi rutina",
        minutes: 25,
        why: "Task 1 answers, task 3 texts and the email",
        cheat: [
          {
            title: "One paragraph you can reuse anywhere",
            lines: [
              "Normalmente **me levanto** a las siete, **me ducho** y **desayuno** café con tostadas. **Voy** a la universidad en autobús. **Como** a las dos y por la tarde **estudio**. **Ceno** a las nueve y **me acuesto** a las doce.",
              "Frequency: **siempre** (always) · **normalmente** · **a veces** (sometimes) · **nunca** (never) · **todos los días**.",
            ],
          },
        ],
        sets: ["core-rutina"],
        verbs: ["levantarse", "acostarse", "ducharse", "volver"],
        exam: ["t3"],
      },
    ],
  },
  {
    title: "Bloque 2 · Palabras y artículos",
    en: "Nouns with el / la, the house, clothes, family — tasks 6, 7, 10, 11, 12 (25 points).",
    steps: [
      {
        id: "genero",
        title: "el or la? Objects, food & jobs",
        es: "El género",
        minutes: 40,
        why: "Task 12 (5 pts) is only articles; task 5 (5 pts) checks agreement",
        cheat: [
          {
            lines: [
              "**-o → el** (el libro, el zapato) · **-a → la** (la mesa, la cama).",
              "**-ción / -sión / -dad → la**: la canción, la ciudad.",
              "Traps to memorise: **el** lápiz, **el** reloj, **el** coche, **el** avión, **el** día, **el** mapa, **el** sofá · **la** leche, **la** llave, **la** mano, **la** flor, **la** foto.",
              "Jobs change the ending: el camarer**o** / la camarer**a**, el profesor / la profesor**a**; -ista and -e often don't: el/la estudiante, el/la policía.",
              "Adjectives agree: la leche blanc**a**, los zapatos negr**os**, mucha hambre.",
              "Plural: + **s** after a vowel (libros), + **es** after a consonant (relojes, ciudades) — article los / las.",
            ],
          },
        ],
        sets: ["core-objetos", "core-comida", "core-profesiones"],
        exam: ["t12", "t5"],
      },
      {
        id: "casa",
        title: "The house",
        es: "La casa",
        minutes: 25,
        why: "Task 10 (5 pts) — label the house drawing",
        cheat: [
          {
            lines: [
              "Rooms: el **salón**, el **comedor**, la **cocina**, el **dormitorio**, el **baño** · outside: el **jardín**, el **balcón** · la **escalera**.",
              "Things: el **sofá**, la **cama**, el **armario**, el **espejo**, la **ventana**, la **puerta**, la mesa, la silla.",
              "Accents count: salón, jardín, balcón, sofá.",
            ],
          },
        ],
        sets: ["core-casa-habitaciones", "core-casa-cosas"],
        exam: ["t10"],
      },
      {
        id: "ropa",
        title: "Clothes + este / ese / aquel",
        es: "La ropa y los demostrativos",
        minutes: 25,
        why: "Task 6 (5 pts) — and clothes appear in tasks 5 and 12",
        cheat: [
          {
            title: "Demonstratives: read the place word in the sentence",
            table: [
              ["", "el", "la", "los", "las"],
              ["aquí (here)", "este", "esta", "estos", "estas"],
              ["ahí (there, near you)", "ese", "esa", "esos", "esas"],
              ["allí (over there)", "aquel", "aquella", "aquellos", "aquellas"],
            ],
          },
          {
            lines: [
              "¿Cuánto cuesta **ese** bañador de **ahí**? · Me gustan **aquellos** zapatos de **allí**.",
              "llevar = wear: Hoy **llevo** unos vaqueros y una camiseta blanca.",
            ],
          },
        ],
        sets: ["core-ropa"],
        exam: ["t6"],
      },
      {
        id: "familia",
        title: "Family + possessives",
        es: "La familia y los posesivos",
        minutes: 30,
        why: "Task 11 (5 pts) family tree + task 7 (5 pts) possessives",
        cheat: [
          {
            title: "Possessives: who owns it, then the noun's number",
            table: [
              ["owner", "one thing", "several"],
              ["yo", "mi", "mis"],
              ["tú", "tu", "tus"],
              ["él / ella / usted", "su", "sus"],
              ["nosotros", "nuestro / nuestra", "nuestros / nuestras"],
              ["vosotros", "vuestro / vuestra", "vuestros / vuestras"],
              ["ellos / ustedes", "su", "sus"],
            ],
          },
          {
            lines: [
              "Señora García (usted) → **sus** hijos. Chicos (vosotros) → **vuestro** gato.",
              "Family tree: padre/madre · hijo/a · hermano/a · abuelo/a · nieto/a · tío/a · primo/a · marido / mujer.",
              "Mixed group → masculine plural: cuatro **nietos**, dos **hermanos**, mis **padres**.",
              "Read the tree from the person in the sentence: «Víctor es el ___ de Patricia» → what is Víctor *to Patricia*?",
            ],
          },
        ],
        sets: ["core-familia"],
        exam: ["t11", "t7"],
      },
    ],
  },
  {
    title: "Bloque 3 · Gramática clave",
    en: "ser / estar / tener / hay, muy / mucho, gustar and the email — tasks 5, 8, 9 and writing (25 points).",
    steps: [
      {
        id: "ser-estar",
        title: "ser, estar, tener, hay",
        es: "Ser, estar, tener y hay",
        minutes: 40,
        why: "Task 8 (5 pts) + task 5 (5 pts) + describing people in task 1",
        cheat: [
          {
            table: [
              ["use", "for", "example"],
              ["**ser**", "who / what someone is like, origin, job", "Es alto y simpático. Soy de Polonia."],
              ["**estar**", "where a specific thing is + how you feel now", "El bar **está** enfrente. Estoy cansado."],
              ["**hay**", "there is / are — with un/una, numbers, nothing", "**Hay** dos farmacias en esta calle."],
              ["**tener**", "have, age, hair/eyes, hambre / sed / frío / calor", "Tiene 15 años. Tengo mucha hambre."],
              ["**llevar**", "wearing: clothes, glasses, beard", "Lleva gafas."],
            ],
          },
          {
            lines: [
              "Task 8 test: **el / la / mis / a name** → está(n) · **un / una / number / no article** → hay · a person + age/hunger/cold → tener.",
              "Happening right now: **estar + -ando / -iendo**: está habl**ando**, están com**iendo**, durmiendo.",
            ],
          },
        ],
        sets: ["core-describir", "core-estados", "core-lugares"],
        verbs: ["ser", "estar", "tener"],
        exam: ["t8", "t5"],
      },
      {
        id: "muy-mucho",
        title: "muy, mucho or mucha?",
        es: "Muy, mucho, mucha",
        minutes: 20,
        why: "Task 5 traps (mucha hambre, mucho frío) + every description in task 1 and the email",
        cheat: [
          {
            title: "Look at the word right after it",
            table: [
              ["next word", "use", "example"],
              ["**adjective / adverb**", "**muy** — never changes", "Es **muy** alta. Son **muy** simpáticos. Estoy **muy** bien."],
              ["**noun**", "**mucho / mucha / muchos / muchas** — agrees with the noun", "**mucho** dinero · **mucha** gente · **muchos** amigos · **muchas** ganas"],
              ["**nothing** (after a verb)", "**mucho** — never changes", "Trabaja **mucho**. Me gustan **mucho** tus zapatos."],
            ],
          },
          {
            lines: [
              "Quick test: can you put **bardzo** in Polish and the next word is a description? → **muy**. Is it **dużo / wiele** + a thing? → **mucho/a/os/as**. Is it after the verb? → **mucho**.",
              "Traps — these are **nouns**, so mucho/mucha: tengo **mucha** hambre · **mucha** sed · **mucho** frío · **mucho** calor · **mucho** sueño · hace **mucho** calor.",
              "But frío as an adjective → muy: el café está **muy** frío.",
              "Feminine nouns with el: el agua, el hambre → **mucha** agua, **mucha** hambre. La gente is singular → **mucha** gente.",
              "**muy** can never stand alone: ¿Te gusta? — Sí, **mucho**. (never «sí, muy») · never «mucho bien» → **muy bien**.",
            ],
          },
        ],
        exam: ["muy-mucho", "t5"],
        links: [{ label: "Example sentences · flashcards", href: "/sets/muy-mucho-frases?from=crash" }],
      },
      {
        id: "gustar",
        title: "gustar & free time",
        es: "Gustar y el tiempo libre",
        minutes: 40,
        why: "Task 9 (5 pts) builds sentences with gustar + Unidad 5",
        cheat: [
          {
            title: "(A + person) + pronoun + gusta / gustan",
            table: [
              ["", "pronoun", "one thing / verb", "plural thing"],
              ["(a mí)", "me", "me gusta el café", "me gustan los perros"],
              ["(a ti)", "te", "te gusta bailar", "te gustan las series"],
              ["a él / a Juan", "le", "le encanta la música", "le encantan los videojuegos"],
              ["(a nosotros)", "nos", "nos gusta ir a la playa", "nos gustan los gatos"],
              ["(a vosotros)", "os", "os interesa el arte", "os interesan los libros"],
              ["a ellos / a mis padres", "les", "les gusta viajar", "les gustan las fiestas"],
            ],
          },
          {
            lines: [
              "Task 9 recipe: «Mis padres / encantar / ver series» → **A** mis padres **les encanta** ver series. Add the article to nouns: **los** helados, **la** música.",
              "**no** goes before the pronoun: **No me gustan** los lunes.",
              "Same pattern: encantar, interesar, aburrir, molestar, doler (me **duele** la cabeza).",
            ],
          },
        ],
        sets: ["core-gustos", "core-ocio"],
        exam: ["t9", "u5-1"],
      },
      {
        id: "email",
        title: "The email (60–80 words)",
        es: "Expresión escrita",
        minutes: 35,
        why: "Writing (10 pts) — the biggest single task, and the easiest to prepare",
        cheat: [
          {
            title: "Template — learn it, then swap the details",
            lines: [
              "**Hola, ¿qué tal?**",
              "Me llamo ___, tengo ___ años y soy de Polonia. Vivo en ___ con mi familia. Soy estudiante: estudio ___ en la universidad.",
              "Soy alto/a, moreno/a y bastante simpático/a. En mi tiempo libre **me gusta** leer, escuchar música y hacer deporte. **También me encanta** viajar.",
              "Quiero practicar español contigo. **¿Quedamos el sábado a las cinco** en la cafetería de la universidad?",
              "**¡Hasta el sábado! Un abrazo,** ___",
            ],
          },
          {
            lines: [
              "Tick EVERY point in the task — each missing one costs marks. Count your words (60–80).",
              "Short correct sentences beat long risky ones. Use linkers: **y, pero, también, porque**.",
            ],
          },
        ],
        sets: ["core-email"],
        exam: ["escrita"],
      },
    ],
  },
  {
    title: "Bloque 4 · Simulacro y repaso",
    en: "Test yourself like the real thing, fix the gaps, sleep, review.",
    steps: [
      {
        id: "mix",
        title: "Mixed test: all core words",
        es: "Repaso mezclado",
        minutes: 30,
        why: "Mixing topics is how the exam asks — and shows what hasn't stuck",
        cheat: [
          {
            lines: [
              "Write mode asks every core word once, typed. Anything you miss comes back in Review.",
              "Do it in both directions: Settings → Direction → Mixed.",
            ],
          },
        ],
        links: [
          { label: "Write test · all core words", href: "/crash/drill?mode=write", primary: true },
          { label: "Learn · all core words", href: "/crash/drill?mode=learn" },
        ],
      },
      {
        id: "mock1",
        title: "Mock exam #1",
        es: "Simulacro 1",
        minutes: 60,
        why: "The real exam format, marked out of 80",
        cheat: [
          {
            lines: [
              "No notes, no hints — treat it like the real thing. Then open the **Exam** page: every task shows «N to redo →».",
              "Redo the 2–3 weakest tasks, re-read their cheat sheet above.",
            ],
          },
        ],
        links: [
          { label: "Start mock exam", href: "/exam/play?mode=mock&from=crash", primary: true },
          { label: "Redo mistakes on the Exam page", href: "/exam" },
        ],
      },
      {
        id: "sleep",
        title: "Sleep 7+ hours",
        es: "¡A dormir!",
        minutes: 0,
        why: "Memory is consolidated during sleep — an all-nighter costs you more than it gains",
        cheat: [{ lines: ["Last thing before bed: read the survival sheet below once. First thing in the morning: Review."] }],
      },
      {
        id: "morning",
        title: "Morning: review + mock #2",
        es: "Repaso final",
        minutes: 75,
        why: "Spaced review right before the exam locks it in",
        cheat: [
          {
            lines: [
              "1. **Review** the core words that are due (10–15 min).",
              "2. **Mock exam #2** — aim to beat mock #1.",
              "3. Read the **survival sheet** one last time on the way.",
            ],
          },
        ],
        links: [
          { label: "Review due core words", href: "/crash/drill?mode=review", primary: true },
          { label: "Mock exam #2", href: "/exam/play?mode=mock&from=crash" },
        ],
      },
    ],
  },
];

/** One screen to read before walking in. */
export const SURVIVAL_SHEET: string[] = [
  "**Es la una** · son las dos · y cuarto · y media · **menos** cuarto (next hour)",
  "Age = **tener**: tengo 20 años · tengo hambre / sed / frío",
  "**hay** + un/una/number · **está(n)** + el/la/mi/name",
  "**ser** = what it is like · **estar** = where / how now",
  "**muy** + adjective (muy alto) · **mucho/a/os/as** + noun (mucha hambre) · verb + **mucho**",
  "**aquí** este · **ahí** ese · **allí** aquel",
  "**mi/mis tu/tus su/sus** · nuestro/a/os/as · vuestro/a/os/as",
  "**me te le nos os les** + gusta (one / verb) / gustan (plural)",
  "Answer in **yo**: ¿desayunas? → desayuno · ¿tienes? → tengo",
  "Question: **¿ ?** + accent: qué, cómo, dónde, cuándo, cuántos",
  "Traps: **el** lápiz, reloj, coche, avión, día, mapa · **la** leche, llave, mano, flor",
  "Email: greet · who you are · likes · plan (día, hora, lugar) · sign off · 60–80 words",
];

export const CRASH_STEPS: CrashStep[] = CRASH_PLAN.flatMap((b) => b.steps);
export const CORE_SET_SLUGS: string[] = [...new Set(CRASH_STEPS.flatMap((s) => s.sets ?? []))];
