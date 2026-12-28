/* Shared Popeye "kick the ball" behaviour for ball games (billiards, mini golf).
   Pure math, no Three.js import: each game passes its own Hero, units and ball.
   While the ball rests Popeye walks to it, circles to the side opposite the shot
   with the kicking leg drawn back (further back as power grows), snaps the leg
   through on the shot, then stays put and watches the ball roll. */
const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Facing angle (rotation.y) for a world direction (dx, dz). */
export const kickFacing = (dx, dz) => Math.atan2(dx, dz);

/**
 * Advance one frame. k: persistent state object ({} on a new level).
 * o: { S hero scale (world units per rig unit), bx, bz, br ball centre/radius,
 *      aim facing of the shot, ready (ball waits for a shot), holding, charge 0..1,
 *      strike 0..1 while the kick plays (null otherwise), busy (ball rolling / scene busy),
 *      dead (ball not on the table), win, floor(x, z) -> ground height }
 */
export function kickStep(k, dt, o) {
  const S = o.S, D = o.br + 0.23 * S, SD = 0.108 * S; // stand-off from the ball, right foot offset
  const spot = (q) => [o.bx - Math.sin(q) * D + SD * Math.cos(q), o.bz - Math.cos(q) * D - SD * Math.sin(q)];
  if (!k.init) { const [x, z] = spot(o.aim); Object.assign(k, { init: true, x, z, y: o.floor ? o.floor(x, z) : 0, face: o.aim, ang: o.aim, near: true, follow: 0 }); }
  let st = "idle", vs = 0, wind = 0, strike = 0, face = k.face, ready = false;
  if (o.strike != null) { strike = clamp01(o.strike); st = "kick"; k.follow = 0.4; face = k.ang; }
  else if (k.follow > 0 && o.busy && !o.win) { k.follow -= dt; st = "kick"; strike = 1; face = k.ang; }
  else if (o.busy || o.dead || !o.ready) {
    k.follow = 0; k.near = false;
    if (o.win) { st = "win"; face = 0; }
    else if (!o.dead && Math.hypot(o.bx - k.x, o.bz - k.z) > 0.05 * S) face = kickFacing(o.bx - k.x, o.bz - k.z); // watch the ball
  } else {
    const dx = o.bx - k.x, dz = o.bz - k.z, dd = Math.hypot(dx, dz);
    if (!k.near && dd > D + 0.24 * S) { // walk straight to the ball
      const sp = Math.min(10.4 * S, (dd - D) * 10 + 2.4 * S), m = Math.min(sp * dt, dd - D);
      k.x += (dx / dd) * m; k.z += (dz / dd) * m; st = "run"; vs = sp / S; face = kickFacing(dx, dz);
    } else { // circle round the ball to stand behind it, leg drawn back
      if (!k.near) { k.near = true; k.ang = kickFacing(dx, dz); }
      const df = wrap(o.aim - k.ang); k.ang += Math.sign(df) * Math.min(Math.abs(df), dt * 5.5);
      const [x, z] = spot(k.ang), e = Math.min(1, dt * 12);
      k.x += (x - k.x) * e; k.z += (z - k.z) * e; st = "kick"; wind = o.holding ? clamp01(o.charge) : 0; face = k.ang;
      ready = Math.abs(wrap(o.aim - k.ang)) < 0.12 && Math.hypot(x - k.x, z - k.z) < 0.1 * S; // behind the ball: the shot may go
    }
  }
  if (o.floor) k.y += (o.floor(k.x, k.z) - k.y) * Math.min(1, dt * 10);
  k.face += wrap(face - k.face) * (st === "kick" ? 1 : Math.min(1, dt * 14));
  k.st = st; k.vs = vs; k.wind = wind; k.strike = strike; k.ready = ready; // games hold the shot until k.ready
  return k;
}

/** Put a Hero (any build of rig/view/hero.js with the "kick" pose) where kickStep says. */
export function kickHero(hero, k, dt, golden = 0) {
  hero.root.position.set(k.x, k.y, k.z);
  hero.update(dt, { state: k.st, dir: 1, vs: k.vs, punch: 0, combo: 0, charge: 0, golden, wind: k.wind, strike: k.strike, inv: 0, hurt: 0 }, k.st);
  hero.turn.rotation.y = k.face;
}
