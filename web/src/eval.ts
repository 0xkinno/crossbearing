import { getGenerativeModel, InferenceMode } from "firebase/ai";
import { PLAIN_PROMPT, PROMPT_VERSION, readLabelPrompt } from "@crossbearing/core";
import { cloudModel, deviceModel, deviceState, prepareDevice, takeCloudBearing, takeDeviceBearing, LANGUAGES, type BearingResult } from "./ai/bearings.ts";
import { toJpeg } from "./ai/jpeg.ts";
import { setting, start } from "./lib/firebase.ts";

export type Configuration = "nano-plain" | "nano-crossbearing" | "cloud-plain" | "cloud-crossbearing";

async function read(configuration: Configuration, dataUrl: string) {
  const s = start();
  const name = setting("cloud_model");
  const jpeg = await toJpeg(await (await fetch(dataUrl)).blob());
  const plain = configuration.endsWith("plain");
  const prompt = plain ? PLAIN_PROMPT : readLabelPrompt();
  let result: BearingResult;
  if (configuration.startsWith("nano")) {
    result = await takeDeviceBearing(
      () =>
        plain
          ? getGenerativeModel(s.ai, {
              mode: InferenceMode.ONLY_ON_DEVICE,
              inCloudParams: { model: name },
              onDeviceParams: { createOptions: LANGUAGES as never },
            })
          : deviceModel(s.ai, name),
      jpeg.base64,
      prompt,
    );
  } else {
    result = await takeCloudBearing(
      () => (plain ? getGenerativeModel(s.ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model: name } }) : cloudModel(s.ai, name)),
      jpeg.base64,
      60_000,
      prompt,
    );
  }
  return {
    ...result,
    model: configuration.startsWith("nano") ? "gemini-nano" : name,
    photoSha256: jpeg.sha256,
    promptVersion: plain ? "plain" : PROMPT_VERSION,
  };
}

const state = document.getElementById("state")!;
document.getElementById("prepare")!.addEventListener("click", async () => {
  try {
    await prepareDevice(start().ai, setting("cloud_model"), (p) => (state.textContent = `downloading ${Math.round(p * 100)}%`));
    state.textContent = await deviceState();
  } catch (e) {
    state.textContent = (e as Error).message;
  }
});

Object.assign(window, { runEval: read, deviceState, cloudConfigured: () => start().cloud });
state.textContent = "ready";
