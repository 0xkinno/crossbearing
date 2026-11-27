import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { startVoyage, updateSettings, useStore } from "../lib/store.ts";
import { createShip, joinShip } from "../lib/sync.ts";
import { configured } from "../lib/firebase.ts";
import { todayIso } from "../lib/model.ts";

export default function Join() {
  const { settings } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [port, setPort] = useState("");
  const [eta, setEta] = useState(todayIso(new Date(Date.now() + 2 * 86_400_000)));
  const [time, setTime] = useState("08:00");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"officer" | "bridge">("bridge");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const shared = configured();

  const run = async (f: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await f();
      navigate("/voyage");
    } catch (e) {
      const m = (e as Error).message;
      setError(/permission|insufficient/i.test(m) ? "That code was not accepted." : m);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sheet">
      <p className="micro">Voyages</p>
      <h1>Start a voyage, or join one.</h1>
      <label className="field">
        Your name, as it will appear on the report
        <input value={settings.officer} onChange={(e) => updateSettings({ officer: e.target.value })} maxLength={60} />
      </label>
      <div className="two">
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            const ship = { name: name.trim(), etaPort: port.trim(), eta, etaTime: time };
            void run(async () => (shared ? createShip(ship) : startVoyage({ ...ship, id: "local" })));
          }}
        >
          <h2>New voyage</h2>
          <label>
            Ship name
            <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
          <label>
            Arrival port
            <input required value={port} onChange={(e) => setPort(e.target.value)} maxLength={60} />
          </label>
          <label>
            Arrival date
            <input required type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
          </label>
          <label>
            Pilot time
            <input required type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <button type="submit" className="button" disabled={busy}>
            Start the voyage
          </button>
          {!shared && <p>This build has no Firebase project, so the voyage stays on this device.</p>}
        </form>
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => joinShip(code, role));
          }}
        >
          <h2>Join with a code</h2>
          <label>
            Join code
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD2345-EFGH6789JK" autoCapitalize="characters" />
          </label>
          <label>
            This device is
            <select value={role} onChange={(e) => setRole(e.target.value as "officer" | "bridge")}>
              <option value="bridge">the bridge laptop</option>
              <option value="officer">a deck phone</option>
            </select>
          </label>
          <button type="submit" className="button" disabled={busy || !shared}>
            Join
          </button>
          {!shared && <p>Joining needs a build connected to Firebase.</p>}
        </form>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p>
        Only looking around? <Link to="/judge">Open the judge's walk</Link>.
      </p>
    </div>
  );
}
