// physics.js — the three-body system: two suns and one planet under Newtonian gravity.
// Units: G = 1, gold sun mass = 1, distances in "planet orbit radii". No DOM access here.
// Exposes W2S.physics. See DESIGN.md for the contract.
(function (W2S) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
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

  const sun = (m, x, vy) => ({ m, x, y: 0, z: 0, vx: 0, vy, vz: 0 });
  // Planet on a circular orbit of radius r around (cx, 0, 0) moving with vy0, tilted by inc about the x axis.
  const planet = (cx, vy0, r, ang, vp, inc) => ({
    m: 3e-6,
    x: cx + r * Math.cos(ang), y: r * Math.sin(ang) * Math.cos(inc), z: r * Math.sin(ang) * Math.sin(inc),
    vx: -vp * Math.sin(ang), vy: vy0 + vp * Math.cos(ang) * Math.cos(inc), vz: vp * Math.cos(ang) * Math.sin(inc),
  });

  // Random system. 'S' = wide pair, planet orbits the gold sun. 'P' = close pair, planet orbits both.
  function rawSystem() {
    const fam = Math.random() < 0.7 ? 'S' : 'P', mA = 1, mB = rnd(0.35, 0.9), inc = rnd(0, 0.35);
    let b, desc;
    if (fam === 'S') {
      const a = rnd(2.9, 4.2), e = rnd(0.05, 0.45), q = binary(mA, mB, a, e);
      const r = rnd(0.85, 1.1), ang = rnd(0, 6.2832), vp = Math.sqrt(mA / r);
      b = [sun(mA, q.xA, q.vA), sun(mB, q.xB, q.vB), planet(q.xA, q.vA, r, ang, vp, inc)];
      desc = `Wide pair · the planet circles the gold sun · eccentricity ${e.toFixed(2)} · tilt ${(inc * 57.3).toFixed(0)}°`;
    } else {
      const a = rnd(0.6, 1.0), e = rnd(0, 0.4), q = binary(mA, mB, a, e), M = mA + mB;
      const r = rnd(1.8, 2.6) * a, ang = rnd(0, 6.2832), vp = Math.sqrt(M / r) * rnd(0.96, 1.03);
      b = [sun(mA, q.xA, q.vA), sun(mB, q.xB, q.vB), planet(0, 0, r, ang, vp, inc)];
      desc = `Close pair · the planet circles both suns · eccentricity ${e.toFixed(2)} · tilt ${(inc * 57.3).toFixed(0)}°`;
    }
    b[0].r = 0.1; b[1].r = 0.1 * Math.pow(mB, 0.8);
    for (const s of [b[0], b[1]]) s.strip = STRIP * s.r;
    const S = { fam, desc, b, t: 0, LB: Math.pow(mB, 3.2), norm: 1, darkT: 0, hotT: 0, dying: null, warn: [0, 0], atm: 1, loss: 0, inc, obl: rnd(0, 0.7), axPhase: rnd(0, 6.2832), dayH: Math.round(rnd(9, 40)) };
    S.norm = 1 / fluxRaw(S);
    return S;
  }

  function fluxRaw(S) {
    const [A, B, p] = S.b, e = eclipse(S);
    return (1 - e.cover[0]) / dist(p, A) ** 2 + S.LB * (1 - e.cover[1]) / dist(p, B) ** 2;
  }
  // Eclipses as seen from the planet: when the suns' discs overlap, the nearer one hides part of the farther.
  // Returns { front: index of the sun in front or -1, cover: [fraction of sun 0 hidden, fraction of sun 1 hidden], total }.
  function eclipse(S) {
    const [A, B, p] = S.b, dA = dist(p, A), dB = dist(p, B);
    const none = { front: -1, cover: [0, 0], total: false };
    if (p.gone) return none;
    const aA = Math.asin(Math.min(1, A.r / dA)), aB = Math.asin(Math.min(1, B.r / dB));
    const dot = ((A.x - p.x) * (B.x - p.x) + (A.y - p.y) * (B.y - p.y) + (A.z - p.z) * (B.z - p.z)) / (dA * dB);
    const sep = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (sep >= aA + aB) return none;
    const front = dA < dB ? 0 : 1, back = 1 - front, af = front ? aB : aA, ab = front ? aA : aB;
    // Overlap area of two discs (angular radii af, ab, separation sep), as a fraction of the back disc.
    let area;
    if (sep <= Math.abs(af - ab)) area = Math.PI * Math.min(af, ab) ** 2;
    else {
      const c1 = Math.acos(Math.max(-1, Math.min(1, (sep * sep + af * af - ab * ab) / (2 * sep * af)))), c2 = Math.acos(Math.max(-1, Math.min(1, (sep * sep + ab * ab - af * af) / (2 * sep * ab))));
      area = af * af * c1 + ab * ab * c2 - 0.5 * Math.sqrt(Math.max(0, (-sep + af + ab) * (sep + af - ab) * (sep - af + ab) * (sep + af + ab)));
    }
    const cover = [0, 0]; cover[back] = Math.min(1, area / (Math.PI * ab * ab));
    return { front, cover, total: cover[back] > 0.99 };
  }
  // Spin axis (fixed in space) and seasons. Sub-solar latitude of each sun in degrees: + = northern summer.
  function axis(S) { const o = S.obl || 0, f = S.axPhase || 0; return [Math.sin(o) * Math.cos(f), Math.sin(o) * Math.sin(f), Math.cos(o)]; }
  function subsolar(S, i) {
    const p = S.b[2], s = S.b[i], d = dist(p, s), a = axis(S);
    return Math.asin(((s.x - p.x) * a[0] + (s.y - p.y) * a[1] + (s.z - p.z) * a[2]) / d) * 57.2958;
  }
  // Sunlight on the planet relative to its starting value (1 = baseline).
  const flux = S => S.norm * fluxRaw(S);

  function acc(b) {
    for (const p of b) { p.ax = 0; p.ay = 0; p.az = 0; }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const dx = b[j].x - b[i].x, dy = b[j].y - b[i].y, dz = b[j].z - b[i].z, d2 = dx * dx + dy * dy + dz * dz + SOFT, inv = 1 / (d2 * Math.sqrt(d2));
      b[i].ax += dx * inv * b[j].m; b[i].ay += dy * inv * b[j].m; b[i].az += dz * inv * b[j].m;
      b[j].ax -= dx * inv * b[i].m; b[j].ay -= dy * inv * b[i].m; b[j].az -= dz * inv * b[i].m;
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
    }
    // Tidal shear: both suns close enough that their tides together crack the crust.
    const t0 = b[0].m / dist(p, b[0]) ** 3, t1 = b[1].m / dist(p, b[1]) ** 3;
    if (t0 > 6 && t1 > 6) return 'shear' + (t0 > t1 ? 0 : 1);
    // Atmosphere stripped below a quarter of its mass (see atmosphereTick): blame the sun doing most of the damage.
    if (S.atm < 0.25 && !S.dying) return 'strip' + (dist(p, b[0]) / b[0].strip < dist(p, b[1]) / b[1].strip ? 0 : 1);
    if (dist(p, bary(S)) > VOID) return 'void';
    return null;
  }

  const bary = S => { const [A, B] = S.b, M = A.m + B.m; return { x: (A.x * A.m + B.x * B.m) / M, y: (A.y * A.m + B.y * B.m) / M, z: (A.z * A.m + B.z * B.m) / M }; };

  // Atmosphere: hydrodynamic stripping grows as (strip radius / distance)^6 near each sun, plus thermal escape
  // when sunlight is extreme; slow volcanic outgassing refills it. Updates S.atm (1 = full) and S.loss (rate).
  function atmosphereTick(S, dt) {
    const p = S.b[2]; if (p.gone) return;
    let loss = 0;
    for (let i = 0; i < 2; i++) loss += 0.5 * (S.b[i].strip / dist(p, S.b[i])) ** 6;
    const f = flux(S); if (f > 4) loss += 0.01 * (f - 4);
    S.loss = loss;
    S.atm = Math.min(1, S.atm * Math.exp(-loss * dt) + 0.002 * dt);
  }
  // Surface temperature in °C: equilibrium temperature scaled by sunlight plus greenhouse warming from the air.
  const tempC = S => 255 * Math.pow(Math.max(flux(S), 1e-6), 0.25) + 33 * S.atm - 273;
  // Predict the future on a copy: returns sampled path and closest approach to each sun within T units.
  function predict(S, T, samples = 200) {
    const C = JSON.parse(JSON.stringify(S)); C.dying = null;
    const path = [], close = [{ d: Infinity, t: 0 }, { d: Infinity, t: 0 }];
    for (let k = 0; k < samples; k++) {
      const c = advance(C, T / samples), p = C.b[2];
      path.push([p.x, p.y, p.z]);
      for (let i = 0; i < 2; i++) { const d = dist(p, C.b[i]) / C.b[i].strip; if (d < close[i].d) close[i] = { d, t: C.t - S.t }; }
      if (c) return { path, close, end: c, at: C.t - S.t };
    }
    return { path, close, end: null };
  }

  // Advance T sim units with adaptive kick-drift-kick leapfrog. Returns a death cause or null.
  // While S.dying is set, keeps integrating (for the death animation) and never returns a cause.
  function advance(S, T) {
    const b = S.b, end = S.t + T; acc(b);
    while (S.t < end) {
      const p = b[2], md = Math.min(dist(p, b[0]), dist(p, b[1]), dist(b[0], b[1]));
      const dt = Math.min(end - S.t, Math.max(2e-5, 0.005 * Math.min(1, md ** 1.5)));
      for (const q of b) { q.vx += q.ax * dt / 2; q.vy += q.ay * dt / 2; q.vz += q.az * dt / 2; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
      acc(b);
      for (const q of b) { q.vx += q.ax * dt / 2; q.vy += q.ay * dt / 2; q.vz += q.az * dt / 2; }
      S.t += dt;
      if (p.gone) { const s = b[p.gone - 1]; p.x = s.x; p.y = s.y; p.z = s.z; p.vx = s.vx; p.vy = s.vy; p.vz = s.vz; }
      const c = checkDeath(S);
      if (c && !S.dying) return c;
    }
    return null;
  }

  // A system guaranteed to survive its first 120 sim units (deterministic re-run from a snapshot).
  function makeSystem() {
    for (let k = 0; k < 40; k++) {
      const S = rawSystem(), snap = JSON.stringify(S);
      let ok = true;
      for (let k2 = 0; k2 < 2400 && ok; k2++) { if (advance(S, 0.05)) ok = false; atmosphereTick(S, 0.05); }
      if (ok) return JSON.parse(snap);
    }
    return rawSystem();
  }

  W2S.physics = { SUN, SUNCOL, eclipse, axis, subsolar, makeSystem, advance, atmosphereTick, tempC, predict, flux, dist, bary };
})(window.W2S = window.W2S || {});
