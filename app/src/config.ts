import { Platform } from "react-native";

// Override with EXPO_PUBLIC_API_URL (e.g. in app/.env):
//  - Android emulator: http://10.0.2.2:4000 (default below; 10.0.2.2 is the emulator's alias for your PC)
//  - Physical phone on same Wi-Fi: http://<your-PC-LAN-IP>:4000
export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000");
