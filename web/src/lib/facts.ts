/** Shape of docs/FACTS.json, written by scripts/facts.mjs. */
export interface Facts {
  dataset: { photos: number; reviewed: number };
  heldout: null | {
    photos: number;
    single: { wrongUnflagged: number; abstained: number; correct: number };
    cross: { silentErrors: number; caught: number; falseDisputes: number; noDate: number; fixes: number };
  };
  router: {
    questions: number;
    onlyOnDeviceWithoutApi: { requests: number; source: string };
    slowLink: { errorName: string; ms: number };
    networkDown: { source: string; ms: number };
  };
  live: {
    on: string;
    trap: { printed: string; asked: string; reads: number; correct: number };
    voyage: { cloudMs: number; cloudBytes: number; inputTokens: number; outputTokens: number };
    models: { model: string; ok: boolean; ms: number }[];
  };
  tests: { vectors: { dates: number; fix: number } };
}
