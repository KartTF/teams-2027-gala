// Where colleagues may walk. The centre belongs to the 2027 numerals, spark fountains and rings.
export const CENTRE_CLEAR = 7.3;

/** A free place to walk to, away from boards and other people. */
export function pickSpot(avoid = [], random = Math.random) {
  let spot;
  for (let i = 0; i < 12; i++) {
    const ang = random() * Math.PI * 2;
    const rad = 8.6 + random() * 5.9;
    spot = { x: Math.cos(ang) * rad, z: Math.sin(ang) * rad };
    if (avoid.every((o) => Math.hypot(spot.x - o.x, spot.z - o.z) > 2.6)) break;
  }
  return spot;
}

/** Unit direction to walk: towards the target, around the centre, and away from people and boards. */
export function steer(pos, target, obstacles = []) {
  let dx = target.x - pos.x;
  let dz = target.z - pos.z;
  const dist = Math.hypot(dx, dz) || 1;
  dx /= dist;
  dz /= dist;

  const r = Math.hypot(pos.x, pos.z) || 0.001;
  const ox = pos.x / r;
  const oz = pos.z / r;
  if (r < CENTRE_CLEAR) {
    // Inside the centre: walk straight out first
    dx = ox + dx * 0.2;
    dz = oz + dz * 0.2;
  } else if (r < CENTRE_CLEAR + 1.4) {
    const along = Math.min(dist, Math.max(0, -(pos.x * dx + pos.z * dz)));
    const closest = Math.hypot(pos.x + dx * along, pos.z + dz * along);
    if (along > 0 && closest < CENTRE_CLEAR) {
      // The straight line would cut through the centre, so walk round it the shorter way
      const side = ox * dz - oz * dx >= 0 ? 1 : -1;
      const push = (CENTRE_CLEAR + 0.7 - r) * 0.8;
      dx = -oz * side + ox * push;
      dz = ox * side + oz * push;
    }
  }

  for (const o of obstacles) {
    const sx = pos.x - o.x;
    const sz = pos.z - o.z;
    const sd = Math.hypot(sx, sz);
    if (sd > 0.001 && sd < o.gap) {
      const f = ((o.gap - sd) / o.gap) * 2.2;
      // Push away and slightly sideways, so two people meeting head-on slip past each other
      dx += (sx / sd) * f - (sz / sd) * f * 0.6;
      dz += (sz / sd) * f + (sx / sd) * f * 0.6;
    }
  }
  const l = Math.hypot(dx, dz) || 1;
  return { x: dx / l, z: dz / l };
}
