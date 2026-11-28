import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import type { ItemClass } from "@crossbearing/core";
import { Compass, ItemArt } from "../art/art.tsx";
import { printed } from "../demo/sample.ts";
import { watchTotals, type Totals } from "../lib/sync.ts";
import { BearingCross } from "../ui/bits.tsx";
import { sampleFix } from "./sampleFix.ts";
import { Generated, Headline } from "./Proof.tsx";

const CARDS: { kind: ItemClass; name: string; line: string; offset: number; stamp: string; aim: number }[] = [
  { kind: "liferaft", name: "Liferaft data plate", line: "NEXT SERVICE", offset: 0, stamp: "Lapses", aim: -38 },
  { kind: "extinguisher", name: "Extinguisher service tag", line: "NEXT SERVICE", offset: 6, stamp: "Fix", aim: -18 },
  { kind: "hru", name: "Hydrostatic release", line: "EXPIRY", offset: 14, stamp: "Fix", aim: -4 },
  { kind: "epirb", name: "EPIRB battery", line: "EXPIRY", offset: 18, stamp: "Fix", aim: 12 },
  { kind: "pyrotechnic", name: "Rocket parachute flare", line: "EXPIRY", offset: -1, stamp: "Expired", aim: 31 },
  { kind: "light", name: "Lifejacket light", line: "EXPIRY", offset: 11, stamp: "Look again", aim: 47 },
];

const reveal = { initial: { opacity: 0, y: 8 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.22 } };

function Arc({ onAim }: { onAim: (a: number) => void }) {
  const [pan, setPan] = useState(0);
  const drag = useRef<{ x: number; from: number } | null>(null);
  return (
    <div
      className="arc"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") drag.current = { x: e.clientX, from: pan };
      }}
      onPointerMove={(e) => {
        if (drag.current) setPan(Math.max(-60, Math.min(60, drag.current.from + e.clientX - drag.current.x)));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => (drag.current = null)}
    >
      <ul style={{ transform: `translateX(${pan}px)` }}>
        {CARDS.map((c, i) => (
          <li key={c.kind} style={{ "--i": i } as React.CSSProperties}>
            <article className="artifact" tabIndex={0} onMouseEnter={() => onAim(c.aim)} onFocus={() => onAim(c.aim)} onMouseLeave={() => onAim(0)} onBlur={() => onAim(0)}>
              <ItemArt kind={c.kind} />
              <h2>{c.name}</h2>
              <p className="mono">
                {c.line} {printed(Date.now(), c.offset, "slash")}
              </p>
              <span className={`stamp stamp-${c.stamp === "Fix" ? "ink" : c.stamp === "Expired" ? "alarm" : "signal"}`}>{c.stamp}</span>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Totals_() {
  const [totals, setTotals] = useState<Totals | null>(null);
  useEffect(() => watchTotals(setTotals), []);
  if (!totals) return <p className="micro">Live counters appear here once the app can reach its Firebase project.</p>;
  return (
    <dl className="counters">
      {[
        ["Read on a device", totals.onDevice],
        ["Read in the cloud", totals.inCloud],
        ["Fixes", totals.fixes],
        ["Cocked hats", totals.cockedHats],
      ].map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
      <p className="micro">Totals since {totals.since}</p>
    </dl>
  );
}

export default function Landing() {
  const [aim, setAim] = useState(0);
  const reduced = useReducedMotion();
  return (
    <div className="landing">
      <section className="hero">
        <Compass aim={aim} />
        <div className="hero-copy">
          <p className="micro">042° and 118°. Safety equipment checks before port</p>
          <h1>A fix needs two bearings.</h1>
          <p className="lede">
            Crossbearing reads every safety label twice, once on the phone with no signal and once in the cloud when signal returns. Only the date where both readings cross is trusted.
          </p>
          <p className="row center">
            <Link to="/judge" className="button">
              Open the judge's walk
            </Link>
            <Link to="/judge#yours" className="button ghost">
              Photograph your nearest extinguisher
            </Link>
          </p>
        </div>
        <Arc onAim={setAim} />
        <p className="micro hint">Drawn labels. Drag to explore.</p>
      </section>

      <motion.section className="chapter" {...(reduced ? {} : reveal)}>
        <p className="micro">Forty hours</p>
        <h2>The pilot boards the day after tomorrow.</h2>
        <p>
          Joel Mercado, a fictional third officer on a bulk carrier, owns the life-saving and fire-fighting checks. He has forty hours, a few hundred labels, and no signal on deck. A date read wrong is a date nobody looks at again until an inspector does.
        </p>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>What is true</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>In 2025 the Paris MoU region recorded 16,474 inspections and 688 detentions.</td>
                <td>
                  <a href="https://parismou.org/download/paris-mou-annual-report-2025/">Paris MoU Annual Report 2025, page 11</a>
                </td>
              </tr>
              <tr>
                <td>Expired survival equipment and batteries must be replaced at the annual inspection.</td>
                <td>
                  <a href="https://www.ecfr.gov/current/title-46/chapter-I/subchapter-W/part-199/subpart-C/section-199.190">46 CFR 199.190(f)</a>
                </td>
              </tr>
              <tr>
                <td>Inspectors record deficiencies against fixed codes, among them 07110, 11108 and 11116.</td>
                <td>
                  <a href="https://parismou.org/download/2556/">Paris MoU deficiency codes, July 2026</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </motion.section>

      <motion.section className="chapter" id="how" {...(reduced ? {} : reveal)}>
        <p className="micro">How a fix works</p>
        <h2>Two models read. Code compares. A person looks.</h2>
        <ol className="steps">
          <li className="step-device">
            <BearingCross fix={sampleFix("one")} animate />
            <h3>First bearing</h3>
            <p>Gemini Nano reads the label on the phone, at once, with no signal.</p>
          </li>
          <li className="step-cloud">
            <BearingCross fix={sampleFix("fix")} animate />
            <h3>Second bearing</h3>
            <p>Gemini in the cloud reads the same photo again when the link allows.</p>
          </li>
          <li className="step-hat">
            <BearingCross fix={sampleFix("hat")} animate />
            <h3>Fix or cocked hat</h3>
            <p>Where they meet, code applies the rule. Where they miss, you look again.</p>
          </li>
        </ol>
      </motion.section>

      <motion.section className="chapter" {...(reduced ? {} : reveal)}>
        <p className="micro">What stays on the phone</p>
        <h2>The photo is yours. The record is shared.</h2>
        <p>
          Photos are kept in this browser. One copy goes to Gemini for the second bearing, while the queue shows what is waiting and its size; you can hold it until port Wi-Fi. Readings and decisions go to the voyage record. <Link to="/ledger">The ledger</Link> lists every call.
        </p>
        <Totals_ />
      </motion.section>

      <motion.section className="chapter" {...(reduced ? {} : reveal)}>
        <p className="micro">Measured</p>
        <h2>Wrong dates that reach the officer unflagged.</h2>
        <Headline />
        <h3>How the label is asked for already matters.</h3>
        <Generated />
      </motion.section>

      <motion.section className="chapter" {...(reduced ? {} : reveal)}>
        <p className="micro">For judges</p>
        <h2>Pick your time.</h2>
        <div className="three">
          <Link to="/judge" className="doorcard">
            <h3>60 seconds</h3>
            <p>A voyage with its statuses, a dispute and a fix, already on screen.</p>
          </Link>
          <Link to="/judge#yours" className="doorcard">
            <h3>3 minutes</h3>
            <p>Photograph a label near you, switch on a fault, watch it get caught.</p>
          </Link>
          <Link to="/proof" className="doorcard">
            <h3>10 minutes</h3>
            <p>The method, the numbers, the misses and how to reproduce them.</p>
          </Link>
        </div>
      </motion.section>
    </div>
  );
}
