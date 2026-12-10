// Timed exam attempts kept entirely on the device (no account, no server). The question set, answers and the
// start time are stored locally; scoring is the existing client-side computeExamResult. The countdown follows the
// device clock, so this is a self-study exam rather than a proctored one.
import type { KeyValueStore } from "./progress";

export interface LocalExam {
  id: string;
  question_ids: string[];
  answers: Record<string, number>;
  started_at: string;
  time_limit_seconds: number;
  submitted_at: string | null;
}

const KEY = "icu.exams.v1";
const KEEP = 10; // most recent attempts retained, so storage stays small
const ID = /^exam-[a-z0-9-]{6,60}$/;

async function readAll(store: KeyValueStore): Promise<Record<string, LocalExam>> {
  try {
    const raw = await store.get(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, LocalExam> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      const v = value as Partial<LocalExam> | null;
      if (!v || !ID.test(id) || v.id !== id || !Array.isArray(v.question_ids) || typeof v.started_at !== "string" || typeof v.time_limit_seconds !== "number" || !v.answers || typeof v.answers !== "object") continue;
      out[id] = { id, question_ids: v.question_ids.filter((q): q is string => typeof q === "string"), answers: v.answers as Record<string, number>, started_at: v.started_at, time_limit_seconds: v.time_limit_seconds, submitted_at: typeof v.submitted_at === "string" ? v.submitted_at : null };
    }
    return out;
  } catch { return {}; }
}

async function writeAll(store: KeyValueStore, all: Record<string, LocalExam>): Promise<void> {
  const newest = Object.values(all).sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at)).slice(0, KEEP);
  await store.set(KEY, JSON.stringify(Object.fromEntries(newest.map((e) => [e.id, e]))));
}

export async function startLocalExam(store: KeyValueStore, questionIds: string[], timeLimitSeconds: number, now: () => number = Date.now): Promise<string> {
  const id = `exam-${now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const all = await readAll(store);
  all[id] = { id, question_ids: [...questionIds], answers: {}, started_at: new Date(now()).toISOString(), time_limit_seconds: timeLimitSeconds, submitted_at: null };
  await writeAll(store, all);
  return id;
}

export async function loadLocalExam(store: KeyValueStore, id: string): Promise<LocalExam | undefined> {
  return (await readAll(store))[id];
}

export async function answerLocalExam(store: KeyValueStore, id: string, questionId: string, choice: number): Promise<void> {
  const all = await readAll(store);
  const exam = all[id];
  if (!exam || exam.submitted_at || !exam.question_ids.includes(questionId) || !Number.isInteger(choice) || choice < 0 || choice > 3) return;
  all[id] = { ...exam, answers: { ...exam.answers, [questionId]: choice } };
  await writeAll(store, all);
}

export async function submitLocalExam(store: KeyValueStore, id: string, now: () => number = Date.now): Promise<void> {
  const all = await readAll(store);
  const exam = all[id];
  if (!exam || exam.submitted_at) return;
  all[id] = { ...exam, submitted_at: new Date(now()).toISOString() };
  await writeAll(store, all);
}
