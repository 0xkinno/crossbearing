import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken, type AppCheck } from "firebase/app-check";
import { connectAuthEmulator, getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from "firebase/firestore";
import { fetchAndActivate, getRemoteConfig, getValue, type RemoteConfig } from "firebase/remote-config";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import defaults from "../../remoteconfig.defaults.json";

const env = import.meta.env;

export type ConfigKey = keyof typeof defaults;

/** True when this build was given a Firebase project. */
export function configured(): boolean {
  return Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_APP_ID && env.VITE_FIREBASE_PROJECT_ID);
}

export interface Services {
  app: FirebaseApp;
  ai: AI;
  /** False for a build with no project: only the device bearing can run. */
  cloud: boolean;
  db: Firestore | null;
  auth: Auth | null;
  rc: RemoteConfig | null;
  appCheck: AppCheck | null;
}

let services: Services | null = null;

export function start(): Services {
  if (services) return services;
  const cloud = configured();
  const app = initializeApp(
    cloud
      ? {
          apiKey: env.VITE_FIREBASE_API_KEY,
          authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
          projectId: env.VITE_FIREBASE_PROJECT_ID,
          appId: env.VITE_FIREBASE_APP_ID,
        }
      : // Enough for the SDK to build an on-device model. No cloud call is made with these values.
        { apiKey: "unconfigured", projectId: "unconfigured", appId: "1:0:web:0" },
  );
  let appCheck: AppCheck | null = null;
  if (cloud && env.VITE_RECAPTCHA_SITE_KEY) {
    if (env.DEV && env.VITE_APPCHECK_DEBUG) {
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  }
  let db: Firestore | null = null;
  let auth: Auth | null = null;
  let rc: RemoteConfig | null = null;
  if (cloud) {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    auth = getAuth(app);
    if (env.VITE_EMULATOR) {
      // Integration tests only. Remote Config has no emulator, so defaults apply.
      connectFirestoreEmulator(db, "127.0.0.1", 8089);
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    } else {
      rc = getRemoteConfig(app);
      rc.settings.minimumFetchIntervalMillis = env.DEV ? 0 : 3_600_000;
      rc.defaultConfig = defaults;
      // The first screen never waits on the network.
      fetchAndActivate(rc).catch(() => undefined);
    }
  }
  services = { app, ai: getAI(app, { backend: new GoogleAIBackend() }), cloud, db, auth, rc, appCheck };
  return services;
}

export async function signIn(): Promise<string> {
  const { auth } = start();
  if (!auth) throw new Error("This build has no Firebase project");
  await auth.authStateReady();
  return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
}

export function setting<K extends ConfigKey>(key: K): (typeof defaults)[K] {
  const fallback = defaults[key];
  const rc = services?.rc;
  if (!rc) return fallback;
  const value = getValue(rc, key);
  if (typeof fallback === "number") return value.asNumber() as (typeof defaults)[K];
  if (typeof fallback === "boolean") return value.asBoolean() as (typeof defaults)[K];
  return value.asString() as (typeof defaults)[K];
}

export type AppCheckState = { state: "off" | "ok" | "failed"; detail: string };

/** Reports what a real token request returned in this tab. Nothing here is assumed. */
export async function probeAppCheck(): Promise<AppCheckState> {
  const { appCheck } = start();
  if (!appCheck) return { state: "off", detail: "No App Check site key in this build" };
  try {
    await getToken(appCheck);
    return { state: "ok", detail: "A token was issued to this tab" };
  } catch (e) {
    return { state: "failed", detail: (e as Error).message.slice(0, 200) };
  }
}
