import { useSyncExternalStore } from "react";
import { get, set } from "idb-keyval";
import { sampleVoyage } from "../demo/sample.ts";
import type { LedgerEntry, StoredReading, Voyage, Item, Ship } from "./model.ts";

export type Source = "sample" | "own";

export interface Settings {
  officer: string;
  hold: boolean;
  theme: "day" | "night";
}

export interface QueueState {
  running: boolean;
  message: string;
}

export interface State {
  ready: boolean;
  source: Source;
  voyage: Voyage;
  own: Voyage | null;
  settings: Settings;
  queue: QueueState;
  /** Model calls this tab made outside any voyage, such as the judge walk's live reads. */
  visit: LedgerEntry[];
}

/** Hooks the sync layer fills in once a ship is joined. */
export interface Mirror {
  item(shipId: string, item: Item): void;
  reading(shipId: string, reading: StoredReading): void;
  ledger(shipId: string, entry: LedgerEntry): void;
}

let mirror: Mirror | null = null;
export const setMirror = (m: Mirror | null): void => {
  mirror = m;
};

const defaults: Settings = { officer: "J. Mercado", hold: false, theme: "day" };

function savedSettings(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem("crossbearing.settings") ?? "{}") };
  } catch {
    return defaults;
  }
}

const VISIT = "crossbearing.visit";

function savedVisit(): LedgerEntry[] {
  try {
    return JSON.parse(sessionStorage.getItem(VISIT) ?? "[]");
  } catch {
    return [];
  }
}

let state: State = {
  ready: false,
  source: "sample",
  voyage: sampleVoyage(),
  own: null,
  settings: savedSettings(),
  queue: { running: false, message: "" },
  visit: savedVisit(),
};

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((f) => f());
}

export const getState = (): State => state;
export const useStore = (): State => useSyncExternalStore(subscribe, getState);

const OWN = "voyage:own";

export async function load(): Promise<void> {
  try {
    const own = (await get<Voyage>(OWN)) ?? null;
    const source = (localStorage.getItem("crossbearing.source") as Source | null) ?? "sample";
    emit({ ready: true, own, source: own ? source : "sample", voyage: own && source === "own" ? own : state.voyage });
  } catch {
    emit({ ready: true });
  }
}

export function updateSettings(patch: Partial<Settings>): void {
  const settings = { ...state.settings, ...patch };
  try {
    localStorage.setItem("crossbearing.settings", JSON.stringify(settings));
  } catch {
    /* private window */
  }
  emit({ settings });
}

export const setQueue = (queue: QueueState): void => emit({ queue });

export function show(source: Source): void {
  if (source === "own" && !state.own) return;
  try {
    localStorage.setItem("crossbearing.source", source);
  } catch {
    /* private window */
  }
  emit({ source, voyage: source === "own" ? state.own! : sampleVoyage() });
}

export function startVoyage(ship: Ship): void {
  const own: Voyage = { ship, items: [], readings: [], ledger: [] };
  emit({ own, source: "own", voyage: own });
  try {
    localStorage.setItem("crossbearing.source", "own");
  } catch {
    /* private window */
  }
  void set(OWN, own);
}

export async function leaveVoyage(): Promise<void> {
  await set(OWN, undefined);
  emit({ own: null, source: "sample", voyage: sampleVoyage() });
}

/** The sample voyage is a practice copy held in memory. Only the officer's own voyage is saved. */
function change(f: (v: Voyage) => Voyage): void {
  const voyage = f(state.voyage);
  if (state.source === "own") {
    emit({ voyage, own: voyage });
    void set(OWN, voyage);
  } else {
    emit({ voyage });
  }
}

const upsert = <T extends { id: string }>(list: T[], value: T): T[] => {
  const i = list.findIndex((x) => x.id === value.id);
  if (i < 0) return [...list, value];
  const copy = list.slice();
  copy[i] = value;
  return copy;
};

const mirrored = () => (state.source === "own" && state.voyage.ship.id !== "local" ? mirror : null);

export function putItem(item: Item, remote = false): void {
  change((v) => ({ ...v, items: upsert(v.items, item) }));
  if (!remote) mirrored()?.item(state.voyage.ship.id, item);
}

export function addReading(reading: StoredReading, remote = false): void {
  if (state.voyage.readings.some((r) => r.id === reading.id)) return;
  change((v) => ({ ...v, readings: [...v.readings, reading] }));
  if (!remote) mirrored()?.reading(state.voyage.ship.id, reading);
}

/** An entry is written before its call as pending, then settled. Only settled entries leave the device. */
export function putLedger(entry: LedgerEntry, remote = false): void {
  change((v) => ({ ...v, ledger: upsert(v.ledger, entry) }));
  if (!remote && entry.ok !== null) mirrored()?.ledger(state.voyage.ship.id, entry);
}

export function putVisit(entry: LedgerEntry): void {
  const visit = upsert(state.visit, entry);
  try {
    sessionStorage.setItem(VISIT, JSON.stringify(visit));
  } catch {
    /* private window */
  }
  emit({ visit });
}

export const savePhoto = (sha: string, blob: Blob): Promise<void> => set(`photo:${sha}`, blob);
export const loadPhoto = (sha: string): Promise<Blob | undefined> => get<Blob>(`photo:${sha}`);
