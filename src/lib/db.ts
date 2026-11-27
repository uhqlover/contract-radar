"use client";

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AnalysisRecord, WatchEntry } from "./types";

interface RadarDB extends DBSchema {
  analyses: { key: string; value: AnalysisRecord; indexes: { createdAt: number } };
  watches: { key: string; value: WatchEntry };
}

const DB_NAME = "contract-radar";
let dbPromise: Promise<IDBPDatabase<RadarDB>> | null = null;

function db() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB indisponible dans ce navigateur (navigation privée ?)."));
  dbPromise ??= openDB<RadarDB>(DB_NAME, 1, {
    upgrade(d) {
      const s = d.createObjectStore("analyses", { keyPath: "id" });
      s.createIndex("createdAt", "createdAt");
      d.createObjectStore("watches", { keyPath: "id" });
    },
  });
  return dbPromise;
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function saveAnalysis(r: AnalysisRecord) {
  await (await db()).put("analyses", r);
  notify();
}
export async function getAnalysis(id: string) {
  return (await db()).get("analyses", id);
}
export async function listAnalyses(): Promise<AnalysisRecord[]> {
  const all = await (await db()).getAllFromIndex("analyses", "createdAt");
  return all.reverse();
}
export async function deleteAnalysis(id: string) {
  await (await db()).delete("analyses", id);
  notify();
}

export async function saveWatch(w: WatchEntry) {
  await (await db()).put("watches", w);
  notify();
}
export async function listWatches(): Promise<WatchEntry[]> {
  const all = await (await db()).getAll("watches");
  return all.sort((a, b) => b.createdAt - a.createdAt);
}
export async function getWatch(id: string) {
  return (await db()).get("watches", id);
}
export async function deleteWatch(id: string) {
  await (await db()).delete("watches", id);
  notify();
}

/** Efface toutes les données locales du site (analyses, surveillances, préférences). */
export async function wipeEverything() {
  const d = await db();
  await d.clear("analyses");
  await d.clear("watches");
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {}
  notify();
}

export async function storageEstimate(): Promise<{ count: number; watches: number; bytes?: number }> {
  const d = await db();
  const [count, watches] = await Promise.all([d.count("analyses"), d.count("watches")]);
  let bytes: number | undefined;
  try {
    bytes = (await navigator.storage?.estimate?.())?.usage;
  } catch {}
  return { count, watches, bytes };
}

const EVT = "contract-radar:db";
function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVT));
}
export function onDbChange(cb: () => void) {
  window.addEventListener(EVT, cb);
  return () => window.removeEventListener(EVT, cb);
}
