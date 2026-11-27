import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../lib/store.ts";
import { watchTotals, type Totals } from "../lib/sync.ts";
import { probeAppCheck, type AppCheckState } from "../lib/firebase.ts";
import { formatBytes } from "../lib/model.ts";

export default function Ledger() {
  const { voyage, source, visit } = useStore();
  const [totals, setTotals] = useState<Totals | null>(null);
  const [check, setCheck] = useState<AppCheckState | null>(null);
  useEffect(() => watchTotals(setTotals), []);
  useEffect(() => {
    void probeAppCheck().then(setCheck);
  }, []);
  // The sample voyage has no calls of its own, so it shows what this tab really did.
  const own = source === "own";
  const entries = [...(own ? voyage.ledger : visit)].sort((a, b) => b.createdAt - a.createdAt);
  const sent = entries.reduce((n, e) => n + e.bytesSent, 0);
  return (
    <div className="sheet wide">
      <header className="ledger-head">
        <p className="micro">Ledger</p>
        <h1>What left this ship.</h1>
        <p>
          Every model call {own ? "from this voyage" : "made in this tab"}: which mode asked, which brain answered, how many bytes went out and how it ended. Calls are listed before they are made, so failures show too.
        </p>
        <p className="mono">
          {entries.length} calls, {formatBytes(sent)} sent. App Check: {check ? `${check.state}. ${check.detail}` : "checking"}
        </p>
        {totals && (
          <p className="mono">
            All voyages since {totals.since}: {totals.onDevice} device, {totals.inCloud} cloud
          </p>
        )}
      </header>
      {entries.length === 0 ? (
        <div className="empty">
          <p>
            {own
              ? "No call yet. Photograph a label."
              : "No call has been made in this tab yet. The sample voyage was written by hand, so it has none. Make a real one and it is listed here."}
          </p>
          {!own && (
            <p className="row center">
              <Link to="/judge#s2" className="button">
                Read a label now
              </Link>
              <Link to="/join" className="button ghost">
                Start a voyage
              </Link>
            </p>
          )}
        </div>
      ) : (
        <div className="tablewrap">
          <table className="log">
            <thead>
              <tr>
                {["Time", "Task", "Mode asked", "Answered by", "Bytes out", "ms", "Outcome"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} data-source={e.source}>
                  <td>{new Date(e.createdAt).toLocaleTimeString("en-GB")}</td>
                  <td>{e.task}</td>
                  <td>{e.mode}</td>
                  <td>
                    <span className={`chip chip-${e.source}`}>{e.source}</span>
                  </td>
                  <td>{e.bytesSent}</td>
                  <td>{e.ms}</td>
                  <td>
                    {e.ok === null ? "pending" : e.ok ? "ok" : "failed"}. {e.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {own && entries.length > 0 && (
        <p>
          <button
            type="button"
            className="button ghost"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([JSON.stringify({ recordedAt: new Date().toISOString(), userAgent: navigator.userAgent, voyage }, null, 2)], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "crossbearing-recorded-run.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download this run as a record
          </button>
        </p>
      )}
    </div>
  );
}
