import Constants from "expo-constants";
import { NativeModules, Platform } from "react-native";

const API_PORT = 4000;

function resolveBaseUrl(): string {
  // 1. Explicit override always wins.
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  // 2. Expo Go / dev build on a real phone: Metro's host is your PC's LAN IP, so the API is on the same host.
  // Most reliable: the URL the JS bundle was downloaded from, e.g. http://192.168.1.33:8081/index.bundle?...
  const scriptURL: string | undefined = NativeModules.SourceCode?.scriptURL;
  const fromBundle = scriptURL?.match(/^https?:\/\/([^/:]+)/)?.[1];
  const hostUri = Constants.expoConfig?.hostUri ?? (Constants as any).expoGoConfig?.debuggerHost ?? Constants.linkingUri?.replace(/^\w+:\/\//, "");
  const host = fromBundle ?? hostUri?.split(":")[0];
  if (host && host !== "localhost" && host !== "127.0.0.1") return `http://${host}:${API_PORT}`;
  // 3. Android emulator (10.0.2.2 = the emulator's alias for the host PC) or iOS simulator / web.
  return Platform.OS === "android" ? `http://10.0.2.2:${API_PORT}` : `http://localhost:${API_PORT}`;
}

export const API_BASE_URL: string = resolveBaseUrl();
