import * as THREE from '../assets/vendor/three.module.min.js';
import { calculatePrice } from './pricing.mjs';

const { gsap, ScrollTrigger, Lenis } = window;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const L = window.I18N || {};

/* ============================================================
   1. Section themes — colours, particle shape and placement
   ============================================================ */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const DARK = '#07080d', INK = '#f1efe9', PAPER = '#f2f0e9', COAL = '#0b0c10';
const THEMES = {
  hero:     { bg: DARK,  fg: INK,  accent: '#7c5cff', accent2: '#19d3ff', on: '#ffffff', shape: 'sphere',  pos: [2.3, 0.1],  scale: 1.15, alpha: .95, rot: [0.25, 0],  glow: .55 },
  journey:  { bg: DARK,  fg: INK,  accent: '#b8ff3c', accent2: '#1be0a0', on: '#0b0c10', shape: 'stairs',  pos: [2.3, -0.2], scale: .85,  alpha: .9,  rot: [0.3, -0.5], glow: .38 },
  services: { bg: DARK,  fg: INK,  accent: '#ff7a3d', accent2: '#ff3d81', on: '#0b0c10', shape: 'lattice', pos: [2.6, 0.2],  scale: 1.25, alpha: .5,  rot: [0.45, 0.6], glow: .42 },
  work:     { bg: DARK,  fg: INK,  accent: '#2ee6ff', accent2: '#6c7bff', on: '#0b0c10', shape: 'wave',    pos: [0, -0.5],   scale: 1.5,  alpha: .45, rot: [0.9, 0],   glow: .36 },
  process:  { bg: PAPER, fg: COAL, accent: '#5b2eff', accent2: '#ff4d8d', on: '#ffffff', shape: 'torus',   pos: [2.4, 1.0],  scale: 1.1,  alpha: .6,  rot: [1.0, 0.3], glow: .3 },
  estimate: { bg: DARK,  fg: INK,  accent: '#ffd23d', accent2: '#ff8a3d', on: '#0b0c10', shape: 'helix',   pos: [3.0, 0],    scale: 1.05, alpha: .6,  rot: [0, 0],     glow: .36 },
  insights: { bg: PAPER, fg: COAL, accent: '#e0452b', accent2: '#5b2eff', on: '#ffffff', shape: 'galaxy',  pos: [2.2, 0.6],  scale: 1.3,  alpha: .5,  rot: [1.1, 0],   glow: .28 },
  contact:  { bg: DARK,  fg: INK,  accent: '#7c5cff', accent2: '#ff5fa8', on: '#ffffff', shape: 'word',    pos: [0, 0.2],    scale: 1.0,  alpha: .5,  rot: [0, 0],     glow: .5 },
};
Object.values(THEMES).forEach(t => ['bg', 'fg', 'accent', 'accent2', 'on'].forEach(k => (t[k] = hex(t[k]))));
{ // project pages carry their own accent colours
  const b = document.body.dataset;
  if (b.accent) { const a = hex(b.accent), a2 = hex(b.accent2 || b.accent), on = hex(.299 * a[0] + .587 * a[1] + .114 * a[2] > .55 ? '#0b0c10' : '#ffffff'); ['hero', 'work', 'contact'].forEach(k => Object.assign(THEMES[k], { accent: a, accent2: a2, on })); THEMES.hero.alpha = .5; }
}
const cur = { bg: [...THEMES.hero.bg], fg: [...THEMES.hero.fg], accent: [...THEMES.hero.accent], accent2: [...THEMES.hero.accent2], on: [...THEMES.hero.on], x: 2.3, y: .1, scale: 1.15, alpha: 0, rx: .25, ry: 0, glow: .55 };
let target = THEMES.hero, activeId = 'hero', themeDirty = true;
const cssVar = { bg: '--bg', fg: '--fg', accent: '--accent', accent2: '--accent2', on: '--on-accent' };
const rgb = a => `rgb(${a.map(v => Math.round(v * 255)).join(',')})`;

function stepTheme(k) {
  let moved = 0;
  for (const key in cssVar) for (let i = 0; i < 3; i++) {
    const d = target[key][i] - cur[key][i];
    if (Math.abs(d) > .0015) { cur[key][i] += d * k; moved = 1; } else cur[key][i] = target[key][i];
  }
  if (moved || themeDirty) { for (const key in cssVar) root.style.setProperty(cssVar[key], rgb(cur[key])); themeDirty = !!moved; }
}
function activate(id) {
  if (!THEMES[id] || id === activeId) return;
  activeId = id; target = THEMES[id]; themeDirty = true;
  scene3d && scene3d.setShape(target.shape);
  $$('.index a, .nav a').forEach(a => a.classList.toggle('is-on', (a.dataset.sec || a.getAttribute('href').slice(1)) === id));
}

/* ============================================================
   2. WebGL scene — living background + morphing particle body
   ============================================================ */
function makeShapes(N) {
  const R = Math.random, TAU = Math.PI * 2, S = {};
  const make = fn => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const p = fn(i); a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; } return a; };
  S.sphere = make(i => { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963, k = 1.55 * (R() < .12 ? 1.05 + R() * .5 : 1); return [Math.cos(th) * r * k, y * k, Math.sin(th) * r * k]; });
  S.stairs = make(() => { const u = R() * 15; const c = u < 1 ? 0 : u < 3 ? 1 : u < 6 ? 2 : u < 10 ? 3 : 4; const h = (c + 1) * .52, face = R(); let x = R() - .5, y = R() * h, z = R() - .5; if (face < .34) y = h; else if (face < .67) z = z < 0 ? -.5 : .5; else x = x < 0 ? -.5 : .5; return [-1.7 + c * .85 + x * .62, -1.35 + y, z * .62]; });
  S.lattice = make(() => { const g = () => (Math.floor(R() * 5) - 2) * .62, f = () => (R() * 4 - 2) * .62, ax = Math.floor(R() * 3); return ax === 0 ? [f(), g(), g()] : ax === 1 ? [g(), f(), g()] : [g(), g(), f()]; });
  S.wave = make(i => { const cols = 150, x = ((i % cols) / cols - .5) * 7, z = (Math.floor(i / cols) / (N / cols) - .5) * 3.6; return [x, Math.sin(x * 1.6) * .28 + Math.cos(z * 2.4 + x) * .22, z]; });
  S.torus = make(() => { const u = R() * TAU, v = R() * TAU, r = .5 * Math.sqrt(R() * .3 + .7); return [(1.45 + r * Math.cos(v)) * Math.cos(u), (1.45 + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]; });
  S.helix = make(i => { const t = R(), y = (t - .5) * 4.4, a = t * TAU * 2.6, m = i % 5; if (m < 2) return [Math.cos(a) * .85 + (R() - .5) * .08, y, Math.sin(a) * .85 + (R() - .5) * .08]; if (m < 4) return [Math.cos(a + Math.PI) * .85 + (R() - .5) * .08, y, Math.sin(a + Math.PI) * .85 + (R() - .5) * .08]; const tt = Math.round(t * 26) / 26, aa = tt * TAU * 2.6, s = R() * 2 - 1; return [Math.cos(aa) * .85 * s, (tt - .5) * 4.4, Math.sin(aa) * .85 * s]; });
  S.galaxy = make(() => { const r = Math.pow(R(), .6) * 2.4, arm = Math.floor(R() * 3) * (TAU / 3), a = arm + r * 1.5 + (R() - .5) * .55; return [Math.cos(a) * r, (R() - .5) * .3 * (2.6 - r) * .5, Math.sin(a) * r]; });
  S.word = S.sphere;
  return S;
}
function wordShape(N, text) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 220;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 150px Unbounded, "Arial Black", Arial, sans-serif'; x.fillText(text, 450, 118);
  const d = x.getImageData(0, 0, 900, 220).data, pts = [];
  for (let py = 0; py < 220; py += 2) for (let px = 0; px < 900; px += 2) if (d[(py * 900 + px) * 4 + 3] > 128) pts.push(px, py);
  if (pts.length < 200) return null;
  const a = new Float32Array(N * 3), n = pts.length / 2;
  for (let i = 0; i < N; i++) { const j = Math.floor(Math.random() * n) * 2; a[i * 3] = (pts[j] - 450) / 900 * 7.4 + (Math.random() - .5) * .02; a[i * 3 + 1] = -(pts[j + 1] - 110) / 900 * 7.4 + (Math.random() - .5) * .02; a[i * 3 + 2] = (Math.random() - .5) * .22; }
  return a;
}

function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 60); camera.position.z = 7;

  // --- background: soft drifting light, warped by noise ---
  const bgU = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uBg: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uGlow: { value: .5 }, uScroll: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;
      uniform float uTime,uGlow,uScroll; uniform vec2 uRes,uMouse; uniform vec3 uBg,uA,uB;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+7.;a*=.5;}return v;}
      void main(){
        vec2 uv=gl_FragCoord.xy/uRes; vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);
        float t=uTime*.06;
        vec2 w=p+.35*vec2(fbm(p*1.3+vec2(t,uScroll*1.7)),fbm(p*1.3+vec2(5.2-t,1.3+uScroll*1.7)))-.17;
        vec2 c1=vec2(.55*sin(t*1.9+uScroll*6.)+.25,.32*cos(t*1.3)+.12)+uMouse*.12;
        vec2 c2=vec2(-.6*cos(t*1.5-uScroll*5.),-.35*sin(t*1.1+1.)-.2)-uMouse*.08;
        float g1=exp(-dot(w-c1,w-c1)*2.6), g2=exp(-dot(w-c2,w-c2)*3.4);
        float rib=smoothstep(.46,.5,fbm(w*2.2+t*2.))*smoothstep(.56,.5,fbm(w*2.2+t*2.));
        vec3 col=mix(uBg,uA,g1*uGlow); col=mix(col,uB,g2*uGlow*.75); col=mix(col,uA,rib*.07*uGlow*2.);
        col*=1.-.28*dot(p,p)*step(.5,1.-uBg.r);
        col+=(h(gl_FragCoord.xy+uTime)-.5)*.018;
        gl_FragColor=vec4(col,1.);
      }` }));
  bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);

  // --- particle body ---
  const N = small ? 5200 : 12000;
  const shapes = makeShapes(N);
  const pos = new Float32Array(shapes.sphere.map(v => v * 4)), rnd = new Float32Array(N), spd = new Float32Array(N);
  for (let i = 0; i < N; i++) { rnd[i] = Math.random(); spd[i] = .025 + Math.random() * .06; }
  let goal = shapes.sphere;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const ptU = { uTime: { value: 0 }, uPx: { value: 1 }, uAlpha: { value: 0 }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3() }, uVel: { value: 0 } };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: ptU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `attribute float aRnd; uniform float uTime,uPx,uVel; varying float vR; varying float vD;
      void main(){ vR=aRnd; vec3 p=position; float t=uTime;
        p+=.05*vec3(sin(t*.7+aRnd*40.),cos(t*.6+aRnd*55.),sin(t*.5+aRnd*70.));
        p.y+=uVel*(aRnd-.5)*.9;
        vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z;
        gl_PointSize=uPx*(1.4+aRnd*2.6)*(7./-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; uniform float uAlpha; uniform vec3 uA,uB,uF; varying float vR; varying float vD;
      void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.12,d);
        vec3 c=vR>.72?uB:(vR>.3?uA:uF);
        gl_FragColor=vec4(c,a*uAlpha*(.45+.55*vR)*smoothstep(13.,5.,vD)); }` }));
  points.frustumCulled = false;
  const group = new THREE.Group(); group.add(points); scene.add(group);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  let portrait = false;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); bgU.uRes.value.set(w * pr, h * pr); ptU.uPx.value = pr * (h / 900);
    portrait = w / h < 1;
  }
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  function frame(scroll, vel) {
    const dt = Math.min(clock.getDelta(), .05), time = reduced ? 12 : clock.elapsedTime, k = reduced ? 1 : 1 - Math.pow(.001, dt * .9);
    stepTheme(reduced ? 1 : 1 - Math.pow(.001, dt * .75));
    const T = target, px = portrait ? 0 : T.pos[0] * Math.min(1, camera.aspect / 1.78), py = portrait ? T.pos[1] * .5 + (T.shape === 'word' ? 0 : .9) : T.pos[1];
    cur.x += (px - cur.x) * k; cur.y += (py - cur.y) * k;
    cur.scale += ((portrait ? T.scale * .62 : T.scale) - cur.scale) * k;
    cur.alpha += ((portrait ? T.alpha * .6 : T.alpha) - cur.alpha) * k;
    cur.rx += (T.rot[0] - cur.rx) * k; cur.glow += (T.glow - cur.glow) * k;
    const still = T.shape === 'word' || T.shape === 'wave' || T.shape === 'stairs';
    if (still) { const goalY = T.rot[1] + (reduced ? 0 : Math.sin(time * .3) * .18); cur.ry -= Math.round((cur.ry - goalY) / (Math.PI * 2)) * Math.PI * 2; cur.ry += (goalY - cur.ry) * k; }
    else if (!reduced) cur.ry += dt * .16 + vel * .0006;
    mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
    group.position.set(cur.x, cur.y, 0); group.scale.setScalar(cur.scale);
    group.rotation.set(cur.rx + mouse.sy * .18, cur.ry + mouse.sx * .28, 0);
    for (let i = 0, j = 0; i < N; i++, j += 3) { const s = reduced ? 1 : spd[i]; pos[j] += (goal[j] - pos[j]) * s; pos[j + 1] += (goal[j + 1] - pos[j + 1]) * s; pos[j + 2] += (goal[j + 2] - pos[j + 2]) * s; }
    geo.attributes.position.needsUpdate = true;
    bgU.uTime.value = ptU.uTime.value = time; bgU.uScroll.value = scroll; bgU.uGlow.value = cur.glow; bgU.uMouse.value.set(mouse.sx, -mouse.sy);
    bgU.uBg.value.fromArray(cur.bg); bgU.uA.value.fromArray(cur.accent); bgU.uB.value.fromArray(cur.accent2);
    ptU.uA.value.fromArray(cur.accent); ptU.uB.value.fromArray(cur.accent2); ptU.uF.value.fromArray(cur.fg);
    ptU.uAlpha.value = cur.alpha; ptU.uVel.value += (clamp(vel * .012, -1.2, 1.2) - ptU.uVel.value) * .1;
    renderer.render(scene, camera);
  }
  const buildWord = () => { const w = wordShape(N, 'devixa'); if (w) { shapes.word = w; if (activeId === 'contact') goal = w; } };
  (document.fonts && document.fonts.load ? document.fonts.load('800 150px Unbounded').then(buildWord, buildWord) : Promise.resolve(buildWord()));
  return { frame, setShape: s => { goal = shapes[s] || shapes.sphere; } };
}

let scene3d = null;
try { scene3d = createScene($('#scene')); } catch (e) { console.warn('WebGL unavailable — static background used.', e); $('#scene').style.display = 'none'; }

/* ============================================================
   3. Smooth scroll + main loop
   ============================================================ */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reduced && Lenis) {
  lenis = new Lenis({ lerp: .085, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToEl = (el, opts = {}) => lenis ? lenis.scrollTo(el, { duration: 1.4, ...opts }) : (typeof el === 'number' ? scrollTo({ top: el, behavior: reduced ? 'auto' : 'smooth' }) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));

const header = $('#header'), bar = $('#progressBar'), ticker = $('#ticker');
let lastY = 0;
gsap.ticker.add(() => {
  const y = scrollY, max = Math.max(1, root.scrollHeight - innerHeight), p = y / max, vel = lenis ? lenis.velocity : 0;
  bar.style.transform = `scaleX(${p})`;
  header.classList.toggle('is-scrolled', y > 40);
  if (Math.abs(y - lastY) > 6) { header.classList.toggle('is-hidden', y > lastY && y > 500 && !menuOpen); lastY = y; }
  if (ticker) ticker.style.transform = `skewX(${clamp(vel * -.25, -9, 9)}deg)`;
  if (scene3d) scene3d.frame(p, vel); else stepTheme(.08);
});

/* ============================================================
   4. Section scenes — 3D enter / leave, theme switching
   ============================================================ */
const mobile = () => innerWidth < 900;
$$('.sec').forEach((sec, i, all) => {
  const id = sec.dataset.sec, inner = $('.sec-inner', sec);
  ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: s => s.isActive && activate(id) });
  if (reduced || (id === 'work' && mobile())) return;
  if (i > 0) gsap.fromTo(inner,
    { opacity: 0, rotateX: 26, y: 160, z: -340, scale: .9, transformPerspective: 1300, transformOrigin: '50% 0%' },
    { opacity: 1, rotateX: 0, y: 0, z: 0, scale: 1, ease: 'power2.out', scrollTrigger: { trigger: sec, start: 'top 98%', end: 'top 42%', scrub: .5 } });
  if (i < all.length - 1) gsap.fromTo(inner,
    { opacity: 1, rotateX: 0, y: 0, z: 0, scale: 1 },
    { opacity: 0, rotateX: -22, y: -110, z: -380, scale: .88, transformPerspective: 1300, transformOrigin: '50% 100%', ease: 'power2.in', immediateRender: false,
      scrollTrigger: { trigger: sec, start: id === 'hero' ? 'bottom 92%' : 'bottom 62%', end: 'bottom 8%', scrub: .5 } });
});

/* --- journey: five stages driven by scroll --- */
if ($('#journeyWrap')) {
  const wrap = $('#journeyWrap'), cards = $$('#stageCards .stage'), rail = $$('#stageRail li'), no = $('#stageNo'), cap = $('#stageCap'), sbar = $('#stageBar');
  let idx = -1;
  const st = ScrollTrigger.create({ trigger: wrap, start: 'top top', end: 'bottom bottom', onUpdate: s => {
    const p = s.progress, n = clamp(Math.floor(p * 5), 0, 4);
    sbar.style.transform = `scaleX(${.2 + clamp(p * 5 - .5, 0, 4) / 4 * .8})`;
    if (n === idx) return; idx = n;
    cards.forEach((c, i) => { c.classList.toggle('is-on', i === n); c.classList.toggle('is-past', i < n); });
    rail.forEach((r, i) => r.classList.toggle('is-on', i === n));
    no.textContent = n + 1; cap.textContent = (n + 1) * 20;
  } });
  rail[0].classList.add('is-on');
  rail.forEach((r, i) => $('button', r).addEventListener('click', () => scrollToEl(st.start + (i + .5) / 5 * (st.end - st.start))));
}

/* --- work: horizontal gallery with 3D card tilt (desktop) --- */
if ($('#workWrap')) {
  const wrap = $('#workWrap'), track = $('#workTrack'), cards = $$('.proj', track), no = $('#workNo');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 621px)', () => {
    const dist = () => track.scrollWidth - track.clientWidth;
    const size = () => { wrap.style.height = innerHeight + dist() * (reduced ? 1 : .65) + 'px'; };
    size(); ScrollTrigger.addEventListener('refreshInit', size);
    const tilt = () => {
      const x = gsap.getProperty(track, 'x'), half = track.clientWidth / 2; let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const d = c.offsetLeft + c.offsetWidth / 2 + x - half, n = clamp(d / innerWidth, -1, 1);
        if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
        if (!reduced) gsap.set(c, { rotateY: n * -14, z: -Math.abs(n) * 140, transformPerspective: 1600 });
      });
      no.textContent = String(best + 1).padStart(2, '0');
    };
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none', onUpdate: tilt, scrollTrigger: { trigger: wrap, start: 'top top', end: 'bottom bottom', scrub: reduced ? true : .7, invalidateOnRefresh: true } });
    tilt();
    return () => { ScrollTrigger.removeEventListener('refreshInit', size); tw.kill(); wrap.style.height = ''; gsap.set([track, ...cards], { clearProps: 'all' }); };
  });
}

/* --- project page: screenshot tilts flat as it scrolls into view --- */
if ($('#projFigure') && !reduced) gsap.fromTo('#projFigure img', { rotateX: 24, scale: .9, transformPerspective: 1400, transformOrigin: '50% 100%' }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '#projFigure', start: 'top 100%', end: 'top 30%', scrub: .5 } });

/* --- reveal on view --- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('.rv').forEach(el => io.observe(el));

/* ============================================================
   5. Navigation, cursor, micro-interactions
   ============================================================ */
let menuOpen = false;
const burger = $('#burger'), menu = $('#menu');
function setMenu(open) {
  menuOpen = open; menu.hidden = !open; burger.setAttribute('aria-expanded', open); header.classList.remove('is-hidden');
  lenis && (open ? lenis.stop() : lenis.start()); document.body.style.overflow = open ? 'hidden' : '';
  if (open && !reduced) gsap.fromTo('#menu nav a', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .05, duration: .6, ease: 'power3.out' });
}
burger.addEventListener('click', () => setMenu(!menuOpen));
addEventListener('keydown', e => e.key === 'Escape' && menuOpen && setMenu(false));
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = document.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
  e.preventDefault(); if (menuOpen) setMenu(false);
  scrollToEl(el); history.replaceState(null, '', a.getAttribute('href'));
});

if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
  const c = $('#cursor'), qx = gsap.quickTo(c, 'x', { duration: .35, ease: 'power3' }), qy = gsap.quickTo(c, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', e => { c.classList.add('is-on'); qx(e.clientX); qy(e.clientY); c.classList.toggle('is-hover', !!e.target.closest('a, button, label, summary, [data-tilt]')); }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
  $$('[data-magnet]').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4, ease: 'power3' }); });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.45)' }));
  });
  $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; el.style.setProperty('--rx', (.5 - py) * 5 + 'deg'); el.style.setProperty('--ry', (px - .5) * 5 + 'deg'); el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%'); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/* ============================================================
   6. Price calculator (indicative ranges, € excl. VAT)
   ============================================================ */
const calc = $('#calc'), priceEl = $('#calcPrice'), meter = $('#calcMeter');
let selectedQuote = null;
const fmt = n => new Intl.NumberFormat(document.documentElement.lang).format(n);
const onRequest = { bg: 'По запитване', en: 'On request', de: 'Auf Anfrage' }[document.documentElement.lang] || 'On request';
function calcState() {
  const f = new FormData(calc), type = f.get('type'), comps = f.getAll('c'), time = f.get('time');
  const price = calculatePrice(type, comps, time);
  const label = n => $(`input[value="${n}"]`, calc).nextElementSibling.textContent;
  return { price, text: `${L.type}: ${label(type)}\n${L.comps}: ${comps.map(label).join(', ') || '—'}\n${L.time}: ${label(time)}` };
}
function calcRender() {
  const s = calcState();
  priceEl.textContent = s.price === null ? onRequest : `${fmt(s.price)} €`;
  meter.style.transform = `scaleX(${s.price === null ? .06 : clamp(s.price / 4299, .06, 1)})`;
}
if (calc) { calc.addEventListener('change', calcRender); calcRender(); }
calc && $('#calcSend').addEventListener('click', () => {
  const s = calcState(), form = $('#contactForm'), type = new FormData(calc).get('type');
  const displayPrice = s.price === null ? onRequest : `${fmt(s.price)} € ${L.vat}`;
  const config = new FormData(calc);
  const systems = { site: 'website', shop: 'webshop', system: 'business-system', integration: 'integration' };
  const features = { i18n: 'multilang', cms: 'cms', booking: 'booking', pay: 'payments', portal: 'portal', dash: 'dashboard', api: 'api', ai: 'ai', migr: 'migration' };
  const times = { flex: 'flexible', std: 'standard', prio: 'priority' };
  selectedQuote = { system: systems[type], features: config.getAll('c').map(id => features[id]), timeline: times[config.get('time')] };
  form.elements.namedItem('message').value = `${L.hello}\n\n${s.text}\n${L.range}: ${displayPrice}\n\n`;
  form.elements.namedItem('ptype').selectedIndex = { site: 1, shop: 2, system: 3, integration: 4 }[type];
  scrollToEl($('#contact')); setTimeout(() => form.elements.namedItem('name').focus({ preventScroll: true }), 1500);
});

/* Contact enquiries are saved through the existing admin lead API. */
if ($('#contactForm')) {
  const form = $('#contactForm'), status = $('#formStatus');
  const messages = {
    bg: ['Изпращане…', 'Благодарим! Запитването е изпратено.', 'Неуспешно изпращане. Моля, опитайте отново.', 'Моля, въведете поне 2 символа за име и 10 за съобщение.'],
    en: ['Sending…', 'Thank you! Your enquiry has been sent.', 'Could not send your enquiry. Please try again.', 'Please enter at least 2 characters for your name and 10 for your message.'],
    de: ['Wird gesendet…', 'Vielen Dank! Ihre Anfrage wurde gesendet.', 'Ihre Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.', 'Bitte geben Sie mindestens 2 Zeichen für den Namen und 10 für die Nachricht ein.'],
  };
  const locale = ['bg', 'en', 'de'].includes(document.documentElement.lang) ? document.documentElement.lang : 'bg';
  const msg = messages[locale];
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let bad = null;
    $$('[required]', form).forEach(el => { const ok = el.type === 'checkbox' ? el.checked : el.checkValidity() && el.value.trim() !== ''; el.classList.toggle('is-bad', !ok); if (!ok && !bad) bad = el; });
    if (bad) { status.textContent = L.required; status.classList.add('is-bad'); bad.focus(); return; }
    const d = new FormData(form);
    if (String(d.get('name')).trim().length < 2 || String(d.get('message')).trim().length < 10) { status.textContent = msg[3]; status.classList.add('is-bad'); return; }
    const payload = new FormData();
    for (const [source, target] of [['name', 'full_name'], ['email', 'email'], ['company', 'company'], ['ptype', 'project_type'], ['budget', 'estimated_budget'], ['message', 'message'], ['consent', 'consent']]) payload.set(target, d.get(source) || '');
    payload.set('locale', locale);
    if (selectedQuote) {
      payload.set('contact_email', String(d.get('email') || ''));
      payload.set('system_type', selectedQuote.system);
      payload.set('timeline', selectedQuote.timeline);
      selectedQuote.features.forEach(feature => payload.append('features[]', feature));
    }
    const button = $('button[type="submit"]', form);
    button.disabled = true; status.classList.remove('is-bad'); status.textContent = msg[0];
    try {
      const response = await fetch(selectedQuote ? '/api/estimate' : '/api/leads', { method: 'POST', body: payload, cache: 'no-store' });
      if (!response.ok) throw new Error('Submission failed');
      form.reset(); selectedQuote = null; status.textContent = window.devixaContactSuccess || msg[1];
    } catch { status.classList.add('is-bad'); status.textContent = msg[2]; }
    finally { button.disabled = false; }
  });
  form.elements.namedItem('ptype').addEventListener('change', () => { selectedQuote = null; });
  form.addEventListener('input', e => e.target.classList.remove('is-bad'));
}

/* ============================================================
   8. Preloader + hero intro
   ============================================================ */
{
  const pre = $('#preloader'), count = $('#preCount'), pbar = $('#preBar'), lines = $$('.hero__title .ln > span'), rest = $$('.hero__meta, .hero__bottom, .hero__tags, .hero__foot, [data-in], .phero__img');
  const intro = () => {
    cur.alpha = 0;
    if (reduced) return;
    gsap.fromTo(lines, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.3, stagger: .11, ease: 'power4.out', delay: .15 });
    gsap.fromTo(rest, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, stagger: .09, ease: 'power3.out', delay: .55 });
    gsap.fromTo(header, { yPercent: -100 }, { yPercent: 0, duration: 1, ease: 'power3.out', delay: .4, clearProps: 'transform' });
  };
  if (reduced) { pre.classList.add('is-done'); intro(); }
  else {
    gsap.set(lines, { yPercent: 115 }); gsap.set(rest, { opacity: 0 });
    const v = { n: 0 };
    gsap.to(v, { n: 100, duration: document.body.classList.contains('is-project') ? .7 : 1.25, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(v.n)).padStart(3, '0'); pbar.style.transform = `scaleX(${v.n / 100})`; }, onComplete: () => { pre.classList.add('is-done'); intro(); } });
  }
  addEventListener('load', () => {
    ScrollTrigger.refresh();
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el) setTimeout(() => scrollToEl(el, { immediate: true }), 60);
  });
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
}
