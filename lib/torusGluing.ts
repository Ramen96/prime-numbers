// How every elliptic curve over the complex numbers is built, as a picture: a flat
// parallelogram whose opposite edges are glued, first one pair (rolling it into a
// tube), then the other (bending the tube round into a torus). The /how-it-works 3D
// view's tour animates it (certificateScene.ts). It's the same for every curve, and
// only a picture of the gluing: the flat grid is 2π·major by 2π·minor, so rolling and
// bending never stretch it, and the finished shape is an ordinary torus in 3D, not
// the curve's own geometry.

export interface TorusSizes {
  /** The radius the tube is bent round. */
  major: number;
  /** The tube's own radius. */
  minor: number;
}

/**
 * The point at (u, v), both from 0 to 1 across the grid, once rolled by `roll` and
 * bent by `bend` (each from 0 to 1, rolling first). At (0, 0): the flat grid, a
 * little sheared into a parallelogram. At (1, 0): a tube, the edges v = 0 and v = 1
 * glued. At (1, 1): the torus, the edges u = 0 and u = 1 glued too, around the
 * y axis and centred on the origin.
 */
export function gluedPoint(u: number, v: number, roll: number, bend: number, { major, minor }: TorusSizes): [number, number, number] {
  const width = 2 * Math.PI * major;
  const height = 2 * Math.PI * minor;
  const along = width * (u - 0.5);
  if (bend <= 0) {
    // the sheet, being rolled round one pair of its edges (sheared while it's flat)
    const shear = (1 - roll) * 0.35 * height * (v - 0.5);
    if (roll < 1e-4) return [along + shear, height * (v - 0.5), 0];
    const radius = height / (2 * Math.PI * roll);
    const angle = 2 * Math.PI * roll * (v - 0.5);
    return [along + shear, radius * Math.sin(angle), radius * (Math.cos(angle) - 1)];
  }
  // the tube, being bent round to bring its two ends together
  const angle = 2 * Math.PI * (v - 0.5);
  const y = minor * Math.sin(angle);
  const out = minor * Math.cos(angle);
  const radius = width / (2 * Math.PI * bend);
  const theta = along / radius;
  return [(radius + out) * Math.sin(theta), y, (radius + out) * Math.cos(theta) - radius - minor + bend * (major + minor)];
}
