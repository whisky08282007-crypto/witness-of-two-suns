// main.js — the game: state, main loop, dialogs, side panel, archive, relic choice, save/restore.
// Glues W2S.physics (sky), W2S.history (people), W2S.relics (carried items) and W2S.render (pictures).
(function (W2S) {
  const { SUN, makeSystem, advance, flux, dist } = W2S.physics;
  const H = W2S.history, RL = W2S.relics, RD = W2S.render;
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
    RD.reset();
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
    show(`<div class="when">${esc(c.name)} · year ${Math.round(c.year).toLocaleString()} · ${eraOf(c.K)}</div><h2>${esc(ev.title)}</h2><div class="echo">${ev.sky ? '' : 'Echo of Earth: '}${esc(ev.echo)}</div><p>${ev.text(c)}</p>${choiceHTML(H.choicesFor(c, ev))}`);
  }
  function choose(i) {
    const ev = H.findEvent(G.view.id), r = H.choose(G.civ, ev, i, G.inf);
    if (!r) return;
    G.inf -= r.cost;
    log(`<b>${esc(r.title)}.</b> ${esc(r.text)}`, r.cost > 0 ? 'act' : r.bad ? 'bad' : '');
    G.view = { type: 'outcome' };
    show(`<h2>${esc(r.title)}</h2><div class="echo">${r.cost > 0 ? 'You intervened' : 'You watched'}</div><p class="out ${r.bad ? 'bad' : ''}">${esc(r.text)}</p><div class="choices"><button id="cont">Continue</button></div>`);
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
      const f = flux(S), r = H.tickCiv(G.civ, { flux: f, severity: H.severity(f), t: S.t }, h);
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
  $('stats').innerHTML = STATS.map(s => `<div class="stat"><span>${s[0]}</span><i><u id="b-${s[1]}" style="background:${s[2]}"></u></i><b id="v-${s[1]}"></b></div>`).join('');
  let lastLog = null, lastArch = -1;
  function render() {
    const c = G.civ, S = G.S, f = flux(S), [cl] = RD.climate(f);
    $('cname').textContent = `The ${c.name}`;
    $('cera').textContent = `${eraOf(c.K)} · civilization ${c.n}`;
    const diff = Math.round(earthYear(c.K) + 10500 - c.year);
    $('cyear').textContent = `Year ${Math.round(c.year).toLocaleString()} of their reckoning. Earth reached this point in ${fmtY(earthYear(c.K))}; they are ${Math.abs(diff) < 30 ? 'keeping pace with Earth' : `${Math.abs(diff).toLocaleString()} years ${diff > 0 ? 'ahead of' : 'behind'} Earth`}.`;
    $('relic').textContent = c.relic ? `Carrying: ${RL.get(c.relic).name.toLowerCase()}` : '';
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
    $('follow').classList.toggle('on', G.follow);
    if (c.log[0] !== lastLog) {
      lastLog = c.log[0];
      $('log').innerHTML = c.log.map(e => `<li class="${e.cls || ''}"><em>Year ${Math.round(e.y).toLocaleString()}</em>${e.text}</li>`).join('');
    }
    if (G.archive.length !== lastArch) renderArchive();
  }
  function renderArchive() {
    lastArch = G.archive.length;
    $('arch').innerHTML = G.archive.map(r => `<article class="card ${r.left ? 'left' : ''}"><div class="n">Civilization ${r.n} · ${esc(r.sys)}</div><h4>The ${esc(r.name)}</h4><p class="end">${esc(r.cause)}</p><dl><dt>Lasted</dt><dd>${r.years.toLocaleString()} years</dd><dt>Reached</dt><dd>${esc(r.era)} (Earth ≈ ${esc(r.earth)})</dd><dt>Peak</dt><dd>${fmtPop(r.peak)}</dd></dl>${r.acts.length ? `<ul>${r.acts.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '<ul><li>You only watched.</li></ul>'}</article>`).join('') || '<p class="empty">No civilization has ended yet. The first one is still alive.</p>';
  }
  function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3200); }

  /* ---------------- Controls ---------------- */
  $('pause').addEventListener('click', () => { G.paused = !G.paused; render(); });
  document.querySelectorAll('[data-sp]').forEach(b => b.addEventListener('click', () => { G.speed = +b.dataset.sp; G.paused = false; render(); }));
  $('follow').addEventListener('click', () => { G.follow = !G.follow; RD.cam.s = 0; render(); });
  const nudge = (eff, msg) => () => { if (G.inf < NUDGE || G.view) return; G.inf -= NUDGE; H.fx(G.civ, eff); G.civ.acts.push(msg); log(esc(msg) + '.', 'act'); render(); };
  $('n-k').addEventListener('click', nudge({ K: 1.5 }, 'Inspired a dreamer'));
  $('n-s').addEventListener('click', nudge({ stab: 15 }, 'Calmed an angry crowd'));
  $('n-r').addEventListener('click', nudge({ res: 12 }, 'Taught them to shelter from the sky'));
  addEventListener('keydown', e => { if (e.code === 'Space' && !G.view && e.target === document.body) { e.preventDefault(); G.paused = !G.paused; render(); } });

  /* ---------------- Save / restore ---------------- */
  const KEY = 'w2s-save';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } }
  function start(d) {
    G = d && d.G;
    if (!G) { try { G = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { G = null; } }
    if (!G || !G.S || !G.civ) newGame();
    window.__w2s = { get G() { return G; } }; // for tests and console tinkering
    const v = G.view; G.view = null;
    if (G.intro) intro();
    else if (v && v.type === 'event') { const ev = H.findEvent(v.id); ev && openEvent(ev); }
    else if (v && v.type === 'end' && G.archive[0]) showEnd();
    renderArchive(); render();
    let last = performance.now(), acc = 0;
    function frame(now) {
      const real = Math.min(0.05, (now - last) / 1000); last = now;
      tick(real); RD.draw($('cv'), G); RD.drawSky($('sky'), G);
      acc += real; if (acc > 0.15) { acc = 0; render(); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setInterval(save, 4000);
    window.claude?.hot?.snapshot(() => ({ G }));
  }
  W2S.start = start;
})(window.W2S = window.W2S || {});
