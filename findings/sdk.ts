export { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";
import { setLogLevel } from "firebase/app";
export const setLogLevelNoop = (): void => setLogLevel("silent");
