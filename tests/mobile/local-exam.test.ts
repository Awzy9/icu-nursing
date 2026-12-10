import { describe, expect, it } from "vitest";
import { answerLocalExam, loadLocalExam, startLocalExam, submitLocalExam } from "../../mobile/src/core/localExam";
import { remainingSeconds } from "../../mobile/src/core/exam";

function memoryStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: async (k: string) => data.get(k) ?? null,
    set: async (k: string, v: string) => { data.set(k, v); },
    remove: async (k: string) => { data.delete(k); },
  };
}

describe("on-device timed exam attempts", () => {
  it("starts, records answers and submits without any server", async () => {
    const store = memoryStore();
    let now = Date.parse("2026-12-10T10:00:00Z");
    const id = await startLocalExam(store, ["Q1", "Q2", "Q3"], 600, () => now);
    const started = await loadLocalExam(store, id);
    expect(started).toMatchObject({ id, question_ids: ["Q1", "Q2", "Q3"], answers: {}, time_limit_seconds: 600, submitted_at: null, started_at: "2026-12-10T10:00:00.000Z" });
    await answerLocalExam(store, id, "Q1", 2);
    await answerLocalExam(store, id, "Q1", 1); // changing an answer replaces it
    await answerLocalExam(store, id, "Q3", 0);
    expect((await loadLocalExam(store, id))!.answers).toEqual({ Q1: 1, Q3: 0 });
    now += 120_000;
    await submitLocalExam(store, id, () => now);
    const done = (await loadLocalExam(store, id))!;
    expect(done.submitted_at).toBe("2026-12-10T10:02:00.000Z");
    await answerLocalExam(store, id, "Q2", 3); // a submitted exam is closed
    expect((await loadLocalExam(store, id))!.answers).toEqual({ Q1: 1, Q3: 0 });
  });

  it("rejects answers for other questions or invalid choices, and unknown ids", async () => {
    const store = memoryStore();
    const id = await startLocalExam(store, ["Q1"], 60);
    await answerLocalExam(store, id, "NOT-IN-EXAM", 1);
    await answerLocalExam(store, id, "Q1", 7);
    await answerLocalExam(store, id, "Q1", -1);
    await answerLocalExam(store, id, "Q1", 1.5);
    expect((await loadLocalExam(store, id))!.answers).toEqual({});
    expect(await loadLocalExam(store, "exam-missing-0000")).toBeUndefined();
    await expect(answerLocalExam(store, "exam-missing-0000", "Q1", 1)).resolves.toBeUndefined();
  });

  it("keeps only the ten most recent attempts and survives corrupt storage", async () => {
    const store = memoryStore();
    let now = Date.parse("2026-12-10T10:00:00Z");
    const ids: string[] = [];
    for (let i = 0; i < 12; i++) { ids.push(await startLocalExam(store, ["Q1"], 60, () => now)); now += 1000; }
    expect(await loadLocalExam(store, ids[0]!)).toBeUndefined();
    expect(await loadLocalExam(store, ids[1]!)).toBeUndefined();
    expect(await loadLocalExam(store, ids[11]!)).toBeDefined();
    const broken = memoryStore({ "icu.exams.v1": "{not json" });
    expect(await loadLocalExam(broken, "exam-abcdef")).toBeUndefined();
    const id = await startLocalExam(broken, ["Q1"], 60); // recovers by overwriting
    expect(await loadLocalExam(broken, id)).toBeDefined();
  });

  it("counts down from the start time using the device clock", () => {
    const startedAt = "2026-12-10T10:00:00.000Z";
    const t0 = Date.parse(startedAt);
    expect(remainingSeconds(startedAt, 600, new Date(t0 + 60_000).toISOString(), t0 + 60_000)).toBe(540);
    expect(remainingSeconds(startedAt, 600, new Date(t0 + 700_000).toISOString(), t0 + 700_000)).toBeLessThan(0);
  });
});
