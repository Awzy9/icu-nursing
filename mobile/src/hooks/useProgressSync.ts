// The actions screens call to change learning progress. Everything lives on the device
// (AsyncStorage via state/app.tsx): there are no accounts and nothing is sent to a server, so every
// action simply updates local progress immediately and works fully offline.
import { useCallback } from "react";
import {
  discardSession as localDiscardSession, recordAttempt as localRecordAttempt, saveSession as localSaveSession, setComplete as localSetComplete, toggleBookmark as localToggleBookmark,
  type Progress, type SessionRecord,
} from "../core/progress";
import { useApp } from "../state/app";

export function useProgressSync() {
  const { update } = useApp();

  const toggleBookmark = useCallback((kindKey: string) => {
    update((p: Progress) => localToggleBookmark(p, kindKey));
  }, [update]);

  const saveSession = useCallback((moduleKey: string, session: SessionRecord) => {
    update((p: Progress) => localSaveSession(p, moduleKey, session));
  }, [update]);

  const discardSession = useCallback((moduleKey: string) => {
    const at = new Date().toISOString();
    update((p: Progress) => localDiscardSession(p, moduleKey, at));
  }, [update]);

  const recordAnswer = useCallback((questionId: string, _moduleKey: string, _choice: number, correct: boolean, at: number) => {
    // Recorded locally so the spaced-revision queue (core/revision.ts) reflects it immediately.
    if (!Number.isFinite(at) || Math.abs(at) > 8_640_000_000_000_000) return;
    update((p: Progress) => localRecordAttempt(p, questionId, correct, new Date(at).toISOString()));
  }, [update]);

  const setComplete = useCallback((moduleKey: string, done: boolean) => {
    update((p: Progress) => localSetComplete(p, moduleKey, done));
  }, [update]);

  return { toggleBookmark, saveSession, discardSession, recordAnswer, setComplete };
}
