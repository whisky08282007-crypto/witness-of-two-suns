// render3d.js — the 3D view (Three.js r160, loaded as the global THREE). Procedural only: shaders, noise, sprites.
// Draws suns, the planet lit by both suns, its atmosphere, trails, danger shells, a forecast line and
// atmosphere-stripping particles. Reads game state; never changes G. Exposes W2S.render3d.
// Sim -> Three axes: x -> x, y -> -z, z -> y (the suns' orbital plane is horizontal).
(function (W2S) {
  if (!window.THREE) return;
  const T = window.THREE, P = W2S.physics;
  const PR = 0.035;            // planet display radius (exaggerated ~30x so it is visible)
  const V = (q, out = new T.Vector3()) => out.set(q.x, q.z, -q.y);
  const SUNHEX = [new T.Color(1.0, 0.84, 0.55), new T.Color(1.0, 0.45, 0.3)];

  const NOISE = `
    float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}`;
  const VERT = `
    varying vec3 vObjN; varying vec3 vN; varying vec3 vW;
    void main(){ vObjN=normal; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w; }`;

  // Planet: continents, oceans that boil off, ice caps that follow temperature, clouds that need air,
  // two-sun lighting, and city lights on the night side that grow with knowledge.
  const PLANET_FRAG = NOISE + `
    uniform vec3 uS0,uS1,uC0,uC1; uniform float uP0,uP1,uAtm,uTemp,uLights,uSeed,uTime;
    varying vec3 vObjN; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 n=normalize(vObjN), N=normalize(vN);
      float h=fbm(n*2.2+uSeed);
      float ocean=clamp(1.-(uTemp-45.)/60.,0.,1.)*smoothstep(.15,.5,uAtm);
      float sea=.5*ocean+.02;
      float land=step(sea,h);
      float hot=clamp((uTemp-25.)/40.,0.,1.);
      vec3 green=mix(vec3(.16,.33,.14),vec3(.42,.4,.22),clamp((h-sea)*4.,0.,1.));
      vec3 desert=vec3(.62,.48,.3), scorched=vec3(.35,.18,.12);
      vec3 lc=mix(green,desert,hot); lc=mix(lc,scorched,clamp((uTemp-70.)/60.,0.,1.));
      vec3 oc=mix(vec3(.02,.09,.24),vec3(.05,.2,.32),clamp((h-sea+.15)*5.,0.,1.));
      vec3 alb=mix(oc,lc,land);
      float iceLine=.92-(15.-uTemp)*.02;
      float ice=smoothstep(iceLine-.03,iceLine+.03,abs(n.y)+(fbm(n*6.+uSeed)-.5)*.25);
      alb=mix(alb,vec3(.9,.93,.97),ice);
      float cl=smoothstep(.55,.78,fbm(n*3.+vec3(uTime*.03,0.,uSeed)))*smoothstep(.1,.7,uAtm);
      vec3 L0=normalize(uS0-vW), L1=normalize(uS1-vW);
      vec3 light=uC0*uP0*max(0.,dot(N,L0))+uC1*uP1*max(0.,dot(N,L1));
      vec3 col=mix(alb,vec3(1.),cl*.85)*light;
      float day=clamp(length(light)*2.,0.,1.);
      float city=step(.66,noise(n*48.+uSeed))*land*(1.-ice)*(1.-cl*.7)*uLights*(1.-day);
      col+=vec3(1.,.68,.3)*city*.9;
      gl_FragColor=vec4(1.-exp(-col*1.3),1.);
    }`;
  // Atmosphere: rim scattering per sun, blue on the day side and orange at the terminator; thins with uAtm.
  const ATM_FRAG = `
    uniform vec3 uS0,uS1,uC0,uC1; uniform float uP0,uP1,uAtm;
    varying vec3 vObjN; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 N=normalize(vN), Vd=normalize(cameraPosition-vW);
      float rim=pow(1.-max(0.,dot(N,Vd)),2.5);
      vec3 col=vec3(0.);
      for(int i=0;i<2;i++){
        vec3 S=i==0?uS0:uS1; vec3 C=i==0?uC0:uC1; float Pw=i==0?uP0:uP1;
        float mu=dot(N,normalize(S-vW));
        vec3 tint=mix(vec3(1.,.45,.2),vec3(.35,.6,1.),smoothstep(-.1,.5,mu));
        col+=tint*C*min(Pw,3.)*smoothstep(-.35,.4,mu);
      }
      gl_FragColor=vec4(col*rim*1.6*uAtm,rim*uAtm);
    }`;
  const SUN_FRAG = NOISE + `
    uniform vec3 uC; uniform float uTime;
    varying vec3 vObjN; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 N=normalize(vN), Vd=normalize(cameraPosition-vW);
      float g=fbm(normalize(vObjN)*9.+vec3(uTime*.25));
      float limb=pow(max(dot(N,Vd),0.),.45);
      vec3 c=uC*(.75+.5*g)*(.45+.75*limb)*1.5;
      gl_FragColor=vec4(1.-exp(-c*1.6),1.);
    }`;

  // Sky seen from the ground: Rayleigh scattering (blue, 1+mu^2 phase), Mie haze around each sun, reddening by the
  // longer air path near the horizon, and a twilight fade as each sun sets. Additive, scaled by atmosphere mass.
  const SKY_FRAG = `
    uniform vec3 uL0,uL1,uC0,uC1,uUp; uniform float uP0,uP1,uAtm;
    varying vec3 vObjN; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 v=normalize(vW-cameraPosition); float h=dot(v,uUp);
      vec3 beta=vec3(.16,.38,1.);
      float path=1./(max(h,0.)+.12);
      vec3 col=vec3(0.);
      for(int i=0;i<2;i++){
        vec3 L=i==0?uL0:uL1; vec3 C=i==0?uC0:uC1; float Pw=i==0?uP0:uP1;
        float mu=dot(v,L), elev=dot(L,uUp);
        float day=smoothstep(-.18,.12,elev);
        vec3 ext=exp(-beta*path*.22*uAtm);
        vec3 ray=beta*(.75*(1.+mu*mu))*ext*(1.-ext*.4);
        float mie=pow(max(mu,0.),60.)*.6+pow(max(mu,0.),8.)*.15;
        vec3 sunset=vec3(1.,.45,.2)*smoothstep(.25,-.05,elev)*day*pow(max(mu,0.),3.)*.8;
        col+=C*min(Pw,4.)*(ray*day+mie*day*vec3(1.,.85,.7)+sunset);
      }
      col*=uAtm*(h<0.?.12:1.);
      gl_FragColor=vec4(1.-exp(-col*1.1),1.);
    }`;
  function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.15, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }

  let R, scene, camera, ready = false, sunM = [], glow = [], halo = [], shell = [], planet, atmo, marker, trailL = [], trailP = [[], [], []],
    fLine, fPts = null, sky, uniS, starsM, fT = 0, parts, pPos, pVel, pLife, pN = 400, pI = 0, lastT = -1, uniP, uniA;
  const view = { mode: 'system', yaw: 0, pitch: 0.12, theta: 0.9, phi: 1.0, zoom: 1, tgt: new T.Vector3(), dist: 6, danger: true, forecast: false };

  function init(canvas) {
    try { R = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return false; }
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    scene = new T.Scene(); scene.background = new T.Color(0x07040c);
    camera = new T.PerspectiveCamera(50, 1, 0.001, 2000);
    // stars
    const sp = new Float32Array(3000 * 3);
    for (let i = 0; i < 3000; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(600); sp.set([v.x, v.y, v.z], i * 3); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    starsM = new T.PointsMaterial({ color: 0xe8dcff, size: 1.4, sizeAttenuation: false, transparent: true });
    scene.add(new T.Points(sg, starsM));
    const sph = new T.SphereGeometry(1, 64, 32), tex = glowTex();
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(sph, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: SUN_FRAG, uniforms: { uC: { value: SUNHEX[i] }, uTime: { value: 0 } } }));
      scene.add(m); sunM.push(m);
      const g = new T.Sprite(new T.SpriteMaterial({ map: tex, color: SUNHEX[i], blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      scene.add(g); glow.push(g);
      const h = new T.Sprite(new T.SpriteMaterial({ map: tex, color: SUNHEX[i], blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .35 }));
      scene.add(h); halo.push(h);
      const s = new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.MeshBasicMaterial({ color: 0xff6a4d, transparent: true, opacity: .03, depthWrite: false, wireframe: true }));
      scene.add(s); shell.push(s);
    }
    const lightU = () => ({ uS0: { value: new T.Vector3() }, uS1: { value: new T.Vector3() }, uC0: { value: SUNHEX[0] }, uC1: { value: SUNHEX[1] }, uP0: { value: 1 }, uP1: { value: 0 }, uAtm: { value: 1 } });
    uniP = Object.assign(lightU(), { uTemp: { value: 15 }, uLights: { value: 0 }, uSeed: { value: 0 }, uTime: { value: 0 } });
    planet = new T.Mesh(sph, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: PLANET_FRAG, uniforms: uniP }));
    planet.scale.setScalar(PR); scene.add(planet);
    uniA = lightU();
    atmo = new T.Mesh(sph, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: ATM_FRAG, uniforms: uniA, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    atmo.scale.setScalar(PR * 1.12); scene.add(atmo);
    uniS = { uL0: { value: new T.Vector3() }, uL1: { value: new T.Vector3() }, uC0: { value: SUNHEX[0] }, uC1: { value: SUNHEX[1] }, uUp: { value: new T.Vector3() }, uP0: { value: 1 }, uP1: { value: 0 }, uAtm: { value: 1 } };
    sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: SKY_FRAG, uniforms: uniS, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    sky.visible = false; sky.renderOrder = -1; scene.add(sky);
    marker = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0x5fe0c8, sizeAttenuation: false, depthWrite: false, transparent: true, opacity: .8 }));
    marker.scale.setScalar(0.03); scene.add(marker);
    // trails
    const tcol = [SUNHEX[0], SUNHEX[1], new T.Color(0x5fe0c8)];
    for (let i = 0; i < 3; i++) {
      const g = new T.BufferGeometry(), n = 700;
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
      const l = new T.Line(g, new T.LineBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
      l.userData = { col: tcol[i], n }; l.frustumCulled = false; scene.add(l); trailL.push(l);
    }
    fLine = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({ color: 0x5fe0c8, dashSize: .05, gapSize: .04, transparent: true, opacity: .8 }));
    fLine.frustumCulled = false; scene.add(fLine);
    // atmosphere-stripping particles
    pPos = new Float32Array(pN * 3); pVel = new Float32Array(pN * 3); pLife = new Float32Array(pN);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pPos, 3));
    parts = new T.Points(pg, new T.PointsMaterial({ color: 0x9fd8ff, size: 2, sizeAttenuation: false, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }));
    parts.frustumCulled = false; scene.add(parts);
    bindControls(canvas);
    ready = true; return true;
  }

  function bindControls(cv) {
    let drag = null, pinch = null;
    const pts = new Map();
    cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) view.zoom = Math.min(8, Math.max(0.05, view.zoom * pinch / d));
        pinch = d; if (drag) drag.moved = 99; return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (view.mode === 'ground') { view.yaw -= dx * 0.005; view.pitch = Math.min(1.4, Math.max(-0.3, view.pitch + dy * 0.004)); return; }
      view.theta -= dx * 0.006; view.phi = Math.min(3.1, Math.max(0.05, view.phi - dy * 0.006));
    });
    const up = e => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (drag && drag.moved < 6 && W2S.render3d.onPick) { const id = pick(e.clientX, e.clientY); W2S.render3d.onPick(id); }
      drag = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = Math.min(8, Math.max(0.05, view.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  }

  // Screen-space picking: nearest body within its drawn size (min 18 px).
  let lastG = null;
  function pick(cx, cy) {
    if (!lastG) return null;
    const r = R.domElement.getBoundingClientRect(), b = lastG.S.b, ids = ['sun:0', 'sun:1', 'planet'];
    let best = null, bd = Infinity;
    b.forEach((q, i) => {
      if (i === 2 && q.gone) return;
      const s = screen(q); if (!s) return;
      const rad = Math.max(18, s.rad * (i < 2 ? 1 : 1.3)), d = Math.hypot(s.x + r.left - cx, s.y + r.top - cy);
      if (d < rad && d < bd) { bd = d; best = ids[i]; }
    });
    return best;
  }
  const tmp = new T.Vector3(), tmp2 = new T.Vector3(), site = new T.Vector3(), SITE = new T.Vector3(0.45, 0.62, 0.64).normalize(), axV = new T.Vector3(), yUp = new T.Vector3(0, 1, 0), qTilt = new T.Quaternion(), qSpin = new T.Quaternion();
  // Projected screen position (CSS px relative to the canvas) and radius of a body.
  function screen(q) {
    const w = R.domElement.clientWidth, h = R.domElement.clientHeight;
    V(q, tmp); const d = tmp.distanceTo(camera.position);
    tmp2.copy(tmp).project(camera); if (tmp2.z > 1) return null;
    const rad = ((q.r || PR) / d) / Math.tan(camera.fov * Math.PI / 360) * h / 2;
    return { x: (tmp2.x + 1) / 2 * w, y: (1 - tmp2.y) / 2 * h, rad };
  }

  function reset() { trailP = [[], [], []]; lastT = -1; fPts = null; pLife.fill(0); view.zoom = 1; }

  function draw(G, dt) {
    if (!ready) return;
    lastG = G;
    const cv = R.domElement, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * R.getPixelRatio()) || cv.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const S = G.S, b = S.b, p = b[2], time = performance.now() / 1000;
    const sp = b.map(q => V(q)), ground = view.mode === 'ground' && !p.gone;
    // suns
    for (let i = 0; i < 2; i++) {
      sunM[i].position.copy(sp[i]); sunM[i].scale.setScalar(b[i].r); sunM[i].material.uniforms.uTime.value = time;
      const lum = i ? S.LB : 1;
      glow[i].position.copy(sp[i]); glow[i].scale.setScalar(b[i].r * (ground ? 3.5 : 9) * (0.6 + 0.4 * Math.sqrt(lum) * (i ? 2 : 1)));
      halo[i].position.copy(sp[i]); halo[i].scale.setScalar(b[i].r * 30 * (i ? 0.7 : 1)); halo[i].visible = !ground;
      shell[i].position.copy(sp[i]); shell[i].scale.setScalar(b[i].strip); shell[i].visible = view.danger && view.mode !== 'surface' && !ground;
    }
    // per-sun light reaching the planet (normalised so the starting sunlight = 1)
    const d0 = P.dist(p, b[0]), d1 = P.dist(p, b[1]);
    const ec = P.eclipse(S);
    const p0 = Math.min(4, S.norm * (1 - ec.cover[0]) / (d0 * d0)), p1 = Math.min(4, S.norm * S.LB * (1 - ec.cover[1]) / (d1 * d1));
    for (const u of [uniP, uniA]) { u.uS0.value.copy(sp[0]); u.uS1.value.copy(sp[1]); u.uP0.value = p0 * 1.6; u.uP1.value = p1 * 1.6; u.uAtm.value = S.atm; }
    uniP.uTemp.value = P.tempC(S); uniP.uLights.value = Math.min(1, G.civ.K / 70); uniP.uSeed.value = (G.civ.n * 7.13) % 50; uniP.uTime.value = time;
    const alive = !p.gone;
    planet.visible = atmo.visible = alive; marker.visible = alive && view.mode !== 'surface';
    planet.position.copy(sp[2]); atmo.position.copy(sp[2]); marker.position.copy(sp[2]);
    // Spin about the tilted axis (sim axis -> Three axes). Display spin is slowed (about one day per 10 time units at 24 h) so the ground view's day and night can be watched.
    const ax = P.axis(S); axV.set(ax[0], ax[2], -ax[1]).normalize();
    qTilt.setFromUnitVectors(yUp, axV); qSpin.setFromAxisAngle(yUp, S.t * 0.6 * 24 / (S.dayH || 24));
    planet.quaternion.copy(qTilt).multiply(qSpin);
    // trails
    if (S.t < lastT) trailP = [[], [], []];
    if (S.t - lastT > 0.04) { lastT = S.t; b.forEach((q, i) => { trailP[i].push([q.x, q.y, q.z]); if (trailP[i].length > 700) trailP[i].shift(); }); }
    trailL.forEach((l, i) => {
      l.visible = !ground;
      const pts = trailP[i], n = pts.length, pos = l.geometry.attributes.position, col = l.geometry.attributes.color, c = l.userData.col;
      for (let k = 0; k < n; k++) { const f = (k + 1) / n * .7; pos.setXYZ(k, pts[k][0], pts[k][2], -pts[k][1]); col.setXYZ(k, c.r * f, c.g * f, c.b * f); }
      pos.needsUpdate = col.needsUpdate = true; l.geometry.setDrawRange(0, n); l.geometry.computeBoundingSphere();
    });
    // forecast line, refreshed every 1.5 s of real time
    fLine.visible = view.forecast && alive && !ground;
    if (view.forecast && (time - fT > 1.5 || !fPts)) {
      fT = time; const f = P.predict(S, 40, 400); fPts = f;
      fLine.geometry.setFromPoints(f.path.map(q => new T.Vector3(q[0], q[2], -q[1]))); fLine.computeLineDistances();
    }
    // stripping particles
    const loss = S.loss || 0, dom = (S.b[0].strip / d0 > S.b[1].strip / d1) ? 0 : 1;
    const spawn = alive ? Math.min(12, Math.floor(loss * 40 + (S.dying ? 8 : 0))) : 0;
    for (let k = 0; k < spawn; k++) {
      const i = pI++ % pN, dir = tmp.copy(sp[2]).sub(sp[dom]).normalize();
      pPos.set([sp[2].x, sp[2].y, sp[2].z], i * 3);
      pVel.set([dir.x * .4 + (Math.random() - .5) * .15, dir.y * .4 + (Math.random() - .5) * .15, dir.z * .4 + (Math.random() - .5) * .15], i * 3);
      pLife[i] = 1;
    }
    for (let i = 0; i < pN; i++) {
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = 1e5; continue; }
      pLife[i] -= dt * .5; for (let a = 0; a < 3; a++) pPos[i * 3 + a] += pVel[i * 3 + a] * dt;
    }
    parts.geometry.attributes.position.needsUpdate = true;
    // camera
    const M = b[0].m + b[1].m;
    sky.visible = false; starsM.opacity = 1; camera.near = 0.001;
    if (view.mode === 'ground' && alive) {
      // Stand at a fixed site on the spinning planet (the capital), look toward the brighter sun's azimuth.
      const up = site.copy(SITE).applyQuaternion(planet.quaternion).normalize();
      camera.position.copy(sp[2]).addScaledVector(up, PR * 1.004);
      camera.near = PR * 0.001; 
      const s = p0 > p1 ? sp[0] : sp[1], to = tmp.copy(s).sub(camera.position).normalize();
      const fwd = to.sub(up.clone().multiplyScalar(to.dot(up))); if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0).cross(up); fwd.normalize();
      fwd.applyAxisAngle(up, view.yaw);
      const right = tmp2.copy(fwd).cross(up).normalize(); fwd.applyAxisAngle(right, view.pitch);
      camera.up.copy(up); camera.lookAt(camera.position.clone().add(fwd));
      sky.visible = true; sky.position.copy(camera.position); sky.scale.setScalar(PR * 0.5);
      uniS.uUp.value.copy(up); uniS.uP0.value = p0 * 1.6; uniS.uP1.value = p1 * 1.6; uniS.uAtm.value = S.atm;
      uniS.uL0.value.copy(sp[0]).sub(camera.position).normalize(); uniS.uL1.value.copy(sp[1]).sub(camera.position).normalize();
      const dayLight = Math.max(p0 * Math.max(0, uniS.uL0.value.dot(up) + 0.1), p1 * Math.max(0, uniS.uL1.value.dot(up) + 0.1)) * S.atm;
      starsM.opacity = Math.max(0.05, 1 - dayLight * 3);
      atmo.visible = false;
    } else if (view.mode === 'surface' && alive) {
      const s = p0 > p1 ? sp[0] : sp[1], dir = tmp.copy(s).sub(sp[2]).normalize();
      const upv = tmp2.set(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
      camera.position.copy(sp[2]).addScaledVector(upv, PR * 1.22).addScaledVector(dir, -PR * 0.2);
      camera.up.copy(upv); camera.lookAt(s.clone().addScaledVector(upv, -0.15 * sp[2].distanceTo(s)));
    } else {
      camera.up.set(0, 1, 0);
      const goal = view.mode === 'planet' && alive ? sp[2] : view.mode === 'sun0' ? sp[0] : view.mode === 'sun1' ? sp[1] : V(P.bary(S));
      view.tgt.lerp(goal, view.tgt.distanceTo(goal) > 5 ? 1 : 0.15);
      let ext = 1.4; b.forEach((q, i) => { const e = V(q).distanceTo(V(P.bary(S))); if (e < 30) ext = Math.max(ext, e); });
      const base = view.mode === 'system' ? ext * 2.4 : view.mode === 'planet' ? 0.5 : 1.0;
      view.dist += (base * view.zoom - view.dist) * 0.06;
      camera.position.set(Math.sin(view.phi) * Math.cos(view.theta), Math.cos(view.phi), Math.sin(view.phi) * Math.sin(view.theta)).multiplyScalar(view.dist).add(view.tgt);
      camera.lookAt(view.tgt);
    }
    camera.updateProjectionMatrix();
    R.render(scene, camera);
  }

  W2S.render3d = { init, draw, reset, pick, screen, view, onPick: null, get forecast() { return fPts; } };
})(window.W2S = window.W2S || {});
