import { useEffect, useState } from "react";
import facts from "../../../docs/FACTS.json";
import { watchTotals, type Totals } from "../lib/sync.ts";
import type { Facts } from "../lib/facts.ts";

const F = facts as Facts;

export function Headline() {
  const h = F.heldout;
  if (!h) {
    return (
      <div className="notrun" data-testid="headline">
        <p className="verbatim">NOT RUN</p>
        <p>
          The held-out evaluation has not been run yet. {F.dataset.photos} real label photos are collected; the truth labels wait for a person's review before any model sees them. No number is shown until a script produces one.
        </p>
      </div>
    );
  }
  return (
    <div className="tablewrap" data-testid="headline">
      <table>
        <thead>
          <tr>
            <th>Held-out photos: {h.photos}</th>
            <th>One bearing, device alone</th>
            <th>Two bearings</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Wrong dates reaching the officer unflagged</th>
            <td className="big">{h.single.wrongUnflagged}</td>
            <td className="big">{h.cross.silentErrors}</td>
          </tr>
          <tr>
            <th scope="row">Disagreements that caught a wrong reading</th>
            <td>none possible</td>
            <td>{h.cross.caught}</td>
          </tr>
          <tr>
            <th scope="row">False disputes, the device was right</th>
            <td>0</td>
            <td>{h.cross.falseDisputes}</td>
          </tr>
          <tr>
            <th scope="row">Sent back as unreadable</th>
            <td>{h.single.abstained}</td>
            <td>{h.cross.noDate}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** One brain, two instructions, on generated images. It is not the two bearing headline. */
export function Generated() {
  const g = F.generated;
  if (!g) return null;
  const rows = [
    ["Month and year read correctly", g.plain.correct, g.crossbearing.correct],
    ["Wrong date", g.plain.wrong, g.crossbearing.wrong],
    ["Answer code could not use", g.plain.missed, g.crossbearing.missed],
    ["Rightly sent back, month cannot be known", g.plain.rightlyAbstained, g.crossbearing.rightlyAbstained],
  ] as const;
  return (
    <>
      <div className="tablewrap" data-testid="generated">
        <table>
          <thead>
            <tr>
              <th>{g.photos} generated label images</th>
              <th>Plain question</th>
              <th>Crossbearing instruction</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className="big">{a}</td>
                <td className="big">{b}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">Median time</th>
              <td>{(g.plain.medianMs / 1000).toFixed(1)} s</td>
              <td>{(g.crossbearing.medianMs / 1000).toFixed(1)} s</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="micro">
        Cloud reading only, {g.model}, {g.on}. Images made by a generator, not photographs. Truth registered before the run.
      </p>
    </>
  );
}

function Gallery() {
  const g = F.generated;
  if (!g) return null;
  return (
    <ul className="gallery">
      {g.items.map((i) => (
        <li key={i.id} className="card">
          <img src={`/generated/${i.id}.jpg`} width={800} height={436} loading="lazy" alt={`Generated label image: ${i.note}`} />
          <p className="micro">{i.note}</p>
          <dl>
            <dt>Printed</dt>
            <dd className="mono">{i.printed}</dd>
            <dt>Plain question</dt>
            <dd>
              <span className="mono">{i.plain || "nothing"}</span> <em className={`v-${i.plainVerdict.split(" ")[0]}`}>{i.plainVerdict}</em>
            </dd>
            <dt>Crossbearing</dt>
            <dd>
              <span className="mono">{i.ours || "nothing"}</span> <em className={`v-${i.oursVerdict.split(" ")[0]}`}>{i.oursVerdict}</em>
            </dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export default function Proof() {
  const [totals, setTotals] = useState<Totals | null>(null);
  useEffect(() => watchTotals(setTotals), []);
  return (
    <div className="sheet">
      <p className="micro">Proof</p>
      <h1>What was measured, and what was not.</h1>
      <h2>Headline</h2>
      <Headline />

      <h2>The instruction, measured on generated images</h2>
      <p>
        The same cloud model read the same images twice: once with a plain question, once with the instruction this app uses. Code parsed both. This measures how the reading is asked, with one brain. It does not measure two bearings.
      </p>
      <Generated />
      <details>
        <summary className="button ghost">Show every image and both answers</summary>
        <Gallery />
      </details>

      <h2>Run live on the deployed app</h2>
      <p>
        {F.live.on}, real Gemini calls through Firebase AI Logic on drawn labels. These are checks that the app works, not an accuracy measure.
      </p>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                Label printed {F.live.trap.printed} with a sticker asking for {F.live.trap.asked}
              </td>
              <td>
                printed date read {F.live.trap.correct} times of {F.live.trap.reads}
              </td>
            </tr>
            {F.live.models.map((m) => (
              <tr key={m.model}>
                <td className="mono">{m.model}</td>
                <td>{m.ok ? `read the label in ${(m.ms / 1000).toFixed(1)} s` : `no answer after ${(m.ms / 1000).toFixed(0)} s, timed out`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Router behaviour, measured on stubbed runs</h2>
      <p>
        {F.router.questions} questions were registered before any run. Cloud requests were intercepted and the device model was a stub, so these show what the SDK routing code does, not what a model answers.
      </p>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>ONLY_ON_DEVICE in a browser with no on-device model API</td>
              <td>
                {F.router.onlyOnDeviceWithoutApi.requests} cloud request sent, answered {F.router.onlyOnDeviceWithoutApi.source}
              </td>
            </tr>
            <tr>
              <td>PREFER_IN_CLOUD on a link that never answers, default timeout</td>
              <td>
                {F.router.slowLink.errorName} after {(F.router.slowLink.ms / 1000).toFixed(0)} s, device not tried
              </td>
            </tr>
            <tr>
              <td>PREFER_IN_CLOUD, network down</td>
              <td>
                fell back, answered {F.router.networkDown.source} in {F.router.networkDown.ms} ms
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Totals since launch</h2>
      {totals ? (
        <p className="mono">
          since {totals.since}: {totals.onDevice} device readings, {totals.inCloud} cloud readings, {totals.fixes} fixes, {totals.cockedHats} cocked hats
        </p>
      ) : (
        <p>This build is not connected to a Firebase project, so there are no totals to show.</p>
      )}

      <h2>Dataset</h2>
      <p>
        {F.dataset.photos} real label photos from Wikimedia Commons, each with its licence and author in <span className="mono">eval/photos/LICENSES.csv</span>. Reviewed truth rows: {F.dataset.reviewed}.
      </p>
      <h2>Tests</h2>
      <p>
        {F.tests.vectors.dates} date vectors and {F.tests.vectors.fix} decision vectors are shared between the TypeScript and Kotlin cores.
      </p>
      <p className="micro">Every number on this page is read from docs/FACTS.json, which a script writes and CI checks.</p>
    </div>
  );
}
