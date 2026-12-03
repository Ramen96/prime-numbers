import { Fragment } from "react";
import styles from "./KeyFigure.module.scss";

/** A number written with comma groups, like 3,317,044,064,679,887,385,961,981. */
const GROUPED_NUMBER = /\d,\d{3}/;

/**
 * A key figure in running text, highlighted in the section's accent (After
 * completion 3g). The text is exactly what's passed in. A short figure
 * (“3.3 × 10²⁴”, “0.06 seconds”) never breaks; a long grouped number may break,
 * but only after a comma, never inside a group.
 */
export function KeyFigure({ children }: { children: string }) {
  if (!GROUPED_NUMBER.test(children)) return <span className={styles.figure}>{children}</span>;
  const pieces = children.split(",");
  return (
    <span className={`${styles.figure} ${styles.grouped}`}>
      {pieces.map((piece, index) => (
        <Fragment key={index}>
          {piece}
          {index < pieces.length - 1 && (
            <>
              ,<wbr />
            </>
          )}
        </Fragment>
      ))}
    </span>
  );
}
