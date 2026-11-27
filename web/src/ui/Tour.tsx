import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { show } from "../lib/store.ts";

export interface Step {
  to: string;
  target: string;
  title: string;
  caption: string;
  /** Seconds the step holds when the tour plays itself for recording. */
  hold: number;
}

export const STEPS: Step[] = [
  { to: "/voyage", target: ".eta", title: "Forty hours to the pilot", caption: "A third officer has a few hundred safety labels to clear before arrival, and no signal on deck.", hold: 14 },
  { to: "/voyage", target: ".queue", title: "Two readings, two places", caption: "The phone reads each label at once. The cloud reads the same photo again when the link allows. The queue shows what is waiting and how many bytes it will send.", hold: 16 },
  { to: "/item/lr-01", target: ".bearings", title: "A fix", caption: "Both readings give the same month and the same meaning. Code applies the rule and the arrival date. No model chose the date.", hold: 16 },
  { to: "/item/fl-02", target: ".bearings", title: "A cocked hat", caption: "The readings disagree, so nothing is trusted. The officer looks at the real label and enters what is printed.", hold: 18 },
  { to: "/item/fl-02?sabotage=device-month", target: ".decision", title: "Break it on purpose", caption: "The fault switch shifts the phone's month before the decision. The disagreement is caught. If both were wrong in the same way, it would not be, and the app says so.", hold: 18 },
  { to: "/report", target: ".report-head", title: "The report", caption: "Counts come from the fixes. Each line carries its port state control code and how the date was fixed. It exports as a PDF.", hold: 15 },
  { to: "/ledger", target: ".ledger-head", title: "What left the ship", caption: "Every model call, with the brain that answered, the bytes sent and the outcome, including the failures.", hold: 15 },
];

export function Tour() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const render = params.get("render") === "1";
  const [index, setIndex] = useState<number | null>(params.get("tour") === "1" ? 0 : null);
  const [box, setBox] = useState<DOMRect | null>(null);

  const go = useCallback(
    (i: number) => {
      const step = STEPS[i];
      if (!step) return setIndex(null);
      show("sample");
      setIndex(i);
      setBox(null);
      const url = new URL(step.to, window.location.origin);
      if (render) {
        url.searchParams.set("tour", "1");
        url.searchParams.set("render", "1");
      }
      navigate(url.pathname + url.search);
    },
    [navigate, render],
  );

  useEffect(() => {
    const start = () => go(0);
    window.addEventListener("tour:start", start);
    return () => window.removeEventListener("tour:start", start);
  }, [go]);

  useEffect(() => {
    if (params.get("tour") === "1" && window.location.pathname === "/") go(0);
    // Runs once: the tour moves itself afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (index === null) return;
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft") go(Math.max(0, index - 1));
    };
    window.addEventListener("keydown", keys);
    const timer = render ? window.setTimeout(() => go(index + 1), STEPS[index]!.hold * 1000) : 0;
    return () => {
      window.removeEventListener("keydown", keys);
      window.clearTimeout(timer);
    };
  }, [index, go, render]);

  useLayoutEffect(() => {
    if (index === null) return;
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector(STEPS[index]!.target);
      if (!el) return;
      if (!scrolled) {
        el.scrollIntoView({ block: "center" });
        scrolled = true;
      }
      setBox(el.getBoundingClientRect());
    };
    const timer = window.setInterval(measure, 200);
    window.addEventListener("scroll", measure, true);
    measure();
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", measure, true);
    };
  }, [index]);

  if (index === null) return null;
  const step = STEPS[index]!;
  const low = box ? box.top + box.height / 2 > window.innerHeight / 2 : false;
  return (
    <div className="tour" role="dialog" aria-label="Guided tour">
      {box && <div className="spotlight" style={{ top: box.top - 8, left: box.left - 8, width: box.width + 16, height: box.height + 16 }} />}
      <div className={`caption ${low ? "caption-top" : ""}`}>
        <p className="micro">
          Step {index + 1} of {STEPS.length}
        </p>
        <h2>{step.title}</h2>
        <p aria-live="polite">{step.caption}</p>
        <div className="chapters">
          {STEPS.map((s, i) => (
            <button key={s.title} type="button" className={i === index ? "on" : ""} aria-label={`Step ${i + 1}: ${s.title}`} onClick={() => go(i)} />
          ))}
        </div>
        {!render && (
          <p className="row">
            <button type="button" className="button small ghost" disabled={index === 0} onClick={() => go(index - 1)}>
              Back
            </button>
            <button type="button" className="button small" onClick={() => go(index + 1)}>
              {index === STEPS.length - 1 ? "Finish" : "Next"}
            </button>
            <button type="button" className="linkish" onClick={() => setIndex(null)}>
              Skip the tour
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
