import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { Shell } from "./ui/Shell.tsx";
import Landing from "./routes/Landing.tsx";
import { load } from "./lib/store.ts";
import { start } from "./lib/firebase.ts";

const Judge = lazy(() => import("./routes/Judge.tsx"));
const Voyage = lazy(() => import("./routes/Voyage.tsx"));
const Read = lazy(() => import("./routes/Read.tsx"));
const Item = lazy(() => import("./routes/Item.tsx"));
const Report = lazy(() => import("./routes/Report.tsx"));
const Ledger = lazy(() => import("./routes/Ledger.tsx"));
const Proof = lazy(() => import("./routes/Proof.tsx"));
const Join = lazy(() => import("./routes/Join.tsx"));

start();
void load();
registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Shell>
        <Suspense fallback={<p className="sheet" role="status">Opening</p>}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/judge" element={<Judge />} />
            <Route path="/voyage" element={<Voyage />} />
            <Route path="/read" element={<Read />} />
            <Route path="/item/:id" element={<Item />} />
            <Route path="/report" element={<Report />} />
            <Route path="/ledger" element={<Ledger />} />
            <Route path="/proof" element={<Proof />} />
            <Route path="/join" element={<Join />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </Shell>
    </BrowserRouter>
  </StrictMode>,
);
