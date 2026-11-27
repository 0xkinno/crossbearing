/** The app's own sync code against the Auth and Firestore emulators, under the real rules. */
import "fake-indexeddb/auto";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { signOut } from "firebase/auth";
import { collection, doc, getDoc, getDocs, setLogLevel, waitForPendingWrites, type Firestore } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const PROJECT = "demo-crossbearing";
let env: RulesTestEnvironment;

beforeAll(async () => {
  const memory = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  });
  vi.stubEnv("VITE_FIREBASE_API_KEY", "demo-key");
  vi.stubEnv("VITE_FIREBASE_PROJECT_ID", PROJECT);
  vi.stubEnv("VITE_FIREBASE_APP_ID", "1:1:web:demo");
  vi.stubEnv("VITE_RECAPTCHA_SITE_KEY", "");
  vi.stubEnv("VITE_EMULATOR", "1");
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules: readFileSync("firestore.rules", "utf8") } });
  await env.clearFirestore();
});
afterAll(() => env.cleanup());

async function onServer<T>(f: (db: Firestore) => Promise<T>): Promise<T> {
  let out!: T;
  await env.withSecurityRulesDisabled(async (c) => {
    out = await f(c.firestore() as unknown as Firestore);
  });
  return out;
}

const until = async (check: () => boolean | Promise<boolean>) => {
  await vi.waitFor(async () => expect(await check()).toBe(true), { timeout: 15_000, interval: 200 });
};

describe("a joined voyage", () => {
  it("writes from the deck, is joined from the bridge, and refuses a wrong code", async () => {
    const sync = await import("../web/src/lib/sync.ts");
    const store = await import("../web/src/lib/store.ts");
    const firebase = await import("../web/src/lib/firebase.ts");
    const { officerReading } = await import("../web/src/lib/model.ts");

    const code = await sync.createShip({ name: "MV Sync", etaPort: "Rotterdam", eta: "2026-11-29", etaTime: "08:00" });
    const { shipId } = sync.parseJoinCode(code)!;
    const { db, auth } = firebase.start();

    const item = { id: "i1", tag: "FL-1", itemClass: "pyrotechnic" as const, deck: "Bridge", location: "Locker", photoSha: "a".repeat(64), generation: 0, createdAt: 1 };
    store.putItem(item);
    const base = { itemId: "i1", photoSha: item.photoSha, generation: 0, ms: 5, promptVersion: "x", client: "web" as const, printedText: "08/2028", role: "expiry" as const, abstained: false, model: "m" };
    store.addReading({ ...base, id: "d1", bearing: "device", source: "on_device", bytesSent: 0, createdAt: 2 });
    store.addReading({ ...base, id: "c1", bearing: "cloud", source: "in_cloud", bytesSent: 900, createdAt: 3 });
    store.addReading(officerReading(item, "08/2028", "expiry", "J. Mercado", 4));
    store.putLedger({ id: "l1", itemId: "i1", task: "cloud bearing", mode: "ONLY_IN_CLOUD", source: "in_cloud", bytesSent: 900, ms: 5, ok: true, note: "Read", createdAt: 5 });
    await waitForPendingWrites(db!);

    await until(async () => (await onServer((s) => getDocs(collection(s, "ships", shipId, "readings")))).size === 3);
    expect((await onServer((s) => getDocs(collection(s, "ships", shipId, "items")))).size).toBe(1);
    expect((await onServer((s) => getDocs(collection(s, "ships", shipId, "ledger")))).size).toBe(1);
    await until(async () => (await onServer((s) => getDoc(doc(s, "ships", shipId, "fixes", "i1")))).exists());
    await until(async () => {
      const t = (await onServer((s) => getDoc(doc(s, "stats", "global")))).data();
      return (t?.onDevice ?? 0) >= 1 && (t?.inCloud ?? 0) >= 1;
    });

    // A second device: a new anonymous user with an empty record.
    sync.unwatch();
    await signOut(auth!);
    await store.leaveVoyage();
    await expect(sync.joinShip(`${shipId}-AAAAAAAAAA`, "bridge")).rejects.toThrow();
    await sync.joinShip(code, "bridge");
    await until(() => store.getState().voyage.readings.length === 3 && store.getState().voyage.items.length === 1);
    expect(store.getState().voyage.ledger).toHaveLength(1);
    expect(store.getState().voyage.ship.name).toBe("MV Sync");
    sync.unwatch();
  });
});
