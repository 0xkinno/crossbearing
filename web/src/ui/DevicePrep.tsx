import { useEffect, useState } from "react";
import { deviceState, prepareDevice, type DeviceState } from "../ai/bearings.ts";
import { setting, start } from "../lib/firebase.ts";

const TEXT: Record<DeviceState, string> = {
  available: "The on-device model is ready. The first bearing runs on this device.",
  downloadable: "This browser can run an on-device model once it is downloaded.",
  downloading: "The on-device model is downloading.",
  unavailable: "This device cannot run the on-device model. The first bearing is skipped and nothing is sent in its place.",
  absent: "This browser has no on-device model. The first bearing is skipped and nothing is sent in its place.",
};

export function useDevice() {
  const [state, setState] = useState<DeviceState | null>(null);
  useEffect(() => {
    void deviceState().then(setState);
  }, []);
  return [state, () => void deviceState().then(setState)] as const;
}

export function DevicePrep() {
  const [state, refresh] = useDevice();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  if (!state) return <p role="status">Checking for an on-device model</p>;
  return (
    <div className="deviceprep" role="status" data-device={state}>
      <p>{TEXT[state]}</p>
      {(state === "downloadable" || state === "downloading") && (
        <button
          type="button"
          className="button small"
          disabled={progress !== null}
          onClick={() => {
            setError("");
            setProgress(0);
            prepareDevice(start().ai, setting("cloud_model"), setProgress)
              .catch((e) => setError((e as Error).message))
              .finally(() => {
                setProgress(null);
                refresh();
              });
          }}
        >
          {progress === null ? "Download the model" : `Downloading ${Math.round(progress * 100)}%`}
        </button>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
