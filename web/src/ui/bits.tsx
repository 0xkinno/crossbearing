import { motion, useReducedMotion } from "motion/react";
import { formatDate, STATUS_LABEL, type BearingView, type Fix, type Status } from "@crossbearing/core";

export const TONE: Record<Status, "ink" | "signal" | "alarm" | "quiet"> = {
  FIX: "ink",
  RECTIFIED: "ink",
  CONFIRMED_BY_OFFICER: "ink",
  FIX_EXPIRED: "alarm",
  FIX_EXPIRES_BEFORE_ARRIVAL: "signal",
  COCKED_HAT: "signal",
  NO_DATE: "signal",
  ONE_BEARING: "quiet",
};

export function Stamp({ fix }: { fix: Fix }) {
  const alarm = fix.status === "CONFIRMED_BY_OFFICER" && fix.currency !== "in_date";
  const tone = alarm ? (fix.currency === "expired" ? "alarm" : "signal") : TONE[fix.status];
  const suffix = alarm ? (fix.currency === "expired" ? ", expired" : ", lapses before arrival") : "";
  return (
    <span className={`stamp stamp-${tone}`} data-status={fix.status}>
      {STATUS_LABEL[fix.status]}
      {suffix}
    </span>
  );
}

/**
 * The signature motion. Two bearing lines draw from opposite edges and cross: a fix circle if they
 * meet, a hatched triangle if they do not. 600 ms in total.
 */
export function BearingCross({ fix, size = 120, animate = false }: { fix: Fix; size?: number; animate?: boolean }) {
  const reduced = useReducedMotion();
  const move = animate && !reduced;
  const hasDevice = fix.device !== null;
  const hasCloud = fix.cloud !== null;
  const missed = fix.status === "COCKED_HAT" || fix.status === "NO_DATE";
  const met = fix.via === "both" && fix.date !== null;
  const draw = (delay: number) =>
    move
      ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.34, delay, ease: "easeOut" as const } }
      : {};
  const appear = move ? { initial: { scale: 0, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: 0.42, duration: 0.18 } } : {};
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Bearings: ${STATUS_LABEL[fix.status]}`} className="cross">
      <circle cx="50" cy="50" r="46" fill="none" stroke="var(--hairline)" />
      {hasDevice && <motion.path d={missed ? "M6 70 L94 36" : "M10 74 L90 26"} stroke="var(--ember)" strokeWidth="3" fill="none" {...draw(0)} />}
      {hasCloud && <motion.path d={missed ? "M18 14 L78 90" : "M14 20 L86 80"} stroke="var(--tide)" strokeWidth="3" fill="none" {...draw(0.1)} />}
      {missed && hasDevice && hasCloud && (
        <motion.g {...appear} style={{ transformOrigin: "50px 55px" }}>
          <defs>
            <pattern id="hatch" width="5" height="5" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line y2="5" stroke="var(--signal)" strokeWidth="2.4" />
            </pattern>
          </defs>
          <path d="M34 36 L70 48 L45 71 Z" fill="url(#hatch)" stroke="var(--signal)" strokeWidth="2" />
        </motion.g>
      )}
      {met && (
        <motion.g {...appear} style={{ transformOrigin: "50px 50px" }}>
          <circle cx="50" cy="50" r="9" fill="var(--chart)" stroke={fix.currency === "in_date" ? "var(--ink)" : "var(--signal)"} strokeWidth="3" />
          <circle cx="50" cy="50" r="2.4" fill="var(--ink)" />
        </motion.g>
      )}
    </svg>
  );
}

export function BearingPanel({ which, view, pending, ms }: { which: "device" | "cloud"; view: BearingView | null; pending?: string; ms?: number }) {
  const title = which === "device" ? "First bearing, on this device" : "Second bearing, in the cloud";
  const where = which === "device" ? "On this device" : "In the cloud";
  return (
    <section className={`bearing bearing-${which}`} data-bearing={which} aria-label={title}>
      <h3 className="micro">{title}</h3>
      {view ? (
        <>
          <p className="verbatim">{view.printedText || "No readable date"}</p>
          <dl>
            <dt>Meaning on the label</dt>
            <dd>{view.role.replace("_", " ")}</dd>
            <dt>Parsed by code</dt>
            <dd>{view.parsed ? formatDate(view.parsed) : view.note || "not parsed"}</dd>
          </dl>
          <p className="where">{ms ? `${where}, ${(ms / 1000).toFixed(1)} s` : where}</p>
        </>
      ) : (
        <p className="waiting">{pending ?? "Not taken"}</p>
      )}
    </section>
  );
}

export function Band({ tone, children }: { tone: "info" | "alarm"; children: React.ReactNode }) {
  return (
    <div className={`band band-${tone}`} role={tone === "alarm" ? "alert" : "note"}>
      {children}
    </div>
  );
}
