import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** true after hydration — for content that depends on the browser (e.g. localized country names). */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}
