import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, setLogLevel, updateDoc, writeBatch, type Firestore } from "firebase/firestore";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const HASH = "a".repeat(64);
const WRONG = "b".repeat(64);
let env: RulesTestEnvironment;

beforeAll(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-crossbearing", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
});
afterAll(() => env.cleanup());

const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const anon = () => env.unauthenticatedContext().firestore() as unknown as Firestore;

const ship = (uid: string, extra: object = {}) => ({
  name: "MV Test",
  etaPort: "Rotterdam",
  eta: "2026-11-29",
  etaTime: "08:00",
  joinCodeHash: HASH,
  createdBy: uid,
  createdAt: serverTimestamp(),
  demo: false,
  ...extra,
});
const member = (codeHash = HASH, role = "officer") => ({ role, codeHash, joinedAt: serverTimestamp() });
const item = (uid: string, extra: object = {}) => ({
  tag: "FL-1",
  itemClass: "pyrotechnic",
  deck: "Bridge",
  location: "Locker",
  photoSha: null,
  generation: 0,
  createdBy: uid,
  createdAt: 1,
  ...extra,
});
const reading = (uid: string, extra: object = {}) => ({
  itemId: "i1",
  bearing: "device",
  source: "on_device",
  printedText: "08/2028",
  role: "expiry",
  parsed: { y: 2028, m: 8, d: null },
  abstained: false,
  ms: 900,
  bytesSent: 0,
  model: "gemini-nano",
  photoSha256: "c".repeat(64),
  generation: 0,
  client: "web",
  promptVersion: "abcd1234",
  officer: null,
  uid,
  createdAt: serverTimestamp(),
  ...extra,
});
const entry = (uid: string, extra: object = {}) => ({
  itemId: "i1",
  task: "cloud bearing",
  mode: "ONLY_IN_CLOUD",
  source: "in_cloud",
  bytesSent: 1000,
  ms: 800,
  ok: true,
  note: "Read",
  uid,
  createdAt: serverTimestamp(),
  ...extra,
});

async function voyage() {
  const db = as("joel");
  const batch = writeBatch(db);
  batch.set(doc(db, "ships/s1"), ship("joel"));
  batch.set(doc(db, "ships/s1/members/joel"), member());
  await batch.commit();
}

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore;
    await setDoc(doc(db, "ships/demo"), { ...ship("seed"), demo: true, createdAt: new Date() });
  });
});

describe("ships and membership", () => {
  it("lets a signed in officer create a ship and join it in one batch", async () => {
    await assertSucceeds(voyage());
  });
  it("refuses creation without sign in, for someone else, as a demo, or with extra fields", async () => {
    await assertFails(setDoc(doc(anon(), "ships/x"), ship("joel")));
    await assertFails(setDoc(doc(as("eve"), "ships/x"), ship("joel")));
    await assertFails(setDoc(doc(as("eve"), "ships/x"), ship("eve", { demo: true })));
    await assertFails(setDoc(doc(as("eve"), "ships/x"), ship("eve", { admin: true })));
  });
  it("admits a second device only with the right code", async () => {
    await voyage();
    await assertFails(setDoc(doc(as("bridge"), "ships/s1/members/bridge"), member(WRONG, "bridge")));
    await assertFails(getDoc(doc(as("bridge"), "ships/s1")));
    await assertSucceeds(setDoc(doc(as("bridge"), "ships/s1/members/bridge"), member(HASH, "bridge")));
    await assertSucceeds(getDoc(doc(as("bridge"), "ships/s1")));
  });
  it("refuses joining on another person's behalf or with an unknown role", async () => {
    await voyage();
    await assertFails(setDoc(doc(as("eve"), "ships/s1/members/other"), member()));
    await assertFails(setDoc(doc(as("eve"), "ships/s1/members/eve"), member(HASH, "master")));
  });
  it("never lets a ship be changed or removed", async () => {
    await voyage();
    await assertFails(updateDoc(doc(as("joel"), "ships/s1"), { eta: "2027-01-01" }));
    await assertFails(deleteDoc(doc(as("joel"), "ships/s1")));
  });
  it("lets a member leave", async () => {
    await voyage();
    await assertSucceeds(deleteDoc(doc(as("joel"), "ships/s1/members/joel")));
  });
});

describe("records", () => {
  beforeEach(voyage);

  it("lets members write items, readings, ledger entries and fixes", async () => {
    const db = as("joel");
    await assertSucceeds(setDoc(doc(db, "ships/s1/items/i1"), item("joel")));
    await assertSucceeds(setDoc(doc(db, "ships/s1/items/i1"), item("joel", { generation: 1, replacedDate: "2026-01" })));
    await assertSucceeds(setDoc(doc(db, "ships/s1/readings/r1"), reading("joel")));
    await assertSucceeds(setDoc(doc(db, "ships/s1/readings/r2"), reading("joel", { bearing: "cloud", source: "in_cloud" })));
    await assertSucceeds(setDoc(doc(db, "ships/s1/readings/r3"), reading("joel", { bearing: "officer", source: "officer", officer: "J. Mercado" })));
    await assertSucceeds(setDoc(doc(db, "ships/s1/ledger/l1"), entry("joel")));
    await assertSucceeds(setDoc(doc(db, "ships/s1/fixes/i1"), { status: "FIX", readingIds: ["r1", "r2"], ruleId: "pyrotechnic", officer: null, decidedAt: serverTimestamp() }));
  });

  it("keeps strangers out", async () => {
    const db = as("eve");
    await assertFails(setDoc(doc(db, "ships/s1/items/i1"), item("eve")));
    await assertFails(setDoc(doc(db, "ships/s1/readings/r1"), reading("eve")));
    await assertFails(getDoc(doc(db, "ships/s1/readings/r1")));
    await assertFails(setDoc(doc(db, "ships/s1/ledger/l1"), entry("eve")));
  });

  it("makes readings and ledger entries write once", async () => {
    const db = as("joel");
    await setDoc(doc(db, "ships/s1/readings/r1"), reading("joel"));
    await setDoc(doc(db, "ships/s1/ledger/l1"), entry("joel"));
    await assertFails(updateDoc(doc(db, "ships/s1/readings/r1"), { printedText: "08/2030" }));
    await assertFails(deleteDoc(doc(db, "ships/s1/readings/r1")));
    await assertFails(updateDoc(doc(db, "ships/s1/ledger/l1"), { ok: false }));
    await assertFails(deleteDoc(doc(db, "ships/s1/ledger/l1")));
  });

  it("refuses a bearing that claims the wrong brain", async () => {
    const db = as("joel");
    await assertFails(setDoc(doc(db, "ships/s1/readings/a"), reading("joel", { source: "in_cloud" })));
    await assertFails(setDoc(doc(db, "ships/s1/readings/b"), reading("joel", { bearing: "cloud", source: "on_device" })));
    await assertFails(setDoc(doc(db, "ships/s1/readings/c"), reading("joel", { bearing: "officer", source: "officer" })));
    await assertFails(setDoc(doc(db, "ships/s1/readings/d"), reading("joel", { source: "pending" })));
  });

  it("refuses extra keys, a client clock and someone else's name", async () => {
    const db = as("joel");
    await assertFails(setDoc(doc(db, "ships/s1/readings/a"), reading("joel", { photo: "base64" })));
    await assertFails(setDoc(doc(db, "ships/s1/readings/b"), reading("joel", { createdAt: new Date(0) })));
    await assertFails(setDoc(doc(db, "ships/s1/readings/c"), reading("eve")));
    await assertFails(setDoc(doc(db, "ships/s1/ledger/a"), entry("joel", { photo: "x" })));
    await assertFails(setDoc(doc(db, "ships/s1/items/i2"), item("joel", { itemClass: "anchor" })));
  });

  it("does not let a replacement go backwards", async () => {
    const db = as("joel");
    await setDoc(doc(db, "ships/s1/items/i1"), item("joel", { generation: 2 }));
    await assertFails(setDoc(doc(db, "ships/s1/items/i1"), item("joel", { generation: 1 })));
  });
});

describe("the practice ship", () => {
  it("is readable and never writable", async () => {
    const db = as("judge");
    await assertSucceeds(getDoc(doc(db, "ships/demo")));
    await assertFails(setDoc(doc(db, "ships/demo/members/judge"), member()));
    await assertFails(setDoc(doc(db, "ships/demo/items/i1"), item("judge")));
    await assertFails(updateDoc(doc(db, "ships/demo"), { name: "x" }));
  });
});

describe("counters", () => {
  const ref = (uid: string) => doc(as(uid), "stats/global");

  it("starts with one counter at one and moves by one", async () => {
    await assertSucceeds(setDoc(ref("a"), { onDevice: 1, since: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref("b"), { onDevice: 2 }));
    await assertSucceeds(updateDoc(ref("b"), { inCloud: 1 }));
    await assertSucceeds(getDoc(ref("b")));
  });
  it("refuses jumps, resets, two at once, a new start date and deletion", async () => {
    await assertFails(setDoc(ref("a"), { onDevice: 500, since: serverTimestamp() }));
    await assertFails(setDoc(ref("a"), { onDevice: 1 }));
    await setDoc(ref("a"), { onDevice: 1, since: serverTimestamp() });
    await assertFails(updateDoc(ref("a"), { onDevice: 10 }));
    await assertFails(updateDoc(ref("a"), { onDevice: 0 }));
    await assertFails(updateDoc(ref("a"), { onDevice: 2, inCloud: 1 }));
    await assertFails(updateDoc(ref("a"), { since: serverTimestamp() }));
    await assertFails(updateDoc(ref("a"), { other: 1 }));
    await assertFails(deleteDoc(ref("a")));
    await assertFails(getDoc(doc(anon(), "stats/global")));
  });
});

describe("everything else", () => {
  it("is denied", async () => {
    await assertFails(setDoc(doc(as("a"), "anything/x"), { a: 1 }));
    await assertSucceeds(setDoc(doc(as("a"), "probes/p1"), { results: "{}", createdAt: serverTimestamp() }));
    await assertFails(getDoc(doc(as("a"), "probes/p1")));
  });
});
