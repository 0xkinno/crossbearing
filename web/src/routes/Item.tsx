import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DATE_ROLES, formatDate, parsePrinted, RULES, type DateRole } from "@crossbearing/core";
import { ItemArt, labelSvg } from "../art/art.tsx";
import { confirmByEye, photograph, replaceFromSpares } from "../lib/actions.ts";
import { currentReadings, fixFor, parseSabotage, todayIso, type StoredReading } from "../lib/model.ts";
import { loadPhoto, useStore } from "../lib/store.ts";
import { setting } from "../lib/firebase.ts";
import { BearingCross, BearingPanel, Stamp } from "../ui/bits.tsx";
import { Capture } from "../ui/Capture.tsx";
import { DevicePrep } from "../ui/DevicePrep.tsx";

function Differences({ a, b }: { a: string; b: string }) {
  const mark = (text: string, other: string) =>
    [...text].map((ch, i) => (other.length === text.length && other[i] === ch ? ch : <mark key={i}>{ch}</mark>));
  return (
    <div className="diff" aria-label="Where the two readings differ">
      <p className="verbatim ember">{mark(a, b)}</p>
      <p className="verbatim tide">{mark(b, a)}</p>
    </div>
  );
}

function usePhoto(sha: string | null, readings: StoredReading[], heading: string) {
  const [url, setUrl] = useState<{ src: string; drawn: boolean } | null>(null);
  const first = readings.find((r) => !r.abstained)?.printedText ?? "";
  useEffect(() => {
    let made = "";
    setUrl(null);
    if (!sha) return;
    if (sha.startsWith("sample-")) {
      setUrl({ src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(labelSvg(heading, "Date line", first))}`, drawn: true });
      return;
    }
    void loadPhoto(sha).then((blob) => {
      if (!blob) return;
      made = URL.createObjectURL(blob);
      setUrl({ src: made, drawn: false });
    });
    return () => void (made && URL.revokeObjectURL(made));
  }, [sha, heading, first]);
  return url;
}

export default function Item() {
  const { id } = useParams();
  const { voyage, source, settings } = useStore();
  const { search } = useLocation();
  const sabotage = parseSabotage(search);
  const item = voyage.items.find((i) => i.id === id);
  const readings = item ? currentReadings(item, voyage.readings) : [];
  const rule = item ? RULES[item.itemClass] : null;
  const photo = usePhoto(item?.photoSha ?? null, readings, rule?.name ?? "");
  const [text, setText] = useState("");
  const [role, setRole] = useState<DateRole>("expiry");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setText("");
    setMessage("");
    setRole(rule?.directRoles[0] ?? "expiry");
  }, [id, rule]);

  if (!item || !rule) {
    return (
      <div className="sheet">
        <h1>No such item on this voyage.</h1>
        <p>
          <Link to="/voyage">Back to the voyage</Link>
        </p>
      </div>
    );
  }

  const fix = fixFor(item, voyage.readings, voyage.ship.eta, todayIso(), setting("eta_margin_days"), sabotage);
  const ms = (b: "device" | "cloud") => readings.filter((r) => r.bearing === b).at(-1)?.ms;
  const officer = readings.filter((r) => r.bearing === "officer").at(-1);
  const parsed = text ? parsePrinted(text, { dayFirst: rule.dayFirst }) : null;
  const mustAct = fix.status === "COCKED_HAT" || fix.status === "NO_DATE" || fix.status === "ONE_BEARING";
  const mustReplace = fix.currency === "expired" || fix.currency === "lapses_before_arrival";

  return (
    <div className="sheet wide" key={item.id}>
      <p>
        <Link to={`/voyage${search}`}>Voyage</Link>
      </p>
      <header className="itemhead">
        <ItemArt kind={item.itemClass} />
        <div>
          <p className="micro">
            {item.deck}, {item.location}. Paris MoU {rule.pscCode}, {rule.pscTitle}
          </p>
          <h1>
            {item.tag} {rule.name}
          </h1>
        </div>
      </header>

      <div className="decision card">
        <BearingCross key={`${item.id}-${fix.status}-${sabotage}`} fix={fix} animate />
        <div>
          <Stamp fix={fix} />
          <p>{fix.reason}</p>
          {fix.validUntil && <p className="mono">Holds until {formatDate(fix.validUntil)}</p>}
          {officer && fix.via === "officer" && (
            <p className="micro">
              Confirmed by {officer.officer}, {new Date(officer.createdAt).toLocaleString("en-GB")}
            </p>
          )}
          {item.replacedDate && (
            <p className="micro">
              Replaced from spares. Removed item: {item.replacedDate}. New item: {fix.validUntil ? formatDate(fix.validUntil) : "not yet fixed"}.
            </p>
          )}
        </div>
      </div>

      <div className="bearings">
        <BearingPanel which="device" view={fix.device} ms={ms("device")} pending={item.photoSha ? "No device reading. Nothing was sent in its place." : "Photograph the label"} />
        <BearingPanel which="cloud" view={fix.cloud} ms={ms("cloud")} pending={item.photoSha ? "Waiting for signal" : "Photograph the label"} />
      </div>

      {fix.status === "COCKED_HAT" && fix.device && fix.cloud && <Differences a={fix.device.printedText} b={fix.cloud.printedText} />}

      {photo && (
        <figure className="photo">
          <img src={photo.src} alt={`Label of ${item.tag}`} />
          <figcaption>{photo.drawn ? "Drawn sample label. It shows the first reading's text." : "Photograph on this device"}</figcaption>
        </figure>
      )}

      <section className="rule">
        <h2 className="micro">The rule applied by code</h2>
        <blockquote>{rule.source.quote}</blockquote>
        <p>
          <a href={rule.source.url}>{rule.source.title}</a>
        </p>
      </section>

      {item.photoSha && (mustAct || fix.status === "CONFIRMED_BY_OFFICER") && (
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            if (parsed?.kind !== "date") return;
            confirmByEye(item, text, role);
            setText("");
          }}
        >
          <h2>Look at the real label</h2>
          <p>Type what is printed. Your entry is recorded as {settings.officer}'s, and no model is shown your answer.</p>
          <label>
            Printed date
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="03/2027" maxLength={40} />
          </label>
          <label>
            The label calls it
            <select value={role} onChange={(e) => setRole(e.target.value as DateRole)}>
              {DATE_ROLES.filter((r) => r !== "unknown").map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <p role="status">
            {parsed ? (parsed.kind === "date" ? `Code reads ${formatDate(parsed.date)}` : `Not accepted: ${parsed.reason}`) : ""}
          </p>
          <button type="submit" className="button" disabled={parsed?.kind !== "date"}>
            Confirm this date
          </button>
        </form>
      )}

      {mustReplace && (
        <div className="card">
          <h2>Replace from spares</h2>
          <p>Fit the spare, then photograph its label. Both bearings run again.</p>
          <button type="button" className="button" onClick={() => replaceFromSpares(item, fix.validUntil ? formatDate(fix.validUntil) : "unknown")}>
            I have replaced this item
          </button>
        </div>
      )}

      <div className="card">
        <h2>{item.photoSha ? "Look again" : "First bearing"}</h2>
        {source === "sample" ? (
          <p>
            Sample items keep their written readings. <Link to="/judge#yours">Photograph a real label</Link> or <Link to="/join">start your voyage</Link>.
          </p>
        ) : (
          <>
            <DevicePrep />
            <Capture
              busy={busy}
              onUse={async (blob, crop) => {
                setBusy(true);
                setMessage("");
                try {
                  const { device } = await photograph(item, blob, crop);
                  if (!device.ok) setMessage(device.message);
                } catch (e) {
                  setMessage((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </>
        )}
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
