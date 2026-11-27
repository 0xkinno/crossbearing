import { useState } from "react";
import { Link } from "react-router-dom";
import { buildReport, plainSentence } from "@crossbearing/core";
import { loadPhoto, useStore } from "../lib/store.ts";
import { todayIso } from "../lib/model.ts";
import { wordSentence, type Sentence } from "../lib/actions.ts";
import { useFixes } from "./Voyage.tsx";

export default function Report() {
  const { voyage, settings, source } = useStore();
  const rows = useFixes();
  const model = buildReport(voyage.ship, voyage.items, Object.fromEntries(rows.map((r) => [r.item.id, r.fix])), todayIso(), settings.officer);
  const [sentences, setSentences] = useState<Record<string, Sentence>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const all = model.decks.flatMap((d) => d.rows);
  const findings = all.filter((r) => !r.ready || r.how !== "two bearings");
  const c = model.counts;

  const word = async () => {
    setBusy("words");
    for (const r of findings) {
      const s = await wordSentence(r);
      setSentences((x) => ({ ...x, [r.itemId]: s }));
    }
    setBusy("");
  };

  const file = async () => {
    const { reportPdf } = await import("../lib/pdf.ts");
    const evidence: Record<string, Uint8Array> = {};
    for (const item of voyage.items) {
      const blob = item.photoSha ? await loadPhoto(item.photoSha) : undefined;
      if (blob) evidence[item.id] = new Uint8Array(await blob.arrayBuffer());
    }
    const bytes = await reportPdf(model, Object.fromEntries(findings.map((r) => [r.itemId, sentences[r.itemId]?.text ?? plainSentence(r)])), evidence);
    return new File([bytes as BlobPart], `pre-arrival-${model.ship.name.replace(/\W+/g, "-")}-${model.preparedOn}.pdf`, { type: "application/pdf" });
  };

  const act = (name: string, f: () => Promise<void>) => async () => {
    setBusy(name);
    setError("");
    try {
      await f();
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  const download = act("pdf", async () => {
    const f = await file();
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });

  const share = act("share", async () => {
    const f = await file();
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], title: `Pre-arrival report, ${model.ship.name}` });
      return;
    }
    const body = `${model.ship.name}, arrival ${model.ship.etaPort} ${model.ship.eta}. ${c.ready} of ${c.total} items ready, ${c.open} open. The PDF is attached separately.`;
    window.location.href = `mailto:?subject=${encodeURIComponent(`Pre-arrival report, ${model.ship.name}`)}&body=${encodeURIComponent(body)}`;
  });

  return (
    <div className="sheet wide report">
      <header className="report-head">
        <p className="micro">51°57′N 004°08′E</p>
        <h1>Pre-arrival safety equipment report</h1>
        <p>
          {model.ship.name} to {model.ship.etaPort}, {model.ship.eta}. Prepared {model.preparedOn} by {model.officer}.
        </p>
        <dl className="counters">
          {[
            ["Items", c.total],
            ["Ready", c.ready],
            ["Open", c.open],
            ["Two bearings", c.twoBearings],
            ["By the officer", c.officer],
            ["Replaced", c.rectified],
            ["Expired", c.expired],
            ["Lapsing", c.lapsing],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="row">
          <button type="button" className="button" disabled={busy !== ""} onClick={download}>
            {busy === "pdf" ? "Building" : "Export PDF"}
          </button>
          <button type="button" className="button ghost" disabled={busy !== ""} onClick={share}>
            Send to the superintendent
          </button>
          <button type="button" className="button ghost" disabled={busy !== "" || findings.length === 0 || source === "sample"} onClick={word}>
            {busy === "words" ? "Writing" : "Word the findings"}
          </button>
        </p>
        {c.open > 0 && <p>{c.open} items are open. The report lists them as open; it does not hide them.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </header>
      {model.decks.map((deck) => (
        <section key={deck.name}>
          <h2>{deck.name}</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {["Item", "Equipment and location", "PSC code", "Holds until", "Status", "How fixed"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deck.rows.map((r) => (
                  <tr key={r.itemId} className={r.ready ? "" : "open-row"}>
                    <th scope="row">
                      <Link to={`/item/${r.itemId}`}>{r.tag}</Link>
                    </th>
                    <td>
                      {r.itemName}, {r.location}
                      {!r.ready && (
                        <span className="sentence">
                          {sentences[r.itemId]?.text ?? plainSentence(r)} <em>({sentences[r.itemId]?.by ?? "written by code"})</em>
                        </span>
                      )}
                    </td>
                    <td className="mono">{r.pscCode}</td>
                    <td className="mono">{r.validUntil}</td>
                    <td>{r.statusLabel}</td>
                    <td>{r.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {all.length === 0 && <p className="empty">Nothing to report yet.</p>}
      <p className="signature">Signature, {model.officer}</p>
      <p className="micro">{model.notice}</p>
    </div>
  );
}
