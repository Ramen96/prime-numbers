import {
  STAR_CHART_HEIGHT,
  STAR_CHART_MARGIN,
  STAR_CHART_WIDTH,
  chainSummary,
  digitAxisTop,
  type ChainStar,
} from "@/lib/certificateChart";
import styles from "./CertificateStarChart.module.scss";

interface Props {
  stars: ChainStar[];
}

/**
 * The certificate chain as a flat star chart (lib/certificateChart.ts): built into
 * the HTML, so it's there without JavaScript or WebGL, and the picture the 3D view
 * starts from. Across, each number's place in the chain; up, its digits. Each line
 * joins a number to the next one down.
 */
export function CertificateStarChart({ stars }: Props) {
  const top = digitAxisTop(stars[0].digits);
  const { left, right, top: marginTop, bottom } = STAR_CHART_MARGIN;
  const plotBottom = STAR_CHART_HEIGHT - bottom;
  const height = plotBottom - marginTop;
  const digitTicks = Array.from({ length: top / 50 + 1 }, (_, index) => index * 50);
  const placeTicks = [1, 5, 10, 15, 20].filter((place) => place <= stars.length);
  const xOfPlace = (place: number) => stars[place - 1].x;
  return (
    <svg viewBox={`0 0 ${STAR_CHART_WIDTH} ${STAR_CHART_HEIGHT}`} className={styles.chart} role="img" aria-label={chainSummary(stars)} data-testid="certificate-star-chart">
      <g className={styles.axes}>
        {digitTicks.map((digits) => {
          const y = marginTop + (1 - digits / top) * height;
          return (
            <g key={digits}>
              <line x1={left} x2={STAR_CHART_WIDTH - right} y1={y} y2={y} className={styles.grid} />
              <text x={left - 5} y={y + 4} textAnchor="end">
                {digits}
              </text>
            </g>
          );
        })}
        {placeTicks.map((place) => (
          <text key={place} x={xOfPlace(place)} y={plotBottom + 14} textAnchor="middle">
            {place}
          </text>
        ))}
        <text x={left} y={STAR_CHART_HEIGHT - 4} textAnchor="start">
          place in the chain →
        </text>
        <text x={4} y={marginTop - 2} textAnchor="start">
          digits
        </text>
      </g>
      <polyline points={stars.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")} className={styles.link} />
      {stars.map((star) => (
        <circle key={star.index} cx={star.x} cy={star.y} r={star.radius} className={star.step ? styles.star : styles.lastStar} />
      ))}
    </svg>
  );
}
