import { useSyncExternalStore } from "react";

/**
 * Pages opened from the crash course carry `?from=crash` so their back buttons return to /crash
 * instead of the set page. Read from the URL after hydration (pages are statically generated).
 */
export function useFromCrash(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("from") === "crash",
    () => false,
  );
}

/** `href`, or /crash when the page was opened from the crash course. */
export function useBackHref(href: string): string {
  return useFromCrash() ? "/crash" : href;
}

export function backLabel(href: string): string {
  return href === "/crash" ? "Back to crash course" : "Back to set";
}
