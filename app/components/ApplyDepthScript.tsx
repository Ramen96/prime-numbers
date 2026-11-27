"use client";

import { useSyncExternalStore } from "react";
import { APPLY_DEPTH_SCRIPT } from "@/lib/readingDepth";

const subscribeToNothing = () => () => {};

/**
 * The inline script that opens a layered page to the reader's depth before the
 * first paint (lib/readingDepth.ts). It only runs from the server's HTML: React
 * never runs a script it creates in the browser, and warns if it does, so after
 * a navigation inside the site this renders nothing and DepthSwitch applies the
 * depth instead. During hydration it renders the same script as the server.
 */
export function ApplyDepthScript() {
  const renderedInBrowser = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  if (renderedInBrowser) return null;
  return <script dangerouslySetInnerHTML={{ __html: APPLY_DEPTH_SCRIPT }} />;
}
