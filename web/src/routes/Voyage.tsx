import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { ITEM_CLASSES, needsOfficer, RULES, type Fix, type ItemClass } from "@crossbearing/core";
import { fixFor, formatBytes, hoursToPilot, parseSabotage, todayIso, awaitingCloud, type Item } from "../lib/model.ts";
import { useStore } from "../lib/store.ts";
import { addItem, runQueue, setHold, suggestClass, waitingSize } from "../lib/actions.ts";
import { setting } from "../lib/firebase.ts";
import { BearingCross, Stamp } from "../ui/bits.tsx";

export function useFixes(): { item: Item; fix: Fix }[] {
  const { voyage } = useStore();
  const sabotage = parseSabotage(useLocation().search);
  return voyage.items.map((item) => ({
    item,
    fix: fixFor(item, voyage.readings, voyage.ship.eta, todayIso(), setting("eta_margin_days"), sabotage),
  }));
}

function AddItem() {
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState("");
  const [deck, setDeck] = useState("Bridge");
  const [location, setLocation] = useState("");
  const [itemClass, setClass] = useState<ItemClass>("extinguisher");
  const [hint, setHint] = useState("");
  if (!open)
    return (
      <button type="button" className="button" onClick={() => setOpen(true)}>
        Add an item
      </button>
    );
  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        addItem({ tag: tag.trim(), deck: deck.trim(), location: location.trim(), itemClass });
        setTag("");
        setLocation("");
      }}
    >
      <label>
        Tag
        <input required value={tag} onChange={(e) => setTag(e.target.value)} placeholder="FE-01" maxLength={20} />
      </label>
      <label>
        Deck
        <input required value={deck} onChange={(e) => setDeck(e.target.value)} maxLength={40} />
      </label>
      <label>
        Location
        <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Galley entrance" maxLength={60} />
      </label>
      <label>
        Class
        <select value={itemClass} onChange={(e) => setClass(e.target.value as ItemClass)}>
          {ITEM_CLASSES.map((c) => (
            <option key={c} value={c}>
              {RULES[c].name}
            </option>
          ))}
        </select>
      </label>
      <p className="row">
        <button type="submit" className="button">
          Add
        </button>
        <button
          type="button"
          className="button ghost"
          disabled={!location}
          onClick={async () => {
            const s = await suggestClass(`${tag} ${location}`);
            if (s) setClass(s.itemClass);
            setHint(s ? `Suggested ${RULES[s.itemClass].name} (${s.source === "on_device" ? "on this device" : "in the cloud"})` : "No suggestion available here");
          }}
        >
          Suggest the class
        </button>
        <button type="button" className="linkish" onClick={() => setOpen(false)}>
          Close
        </button>
      </p>
      {hint && <p role="status">{hint}</p>}
    </form>
  );
}

function Queue() {
  const { voyage, source, queue, settings } = useStore();
  const [size, setSize] = useState({ count: 0, bytes: 0 });
  useEffect(() => {
    void waitingSize().then(setSize);
  }, [voyage.readings, voyage.items]);
  const waiting = source === "sample" ? awaitingCloud(voyage).length : size.count;
  const text =
    waiting === 0
      ? "No labels are waiting for the second bearing"
      : `${waiting} ${waiting === 1 ? "label" : "labels"} waiting for the second bearing${source === "own" ? `, ${formatBytes(size.bytes)}` : ""}`;
  return (
    <div className="queue card" role="status">
      <p>
        <strong>{text}</strong>
        {queue.message && <span className="queue-note">{queue.message}</span>}
        {source === "sample" && waiting > 0 && <span className="queue-note">Sample items are never sent.</span>}
      </p>
      {source === "own" && (
        <p className="row">
          <button type="button" className="button small" disabled={queue.running || waiting === 0} onClick={() => void runQueue(true)}>
            Take second bearings now
          </button>
          <label className="check">
            <input type="checkbox" checked={settings.hold} onChange={(e) => setHold(e.target.checked)} />
            Hold until port Wi-Fi
          </label>
        </p>
      )}
    </div>
  );
}

export default function Voyage() {
  const { voyage, source, own } = useStore();
  const rows = useFixes();
  const [deck, setDeck] = useState("All");
  const [, tick] = useState(0);
  const { search } = useLocation();
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const decks = ["All", "Needs you", ...new Set(voyage.items.map((i) => i.deck))];
  const shown = rows.filter((r) => (deck === "All" ? true : deck === "Needs you" ? needsOfficer(r.fix) : r.item.deck === deck));
  const left = hoursToPilot(voyage.ship);
  const code = source === "own" && voyage.ship.id !== "local" ? localStorage.getItem("crossbearing.code") : null;
  return (
    <div className="sheet wide">
      <header className="eta">
        <p className="micro">
          {voyage.ship.name} to {voyage.ship.etaPort}, arrival {voyage.ship.eta} {voyage.ship.etaTime}
        </p>
        <h1>
          <span className="numeral">{left.hours} h {String(left.minutes).padStart(2, "0")} m</span> to pilot
        </h1>
        <p className="tally">
          <span>{rows.filter((r) => r.fix.status === "FIX" || r.fix.status === "RECTIFIED").length} fixed and in date</span>
          <span>{rows.filter((r) => needsOfficer(r.fix)).length} need you</span>
          <span>{rows.filter((r) => r.fix.status === "ONE_BEARING").length} on one bearing</span>
        </p>
        {code && (
          <p className="micro">
            Join code for the bridge laptop: <span className="mono code">{code}</span>
          </p>
        )}
      </header>
      <Queue />
      <div className="tabs" role="group" aria-label="Deck">
        {decks.map((d) => (
          <button key={d} type="button" aria-pressed={deck === d} className={deck === d ? "on" : ""} onClick={() => setDeck(d)}>
            {d}
          </button>
        ))}
      </div>
      {voyage.items.length === 0 && (
        <p className="empty">
          This voyage has no items yet. Add the first one, then photograph its label. Or <Link to="/judge">open the walk</Link>.
        </p>
      )}
      <ul className="grid">
        {shown.map(({ item, fix }) => (
          <motion.li key={item.id} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
            <Link to={`/item/${item.id}${search}`} className="itemcard">
              <BearingCross fix={fix} size={64} />
              <div>
                <h2>{item.tag}</h2>
                <p>{RULES[item.itemClass].name}</p>
                <p className="micro">
                  {item.deck}, {item.location}
                </p>
                <Stamp fix={fix} />
              </div>
            </Link>
          </motion.li>
        ))}
      </ul>
      <p className="row">
        {source === "own" || own ? <AddItem /> : <Link to="/join" className="button">Start your own voyage</Link>}
      </p>
    </div>
  );
}
