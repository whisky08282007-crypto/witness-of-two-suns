// physics.js — the three-body system: two suns and one planet under Newtonian gravity.
// Units: G = 1, gold sun mass = 1, distances in "planet orbit radii". No DOM access here.
// Exposes W2S.physics. See DESIGN.md for the contract.
(function (W2S) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const SUN = ['gold sun', 'ember sun'];
  const SUNCOL = [[255, 214, 120], [255, 112, 80]];
  const SOFT = 1e-4;          // gravitational softening (squared length)
  const STRIP = 3.2;          // atmosphere is torn away inside STRIP × sun radius
  const VOID = 30;            // farther than this from the suns' barycentre = ejected

  // Two suns on an eccentric orbit, both placed at apoapsis on the x axis.
  function binary(mA, mB, a, e) {
    const M = mA + mB, ra = a * (1 + e), v = Math.sqrt(M * (1 - e) / (a * (1 + e)));
    return { xA: -ra * mB / M, xB: ra * mA / M, vA: -v * mB / M, vB: v * mA / M };
  }

  // Random system. 'S' = wide pair, planet orbits the gold sun. 'P' = close pair, planet orbits both.
  function rawSystem() {
    const fam = Math.random() < 0.7 ? 'S' : 'P', mA = 1, mB = rnd(0.35, 0.9);
    let b, desc;
    if (fam === 'S') {
      const a = rnd(2.9, 4.2), e = rnd(0.05, 0.45), q = binary(mA, mB, a, e);
      const r = rnd(0.85, 1.1), ang = rnd(0, 6.2832), vp = Math.sqrt(mA / r);
      b = [{ m: mA, x: q.xA, y: 0, vx: 0, vy: q.vA }, { m: mB, x: q.xB, y: 0, vx: 0, vy: q.vB },
        { m: 3e-6, x: q.xA + r * Math.cos(ang), y: r * Math.sin(ang), vx: -vp * Math.sin(ang), vy: q.vA + vp * Math.cos(ang) }];
      desc = `Wide pair · the planet circles the gold sun · eccentricity ${e.toFixed(2)}`;
    } else {
      const a = rnd(0.6, 1.0), e = rnd(0, 0.4), q = binary(mA, mB, a, e), M = mA + mB;
      const r = rnd(1.8, 2.6) * a, ang = rnd(0, 6.2832), vp = Math.sqrt(M / r) * rnd(0.96, 1.03);
      b = [{ m: mA, x: q.xA, y: 0, vx: 0, vy: q.vA }, { m: mB, x: q.xB, y: 0, vx: 0, vy: q.vB },
        { m: 3e-6, x: r * Math.cos(ang), y: r * Math.sin(ang), vx: -vp * Math.sin(ang), vy: vp * Math.cos(ang) }];
      desc = `Close pair · the planet circles both suns · eccentricity ${e.toFixed(2)}`;
    }
    b[0].r = 0.1; b[1].r = 0.1 * Math.pow(mB, 0.8);
    for (const s of [b[0], b[1]]) s.strip = STRIP * s.r;
    const S = { fam, desc, b, t: 0, LB: Math.pow(mB, 3.2), norm: 1, darkT: 0, hotT: 0, dying: null, warn: [0, 0] };
    S.norm = 1 / fluxRaw(S);
    return S;
  }

  function fluxRaw(S) {
    const [A, B, p] = S.b;
    return 1 / ((p.x - A.x) ** 2 + (p.y - A.y) ** 2) + S.LB / ((p.x - B.x) ** 2 + (p.y - B.y) ** 2);
  }
  // Sunlight on the planet relative to its starting value (1 = baseline).
  const flux = S => S.norm * fluxRaw(S);

  function acc(b) {
    for (const p of b) { p.ax = 0; p.ay = 0; }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const dx = b[j].x - b[i].x, dy = b[j].y - b[i].y, d2 = dx * dx + dy * dy + SOFT, inv = 1 / (d2 * Math.sqrt(d2));
      b[i].ax += dx * inv * b[j].m; b[i].ay += dy * inv * b[j].m;
      b[j].ax -= dx * inv * b[i].m; b[j].ay -= dy * inv * b[i].m;
    }
  }

  // Returns a cause string like 'strip0', 'shear1', 'collide0', 'void', or null.
  function checkDeath(S) {
    const b = S.b, p = b[2]; if (p.gone) return null;
    for (let i = 0; i < 2; i++) {
      const d = dist(p, b[i]);
      if (d < b[i].r * 1.05) {
        if (S.dying) { S.dying.cause = 'collide'; S.dying.sun = i; p.gone = i + 1; }
        return 'collide' + i;
      }
      if (d < b[i].strip) {
        const o = b[1 - i], ai = b[i].m / (d * d), ao = o.m / dist(p, o) ** 2;
        return (ao / ai > 0.25 ? 'shear' : 'strip') + i;
      }
    }
    const M = b[0].m + b[1].m, cx = (b[0].x * b[0].m + b[1].x * b[1].m) / M, cy = (b[0].y * b[0].m + b[1].y * b[1].m) / M;
    if (Math.hypot(p.x - cx, p.y - cy) > VOID) return 'void';
    return null;
  }

  // Advance T sim units with adaptive kick-drift-kick leapfrog. Returns a death cause or null.
  // While S.dying is set, keeps integrating (for the death animation) and never returns a cause.
  function advance(S, T) {
    const b = S.b, end = S.t + T; acc(b);
    while (S.t < end) {
      const p = b[2], md = Math.min(dist(p, b[0]), dist(p, b[1]), dist(b[0], b[1]));
      const dt = Math.min(end - S.t, Math.max(2e-5, 0.005 * Math.min(1, md ** 1.5)));
      for (const q of b) { q.vx += q.ax * dt / 2; q.vy += q.ay * dt / 2; q.x += q.vx * dt; q.y += q.vy * dt; }
      acc(b);
      for (const q of b) { q.vx += q.ax * dt / 2; q.vy += q.ay * dt / 2; }
      S.t += dt;
      if (p.gone) { const s = b[p.gone - 1]; p.x = s.x; p.y = s.y; p.vx = s.vx; p.vy = s.vy; }
      const c = checkDeath(S);
      if (c && !S.dying) return c;
    }
    return null;
  }

  // A system guaranteed to survive its first 120 sim units (deterministic re-run from a snapshot).
  function makeSystem() {
    for (let k = 0; k < 40; k++) {
      const S = rawSystem(), snap = JSON.stringify(S);
      if (!advance(S, 120)) return JSON.parse(snap);
    }
    return rawSystem();
  }

  W2S.physics = { SUN, SUNCOL, makeSystem, advance, flux, dist };
})(window.W2S = window.W2S || {});
