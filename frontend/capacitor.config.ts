import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.saahluae.app",
  appName: "ساهِل",
  webDir: "out",
  server: {
    url: "https://sahil-lake.vercel.app",
    cleartext: false,
  },
};

export default config;
