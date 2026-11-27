import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Mark } from "../art/art.tsx";
import { leaveVoyage, show, updateSettings, useStore } from "../lib/store.ts";
import { unwatch, watch } from "../lib/sync.ts";
import { configured } from "../lib/firebase.ts";
import { watchQueue } from "../lib/actions.ts";
import { Band } from "./bits.tsx";
import { parseSabotage } from "../lib/model.ts";
import { Tour } from "./Tour.tsx";

const PUBLIC = [
  ["/voyage", "Voyage"],
  ["/#how", "How it works"],
  ["/proof", "Proof"],
  ["/judge", "For judges"],
] as const;

const APP = [
  ["/voyage", "Voyage"],
  ["/read", "Read"],
  ["/report", "Report"],
  ["/ledger", "Ledger"],
  ["/proof", "Proof"],
  ["/judge", "For judges"],
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const { source, voyage, own, settings, ready } = useStore();
  const { pathname, search, hash } = useLocation();
  const [menu, setMenu] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const sabotage = parseSabotage(search);
  const links = pathname === "/" ? PUBLIC : APP;

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    setMenu(false);
    if (hash) document.querySelector(hash)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);

  const shipId = source === "own" ? voyage.ship.id : null;
  useEffect(() => {
    if (!ready || !shipId) return;
    if (shipId !== "local" && configured()) watch(shipId).catch((e) => console.warn("Voyage not synced:", (e as Error).message));
    const stop = watchQueue();
    return () => {
      stop();
      unwatch();
    };
  }, [ready, shipId]);

  return (
    <div className="page">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="navwrap">
        <nav className="nav" aria-label="Main">
          <Link to="/" className="brand">
            <Mark />
            <span>Crossbearing</span>
          </Link>
          <ul className={`navlinks ${menu ? "open" : ""}`} id="navlinks">
            {links.map(([to, label]) => (
              <li key={to}>
                {to.includes("#") ? <Link to={to}>{label}</Link> : <NavLink to={to}>{label}</NavLink>}
              </li>
            ))}
            <li className="nav-theme">
              <button type="button" className="linkish" onClick={() => updateSettings({ theme: settings.theme === "day" ? "night" : "day" })}>
                {settings.theme === "day" ? "Night watch" : "Day watch"}
              </button>
            </li>
          </ul>
          <div className="navend">
            <button type="button" className="button small ghost tour-button" onClick={() => window.dispatchEvent(new Event("tour:start"))}>
              Guided tour
            </button>
            {own ? (
              <span className="shipchip">
                <button type="button" className="linkish" title="Switch between your voyage and the sample" onClick={() => show(source === "own" ? "sample" : "own")}>
                  {source === "own" ? voyage.ship.name : "Sample"}
                </button>
                <button
                  type="button"
                  className="power"
                  aria-label="Leave the voyage"
                  onClick={() => {
                    if (window.confirm("Leave this voyage? Its record on this device is removed.")) {
                      unwatch();
                      void leaveVoyage();
                    }
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3v9M7 6.5a8 8 0 1 0 10 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </span>
            ) : (
              <Link to="/join" className="button small join">
                Join a voyage
              </Link>
            )}
            <button type="button" className="menu" aria-expanded={menu} aria-controls="navlinks" onClick={() => setMenu(!menu)}>
              Menu
            </button>
          </div>
        </nav>
      </header>
      {sabotage && (
        <Band tone="alarm">
          Fault switched on: {sabotage === "device-month" ? "the device reading is shifted by one month before the decision." : "both readings are replaced with the same wrong year. Two bearings cannot catch this."}{" "}
          <Link to={pathname}>Switch it off</Link>
        </Band>
      )}
      {!online && <Band tone="info">No signal. Device bearings and your entries are saved here; second bearings wait.</Band>}
      {source === "sample" && pathname !== "/" && pathname !== "/proof" && pathname !== "/join" && pathname !== "/judge" && (
        <Band tone="info">Sample voyage. These readings were written by hand to show the screens. They are not a recorded model run.</Band>
      )}
      <main id="main">{children}</main>
      <footer className="footer">
        <p>
          <strong>Crossbearing.</strong> Apache-2.0. Built with Firebase.
        </p>
        <p>
          <a href="https://github.com/0xkinno/crossbearing">Repository</a>
          <Link to="/proof">Proof</Link>
          <Link to="/ledger">Ledger</Link>
        </p>
        <p>Training and drill use. Not regulatory advice. The officer and the ship in the sample are fictional.</p>
      </footer>
      <Tour />
    </div>
  );
}
