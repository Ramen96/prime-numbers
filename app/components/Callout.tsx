import type { ReactNode } from "react";
import styles from "./Callout.module.scss";

export type CalloutKind = "key-idea" | "careful" | "example" | "note";

/**
 * Each kind's label, shown above the callout, so its colour is never the only
 * sign of what it is. Words for the developer's approval (After completion 3g).
 */
export const CALLOUT_LABELS: Record<CalloutKind, string> = {
  "key-idea": "Key idea",
  careful: "Careful",
  example: "Example",
  note: "Note",
};

/**
 * A paragraph or two set apart from the running text (After completion 3g): a
 * tinted box with a coloured edge and a short label. The key idea takes the
 * section's accent; the others have a colour of their own.
 */
export function Callout({ kind, children }: { kind: CalloutKind; children: ReactNode }) {
  return (
    <div className={styles.callout} data-kind={kind} role="note">
      <strong className={styles.label}>{CALLOUT_LABELS[kind]}</strong>
      {children}
    </div>
  );
}
