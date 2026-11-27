import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, setLogLevelNoop } from "./sdk.ts";

declare global {
  interface Window {
    ask: (o: AskOptions) => Promise<AskResult>;
  }
}

export interface AskOptions {
  mode: keyof typeof InferenceMode;
  image?: "image/jpeg" | "image/webp";
  timeout?: number;
}

export interface AskResult {
  ok: boolean;
  source: string | null;
  errorName: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  ms: number;
}

setLogLevelNoop();
// A made-up project. Every cloud request is intercepted, so no request reaches Google.
const app = initializeApp({ apiKey: "stub-key", projectId: "stub-project", appId: "1:1:web:stub" });
const ai = getAI(app, { backend: new GoogleAIBackend() });
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

window.ask = async ({ mode, image, timeout }) => {
  const model = getGenerativeModel(ai, {
    mode: InferenceMode[mode],
    inCloudParams: { model: "gemini-3.5-flash-lite" },
  });
  const request = image ? ["Read this.", { inlineData: { mimeType: image, data: PIXEL } }] : ["Say yes."];
  const t0 = performance.now();
  try {
    const r = await model.generateContent(request, timeout ? { timeout } : undefined);
    return { ok: true, source: r.response.inferenceSource ?? null, errorName: null, errorCode: null, errorMessage: null, ms: Math.round(performance.now() - t0) };
  } catch (e) {
    const err = e as { name?: string; code?: string; message?: string };
    return { ok: false, source: null, errorName: err.name ?? null, errorCode: err.code ?? null, errorMessage: (err.message ?? "").slice(0, 200), ms: Math.round(performance.now() - t0) };
  }
};
