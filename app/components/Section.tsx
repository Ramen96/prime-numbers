import type { ReactNode } from "react";
import styles from "./Section.module.scss";

interface Props {
  id: string;
  title: string;
  children: ReactNode;
}

/**
 * A section of a long page: its h2 and what's under it, in one of the accent
 * colours by its place on the page, with a marker above (After completion 3g).
 * Layered pages use DepthSection, which builds on this.
 */
export function Section({ id, title, children }: Props) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}
