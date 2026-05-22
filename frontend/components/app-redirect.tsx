"use client";

import { useEffect } from "react";

export function AppRedirect() {
  useEffect(() => {
    // Guard: only run in the browser
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    // Safely check if we are already inside the native app
    try {
      const { Capacitor } = require("@capacitor/core");
      if (Capacitor.isNativePlatform()) return;
    } catch {
      // If Capacitor is not available, we are on the web — continue
    }

    const appScheme = "saahil://home";

    const tryRedirect = () => {
      try {
        // Create an invisible iframe to attempt the deep-link redirect.
        // This is a common pattern that fails silently when the app is not installed.
        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = appScheme;

        document.body.appendChild(iframe);

        // Cleanup after a short delay
        setTimeout(() => {
          try {
            if (iframe.parentNode) {
              iframe.parentNode.removeChild(iframe);
            }
          } catch {
            // Ignore cleanup errors
          }
        }, 2000);
      } catch {
        // Silently ignore — redirect attempt is best-effort
      }
    };

    // Delay slightly to ensure page load feels smooth
    const timer = setTimeout(tryRedirect, 1500);

    return () => clearTimeout(timer);
  }, []);

  return null;
}
