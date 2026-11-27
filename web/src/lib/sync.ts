/**
 * Firestore mirror of a joined voyage. Photos never leave through here: only readings, decisions,
 * the ledger and counters.
 */
import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { parsePrinted, RULES, type DateRole, type Fix } from "@crossbearing/core";
import { setting, signIn, start } from "./firebase.ts";
import { sha256Hex } from "../ai/jpeg.ts";
import { addReading, getState, putItem, putLedger, setMirror, startVoyage } from "./store.ts";
import { fixFor, todayIso, type Item, type LedgerEntry, type Ship, type StoredReading } from "./model.ts";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomCode(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function parseJoinCode(code: string): { shipId: string; secret: string } | null {
  const m = /^([A-HJ-NP-Z2-9]{8})-([A-HJ-NP-Z2-9]{10})$/.exec(code.trim().toUpperCase());
  return m ? { shipId: m[1]!, secret: m[2]! } : null;
}

function db() {
  const s = start();
  if (!s.db) throw new Error("This build has no Firebase project, so voyages stay on this device");
  return s.db;
}

export async function createShip(ship: Omit<Ship, "id">): Promise<string> {
  const uid = await signIn();
  const shipId = randomCode(8);
  const secret = randomCode(10);
  const codeHash = await sha256Hex(secret);
  const batch = writeBatch(db());
  batch.set(doc(db(), "ships", shipId), {
    name: ship.name,
    etaPort: ship.etaPort,
    eta: ship.eta,
    etaTime: ship.etaTime,
    joinCodeHash: codeHash,
    createdBy: uid,
    createdAt: serverTimestamp(),
    demo: false,
  });
  batch.set(doc(db(), "ships", shipId, "members", uid), { role: "officer", codeHash, joinedAt: serverTimestamp() });
  await batch.commit();
  startVoyage({ ...ship, id: shipId });
  await watch(shipId);
  const code = `${shipId}-${secret}`;
  localStorage.setItem("crossbearing.code", code);
  return code;
}

export async function joinShip(code: string, role: "officer" | "bridge"): Promise<void> {
  const parsed = parseJoinCode(code);
  if (!parsed) throw new Error("A join code looks like ABCD2345-EFGH6789JK");
  const uid = await signIn();
  const codeHash = await sha256Hex(parsed.secret);
  await setDoc(doc(db(), "ships", parsed.shipId, "members", uid), { role, codeHash, joinedAt: serverTimestamp() });
  const snap = await getDoc(doc(db(), "ships", parsed.shipId));
  const d = snap.data();
  if (!d) throw new Error("No voyage has that code");
  startVoyage({ id: parsed.shipId, name: d.name, etaPort: d.etaPort, eta: d.eta, etaTime: d.etaTime });
  localStorage.setItem("crossbearing.code", code.trim().toUpperCase());
  await watch(parsed.shipId);
}

let stops: Unsubscribe[] = [];

export function unwatch(): void {
  stops.forEach((s) => s());
  stops = [];
  setMirror(null);
}

const millis = (t: unknown): number =>
  typeof (t as { toMillis?: () => number })?.toMillis === "function" ? (t as { toMillis: () => number }).toMillis() : Date.now();

const quiet = (p: Promise<unknown>) => {
  p.catch((e) => console.warn("Not yet saved to the voyage:", (e as Error).message));
};

export async function watch(shipId: string): Promise<void> {
  unwatch();
  const uid = await signIn();
  const at = (name: string) => collection(db(), "ships", shipId, name);

  setMirror({
    item(id, item) {
      const { id: itemId, createdAt, ...rest } = item;
      quiet(setDoc(doc(db(), "ships", id, "items", itemId), { ...rest, createdBy: uid, createdAt }));
    },
    reading(id, r) {
      const parsed = parsePrinted(r.printedText);
      const batch = writeBatch(db());
      batch.set(doc(db(), "ships", id, "readings", r.id), {
        itemId: r.itemId,
        bearing: r.bearing,
        source: r.source,
        printedText: r.printedText,
        role: r.role,
        parsed: parsed.kind === "date" ? parsed.date : null,
        abstained: r.abstained,
        ms: r.ms,
        bytesSent: r.bytesSent,
        model: r.model,
        photoSha256: r.photoSha,
        generation: r.generation,
        client: r.client,
        promptVersion: r.promptVersion,
        officer: r.officer ?? null,
        uid,
        createdAt: serverTimestamp(),
      });
      quiet(batch.commit());
      if (r.bearing !== "officer") bump(r.source === "on_device" ? "onDevice" : "inCloud");
      saveFix(id, r.itemId);
    },
    ledger(id, e) {
      quiet(
        setDoc(doc(db(), "ships", id, "ledger", e.id), {
          itemId: e.itemId,
          task: e.task,
          mode: e.mode,
          source: e.source,
          bytesSent: e.bytesSent,
          ms: e.ms,
          ok: e.ok,
          note: e.note.slice(0, 300),
          uid,
          createdAt: serverTimestamp(),
        }),
      );
    },
  });

  stops.push(
    onSnapshot(at("items"), (snap) => {
      for (const change of snap.docChanges()) {
        if (change.doc.metadata.hasPendingWrites || change.type === "removed") continue;
        const d = change.doc.data();
        putItem(
          {
            id: change.doc.id,
            tag: d.tag,
            itemClass: d.itemClass,
            deck: d.deck,
            location: d.location,
            photoSha: d.photoSha,
            generation: d.generation,
            ...(d.replacedDate ? { replacedDate: d.replacedDate } : {}),
            createdAt: d.createdAt,
          } as Item,
          true,
        );
      }
    }),
    onSnapshot(at("readings"), (snap) => {
      for (const change of snap.docChanges()) {
        const d = change.doc.data();
        addReading(
          {
            id: change.doc.id,
            itemId: d.itemId,
            bearing: d.bearing,
            source: d.source,
            printedText: d.printedText,
            role: d.role as DateRole,
            abstained: d.abstained,
            ms: d.ms,
            bytesSent: d.bytesSent,
            model: d.model,
            photoSha: d.photoSha256,
            generation: d.generation,
            client: d.client,
            promptVersion: d.promptVersion,
            ...(d.officer ? { officer: d.officer } : {}),
            createdAt: millis(d.createdAt),
          } as StoredReading,
          true,
        );
      }
    }),
    onSnapshot(at("ledger"), (snap) => {
      for (const change of snap.docChanges()) {
        const d = change.doc.data();
        putLedger({ ...(d as Omit<LedgerEntry, "id" | "createdAt">), id: change.doc.id, createdAt: millis(d.createdAt) }, true);
      }
    }),
  );
}

function saveFix(shipId: string, itemId: string): void {
  const { voyage } = getState();
  const item = voyage.items.find((i) => i.id === itemId);
  if (!item) return;
  const fix: Fix = fixFor(item, voyage.readings, voyage.ship.eta, todayIso(), setting("eta_margin_days"));
  const officer = voyage.readings.filter((r) => r.itemId === itemId && r.bearing === "officer").at(-1);
  quiet(
    setDoc(doc(db(), "ships", shipId, "fixes", itemId), {
      status: fix.status,
      readingIds: fix.readingIds,
      ruleId: RULES[item.itemClass].id,
      officer: officer?.officer ?? null,
      decidedAt: serverTimestamp(),
    }),
  );
  if (fix.via === "both" && fix.date) bump("fixes");
  if (fix.status === "COCKED_HAT") bump("cockedHats");
}

export type Counter = "onDevice" | "inCloud" | "fixes" | "cockedHats";

/** Durable totals since launch. The rules allow a step of exactly one. */
export function bump(counter: Counter): void {
  const s = start();
  if (!s.db) return;
  const ref = doc(s.db, "stats", "global");
  const step = () => updateDoc(ref, { [counter]: increment(1) });
  quiet(
    signIn().then(() =>
      // Step first. Only a missing document is created, and a lost race to create it steps again.
      step().catch(() => setDoc(ref, { [counter]: 1, since: serverTimestamp() }).catch(step)),
    ),
  );
}

export interface Totals {
  onDevice: number;
  inCloud: number;
  fixes: number;
  cockedHats: number;
  since: string;
}

export function watchTotals(f: (t: Totals | null) => void): Unsubscribe {
  const s = start();
  if (!s.db) {
    f(null);
    return () => undefined;
  }
  let stop: Unsubscribe = () => undefined;
  let closed = false;
  signIn()
    .then(() => {
      if (closed) return;
      stop = onSnapshot(
        doc(s.db!, "stats", "global"),
        (snap) => {
          const d = snap.data() ?? {};
          f({
            onDevice: d.onDevice ?? 0,
            inCloud: d.inCloud ?? 0,
            fixes: d.fixes ?? 0,
            cockedHats: d.cockedHats ?? 0,
            since: d.since ? new Date(millis(d.since)).toISOString().slice(0, 10) : "launch",
          });
        },
        () => f(null),
      );
    })
    .catch(() => f(null));
  return () => {
    closed = true;
    stop();
  };
}
