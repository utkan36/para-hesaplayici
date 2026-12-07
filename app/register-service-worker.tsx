"use client";

import { useEffect } from "react";

export default function RegisterServiceWorker() {
  useEffect(() => {
    // Embedded tools use the host page's browsing context.
    if (window.self !== window.top || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // The application can continue when service workers are unavailable.
    });
  }, []);

  return null;
}
