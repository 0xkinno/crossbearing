import { useEffect, useState } from "react";
import { STATUS_LABEL } from "@crossbearing/core";
import facts from "../../../docs/FACTS.json";
import { watchTotals, type Totals } from "../lib/sync.ts";
import type { Facts } from "../lib/facts.ts";

const F = facts as Facts;

export function Headline() {
  const h = F.heldout;
  if (!h) return <Crossed />;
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

/** Both bearings on generated images, decided by the same function the app runs. */
function Crossed() {
  const x = F.cross;
  if (!x) {
    return (
      <p data-testid="headline">
        <strong>Next measurement:</strong> wrong dates reaching the officer unflagged, one bearing against two, on reviewed label photographs with a device model. Not run yet.
      </p>
    );
  }
  const { device, cloud } = x.actedOn;
  const rows = [
    ["Wrong date accepted, in month or in meaning", device.wrongMonth + device.wrongMeaning, cloud.wrongMonth + cloud.wrongMeaning, x.wrongFixes],
    ["Date accepted without a person", device.usable, cloud.usable, x.fixes],
    ["Sent to the officer", device.sentBack, cloud.sentBack, x.photos - x.fixes],
  ] as const;
  return (
    <>
      <div className="tablewrap" data-testid="headline" tabIndex={0} role="region" aria-label="One bearing against two">
        <table>
          <thead>
            <tr>
              <th>{x.photos} generated label images</th>
              <th>Gemini Nano alone</th>
              <th>Cloud alone</th>
              <th>Two bearings</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b, c]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className="big">{a}</td>
                <td className="big">{b}</td>
                <td className="big">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        All {x.fixesCorrect} fixes matched the registered truth. The other {x.photos - x.fixes}: {x.monthDisputes} month dispute, {x.meaningDisputes} disputes over what a date means, {x.noDate} with no usable date. Gemini Nano ran on a laptop on {x.on}, median {(x.deviceOurs.medianMs / 1000).toFixed(0)} s a label. The cloud median was {(x.cloudMedianMs / 1000).toFixed(1)} s.
      </p>
    </>
  );
}

/** One brain, two instructions, on generated images. It is not the two bearing headline. */
export function Generated() {
  const g = F.generated;
  if (!g) return null;
  const device = F.cross ? [{ name: "Nano, plain", score: F.cross.devicePlain }, { name: "Nano, Crossbearing", score: F.cross.deviceOurs }] : [];
  const columns = [...device, { name: "Cloud, plain", score: g.plain }, { name: "Cloud, Crossbearing", score: g.crossbearing }];
  const rows = [
    ["Month and year read correctly", "correct"],
    ["Wrong date", "wrong"],
    ["Answer code could not use", "missed"],
    ["Rightly sent back, month cannot be known", "rightlyAbstained"],
  ] as const;
  return (
    <>
      <div className="tablewrap" data-testid="generated" tabIndex={0} role="region" aria-label="Plain question against the Crossbearing instruction">
        <table>
          <thead>
            <tr>
              <th>{g.photos} generated label images</th>
              {columns.map((c) => (
                <th key={c.name}>{c.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, key]) => (
              <tr key={key}>
                <th scope="row">{name}</th>
                {columns.map((c) => (
                  <td key={c.name} className="big">
                    {c.score[key]}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Median time</th>
              {columns.map((c) => (
                <td key={c.name}>{(c.score.medianMs / 1000).toFixed(1)} s</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="micro">
        Cloud: {g.model}, {g.on}. {F.cross ? `Device: Gemini Nano, ${F.cross.on}. ` : ""}Generated label images, truth registered before any run.
      </p>
    </>
  );
}

function Device({ id }: { id: string }) {
  const d = F.cross?.items.find((x) => x.id === id);
  if (!d) return null;
  return (
    <>
      <dt>Nano, Crossbearing</dt>
      <dd className="mono">{d.device || "nothing"}</dd>
      <dt>Decision</dt>
      <dd>
        {STATUS_LABEL[d.status as keyof typeof STATUS_LABEL]}. {d.reason}
      </dd>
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
            <dt>Cloud, Crossbearing</dt>
            <dd>
              <span className="mono">{i.ours || "nothing"}</span> <em className={`v-${i.oursVerdict.split(" ")[0]}`}>{i.oursVerdict}</em>
            </dd>
            <Device id={i.id} />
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
      <h2>One bearing against two</h2>
      <p>Gemini Nano and the cloud model read the same labels separately. Code then decided each label with the function the app runs.</p>
      <Headline />

      <h2>Reading the date line</h2>
      <p>Each model read the labels twice: once with a plain question, once with the instruction this app uses. Code parsed every answer.</p>
      <Generated />
      <details>
        <summary className="button ghost">Show every image and the answers</summary>
        <Gallery />
      </details>

      <h2>Run live on the deployed app</h2>
      <p data-testid="live-both">
        {F.liveBoth.on}, Gemini Nano and the cloud model together. With the network off, {F.liveBoth.readOffline} of {F.liveBoth.offlineItems} labels were read on the laptop. After it returned, with nothing touched, the cloud reading arrived within {F.liveBoth.slowestSecondsAfterReconnect} s: {F.liveBoth.fixes} fixes and {F.liveBoth.cockedHats} cocked hats. Both models read past the instruction stuck on a label {F.liveBoth.trapBothRight} times of {F.liveBoth.trapReads}.
      </p>
      <p>
        {F.live.on}, cloud only, real Gemini calls through Firebase AI Logic on drawn labels. These are checks that the app works, not an accuracy measure.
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
        The next measurement uses photographs. {F.dataset.photos} real label photos from Wikimedia Commons are collected so far, each with its licence and author in <span className="mono">eval/photos/LICENSES.csv</span>. Too few to score, and none is counted above.
      </p>
      <h2>Tests</h2>
      <p>
        {F.tests.vectors.dates} date vectors and {F.tests.vectors.fix} decision vectors are shared between the TypeScript and Kotlin cores.
      </p>
      <p className="micro">Every number on this page is read from docs/FACTS.json, which a script writes and CI checks.</p>
    </div>
  );
}
