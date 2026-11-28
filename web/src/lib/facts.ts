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
  generated: null | {
    photos: number;
    on: string;
    model: string;
    promptVersion: string;
    plain: GeneratedScore;
    crossbearing: GeneratedScore;
    rolesMatched: number;
    items: { id: string; note: string; printed: string; plain: string; plainVerdict: string; ours: string; oursVerdict: string }[];
  };
  cross: null | {
    photos: number;
    on: string;
    machine: string;
    model: string;
    fixes: number;
    fixesCorrect: number;
    wrongFixes: number;
    monthDisputes: number;
    meaningDisputes: number;
    noDate: number;
    actedOn: { device: ActedOn; cloud: ActedOn };
    devicePlain: DeviceScore;
    deviceOurs: DeviceScore;
    cloudMedianMs: number;
    deviceBytesSent: number;
    deviceCalls: number;
    deviceFailedCalls: number;
    items: { id: string; status: string; reason: string; device: string; deviceRole: string }[];
  };
  liveBoth: {
    on: string;
    trapReads: number;
    trapBothRight: number;
    offlineItems: number;
    readOffline: number;
    fixes: number;
    cockedHats: number;
    slowestSecondsAfterReconnect: number;
  };
  tests: { vectors: { dates: number; fix: number } };
}

export interface ActedOn {
  usable: number;
  wrongMonth: number;
  wrongMeaning: number;
  sentBack: number;
}

export type DeviceScore = Pick<GeneratedScore, "correct" | "wrong" | "missed" | "rightlyAbstained" | "failedCalls" | "medianMs">;

export interface GeneratedScore {
  correct: number;
  wrong: number;
  missed: number;
  rightlyAbstained: number;
  failedCalls: number;
  medianMs: number;
  outputTokens: number;
}
