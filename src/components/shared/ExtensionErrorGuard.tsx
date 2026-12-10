"use client";

import { useEffect } from "react";

function isExtensionNoise(event: ErrorEvent | PromiseRejectionEvent): boolean {
  const reason =
    "reason" in event
      ? event.reason
      : "error" in event
        ? event.error
        : undefined;
  const blob = [
    "message" in event ? event.message : "",
    "filename" in event ? event.filename : "",
    reason instanceof Error ? `${reason.message}\n${reason.stack}` : reason,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    blob.includes("chrome-extension://") ||
    blob.includes("Minified React error #299")
  );
}

/**
 * Chrome extensions that inject their own React throw minified error #299
 * (double createRoot). Next.js would otherwise paint that as an app overlay.
 */
export function ExtensionErrorGuard() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!isExtensionNoise(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      if (!isExtensionNoise(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection, true);
    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection, true);
    };
  }, []);
  return null;
}
