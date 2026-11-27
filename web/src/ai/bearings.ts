import { getGenerativeModel, InferenceMode, InferenceSource, Schema, type AI, type GenerativeModel } from "firebase/ai";
import { DATE_ROLES, DEVICE_CONSTRAINT, READ_LABEL_SYSTEM, readLabelPrompt, parseModelReading, type LabelReading } from "@crossbearing/core";

export const LANGUAGES = {
  expectedInputs: [{ type: "text", languages: ["en"] }, { type: "image" }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

/** The same field list as DEVICE_CONSTRAINT, in the cloud encoding. */
export const CLOUD_SCHEMA = Schema.object({
  properties: {
    printedText: Schema.string(),
    role: Schema.enumString({ enum: [...DATE_ROLES] }),
    itemGuess: Schema.string(),
    readable: Schema.boolean(),
  },
});

export type DeviceState = "absent" | "unavailable" | "downloadable" | "downloading" | "available";

interface LanguageModelLike {
  availability(options: unknown): Promise<string>;
}

const languageModel = (): LanguageModelLike | undefined =>
  (globalThis as unknown as { LanguageModel?: LanguageModelLike }).LanguageModel;

export async function deviceState(options: unknown = LANGUAGES): Promise<DeviceState> {
  const lm = languageModel();
  if (!lm) return "absent";
  try {
    return (await lm.availability(options)) as DeviceState;
  } catch {
    return "unavailable";
  }
}

export class DeviceUnavailable extends Error {
  readonly state: DeviceState;
  constructor(state: DeviceState) {
    super(`No on-device model here (${state}). The photo was not sent anywhere.`);
    this.name = "DeviceUnavailable";
    this.state = state;
  }
}

export function deviceModel(ai: AI, cloudModel: string, system = READ_LABEL_SYSTEM): GenerativeModel {
  return getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      createOptions: {
        ...(LANGUAGES as object),
        initialPrompts: [{ role: "system", content: [{ type: "text", value: system }] }],
      } as never,
      promptOptions: { responseConstraint: DEVICE_CONSTRAINT } as never,
    },
    // Required by the SDK. Never used in this mode: see the guard in takeDeviceBearing.
    inCloudParams: { model: cloudModel },
  });
}

export function cloudModel(ai: AI, model: string, system = READ_LABEL_SYSTEM): GenerativeModel {
  return getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model,
      systemInstruction: system,
      generationConfig: { responseMimeType: "application/json", responseSchema: CLOUD_SCHEMA, temperature: 0 },
    },
  });
}

export interface BearingResult {
  reading: LabelReading;
  raw: string;
  source: "on_device" | "in_cloud";
  ms: number;
  bytesSent: number;
  tokens: { input: number; output: number } | null;
}

type Generates = Pick<GenerativeModel, "generateContent">;

async function ask(model: Generates, prompt: string, jpegBase64: string, timeoutMs?: number): Promise<Omit<BearingResult, "bytesSent">> {
  const request = [prompt, { type: "inlineData" as const, inlineData: { mimeType: "image/jpeg", data: jpegBase64 } }];
  const t0 = performance.now();
  const result = await model.generateContent(request, timeoutMs ? { timeout: timeoutMs } : undefined);
  const raw = result.response.text();
  const usage = result.response.usageMetadata;
  return {
    reading: parseModelReading(raw),
    raw,
    source: result.response.inferenceSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud",
    ms: Math.round(performance.now() - t0),
    tokens: usage ? { input: usage.promptTokenCount ?? 0, output: usage.candidatesTokenCount ?? 0 } : null,
  };
}

/**
 * The first bearing. The availability check happens here, before the SDK is touched, because in
 * @firebase/ai 3.1.0 an ONLY_ON_DEVICE model built in a browser without `LanguageModel` sends the
 * request to the cloud (FINDINGS.md, Q10).
 */
export async function takeDeviceBearing(
  build: () => Generates,
  jpegBase64: string,
  prompt = readLabelPrompt(),
): Promise<BearingResult> {
  const state = await deviceState();
  if (state !== "available") throw new DeviceUnavailable(state);
  const answer = await ask(build(), prompt, jpegBase64);
  if (answer.source !== "on_device") throw new Error("The device bearing was answered off the device and is discarded");
  return { ...answer, bytesSent: 0 };
}

/** The second bearing. A timeout is always set so that a slow link queues instead of hanging. */
export async function takeCloudBearing(
  build: () => Generates,
  jpegBase64: string,
  timeoutMs: number,
  prompt = readLabelPrompt(),
): Promise<BearingResult> {
  const answer = await ask(build(), prompt, jpegBase64, timeoutMs);
  if (answer.source !== "in_cloud") throw new Error("The cloud bearing was not answered in the cloud and is discarded");
  return { ...answer, bytesSent: base64Bytes(jpegBase64) };
}

export function base64Bytes(b64: string): number {
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

export const isTimeout = (e: unknown): boolean => (e as { name?: string } | null)?.name === "AbortError";

/** Downloads the on-device model. Call only from a click. */
export async function prepareDevice(ai: AI, cloudName: string, onProgress: (p: number) => void): Promise<void> {
  const state = await deviceState();
  if (state === "absent" || state === "unavailable") throw new DeviceUnavailable(state);
  await deviceModel(ai, cloudName).initializeDeviceModel(onProgress);
}
