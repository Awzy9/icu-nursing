// The device's exam attempts: localExam.ts bound to AsyncStorage.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { answerLocalExam, loadLocalExam, startLocalExam, submitLocalExam, type LocalExam } from "./localExam";
import type { KeyValueStore } from "./progress";

export type { LocalExam };
const store: KeyValueStore = { get: (k) => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v), remove: (k) => AsyncStorage.removeItem(k) };

export const startExam = (questionIds: string[], timeLimitSeconds: number) => startLocalExam(store, questionIds, timeLimitSeconds);
export const loadExam = (id: string) => loadLocalExam(store, id);
export const answerExam = (id: string, questionId: string, choice: number) => answerLocalExam(store, id, questionId, choice);
export const submitExam = (id: string) => submitLocalExam(store, id);
