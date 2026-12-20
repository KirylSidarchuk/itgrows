import { sql, eq } from "drizzle-orm"
import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core"
import { db } from "@/lib/db"

// "Подбор бизнеса под человека" (Venture OS, 21.12.2026). Kiryl gives a person a secret link
// /fit/<token>; the person fills in a questionnaire there and then watches, on the same page, which
// step the analysis is on. The analysis itself is done in Venture OS (courses-vm, tools/person_fit.py),
// not here and not by any model API: VOS reads the answers through /api/vos/fit with the VM token,
// turns them into a work order, moves the stage as the work goes and uploads the finished page.
// The table is created by the first VOS call (ensureTable), kept out of lib/db/schema.ts like the
// other hand-made tables.

export const personFit = pgTable("person_fit", {
  token: text("token").primaryKey(),
  label: text("label").notNull(),
  // new -> submitted -> person -> market -> options -> review -> ready
  stage: text("stage").notNull().default("new"),
  note: text("note"),
  answers: jsonb("answers"),
  razborHtml: text("razbor_html"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  stageAt: timestamp("stage_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export type PersonFitRow = typeof personFit.$inferSelect

let ensured: Promise<unknown> | null = null
export function ensureTable(): Promise<unknown> {
  ensured ??= db
    .execute(sql`CREATE TABLE IF NOT EXISTS person_fit (
      token text PRIMARY KEY,
      label text NOT NULL,
      stage text NOT NULL DEFAULT 'new',
      note text,
      answers jsonb,
      razbor_html text,
      submitted_at timestamptz,
      stage_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`)
    .catch((e) => {
      ensured = null
      throw e
    })
  return ensured
}

// What the person sees on the left of the progress list. "new" is before sending and is not shown.
export const STAGES = [
  { key: "submitted", label: "Анкета получена" },
  { key: "person", label: "Разбираем вас: опыт, ресурсы, цели" },
  { key: "market", label: "Ищем, где люди уже платят за то, что вы умеете" },
  { key: "options", label: "Собираем варианты бизнеса, цены и тесты" },
  { key: "review", label: "Кирилл проверяет разбор" },
  { key: "ready", label: "Разбор готов" },
] as const
export const STAGE_KEYS: readonly string[] = ["new", ...STAGES.map((s) => s.key)]

export const TOKEN_RE = /^[A-Za-z0-9_-]{10,40}$/

export async function findFit(token: string): Promise<PersonFitRow | null> {
  if (!TOKEN_RE.test(token)) return null
  try {
    const [row] = await db.select().from(personFit).where(eq(personFit.token, token)).limit(1)
    return row ?? null
  } catch {
    return null // table not created yet
  }
}

export function editable(stage: string): boolean {
  return stage === "new" || stage === "submitted"
}

export function publicState(row: PersonFitRow) {
  return {
    token: row.token,
    stage: row.stage,
    stages: STAGES,
    note: row.note ?? "",
    razbor: row.stage === "ready" && !!row.razborHtml,
    editable: editable(row.stage),
  }
}

// Answers as the questionnaire sends them: short keys, text up to 5000 characters or a list of choices.
export function cleanAnswers(raw: unknown): Record<string, string | string[]> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const out: Record<string, string | string[]> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 80)) {
    if (!/^[a-z_]{1,40}$/.test(k)) continue
    if (Array.isArray(v)) out[k] = v.slice(0, 20).map((x) => String(x).slice(0, 300))
    else if (v != null) out[k] = String(v).slice(0, 5000)
  }
  return out
}

export function countFilled(a: unknown): number {
  if (!a || typeof a !== "object") return 0
  return Object.values(a as Record<string, unknown>).filter((v) => (Array.isArray(v) ? v.length > 0 : !!String(v ?? "").trim())).length
}
