// main.js — the game: state, main loop, dialogs, side panel, archive, relic choice, save/restore.
// Glues W2S.physics (sky), W2S.history (people), W2S.relics (carried items) and W2S.render (pictures).
(function (W2S) {
  const { SUN, makeSystem, advance, flux, dist } = W2S.physics;
  const H = W2S.history, RL = W2S.relics, RD = W2S.render, R3 = W2S.render3d, OB = W2S.objects;
  let use3d = false, insp = null;
  const { esc, eraOf, fmtY, earthYear } = H;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const MAXINF = 12, NUDGE = 2;

  /* ---------------- Game state (plain JSON, saved whole) ---------------- */
  let G, toastT = 0;
  function newGame() {
    G = { S: makeSystem(), civ: H.makeCiv(1), archive: [], inf: 4, speed: 2, follow: false, paused: false, view: null, intro: true, carry: null };
    log(`On a world of two suns, the ${G.civ.name} begin to farm.`, '');
  }
  function newWorld() {
    G.S = makeSystem(); G.civ = H.makeCiv(G.civ.n + 1); G.inf = Math.min(MAXINF, G.inf + 2); G.view = null;
    RD.reset(); if (use3d) R3.reset(); insp = null; $('insp').hidden = true;
    log(`Ages pass. On a world of two suns, the ${G.civ.name} begin to farm.`, '');
    if (G.carry) {
      const r = RL.get(G.carry), found = RL.apply(G.civ, G.carry);
      log(`<b>A relic from another age: ${esc(r.name.toLowerCase())}.</b> ${esc(found)}`, 'act');
      G.civ.acts.push(`Carried ${r.name.toLowerCase()} from the ${G.archive[0]?.name || 'last'} civilization`);
      G.carry = null;
    }
  }
  function log(text, cls) { const c = G.civ; c.log.unshift({ y: c.year, text, cls }); if (c.log.length > 80) c.log.length = 80; }

  /* ---------------- Dialogs ---------------- */
  function show(html) { $('box').innerHTML = html; $('modal').hidden = false; const b = $('box').querySelector('button:not([disabled])'); b && b.focus(); }
  function hide() { $('modal').hidden = true; G.view = null; }
  function choiceHTML(chs) {
    return `<div class="choices">${chs.map((ch, i) => `<button data-ch="${i}" ${ch.cost > G.inf ? 'disabled' : ''}><span>${esc(ch.label)}<small>${esc(ch.note)}</small></span><span class="cost">${ch.cost ? `${ch.cost} influence` : 'free'}</span></button>`).join('')}</div>`;
  }
  function openEvent(ev) {
    const c = G.civ; G.view = { type: 'event', id: ev.id };
    const fig = ev.figure && W2S.historyEngine?.FIGURES?.[ev.figure.id];
    if (fig) { c.met = c.met || []; if (!c.met.includes(fig.id)) c.met.push(fig.id); }
    show(`<div class="when">${esc(c.name)} · year ${Math.round(c.year).toLocaleString()} · ${eraOf(c.K)}</div><h2>${esc(ev.title)}</h2>${ev.echo ? `<div class="echo">${ev.sky ? '' : 'Echo of Earth: '}${esc(ev.echo)}</div>` : ''}<p>${ev.text(c)}</p>${ev.musing ? `<p class="musing">${esc(ev.musing)}</p>` : ''}${fig ? figureHTML(fig) : ''}${choiceHTML(H.choicesFor(c, ev))}`);
  }
  // A historical figure's profile: traits decide how they react when the witness meddles.
  function figureHTML(f) {
    const tr = Object.entries(f.traits).map(([k, v]) => `<div class="tr"><span>${esc(k)}</span><i><u style="width:${Math.round(v * 100)}%"></u></i></div>`).join('');
    return `<details class="fig"><summary>${esc(f.name)}, ${esc(f.title)} <small>${esc(f.lived)}</small></summary><div class="traits">${tr}</div>${f.agenda.length ? `<p class="hint">Left alone they will: ${esc(f.agenda.join('; '))}.</p>` : ''}${f.levers.length ? `<p class="hint">What could turn them: ${esc(f.levers.join('; '))}.</p>` : ''}</details>`;
  }
  function choose(i) {
    const ev = H.findEvent(G.view.id), r = H.choose(G.civ, ev, i, G.inf);
    if (!r) return;
    G.inf -= r.cost;
    log(`<b>${esc(r.title)}.</b> ${esc(r.text)}`, r.cost > 0 ? 'act' : r.bad ? 'bad' : '');
    G.view = { type: 'outcome' };
    show(`<h2>${esc(r.title)}</h2><div class="echo">${r.resisted ? 'You tried, but they would not be moved' : r.cost > 0 ? 'You intervened' : 'You watched'}</div><p class="out ${r.bad ? 'bad' : ''}">${esc(r.text)}</p><div class="choices"><button id="cont">Continue</button></div>`);
    render();
  }
  const CAUSE = {
    collide: i => `Fell into the ${SUN[i]}.`,
    strip: i => `The ${SUN[i]} passed too close and tore the atmosphere away.`,
    shear: i => `Caught between both suns near the ${SUN[i]}. Gravity shear cracked the crust and the sky boiled off.`,
    void: () => `Flung out of the system into endless night.`,
    night: () => `Both suns grew too distant. The world froze in endless night.`,
    boiled: () => `Held too close to the suns for too long. The seas boiled away.`,
    silent: () => `Their numbers dwindled until the cities fell silent.`,
    departed: () => `Built ark ships and left the two suns behind.`,
  };
  function endCiv(kind, i) {
    const c = G.civ, left = kind === 'departed';
    const rec = { n: c.n, name: c.name, years: Math.round(c.year), era: eraOf(c.K), K: c.K, earth: fmtY(earthYear(c.K)), peak: c.peak, cause: CAUSE[kind](i), left, acts: c.acts.slice(0, 8), sys: G.S.fam === 'S' ? 'Wide pair' : 'Close pair', relic: c.relic };
    G.archive.unshift(rec);
    showEnd(); renderArchive(); save();
  }
  // End screen doubles as the relic choice: pick one thing to carry into the next world.
  function showEnd() {
    const rec = G.archive[0], left = rec.left, n = rec.acts.length;
    const rel = RL.available(rec.K);
    G.view = { type: 'end' };
    show(`<div class="when">Civilization ${rec.n} · ${esc(rec.sys)}</div><h2>${left ? `The ${esc(rec.name)} have left` : `The ${esc(rec.name)} are gone`}</h2><p class="out ${left ? '' : 'bad'}">${esc(rec.cause)}</p><p>They lasted ${rec.years.toLocaleString()} years and reached the ${rec.era.toLowerCase()}, about where Earth stood in ${rec.earth}. At their height there were ${fmtPop(rec.peak)} of them. ${n ? `You intervened ${n} time${n > 1 ? 's' : ''}.` : 'You never intervened.'}</p>
<h3 class="relh">Carry one thing into the next world</h3>
<p class="hint">${rel.length ? 'Before their world is lost, you may save one object and leave it for the next people to find.' : 'They never made anything worth carrying. The next world starts with nothing.'}</p>
<div class="choices">${rel.map(r => `<button data-relic="${r.id}"><span>${esc(r.name)}<small>${esc(r.text)}</small></span></button>`).join('')}<button id="next"><span>${rel.length ? 'Carry nothing' : 'Witness the next world'}<small>Let the next people start from scratch</small></span></button></div>`);
  }
  function intro() {
    G.view = { type: 'intro' };
    show(`<h2>You are the witness</h2><p>Below you, a planet tumbles around two suns. Their pull is real gravity, simulated body by body, and no orbit ever repeats. Sometimes the world swings safely. Sometimes a sun comes close enough to strip its sky.</p><p>A people lives there. They will walk the road Earth's history took, from the first fields to the atomic age, unless you change it. When history turns, you may only watch, or spend influence to intervene. Even the biggest events can go differently.</p><p>When the suns destroy their world, the civilization goes into the archive. You may carry one of its objects, a blade, a book, a rifle, a computer, into the next world, and a new people begins.</p><div class="choices"><button id="begin">Begin watching</button></div>`);
  }
  $('box').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ch != null) choose(+b.dataset.ch);
    else if (b.dataset.relic) { G.carry = b.dataset.relic; hide(); newWorld(); render(); }
    else if (b.id === 'cont' || b.id === 'begin') { G.intro = false; hide(); }
    else if (b.id === 'next') { G.carry = null; hide(); newWorld(); render(); }
  });

  /* ---------------- Main loop ---------------- */
  // Sky checks that belong to neither physics nor history: long darkness, long scorching, close-pass warnings.
  function skyTick(dt) {
    const S = G.S, c = G.civ, f = flux(S), s = H.severity(f);
    c.infT += dt; if (c.infT >= 15) { c.infT -= 15; G.inf = Math.min(MAXINF, G.inf + 1); }
    if (f < 0.05) S.darkT += dt; else S.darkT = 0;
    if (f > 7) S.hotT += dt; else S.hotT = 0;
    for (let i = 0; i < 2; i++) {
      const d = dist(S.b[2], S.b[i]);
      if (d < S.b[i].strip * 2.2 && S.t - S.warn[i] > 25) { S.warn[i] = S.t; toast(`The ${SUN[i]} is drawing dangerously close`); log(`The ${SUN[i]} fills the sky. Astronomers fear the worst.`, 'bad'); }
    }
    const ec = W2S.physics.eclipse(S);
    // Eclipses happen often in tight systems; only total ones are recorded, at most once per 40 time units.
    if (ec.total && !S.inEcl && S.t - (S.lastEcl ?? -99) > 40) { S.inEcl = 1; S.lastEcl = S.t; const b = 1 - ec.front;
      log(`The ${SUN[ec.front]} slides across the face of the ${SUN[b]}. ${ec.total ? 'A total eclipse: day turns to dusk.' : 'A partial eclipse darkens the sky.'}`, ''); toast(ec.total ? 'Total eclipse' : 'Eclipse'); }
    else if (!ec.total) S.inEcl = 0;
    if (S.darkT > 30) return 'night';
    if (S.hotT > 6) return 'boiled';
    if (s > 0.6) { const k = f > 1 ? 'hot' : 'cold'; if (!c.done.includes('sky_' + k)) return 'sky_' + k; }
    return null;
  }
  function tick(real) {
    if (G.paused || G.view) return;
    const S = G.S; let T = real * G.speed;
    while (T > 0) {
      const h = Math.min(T, 0.05); T -= h;
      if (S.dying) {
        advance(S, h); S.dying.left -= h;
        if (S.dying.left <= 0) { const d = S.dying; S.dying = null; endCiv(d.cause, d.sun); return; }
        continue;
      }
      const cause = advance(S, h);
      W2S.physics.atmosphereTick(S, h);
      if (cause) {
        const kind = cause.replace(/\d$/, ''), sun = +cause.slice(-1);
        if (kind === 'void') { endCiv('void'); return; }
        S.dying = { cause: kind, sun, left: 2.5 };
        toast(kind === 'collide' ? `Impact with the ${SUN[sun]}` : 'The atmosphere is being torn away');
        log(`<b>The end.</b> ${esc(CAUSE[kind](sun))}`, 'bad'); continue;
      }
      const f = flux(S), r = H.tickCiv(G.civ, { flux: f, severity: H.severity(f), t: S.t, atm: S.atm, tempC: W2S.physics.tempC(S) }, h);
      if (r === 'collapse') { log('The realm tears itself apart in civil war. Much is lost.', 'bad'); toast('Civil collapse'); }
      else if (r) { endCiv(r); return; }
      const sk = skyTick(h);
      if (sk === 'night' || sk === 'boiled') { endCiv(sk); return; }
      if (sk) { openEvent(H.skyEvent(sk.slice(4))); return; }
      const ev = H.nextEvent(G.civ); if (ev) { openEvent(ev); return; }
    }
  }

  /* ---------------- Side panel ---------------- */
  const fmtPop = m => m >= 1000 ? `${(m / 1000).toFixed(2)} billion` : m >= 1 ? `${m.toFixed(m < 10 ? 1 : 0)} million` : `${Math.round(m * 1000)} thousand`;
  const STATS = [['Population', 'pop', '#ffcf6e'], ['Knowledge', 'K', '#5fe0c8'], ['Stability', 'stab', '#c9a7ff'], ['Resilience', 'res', '#ff8f73']];
  $('stats').innerHTML = STATS.map(s => `<div class="stat" data-obj="stat:${s[1]}" role="button" tabindex="0"><span>${s[0]}</span><i><u id="b-${s[1]}" style="background:${s[2]}"></u></i><b id="v-${s[1]}"></b></div>`).join('');
  let lastLog = null, lastArch = -1;
  function render() {
    const c = G.civ, S = G.S, f = flux(S), [cl] = RD.climate(f);
    $('cname').textContent = `The ${c.name}`;
    $('cera').textContent = `${eraOf(c.K)} · civilization ${c.n}`;
    const diff = Math.round(earthYear(c.K) + 10500 - c.year);
    $('cyear').textContent = `Year ${Math.round(c.year).toLocaleString()} of their reckoning. Earth reached this point in ${fmtY(earthYear(c.K))}; they are ${Math.abs(diff) < 30 ? 'keeping pace with Earth' : `${Math.abs(diff).toLocaleString()} years ${diff > 0 ? 'ahead of' : 'behind'} Earth`}.`;
    $('relic').textContent = c.relic ? `Carrying: ${RL.get(c.relic).name.toLowerCase()}` : ''; $('relic').dataset.obj = c.relic ? 'relic:' + c.relic : '';
    $('skycap').textContent = `Sky over the ${c.name}: ${cl.toLowerCase()}, sunlight ${f.toFixed(2)}× normal`;
    $('b-pop').style.width = `${clamp(Math.log10(c.pop * 1e6) / Math.log10(8004e6) * 100, 0, 100)}%`; $('v-pop').textContent = fmtPop(c.pop);
    $('b-K').style.width = `${c.K}%`; $('v-K').textContent = c.K.toFixed(0);
    $('b-stab').style.width = `${c.stab}%`; $('v-stab').textContent = c.stab.toFixed(0);
    $('b-res').style.width = `${c.res}%`; $('v-res').textContent = c.res.toFixed(0);
    $('inf').innerHTML = Array.from({ length: MAXINF }, (_, i) => `<s class="${i < G.inf ? 'f' : ''}"></s>`).join('');
    for (const id of ['n-k', 'n-s', 'n-r']) $(id).disabled = G.inf < NUDGE || !!S.dying;
    $('sysname').textContent = `System ${c.n}`; $('sysdesc').textContent = S.desc;
    const p = S.b[2], ds = [0, 1].map(i => dist(p, S.b[i]) / S.b[i].strip), i = ds[0] < ds[1] ? 0 : 1, danger = clamp(1 / ds[i], 0, 1);
    $('near').textContent = p.gone ? 'impact' : `${SUN[i]}, ${ds[i].toFixed(1)}× the danger line`;
    $('dang').style.width = `${danger * 100}%`; $('dang').style.background = danger > .45 ? 'var(--ember)' : 'var(--sea)';
    $('pause').textContent = G.paused ? 'Resume' : 'Pause'; $('pause').classList.toggle('on', G.paused);
    document.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === G.speed));
    const cm = G.cam || 'system';
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === cm));
    renderInspector();
    if (c.log[0] !== lastLog) {
      lastLog = c.log[0];
      $('log').innerHTML = c.log.map((e, k) => `<li class="${e.cls || ''}" data-obj="entry:${k}"><em>Year ${Math.round(e.y).toLocaleString()}</em>${e.text}</li>`).join('');
    }
    if (G.archive.length !== lastArch) renderArchive();
    renderItems();
  }
  let lastItems = '';
  function renderItems() {
    const HE = W2S.historyEngine; if (!HE || !HE.ITEMS || !H.engineOf) { $('items').hidden = true; return; }
    const ei = H.engineOf(G.civ).getState().era.index, list = Object.values(HE.ITEMS).filter(i => i.era <= ei && i.era >= ei - 1);
    const key = ei + ':' + G.civ.n + ':' + (G.civ.met || []).length; if (key === lastItems) return; lastItems = key;
    const met = (G.civ.met || []).filter(id => HE.FIGURES?.[id]);
    $('figs').hidden = !met.length;
    $('figlist').innerHTML = met.map(id => `<button class="chip" data-obj="figure:${esc(id)}">${esc(HE.FIGURES[id].name)}</button>`).join('');
    $('itemlist').innerHTML = list.map(i => `<button class="chip" data-obj="item:${esc(i.id)}">${esc(i.name)}</button>`).join('');
  }
  function renderArchive() {
    lastArch = G.archive.length;
    $('arch').innerHTML = G.archive.map(r => `<article class="card ${r.left ? 'left' : ''}" data-obj="record:${r.n}" role="button" tabindex="0"><div class="n">Civilization ${r.n} · ${esc(r.sys)}</div><h4>The ${esc(r.name)}</h4><p class="end">${esc(r.cause)}</p><dl><dt>Lasted</dt><dd>${r.years.toLocaleString()} years</dd><dt>Reached</dt><dd>${esc(r.era)} (Earth ≈ ${esc(r.earth)})</dd><dt>Peak</dt><dd>${fmtPop(r.peak)}</dd></dl>${r.acts.length ? `<ul>${r.acts.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '<ul><li>You only watched.</li></ul>'}</article>`).join('') || '<p class="empty">No civilization has ended yet. The first one is still alive.</p>';
  }
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3200); }

  /* ---------------- Controls ---------------- */
  $('pause').addEventListener('click', () => { G.paused = !G.paused; render(); });
  document.querySelectorAll('[data-sp]').forEach(b => b.addEventListener('click', () => { G.speed = +b.dataset.sp; G.paused = false; render(); }));
  function setView(m) {
    G.cam = m; G.follow = m !== 'system'; RD.cam.s = 0;
    if (use3d) { R3.view.mode = (m === 'surface' || m === 'ground') && G.S.b[2].gone ? 'system' : m; R3.view.zoom = 1; R3.view.yaw = 0; R3.view.pitch = 0.12; }
    render();
  }
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  const nudge = (eff, msg) => () => { if (G.inf < NUDGE || G.view) return; G.inf -= NUDGE; H.fx(G.civ, eff); G.civ.acts.push(msg); log(esc(msg) + '.', 'act'); render(); };
  $('n-k').addEventListener('click', nudge({ K: 1.5 }, 'Inspired a dreamer'));
  $('n-s').addEventListener('click', nudge({ stab: 15 }, 'Calmed an angry crowd'));
  $('n-r').addEventListener('click', nudge({ res: 12 }, 'Taught them to shelter from the sky'));
  addEventListener('keydown', e => { if (e.code === 'Space' && !G.view && e.target === document.body) { e.preventDefault(); G.paused = !G.paused; render(); } });

  /* ---------------- Interactive objects ---------------- */
  const f2 = v => (+v).toFixed(2);
  const yrsPerUnit = () => Math.max(0.3, (earthYear(Math.min(100, G.civ.K + 1)) - earthYear(G.civ.K)) * 0.17);
  function forecastText(i) {
    const f = W2S.physics.predict(G.S, 80, 400), c = f.close[i], yrs = Math.round(c.t * yrsPerUnit());
    const end = f.end ? ` Warning: the simulation ends the world in about ${Math.round(f.at * yrsPerUnit()).toLocaleString()} years (${f.end.replace(/\d$/, '')}).` : '';
    return `Closest pass in the next ${Math.round(80 * yrsPerUnit()).toLocaleString()} years: ${f2(c.d)}× the danger line, in about ${yrs.toLocaleString()} years.${end}`;
  }
  // Season from the sub-solar latitude of whichever sun gives more light.
  function season(s) {
    const ph = W2S.physics, p = s.b[2], l0 = 1 / ph.dist(p, s.b[0]) ** 2, l1 = s.LB / ph.dist(p, s.b[1]) ** 2;
    const lat = ph.subsolar(s, l0 >= l1 ? 0 : 1);
    if (Math.abs(lat) < 8) return `equinox-like (sun over ${Math.round(lat)}°)`;
    return `${lat > 0 ? 'northern' : 'southern'} summer, ${lat > 0 ? 'southern' : 'northern'} winter (sun over ${Math.abs(Math.round(lat))}°${lat > 0 ? 'N' : 'S'})`;
  }
  function registerObjects() {
    const S = () => G.S, ph = W2S.physics;
    for (let i = 0; i < 2; i++) OB.register({
      id: 'sun:' + i, kind: 'Star', name: () => i ? 'Ember sun' : 'Gold sun',
      info: () => { const s = S().b[i], p = S().b[2], m = s.m, L = i ? S().LB : 1;
        return [['Mass', `${f2(m)} gold-sun masses`], ['Luminosity', `${f2(L)}× the gold sun`], ['Surface', `${Math.round(5800 * Math.pow(m, 0.5)).toLocaleString()} K`], ['Distance to planet', p.gone ? '–' : `${f2(ph.dist(s, p))} (${f2(ph.dist(s, p) / s.strip)}× the danger line)`], ['Relative speed', p.gone ? '–' : f2(Math.hypot(s.vx - p.vx, s.vy - p.vy, s.vz - p.vz))], ['Atmosphere loss zone', `within ${f2(s.strip)}`]]; },
      actions: () => [
        { id: 'focus', label: 'Focus camera', run: () => setView('sun' + i) },
        { id: 'shell', label: use3d && R3.view.danger ? 'Hide danger shells' : 'Show danger shells', disabled: !use3d, run: () => { R3.view.danger = !R3.view.danger; } },
        { id: 'forecast', label: 'Forecast the next close pass', run: () => { insp.note = forecastText(i); } },
      ] });
    OB.register({
      id: 'planet', kind: 'Planet', name: () => G.S.b[2].gone ? null : `${G.civ.name}'s world`,
      info: () => { const s = S(), p = s.b[2], v = Math.hypot(p.vx, p.vy, p.vz), tc = ph.tempC(s);
        const t0 = s.b[0].m / ph.dist(p, s.b[0]) ** 3, t1 = s.b[1].m / ph.dist(p, s.b[1]) ** 3;
        const bound = i => { const q = s.b[i], dv2 = (p.vx - q.vx) ** 2 + (p.vy - q.vy) ** 2 + (p.vz - q.vz) ** 2; return dv2 / 2 - q.m / ph.dist(p, q) < 0; };
        return [['Sunlight', `${f2(ph.flux(s))}× normal`], ['Surface temperature', `${Math.round(tc)} °C`], ['Atmosphere', `${Math.round(s.atm * 100)}% (${f2(s.atm)} bar)`], ['Speed', f2(v)], ['Orbit tilt', `${Math.round((s.inc || 0) * 57.3)}°`], ['Axial tilt', `${Math.round((s.obl || 0) * 57.3)}°`], ['Day length', `${s.dayH || 24} hours`], ['Season', season(s)], ['Eclipse', (() => { const e = ph.eclipse(s); return e.front < 0 ? 'none' : `${Math.round(Math.max(...e.cover) * 100)}% of the ${SUN[1 - e.front]} hidden`; })()], ['Bound to', [bound(0) ? 'gold sun' : '', bound(1) ? 'ember sun' : ''].filter(Boolean).join(' and ') || 'both suns together'], ['Tidal stress', `${f2(t0 + t1)} (crust cracks at 6 from each sun at once)`]]; },
      actions: () => [
        { id: 'follow', label: 'Follow the planet', run: () => setView('planet') },
        { id: 'surface', label: 'View from low orbit', disabled: !use3d, run: () => setView('surface') },
        { id: 'ground', label: 'Stand on the surface', disabled: !use3d, run: () => setView('ground') },
        { id: 'orbit', label: use3d && R3.view.forecast ? 'Hide predicted orbit' : 'Show predicted orbit', disabled: !use3d, run: () => { R3.view.forecast = !R3.view.forecast; } },
        { id: 'atm', label: 'Inspect the atmosphere', run: () => openInspector('atmosphere') },
        { id: 'civ', label: 'Inspect the civilization', run: () => openInspector('civ') },
      ] });
    OB.register({
      id: 'atmosphere', kind: 'Atmosphere', name: () => G.S.b[2].gone ? null : `Sky of ${G.civ.name}'s world`,
      info: () => { const s = S(); return [['Remaining', `${Math.round(s.atm * 100)}% of original mass`], ['Surface pressure', `${f2(s.atm)} bar`], ['Loss rate', `${(s.loss * 100).toFixed(2)}% per time unit`], ['Greenhouse warming', `${Math.round(33 * s.atm)} °C`], ['Lost below', '25%: the civilization cannot survive']]; },
      actions: () => [
        { id: 'why', label: 'How does a sun strip it?', run: () => { insp.note = 'Close to a sun, intense radiation and stellar wind heat the upper air until it escapes faster than volcanoes can replace it. The rate here grows with (danger radius / distance) to the sixth power, plus thermal escape when sunlight passes 4× normal.'; } },
        { id: 'view', label: 'Look up from the ground', disabled: !use3d, run: () => setView('ground') },
      ] });
    OB.register({
      id: 'civ', kind: 'Civilization', name: () => `The ${G.civ.name}`,
      info: () => { const c = G.civ; return [['Era', eraOf(c.K)], ['Year', Math.round(c.year).toLocaleString()], ['Population', fmtPop(c.pop)], ['Knowledge', c.K.toFixed(1)], ['Stability', c.stab.toFixed(0)], ['Resilience', c.res.toFixed(0)], ['Interventions', String(c.acts.length)], ['Relic', c.relic ? RL.get(c.relic).name : 'none']]; },
      actions: () => [
        { id: 'inspire', label: 'Inspire a dreamer', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-k').click() },
        { id: 'calm', label: 'Calm an angry crowd', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-s').click() },
        { id: 'shelter', label: 'Teach them to shelter', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-r').click() },
        { id: 'chron', label: 'Read the chronicle', run: () => $('log').scrollIntoView({ behavior: 'smooth', block: 'center' }) },
      ] });
    const STATX = { pop: 'Grows toward what their knowledge can feed; falls when the climate turns hostile.', K: 'Rises faster when stable and the climate is mild. Each threshold triggers a turning point from Earth history.', stab: 'Drifts back to 55. Climate stress and wars drag it down; below 8 the realm can collapse.', res: 'How well they survive a hostile sky. Grows with knowledge, shelters and astronomy.' };
    OB.register({
      id: 'stat:*', kind: 'Statistic', name: (g, k) => STATS.find(s => s[1] === k)?.[0],
      info: (g, k) => [['Now', k === 'pop' ? fmtPop(G.civ.pop) : (+G.civ[k]).toFixed(1)], ['What drives it', STATX[k]]],
      actions: (g, k) => k === 'pop' || k === 'K' ? [{ id: 'n', label: 'Inspire a dreamer', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-k').click() }] : k === 'stab' ? [{ id: 'n', label: 'Calm an angry crowd', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-s').click() }] : [{ id: 'n', label: 'Teach them to shelter', cost: NUDGE, disabled: G.inf < NUDGE, run: () => $('n-r').click() }] });
    OB.register({
      id: 'relic:*', kind: 'Relic', name: (g, id) => RL.get(id)?.name,
      info: (g, id) => { const r = RL.get(id); return [['What it is', r.text], ['Needs a civilization at', `${eraOf(r.minK).toLowerCase()} or later`], ['When found', r.found]]; },
      actions: () => [] });
    OB.register({
      id: 'record:*', kind: 'Archived civilization', name: (g, n) => { const r = G.archive.find(a => a.n === +n); return r ? `The ${r.name}` : null; },
      info: (g, n) => { const r = G.archive.find(a => a.n === +n); return [['Ended', r.cause], ['Lasted', `${r.years.toLocaleString()} years`], ['Reached', `${r.era} (Earth ≈ ${r.earth})`], ['Peak', fmtPop(r.peak)], ['System', r.sys], ['Relic they found', r.relic ? RL.get(r.relic).name : 'none'], ['Your interventions', r.acts.length ? r.acts.join('; ') : 'none']]; },
      actions: (g, n) => [{ id: 'cmp', label: 'Compare with the living civilization', run: () => { const r = G.archive.find(a => a.n === +n), c = G.civ; insp.note = `The ${c.name} are at year ${Math.round(c.year).toLocaleString()} in the ${eraOf(c.K).toLowerCase()}. The ${r.name} lasted ${r.years.toLocaleString()} years and reached the ${r.era.toLowerCase()}.`; } }] });
    // Everyday objects of each era, from the history engine's item catalog. The witness can use or show them.
    const HE = W2S.historyEngine, engOf = H.engineOf;
    if (HE && HE.ITEMS && engOf) OB.register({
      id: 'item:*', kind: 'Object', name: (g, id) => HE.ITEMS[id]?.name,
      info: (g, id) => { const it = HE.ITEMS[id], ei = engOf(G.civ).getState().era.index, how = HE.perceive(id, ei);
        const yr = it.date < 0 ? `${(-it.date).toLocaleString()} BCE` : `${it.date} CE`;
        return [['Material', it.material], ['Mass', `${it.massKg} kg`], ['Size', it.size.map(v => v + ' m').join(' × ')], ['Durability', `${Math.round(it.durability * 100)}%${it.flammable ? ', burns' : ''}`], ['First known on Earth', `${yr}, ${it.region}`], ['To the ' + G.civ.name, { familiar: 'familiar', advanced: 'advanced: they could copy it with effort', wondrous: 'wondrous: partly understood', divine: 'divine: they would worship it' }[how]], ...(it.source ? [['Source', it.source]] : [])]; },
      actions: (g, id) => HE.ITEMS[id].verbs.map(v => ({ id: v, label: `${v[0].toUpperCase()}${v.slice(1).replace('-', ' ')}`, cost: 1, disabled: G.inf < 1 || !!G.S.dying, run: () => {
        const r = engOf(G.civ).useItem(id, v); if (!r.ok) return;
        G.inf -= 1; const it = HE.ITEMS[id];
        const msg = `You ${v.replace('-', ' ')} the ${it.name.toLowerCase()} before them. They find it ${r.perceived}.${r.learned.length ? ` They learn: ${r.learned.join(', ')}.` : ''}`;
        insp.note = msg; G.civ.acts.push(`${it.name}: ${v}`); log(esc(msg), 'act');
      } })) });
    if (HE && HE.FIGURES) OB.register({
      id: 'figure:*', kind: 'Historical figure', name: (g, id) => HE.FIGURES[id] ? `${HE.FIGURES[id].name}` : null,
      info: (g, id) => { const f = HE.FIGURES[id]; return [['Title', f.title], ['Region', f.region], ['Lived (Earth)', f.lived], ...Object.entries(f.traits).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), `${Math.round(v * 100)}%`]), ['Agenda', f.agenda.join('; ') || '–'], ['Could be turned by', f.levers.join('; ') || 'nothing known']]; },
      actions: () => [] });
    OB.register({
      id: 'entry:*', kind: 'Chronicle entry', name: (g, i) => G.civ.log[+i] ? `Year ${Math.round(G.civ.log[+i].y).toLocaleString()}` : null,
      info: (g, i) => [['Recorded', G.civ.log[+i].text.replace(/<[^>]+>/g, '')]],
      actions: () => [] });
  }
  function openInspector(id) { if (!id) { insp = null; $('insp').hidden = true; return; } insp = { id, note: '' }; renderInspector(true); }
  let lastInsp = '';
  function renderInspector(force) {
    const el = $('insp');
    if (!insp) { el.hidden = true; return; }
    const o = OB.inspect(insp.id, G);
    if (!o) { insp = null; el.hidden = true; return; }
    const html = `<div class="ih"><div><small>${esc(o.kind)}</small><b>${esc(o.name)}</b></div><button id="ix" aria-label="Close">×</button></div><dl>${o.info.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${insp.note ? `<p class="inote">${esc(insp.note)}</p>` : ''}<div class="iacts">${o.actions.map(a => `<button data-act="${esc(a.id)}" ${a.disabled ? 'disabled' : ''}>${esc(a.label)}${a.cost ? ` <small>${a.cost} influence</small>` : ''}</button>`).join('')}</div>`;
    if (html !== lastInsp || force) { lastInsp = html; el.innerHTML = html; }
    el.hidden = false;
  }
  $('insp').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'ix') { insp = null; $('insp').hidden = true; return; }
    if (b.dataset.act) { insp.note = ''; OB.act(insp.id, b.dataset.act, G); renderInspector(true); render(); }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-obj]'); if (!t || t.closest('#insp')) return;
    openInspector(t.dataset.obj);
  });
  const LBL = [['sun:0', 'Gold sun'], ['sun:1', 'Ember sun'], ['planet', '']];
  $('labels').innerHTML = LBL.map(([id, n]) => `<button class="lbl" data-obj="${id}">${n}</button>`).join('');
  function placeLabels() {
    const els = $('labels').children;
    LBL.forEach(([id], i) => {
      const q = G.S.b[i], s = !(i === 2 && q.gone) && !(i === 2 && /surface|ground/.test(R3.view.mode)) ? R3.screen(q) : null, el = els[i];
      if (!s) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.transform = `translate(${Math.round(s.x + Math.max(6, s.rad) + 6)}px,${Math.round(s.y - 10)}px)`;
      if (i === 2) el.textContent = G.civ.name;
    });
  }

  /* ---------------- Save / restore ---------------- */
  const KEY = 'w2s-save';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } }
  function start(d) {
    G = d && d.G;
    if (!G) { try { G = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { G = null; } }
    if (!G || !G.S || !G.civ) newGame();
    window.__w2s = { get G() { return G; } }; // for tests and console tinkering
    use3d = !!(R3 && R3.init($('cv3')));
    $('cv').hidden = use3d; $('cv3').hidden = !use3d; $('labels').hidden = !use3d;
    if (use3d) { R3.onPick = id => openInspector(id); R3.view.mode = G.cam || 'system'; }
    else $('cv').addEventListener('click', () => openInspector('planet'));
    registerObjects();
    if (H.setModal) H.setModal('major'); // only big events and relics open a dialog; the rest go to the chronicle
    const v = G.view; G.view = null;
    if (G.intro) intro();
    else if (v && v.type === 'event') { const ev = H.findEvent(v.id); ev && openEvent(ev); }
    else if (v && v.type === 'end' && G.archive[0]) showEnd();
    renderArchive(); render();
    let last = performance.now(), acc = 0;
    function frame(now) {
      const real = Math.min(0.05, (now - last) / 1000); last = now;
      tick(real);
      if (use3d) { R3.draw(G, real); placeLabels(); } else RD.draw($('cv'), G);
      RD.drawSky($('sky'), G);
      acc += real; if (acc > 0.15) { acc = 0; render(); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setInterval(save, 4000);
    window.claude?.hot?.snapshot(() => ({ G }));
  }
  W2S.start = start;
})(window.W2S = window.W2S || {});
