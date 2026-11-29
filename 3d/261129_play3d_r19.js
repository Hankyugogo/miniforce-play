// 미니특공대 출동 r30 게임 본체(r29 + 출동 본부(로비)·자유 놀이·혼자 바로 출발·아기 동물 도감과 놀이터·무대 테마 3종·백그라운드 자동 멈춤과 멈춤 단추·졸병 잡기 2×3 배치와 타격 연출·하늘 단계 도로 감춤).
// r29 게임 본체(r28 + 3단계 졸병을 잡아라: 구멍에서 튀어나오는 졸병을 직접 눌러 잡는다. 판마다 집 찾기 → 층 찾기 → 졸병 잡기를 돌아가며 한다).
// r28(r27 + 집·층 찾기에서 화살표 하나가 한 칸이라는 것이 보이게: 누를 때마다 위 화살표가 하나씩 켜지고 바닥에 같은 화살표가 놓인다, 레벨 1은 졸병이 옮겨 가는 칸마다 먼지가 인다).
// r27(r26 안정화: 박자 시작 맞추기, 문제 대사 끊김 막기, 마법 모자를 문제 음성에 맞추기, 장면별 음성 풀기, 한 판 줄이기, 배경 정리).
// r25(r24 + 합체 박자: 로봇을 완성한 뒤 박자에 맞춰 눌러 힘을 모은다. Battle의 rhythm 상태).
// r24(r23 + 졸병 추격에 층 찾기: 10층 건물에서 리프트로 한 층씩 오르내리며 찾는다. Chase 장면의 mode).
// r23(r22 + 3단계 졸병 추격: 덧셈·뺄셈으로 졸병이 숨은 집 찾기. Chase 장면).
// r21(r20 + 손맛: 짧은 멈춤·카메라 반응·찌그러짐·연속 별 소리, 하늘색 반사·발밑 그림자, 폰 그림자 줄이기).
// r20(r19 + 같은 팀 다시 하기·퀴즈 차례·레벨 업 조건·저장 분리·하루 판 수): 장면 전체를 Three.js 한 세계로 그린다.
// HTML의 일반 스크립트가 만든 KIDS·HEROES·CONFIG·소리(SFX·Music·Voice·say·talkDone)를 그대로 쓴다.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeRanger, makeAnimal, makeKid, pose, bake, materials } from './261122_hero3d_r4.js';
import * as Wd from './261129_world3d_r8.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const k01 = t => clamp(t, 0, 1);
const ease = t => 1 - Math.pow(1 - k01(t), 3);
const easeInOut = t => { t = k01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeBack = t => { t = k01(t); const s = 2.4; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
const rand = (a, b) => a + Math.random() * (b - a);
const Q = new URLSearchParams(location.search);
const DEBUG = Q.has('debug');
const $ = id => document.getElementById(id);
// 저장(r20): ?debug 실행은 mf_test_ 키를 따로 써서 아이들의 실제 레벨·최고 기록·판 수를 건드리지 않는다
const SK = name => (DEBUG ? 'mf_test_' : 'mf_') + name;
const Store = {
  get(name, def) { try { const v = localStorage.getItem(SK(name)); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(name, v) { try { localStorage.setItem(SK(name), JSON.stringify(v)); } catch (e) {} },
};
// 하루 판 수(r20): 끝까지 한 판만 센다. 한도는 아빠 화면(기록)에서 정하고 0이면 제한이 없다
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const Day = {
  max() { const s = Store.get('set', {}); return Math.max(0, +(s && s.dayMax) || 0); },
  setMax(n) { const s = Store.get('set', {}) || {}; s.dayMax = n; Store.set('set', s); },
  st() { const s = Store.get('day', null); return s && s.d === today() ? s : { d: today(), n: 0, extra: 0 }; },
  add() { const s = this.st(); s.n++; Store.set('day', s); },
  more() { const s = this.st(); s.extra = (s.extra || 0) + 1; Store.set('day', s); },
  left() { const m = this.max(); if (!m) return Infinity; const s = this.st(); return Math.max(0, m + (s.extra || 0) - s.n); },
};

/* ==================================================================== */
/* 렌더러                                                                 */
/* ==================================================================== */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = window.TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // 폰은 부드러운 그림자 대신 한 단계 가벼운 것(r27)
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 1500);
const pmrem = new THREE.PMREMGenerator(renderer);
const ENV_ROOM = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = ENV_ROOM;
const ENVS = {};   // 하늘마다 만든 반사 지도(r21)
const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: window.TOUCH ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.35, 2.2);
renderer.info.autoReset = false;
composer.addPass(bloom);
composer.addPass(new OutputPass());
// 색감 보정: 채도·대비를 조금 올리고 화면 가장자리를 살짝 어둡게(만화 영화 느낌)
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.14 }, con: { value: 1.06 }, vig: { value: 0.32 }, warm: { value: 0.02 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vig, warm; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5; c += vec3(warm, warm * 0.4, -warm);
      vec2 d = vUv - 0.5; c *= 1.0 - vig * dot(d, d) * 1.8; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
});
composer.addPass(grade);

const BUFW = [2560, 1920, 1600, 1280];
const QFIX = Q.get('q');
const TOUCH = !!window.TOUCH;   // 폰·태블릿: 화질을 한 단계 낮춰 시작한다
let quality = QFIX !== null ? clamp(+QFIX | 0, 0, 3) : TOUCH ? 2 : 1;
let BASE_FOV = 40;
function resize() {
  const w = innerWidth, h = innerHeight;
  const pr = Math.min(devicePixelRatio || 1, BUFW[quality] / w);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  // 폰(r27): 빛 번짐을 절반 해상도로 계산하고, 화질을 가장 낮춘 단계에서는 끈다(발열과 프레임 저하를 줄인다)
  if (TOUCH) { bloom.setSize(Math.round(w * pr / 2), Math.round(h * pr / 2)); bloom.enabled = quality < 3; }
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  camera.aspect = w / h;
  // 좁은 화면에서도 캐릭터가 잘리지 않게 세로 시야를 넓힌다
  // 가로 시야를 16:9 기준(세로 40도)보다 좁히지 않는다. 세로로 긴 창에서도 무대가 다 보인다
  const hx = Math.tan(20 * PI / 180) * 16 / 9;
  BASE_FOV = Math.min(100, Math.max(40, 2 * Math.atan(hx / (w / h)) * 180 / PI));
  camera.fov = BASE_FOV;
  camera.updateProjectionMatrix();
  for (const P of [FX, FXN]) P.mat.uniforms.scale.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(camera.fov * PI / 360));
}

/* ---------- 빛과 하늘 ---------- */
const hemi = new THREE.HemisphereLight('#ffffff', '#887766', 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -6, near: 1, far: 70 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#bfe1ff', 1.2); scene.add(rim, rim.target);
const KEY_DIR = V(0.35, 0.85, 0.55).normalize();
const sky = Wd.makeSky(); scene.add(sky);
let SKY = null;
function setSky(name) {
  const p = Wd.SKIES[name]; SKY = name;
  sky.userData.set(p);
  scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
  hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
  sun.color.set(p.key[0]); sun.intensity = p.key[1];
  rim.color.set(p.rim[0]); rim.intensity = p.rim[1];
  Wd.cityMat.emissiveIntensity = p.winEm;
  Wd.lampMat.emissiveIntensity = p.winEm > 0 ? 4 : 1.6;
  Wd.cloudMat.color.set(name === 'sunset' ? '#ffd1dc' : name === 'alert' ? '#ffb0a0' : '#ffffff');
  Wd.cloudMat.emissive.set(name === 'sunset' ? '#ff9ab8' : name === 'alert' ? '#ff6050' : '#ffffff');
  Wd.cloudMat.emissiveIntensity = name === 'sunset' || name === 'alert' ? 0.35 : 0.25;
  if (!ENVS[name]) { const es = Wd.makeEnvScene(p); ENVS[name] = pmrem.fromScene(es, 0.03, 1, 1200).texture; es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
  scene.environment = ENVS[name];
  scene.environmentIntensity = p.envSky ?? p.env;
  renderer.toneMappingExposure = p.exposure;
  rim.userData.dir = V(-p.sunDir[0], Math.max(0.3, p.sunDir[1]), p.sunDir[2]).normalize();
}
function aimLights(focus) {
  sun.position.copy(focus).addScaledVector(KEY_DIR, 30); sun.target.position.copy(focus);
  rim.position.copy(focus).addScaledVector(rim.userData.dir || V(0, 1, -1), -20); rim.target.position.copy(focus);
  sky.position.copy(camera.position);
}

/* ---------- 도시 ---------- */
const city = new THREE.Group(); scene.add(city);
const ground = Wd.makeGround(); scene.add(ground);
const far = Wd.makeFar(); scene.add(far);
const clouds = new THREE.Group(); scene.add(clouds);
const FERRIS = Wd.makeFerris(); FERRIS.position.set(34, 0, -78); far.add(FERRIS);
const BALLOONS = [['#ff5b7f', '#ffd23b'], ['#4fa3ff', '#ffffff'], ['#58c472', '#ffd23b'], ['#b07cff', '#ff9ec8']].map(([a, b], i) => {
  const m = Wd.makeHotAirBalloon(a, b); m.position.set(-60 + i * 55, 30 + (i % 2) * 9, -70 - (i % 3) * 15); m.scale.setScalar(1.5); clouds.add(m); return m;
});
// 하늘 단계의 구름 바다(r27). 도시 대신 이 위를 난다
const CLOUDSEA = Wd.makeCloudSea({ z0: -70, z1: 5, n: 46, seed: 31 }); CLOUDSEA.position.y = 3.2; CLOUDSEA.visible = false; scene.add(CLOUDSEA);
const FLOCKS = [0, 1].map(i => { const f = Wd.makeBirdFlock(5 + i); f.scale.setScalar(0.8); scene.add(f); f.userData.off = i * 60; return f; });
for (let i = 0; i < 16; i++) {
  const c = Wd.makeCloud(i, 3 + Math.random() * 3);
  c.position.set(-200 + i * 28 + rand(0, 10), 22 + rand(0, 26), -70 - rand(0, 70));
  clouds.add(c);
}
// 찻길을 달리는 장난감 자동차
const TRAFFIC = [];
['#ff5b5b', '#4fa3ff', '#ffd23b', '#58c472', '#ff8ac8', '#ffffff', '#b07cff', '#ff9e3b'].forEach((c, i) => {
  const hsl = {}, cc = new THREE.Color(c); cc.getHSL(hsl); cc.setHSL(hsl.h, hsl.s * 0.6, Math.min(0.85, hsl.l * 0.95));   // r27: 배경 자동차는 차분하게
  const car = Wd.makeToyCar('#' + cc.getHexString()); slimShadows({ root: car }); const dir = i % 2 ? -1 : 1;
  car.position.set(-80 + i * 21, 0, dir > 0 ? -7.3 : -10.9); car.rotation.y = dir > 0 ? 0 : PI;
  car.userData.v = dir * (6 + (i % 3) * 1.5); scene.add(car); TRAFFIC.push(car);
});
function updTraffic(dt, cx) {
  for (const c of TRAFFIC) {
    c.position.x += c.userData.v * dt;
    if (c.position.x > cx + 90) c.position.x -= 180; else if (c.position.x < cx - 90) c.position.x += 180;
    for (const w of c.userData.wheels) w.rotation.z -= Math.abs(c.userData.v) * dt / 0.3;
  }
}
const CHUNKS = new Map();
function chunk(i) {
  let g = CHUNKS.get(i);
  if (!g) { g = Wd.makeChunk(i); CHUNKS.set(i, g); city.add(g); }
  return g;
}
function streamCity(cx) {
  const i0 = Math.floor((cx - 70) / Wd.CHUNK), i1 = Math.floor((cx + 170) / Wd.CHUNK);
  for (let i = i0; i <= i1; i++) chunk(i).visible = true;
  for (const [i, g] of CHUNKS) g.visible = i >= i0 && i <= i1;
}
function prewarm(x0, x1) { for (let i = Math.floor((x0 - 70) / Wd.CHUNK); i <= Math.floor((x1 + 170) / Wd.CHUNK); i++) chunk(i); }

/* ---------- 효과 ---------- */
const FX = new Wd.Particles(1500, true); scene.add(FX.points);
const FXN = new Wd.Particles(900, false); scene.add(FXN.points);
const T = Wd.TILE;
function sparkle(pos, col = '#fff6c0', n = 14, o = {}) { FX.burst(pos, n, { tile: T.spark, color: col, size: 0.35, speed: 3, life: 0.7, grav: 0, k: 2.5, ...o }); }
function starBurst(pos, n = 12, o = {}) { FX.burst(pos, n, { tile: T.star, color: ['#ffe14d', '#fff6b0', '#ffb300'], size: 0.32, speed: 4.5, life: 0.8, k: 2, ...o }); }
function confetti(pos, n = 40) {
  FXN.burst(pos, n, { tile: T.dot, color: ['#ff5b7f', '#ffd23b', '#4fa3ff', '#58c472', '#b07cff', '#ffffff'], size: 0.16, speed: 6, life: 2.4, grav: -3, drag: 1.2, up: 1.4 });
}
function dust(pos, n = 8) { FXN.burst(pos, n, { tile: T.dot, color: '#efe6d8', size: 0.45, speed: 1.4, life: 0.6, grav: 0.5, drag: 3, up: 0.3, grow: 0.8 }); }

/* ---------- 별(인스턴스로 한 번에 그린다) ---------- */
const STARS = {
  list: [],
  mesh: new THREE.InstancedMesh(Wd.STAR_GEO, Wd.STAR_MAT, 600),
  add(x, y, z, o = {}) { const s = { x, y, z, alive: true, spin: rand(0, 6), ...o }; this.list.push(s); return s; },
  clear() { this.list.length = 0; },
  update(dt, t, cx) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(1, 1, 1);
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i];
      if (!s.alive) { this.list.splice(i, 1); continue; }
      if (s.loose) {
        s.age += dt;
        if (s.vy != null) { s.vy -= 14 * dt; s.y += s.vy * dt; s.x += (s.vx || 0) * dt; if (s.y < s.floor) { s.y = s.floor; s.vy = Math.abs(s.vy) * 0.45; s.vx = (s.vx || 0) * 0.45; if (s.vy < 1) { s.vy = 0; s.vx = 0; } } }
        if (s.age > s.ttl) { s.alive = false; continue; }
      }
      if (s.x < cx - 15 || s.x > cx + 90 || n >= 600) continue;
      const blink = s.loose && s.age > s.ttl - 1.2 && Math.sin(s.age * 30) > 0;
      if (blink) continue;
      e.set(0, t * 3 + s.spin, 0); q.setFromEuler(e);
      const bob = s.loose ? 0 : Math.sin(t * 3 + s.spin) * 0.06;
      sc.setScalar((s.scale || 1) * 0.8);
      m.compose(V(s.x, s.y + bob, s.z), q, sc);
      this.mesh.setMatrixAt(n++, m);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  },
};
STARS.mesh.castShadow = false; STARS.mesh.frustumCulled = false;
scene.add(STARS.mesh);

/* ==================================================================== */
/* 화면 글자·점수판(HTML)                                                   */
/* ==================================================================== */
const SVG = {
  star: '<svg viewBox="0 0 100 100"><path d="M50 4l13 30 33 3-25 22 8 32-29-17-29 17 8-32L4 37l33-3z" fill="#ffd23b" stroke="#b86e00" stroke-width="6" stroke-linejoin="round"/></svg>',
  heart: '<svg viewBox="0 0 100 100"><path d="M50 90C20 68 6 52 6 33 6 18 18 8 31 8c9 0 15 5 19 12 4-7 10-12 19-12 13 0 25 10 25 25 0 19-14 35-44 57z" fill="#ff5fa8" stroke="#a3195b" stroke-width="6"/></svg>',
  chick: '<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="38" fill="#ffd84a" stroke="#b88a00" stroke-width="6"/><circle cx="38" cy="48" r="6" fill="#2a1a10"/><circle cx="62" cy="48" r="6" fill="#2a1a10"/><path d="M42 60l8 9 8-9z" fill="#ff8a2a"/><circle cx="28" cy="62" r="6" fill="#ff9ab8"/><circle cx="72" cy="62" r="6" fill="#ff9ab8"/></svg>',
  jump: '<svg viewBox="0 0 100 100"><path d="M50 8L84 48H63v40H37V48H16z" fill="#fff" stroke="#1b3f8a" stroke-width="7" stroke-linejoin="round"/></svg>',
  tap: '<svg viewBox="0 0 100 100"><rect x="10" y="30" width="80" height="54" rx="12" fill="#fff" stroke="#1b3f8a" stroke-width="7"/><rect x="22" y="42" width="56" height="22" rx="6" fill="#ffd23b"/><path d="M38 6l12 14 12-14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>',
  hold: '<svg viewBox="0 0 100 100"><rect x="10" y="40" width="80" height="50" rx="12" fill="#fff" stroke="#1b3f8a" stroke-width="7"/><path d="M50 6v26M36 20l14-14 14 14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>',
  medal: '<svg viewBox="0 0 100 100"><path d="M30 4h14l8 30H38zM70 4H56l-8 30h14z" fill="#e8424f"/><circle cx="50" cy="62" r="32" fill="#ffcf3a" stroke="#b86e00" stroke-width="6"/><path d="M50 40l7 14 15 2-11 10 3 15-14-8-14 8 3-15-11-10 15-2z" fill="#fff6c0"/></svg>',
  xenos: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="40" ry="36" fill="#58b947" stroke="#2b5a20" stroke-width="6"/><circle cx="36" cy="46" r="11" fill="#fff"/><circle cx="64" cy="46" r="11" fill="#fff"/><circle cx="38" cy="48" r="5" fill="#20122e"/><circle cx="62" cy="48" r="5" fill="#20122e"/><path d="M28 34l16 6M72 34l-16 6" stroke="#2b1840" stroke-width="6" stroke-linecap="round"/><path d="M50 6l8 16H42z" fill="#8a4bd8"/></svg>',
};
const BABY_SVG = {
  chick: '<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="36" fill="#ffd84a" stroke="#b88a00" stroke-width="5"/><circle cx="38" cy="50" r="5" fill="#2a1a10"/><circle cx="62" cy="50" r="5" fill="#2a1a10"/><path d="M42 61l8 8 8-8z" fill="#ff8a2a"/><path d="M50 20q4-10 10-6" stroke="#b88a00" stroke-width="5" fill="none"/></svg>',
  puppy: '<svg viewBox="0 0 100 100"><ellipse cx="22" cy="48" rx="11" ry="22" fill="#b8864f"/><ellipse cx="78" cy="48" rx="11" ry="22" fill="#b8864f"/><circle cx="50" cy="56" r="33" fill="#e8c08a" stroke="#9a6a3a" stroke-width="5"/><ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff3e0"/><circle cx="50" cy="62" r="5" fill="#2a1a14"/><circle cx="38" cy="50" r="5" fill="#2a1a10"/><circle cx="62" cy="50" r="5" fill="#2a1a10"/></svg>',
  kitten: '<svg viewBox="0 0 100 100"><path d="M22 40L28 12 46 30zM78 40L72 12 54 30z" fill="#b9bccb" stroke="#7d8196" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="56" r="33" fill="#b9bccb" stroke="#7d8196" stroke-width="5"/><circle cx="38" cy="52" r="5" fill="#2a1a10"/><circle cx="62" cy="52" r="5" fill="#2a1a10"/><circle cx="50" cy="63" r="4" fill="#ff8fb0"/></svg>',
  bunny: '<svg viewBox="0 0 100 100"><ellipse cx="38" cy="22" rx="8" ry="20" fill="#fff4f6" stroke="#d9a0b4" stroke-width="4"/><ellipse cx="62" cy="22" rx="8" ry="20" fill="#fff4f6" stroke="#d9a0b4" stroke-width="4"/><circle cx="50" cy="60" r="31" fill="#fff4f6" stroke="#d9a0b4" stroke-width="5"/><circle cx="39" cy="56" r="5" fill="#2a1a10"/><circle cx="61" cy="56" r="5" fill="#2a1a10"/><circle cx="50" cy="66" r="4" fill="#ff8fb0"/></svg>',
  panda: '<svg viewBox="0 0 100 100"><circle cx="24" cy="30" r="12" fill="#2a2630"/><circle cx="76" cy="30" r="12" fill="#2a2630"/><circle cx="50" cy="56" r="34" fill="#f7f7f4" stroke="#2a2630" stroke-width="5"/><ellipse cx="37" cy="52" rx="9" ry="11" fill="#2a2630"/><ellipse cx="63" cy="52" rx="9" ry="11" fill="#2a2630"/><circle cx="38" cy="51" r="3" fill="#fff"/><circle cx="62" cy="51" r="3" fill="#fff"/><circle cx="50" cy="66" r="4" fill="#2a2630"/></svg>',
  dino: '<svg viewBox="0 0 100 100"><path d="M40 22l6-12 6 12zM54 20l6-11 6 12z" fill="#ffb347"/><circle cx="50" cy="56" r="34" fill="#7fd36a" stroke="#3f8f33" stroke-width="5"/><ellipse cx="50" cy="68" rx="16" ry="10" fill="#d9f6b8"/><circle cx="38" cy="50" r="5" fill="#2a1a10"/><circle cx="62" cy="50" r="5" fill="#2a1a10"/></svg>',
};
const ICON = {
  go: '<svg viewBox="0 0 100 100"><path d="M50 6c18 12 24 34 18 58H32C26 40 32 18 50 6z" fill="#fff" stroke="#c9780a" stroke-width="5"/><circle cx="50" cy="36" r="9" fill="#4fa3ff" stroke="#c9780a" stroke-width="4"/><path d="M32 52L18 70l16-2zM68 52l14 18-16-2z" fill="#ff5b7f"/><path d="M40 66q10 26 20 0" fill="#ff9f1c"/></svg>',
  free: '<svg viewBox="0 0 100 100"><rect x="8" y="8" width="38" height="38" rx="9" fill="#ff7aa8"/><rect x="54" y="8" width="38" height="38" rx="9" fill="#ffd23b"/><rect x="8" y="54" width="38" height="38" rx="9" fill="#4fa3ff"/><rect x="54" y="54" width="38" height="38" rx="9" fill="#58c472"/></svg>',
  run: '<svg viewBox="0 0 100 100"><path d="M14 70h52l14-18-10-6-14 12H40l-6-20-16 6z" fill="#ff7aa8" stroke="#1b3f8a" stroke-width="5" stroke-linejoin="round"/><path d="M8 80h84" stroke="#1b3f8a" stroke-width="6" stroke-linecap="round"/></svg>',
  fly: '<svg viewBox="0 0 100 100"><path d="M22 70a16 16 0 0 1 4-31 22 22 0 0 1 42-4 16 16 0 0 1 10 35z" fill="#fff" stroke="#4fa3ff" stroke-width="6"/><path d="M50 30v-18M42 20l8-8 8 8" stroke="#ff9f1c" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
  house: '<svg viewBox="0 0 100 100"><path d="M12 48L50 14l38 34v40H12z" fill="#ffbe7a" stroke="#1b3f8a" stroke-width="5" stroke-linejoin="round"/><rect x="40" y="58" width="20" height="30" fill="#1b3f8a"/><text x="50" y="48" font-size="22" text-anchor="middle" fill="#1b3f8a" font-weight="900">3</text></svg>',
  floor: '<svg viewBox="0 0 100 100"><rect x="26" y="8" width="48" height="84" rx="4" fill="#8fc4ff" stroke="#1b3f8a" stroke-width="5"/><path d="M36 26h28M36 44h28M36 62h28" stroke="#1b3f8a" stroke-width="4"/><path d="M84 70V30M76 38l8-8 8 8" stroke="#ff9f1c" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
  whack: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="80" rx="40" ry="12" fill="#1a1030"/><circle cx="50" cy="52" r="24" fill="#6cc957" stroke="#2b5a20" stroke-width="5"/><circle cx="42" cy="48" r="5" fill="#fff"/><circle cx="58" cy="48" r="5" fill="#fff"/><path d="M76 20l10-10M80 30l14-4" stroke="#ffd23b" stroke-width="6" stroke-linecap="round"/></svg>',
  city: '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#86c4ff"/><rect x="10" y="40" width="24" height="60" fill="#ff9eb5"/><rect x="38" y="24" width="26" height="76" fill="#ffd166"/><rect x="68" y="48" width="24" height="52" fill="#a8e6a1"/></svg>',
  beach: '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#9fe3f0"/><circle cx="74" cy="28" r="14" fill="#ffd23b"/><rect y="56" width="100" height="22" fill="#3fb1d8"/><rect y="74" width="100" height="26" fill="#f4deb0"/></svg>',
  winter: '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#cfe3f7"/><path d="M50 14v72M19 32l62 36M19 68l62-36" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#fff"/></svg>',
};
function faceStyle(kid) {
  const h = Math.min(0.48, kid.fr * 1.15), px = ((kid.fx - h) / (1 - 2 * h)) * 100, py = ((kid.fy - h) / (1 - 2 * h)) * 100;
  return `background-image:url(${kid.face});background-size:${100 / (2 * h)}%;background-position:${px}% ${py}%`;
}
const UI = {
  show(id, on = true) { $(id).classList.toggle('on', on); },
  hideAll() { for (const id of ['hudTop', 'prog', 'boss', 'meters', 'card', 'prompt', 'logo', 'press', 'header', 'labels', 'count', 'photo', 'alarm', 'quiz', 'numSeq', 'chase', 'rhythm']) UI.show(id, false); $('labels').innerHTML = ''; },
  stars: 0, babies: 0,
  setCounts() {
    const s = $('nStars'), b = $('nBabies');
    if (+s.textContent !== G.stars) { s.textContent = G.stars; s.parentElement.classList.remove('pop'); void s.offsetWidth; s.parentElement.classList.add('pop'); }
    if (+b.textContent !== G.saved) { b.textContent = G.saved; b.parentElement.classList.remove('pop'); void b.offsetWidth; b.parentElement.classList.add('pop'); }
  },
  card(num, title, icon) {
    const c = $('card');
    c.innerHTML = `<div class="num">${num}</div><div class="ttl">${title}</div><div class="ico">${SVG[icon] || ''}</div>`;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    clearTimeout(this._card); this._card = setTimeout(() => c.classList.remove('on'), 1600);
    SFX.stage();
  },
  prompt(icon, text, cls = '') {
    const p = $('prompt');
    if (!text) { p.classList.remove('on'); this._prompt = null; return; }
    const key = icon + text + cls;
    if (this._prompt === key) return;
    this._prompt = key;
    p.className = 'on ' + cls;
    p.innerHTML = `<i>${SVG[icon] || ''}</i><span>${text}</span>`;
  },
  header(html) { const h = $('header'); h.innerHTML = html; UI.show('header', !!html); },
  flash(k = 1, col = '#fff') { const f = $('flash'); f.style.background = col; f.style.transition = 'none'; f.style.opacity = k; void f.offsetWidth; f.style.transition = 'opacity .6s'; f.style.opacity = 0; },
};
function toScreen(v) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, front: p.z < 1 };
}
// 줍은 별이 점수판으로 날아가는 그림
function flyToHud(world, kind = 'star', n = 1) {
  const s = toScreen(world), dst = $(kind === 'star' ? 'pStars' : 'pBabies').getBoundingClientRect();
  for (let i = 0; i < Math.min(n, 6); i++) {
    const el = document.createElement('div');
    el.className = 'flyer'; el.innerHTML = SVG[kind === 'star' ? 'star' : 'chick'];
    el.style.left = s.x + rand(-20, 20) + 'px'; el.style.top = s.y + rand(-20, 20) + 'px';
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transitionDelay = i * 0.05 + 's';
      el.style.left = dst.left + 22 + 'px'; el.style.top = dst.top + 10 + 'px'; el.style.transform = 'scale(.6)';
    }));
    setTimeout(() => el.remove(), 900 + i * 50);
  }
}

/* ==================================================================== */
/* 캐릭터                                                                 */
/* ==================================================================== */
const FACE = {};
function loadFaces() {
  return Promise.all(KIDS.map(k => new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.colorSpace = THREE.SRGBColorSpace;
      const cv = Wd.faceCanvas(img, k);
      const ftex = new THREE.CanvasTexture(cv); ftex.colorSpace = THREE.SRGBColorSpace;
      FACE[k.id] = { img, tex: ftex, cv }; res();
    };
    img.onerror = () => { FACE[k.id] = { img: null, tex: null, cv: null }; res(); };
    img.src = k.face;
  })));
}
// 그림자 그리기 줄이기(r21): 관절마다 가장 큰 덩어리만 그림자를 드리운다.
// 작은 조각(빛나는 띠·눈·무늬)은 큰 덩어리의 윤곽 안에 있어 그림자 모양이 거의 같고, 그림자 그리기 횟수가 절반 아래로 준다
function slimShadows(rig) {
  const by = new Map();
  rig.root.traverse(o => { if (o.isMesh && o.castShadow) { o.geometry.computeBoundingSphere(); const l = by.get(o.parent) || []; l.push(o); by.set(o.parent, l); } });
  for (const l of by.values()) { const mx = Math.max(...l.map(o => o.geometry.boundingSphere.radius)); for (const o of l) if (o.geometry.boundingSphere.radius < mx * 0.6) o.castShadow = false; }
}
const RIGS = {};
function rigOf(kind, a, b) {
  const key = kind + ':' + a.id + ':' + (b ? b.id : '');
  if (RIGS[key]) return RIGS[key];
  let r;
  if (kind === 'casual') r = Wd.makeCasualKid(a, FACE[a.id].cv);
  else if (kind === 'suit') r = makeKid(a, b, FACE[a.id].tex);
  else if (kind === 'animal') r = makeAnimal(a);
  else r = makeRanger(a);
  bake(r); slimShadows(r);
  // r27: 헬멧 유리 반사를 줄이고 얼굴 사진이 하얗게 뜨지 않게 반사·밝기를 낮춘다(기념사진에서 얼굴이 잘 보이게)
  if (kind === 'suit') r.root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.map && m.map === FACE[a.id].tex) { m.envMapIntensity = 0.25; m.color.set('#e6e2de'); m.roughness = 0.9; }
    else if (m.transparent && m.opacity < 0.2 && m.clearcoat) { m.opacity = 0.05; m.envMapIntensity = 0.35; }
  });
  return (RIGS[key] = r);
}
// 합체 로봇: 첫째 짝꿍 몸, 둘째 짝꿍 다리
function makeRobot(A, B) {
  const h = { ...A, id: 'robo-' + A.id + B.id, build: { sh: 47, waist: 22, limb: 1.25 } };
  const r = makeRanger(h);
  const MA = materials(h), MB = materials(B);
  for (const leg of [r.legL, r.legR]) leg.hp.traverse(o => { if (o.isMesh && o.material === MA.armor) o.material = MB.armor; if (o.isMesh && o.material === MA.glow) o.material = MB.glow; });
  bake(r); slimShadows(r);
  r.root.scale.setScalar(2.3);
  return r;
}
// 한 캐릭터 자리: 그룹 + 지금 보이는 리그
class Actor {
  constructor() { this.g = new THREE.Group(); scene.add(this.g); this.rig = null; this.yaw = 0; this.pose = 'idle'; this.o = {}; this.phase = Math.random() * 5; this.sq = 0; this.sv = 0; this.bs = null; this.lt = null; }
  // 찌그러짐(r21): v > 0이면 위로 늘어나고 v < 0이면 납작해졌다가 용수철처럼 돌아온다
  bump(v) { this.sv += v; return this; }
  use(rig) {
    if (this.rig === rig) return this;
    if (this.rig) this.g.remove(this.rig.root);
    this.rig = rig; if (rig) { this.g.add(rig.root); rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0); }
    return this;
  }
  at(x, y, z) { this.g.position.set(x, y, z); return this; }
  set(pose, yaw, o = {}) { this.pose = pose; if (yaw != null) this.yaw = yaw; this.o = o; return this; }
  update(t) {
    const dt = this.lt == null ? 0 : clamp(t - this.lt, 0, 0.05); this.lt = t;
    if (this.sq !== 0 || this.sv !== 0) {
      this.sv += (-this.sq * 260 - this.sv * 16) * dt; this.sq += this.sv * dt;
      if (Math.abs(this.sq) < 0.003 && Math.abs(this.sv) < 0.03) { this.sq = 0; this.sv = 0; }
      if (this.bs == null) this.bs = this.g.scale.y;
      const k = clamp(1 + this.sq, 0.72, 1.3), w = 1 / Math.sqrt(k);
      this.g.scale.set(this.bs * w, this.bs * k, this.bs * w);
      if (this.sq === 0 && this.sv === 0) this.bs = null;
    }
    if (!this.rig || !this.g.visible) return;
    pose(this.rig, this.pose, t + this.phase, this.o);
    this.rig.root.rotation.y = this.yaw + (this.o.spin || 0);
    this.rig.root.rotation.z = this.o.tilt || 0;
  }
  remove() { scene.remove(this.g); }
}
const ACTORS = [];
function actor() { const a = new Actor(); ACTORS.push(a); return a; }
function clearActors() { for (const a of ACTORS) { a.use(null); a.remove(); } ACTORS.length = 0; }

/* ==================================================================== */
/* 게임 상태와 장면 전환                                                    */
/* ==================================================================== */
const G = { t: 0, scene: null, players: [], stars: 0, saved: 0, shake: 0, playN: 0, playId: 0 };
// 판을 새로 시작할 때 지우는 것(누가 화면과 같은 팀 다시 하기가 함께 쓴다)
function resetPlay() { G.stars = 0; G.saved = 0; G.medals = {}; G.babies = []; UI.setCounts(); }
// 쓰는 법 설명은 브라우저를 연 뒤 한 번만 들려준다(r20). 두 번째 판부터는 단계 이름만 말한다
/* ---------- 손맛(r21): 짧은 멈춤, 흔들림, 시야 튐, 카메라 눌림, 충격 고리 ---------- */
const FEEL = { hs: 0, hsK: 0.05, fov: 0, fovS: 0, punch: 0, pv: 0, clk: 0 };
// 짧은 멈춤: sec 동안 게임 시간을 k배로 늦춘다(부딪힘·밟기 순간을 또렷하게). 겹치면 긴 쪽만 남는다
function hitStop(sec, k = 0.05) { if (sec > FEEL.hs) { FEEL.hs = sec; FEEL.hsK = k; } }
function shake(v) { G.shake = Math.max(G.shake, v); }
function fovKick(deg) { FEEL.fov = Math.max(FEEL.fov, deg); }
function camPunch(v) { FEEL.pv -= v; }
const RINGS = Array.from({ length: 10 }, () => { const m = Wd.makeRingFx(); m.visible = false; scene.add(m); return { m, t: 9, life: 1, r: 1, face: false }; });
let ringI = 0;
// 충격 고리: face면 화면을 향하고 아니면 바닥에 눕는다
function ring(pos, col = '#ffffff', r = 1.6, life = 0.4, face = false) {
  const o = RINGS[ringI++ % RINGS.length];
  o.t = 0; o.life = life; o.r = r; o.face = face; o.m.material.color.set(col); o.m.position.copy(pos); o.m.visible = true; o.m.scale.setScalar(0.01);
}
function updRings(dt) {
  for (const o of RINGS) {
    if (!o.m.visible) continue;
    o.t += dt; const k = o.t / o.life;
    if (k >= 1) { o.m.visible = false; continue; }
    o.m.scale.setScalar(o.r * (0.25 + 0.75 * ease(k))); o.m.material.opacity = Math.pow(1 - k, 1.5);
    if (o.face) o.m.quaternion.copy(camera.quaternion); else o.m.rotation.set(-PI / 2, 0, 0);
  }
}
function clearFeel() { for (const o of RINGS) o.m.visible = false; FEEL.hs = 0; FEEL.fov = 0; G.shake = 0; }
// 별을 잇달아 주우면 소리가 한 음씩 올라간다(0.5초 안에 이어 주울 때)
const STAR_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
function starTone(p) {
  p.chain = G.t - (p.chainT ?? -9) < 0.5 ? Math.min((p.chain || 0) + 1, STAR_STEPS.length - 1) : 0; p.chainT = G.t;
  const f = 1047 * Math.pow(2, STAR_STEPS[p.chain] / 12);
  tone(f, 0.1, { type: 'triangle', vol: 0.15 }); tone(f * 1.5, 0.2, { type: 'sine', vol: 0.1, delay: 0.05 });
}
// 내려앉기: 떨어진 빠르기만큼 먼지가 일고 몸이 납작해진다. 높이서 떨어지면 화면도 살짝 눌린다
function landFx(p, v) {
  const hard = v > 10;
  SFX.land(); dust(V(p.x, 0.05, p.z), hard ? 14 : 6); p.kidA.bump(-(2 + Math.min(4.5, v * 0.35)));
  if (hard) { shake(0.22); camPunch(1.3); ring(V(p.x, 0.06, p.z), '#fff4d6', 1.7, 0.35); tone(140, 0.18, { type: 'sine', to: 60, vol: 0.22 }); }
}
const HEARD = new Set();
function sayOnce(id, ctx = {}, opt) { if (HEARD.has(id)) return; HEARD.add(id); say(id, ctx, opt); }
/* ==================================================================== */
/* 판별 플레이 기록(r19): 아빠 단추 '기록'에서 본다. ?debug 실행은 따로 둔다   */
/* ==================================================================== */
const REC = {
  KEY: DEBUG ? 'mf_log_test' : 'mf_log', MAX: 80, cur: null, open: false,
  load() { try { const a = JSON.parse(localStorage.getItem(this.KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
  save(a) { try { localStorage.setItem(this.KEY, JSON.stringify(a.slice(-this.MAX))); } catch (e) {} },
  begin() {
    if (this.cur) this.finish('stop:run');
    this.cur = {
      v: CONFIG.version || 'r30', at: Date.now(), t0: G.t, touch: TOUCH, n: G.players.length, stage: {}, end: null, free: G.freeMode || undefined,
      kids: G.players.map(p => ({ id: p.kid.id, name: p.kid.name, hero: p.hero.name, lv0: LV.get(p.kid),
        run: null, fly: null, boss: { hit: 0, dodge: 0 }, num: { ok: 0, bad: 0, miss: 0, full: false }, quiz: [] })),
    };
    if (!G.freeMode) this.mark('run');
  },
  k(p) { return this.cur ? this.cur.kids.find(k => k.id === p.kid.id) : null; },
  mark(stage) { if (this.cur && this.cur.stage[stage] == null) this.cur.stage[stage] = Math.round(G.t - this.cur.t0); },
  hits(stage) { if (this.cur) G.players.forEach(p => { const k = this.k(p); if (k) k[stage] = p.hits || 0; }); },
  boss(p, what) { const k = this.k(p); if (k) k.boss[what]++; },
  num(p, what) { const k = this.k(p); if (!k) return; if (what === 'full') k.num.full = true; else k.num[what]++; },
  quiz(p, q, wrong, lv) { const k = this.k(p); if (k) k.quiz.push([q.kind, lv || p.lv, wrong]); },   // lv: 문제를 낸 레벨
  finish(end) {
    const c = this.cur; if (!c) return; this.cur = null;
    c.end = end; c.sec = Math.round(G.t - c.t0); delete c.t0;
    c.stars = G.stars; c.saved = G.saved; c.medals = { ...(G.medals || {}) };
    c.kids.forEach(k => { const kid = KIDS.find(x => x.id === k.id); k.lv1 = kid ? LV.get(kid) : k.lv0; });
    const a = this.load(); a.push(c); this.save(a);
  },
};
window.G = G;
/* ---------- r30: 아기 동물 도감(mf_zoo)·누적 별(mf_total_stars)·무대 테마(mf_theme) ---------- */
const ZooDB = {
  get() { const z = Store.get('zoo', {}); return z && typeof z === 'object' ? z : {}; },
  add(kinds) { const z = this.get(); for (const k of kinds || []) z[k] = (z[k] || 0) + 1; Store.set('zoo', z); },
};
const totalStars = () => +Store.get('total_stars', 0) || 0;
// 한 판이 끝날 때 구한 동물과 별을 쌓는다(같은 판을 두 번 쌓지 않는다)
function bankPlay() {
  if (G.banked === G.playId) return; G.banked = G.playId;
  ZooDB.add(G.babies); Store.set('total_stars', totalStars() + (G.stars || 0));
}
const themeOpen = name => name === 'city' || totalStars() >= ((CONFIG.themeStars || {})[name] ?? 1e9);
function applyTheme(name) {
  if (!themeOpen(name)) name = 'city';
  G.theme = name; Wd.setTheme(name);
  for (const g of CHUNKS.values()) { city.remove(g); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  CHUNKS.clear();
  ground.userData.setTheme(name); far.userData.setTheme(name);
}
const cam = { pos: V(0, 2, 8), look: V(0, 1, 0), lp: V(0, 1, 0), k: 4 };
function camTo(pos, look, snap) {
  cam.pos.copy(pos); cam.look.copy(look);
  if (snap) { camera.position.copy(pos); cam.lp.copy(look); camera.lookAt(look); }
}
let wipe = null;
// r27: 장면에 들어갈 때 그 장면에서 쓸 대사만 미리 푼다(HTML의 voicePrep). 나머지는 말할 때 푼다
const VOICE_PREP = {
  Title: /^(title_|who_|partner_)/,
  Partner: /^(partner_|alert|transform_ask|transform_nag)/,
  Alert: /^(alert|transform_)/,
  Transform: /^(transform_|intro_run|run_howto|last_play)/,
  Run: /^(intro_run|run_|whack_yay|tramp_boing|dash_go|rainbow_power|baby_thanks|gate_call|medal_)/,
  Fly: /^(intro_fly|fly_|num_intro|num_w_|num_done|num_wrong|ring_combo|baby_thanks|medal_)/,
  Whack: /^(intro_whack|whack_|medal_)/,
  Chase: /^(intro_chase|chase_|intro_floor|floor_|baby_nothere|num_w_|medal_)/,
  Battle: /^(intro_boss|xenos_|battle_|goo_|minion_warn|double_warn|fast_warn|charge_nag)/,
  Win: /^(win|new_record|bye_)/,
  Bye: /^(bye_)/,
};
function setScene(sc) {
  if (G.scene && G.scene.exit) G.scene.exit();
  clearActors(); STARS.clear(); FX.clear(); FXN.clear(); clearFeel();
  grade.uniforms.vig.value = 0.32; bloom.strength = 0.55;
  for (const o of DYN) scene.remove(o); DYN.length = 0;
  UI.hideAll(); UI.prompt();
  G.scene = sc; sc.t = 0; sc._snap = true; HELD_CLEAR(); cam.k = 4;
  const nm = Object.keys(SCENES).find(k => SCENES[k] === sc);
  document.body.dataset.scene = nm || '';
  if (window.voicePrep && VOICE_PREP[nm]) voicePrep(VOICE_PREP[nm]);
  sc.enter();
}
function go(sc) {
  if (wipe) return;
  wipe = { t: 0, sc };
  SFX.wipe();
}
function updWipe(dt) {
  const el = $('wipe');
  if (!wipe) { el.style.opacity = 0; return; }
  wipe.t += dt;
  const D = 0.32;
  if (wipe.t < D) { el.style.opacity = 1; el.style.clipPath = `circle(${ease(wipe.t / D) * 75}% at 50% 50%)`; }
  else if (!wipe.done) { wipe.done = true; setScene(wipe.sc); }
  else if (wipe.t < D * 2 + 0.06) { el.style.clipPath = `circle(${(1 - ease((wipe.t - D - 0.06) / D)) * 75}% at 50% 50%)`; }
  else { wipe = null; el.style.opacity = 0; }
}
// 장면에서 만들고 끝나면 지울 3D 물체
const DYN = [];
function add3(o) { scene.add(o); DYN.push(o); return o; }
function del3(o) { scene.remove(o); const i = DYN.indexOf(o); if (i >= 0) DYN.splice(i, 1); }

/* ---------- 무대(고르기 장면용 둥근 받침) ---------- */
function platform(x, z, col, r = 0.55) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 0.16, 40), Wd.toy('#ffffff', { rough: 0.25, coat: 1 }));
  top.position.y = 0.08; top.receiveShadow = true; top.castShadow = true;
  const ringMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.035, 10, 48), ringMat);
  ring.rotation.x = PI / 2; ring.position.y = 0.16;
  g.add(top, ring); g.position.set(x, 0, z);
  g.userData.ring = ringMat;
  return add3(g);
}

/* ==================================================================== */
/* 입력: 키보드 반쪽 = 한 아이, 화면 반쪽, 게임패드                              */
/* ==================================================================== */
const LEFT_KEYS = new Set(['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT',
  'CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'ControlLeft', 'AltLeft',
  'Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'IntlBackslash', 'Lang2']);
const RIGHT_KEYS = new Set(['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace', 'KeyY', 'KeyU', 'KeyI', 'KeyO',
  'KeyP', 'BracketLeft', 'BracketRight', 'Backslash', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Enter', 'KeyN', 'KeyM',
  'Comma', 'Period', 'Slash', 'ShiftRight', 'AltRight', 'ControlRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp',
  'ArrowDown', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', 'IntlYen', 'IntlRo', 'Lang1']);
const HELD = [new Set(), new Set(), new Set()];   // 왼쪽, 오른쪽, 어느 쪽도 아님(스페이스 등)
function HELD_CLEAR() { HELD.forEach(s => s.clear()); }
const sideOf = code => LEFT_KEYS.has(code) ? 0 : RIGHT_KEYS.has(code) || code.startsWith('Numpad') ? 1 : -1;
function unlock() {
  audio();
  if (Music.want && !Music.timer) { const w = Music.want; Music.want = null; Music.start(w); }
}
function press(side) {
  if (wipe || !G.scene || !G.scene.press) return;
  G.scene.press(side);
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return;
  if (REC.open) { if (e.code === 'Escape') recClose(); return; }
  e.preventDefault();
  if (e.repeat) return;
  unlock();
  const side = sideOf(e.code);
  HELD[side < 0 ? 2 : side].add(e.code);
  const m = e.code.match(/^(?:Digit|Numpad)([0-9])$/);
  if (m && G.scene && G.scene.num && G.scene.num(+m[1])) return;
  if (m && +m[1] >= 1 && +m[1] <= 4 && G.scene && G.scene.digit) { G.scene.digit(+m[1] - 1); return; }
  press(side);
});
addEventListener('keyup', e => HELD.forEach(s => s.delete(e.code)));
addEventListener('blur', HELD_CLEAR);
canvas.addEventListener('pointerdown', e => {
  unlock();
  if (wipe) return;
  if (G.scene && G.scene.click && G.scene.click(e.clientX, e.clientY)) return;
  const side = e.clientX < innerWidth / 2 ? 0 : 1;
  HELD[side].add('P' + e.pointerId);
  press(side);
});
// 아이폰은 손을 뗄 때(pointerup)만 소리를 켤 수 있다
const upP = e => { HELD.forEach(s => s.delete('P' + e.pointerId)); if (e.type === 'pointerup') unlock(); };
// 두 번 톡·두 손가락 확대로 화면이 커지지 않게 한다
for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('#rec, #facePick'))) e.preventDefault(); }, { passive: false });   // r30: 사진 넣기 창도 끌어 넘길 수 있게
canvas.addEventListener('pointerup', upP); canvas.addEventListener('pointercancel', upP);
const padPrev = [false, false];
function pollPads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let k = 0;
  for (const pad of pads) {
    if (!pad || k > 1) continue;
    const on = pad.buttons.some(b => b.pressed);
    if (on) HELD[k].add('pad'); else HELD[k].delete('pad');
    if (on && !padPrev[k]) { unlock(); press(k); }
    padPrev[k] = on; k++;
  }
}
const playerOf = side => G.players.length === 1 ? G.players[0] : G.players.find(p => p.side === side);
const isHeld = p => G.players.length === 1 ? HELD.some(s => s.size > 0) : HELD[p.side].size > 0;

/* ==================================================================== */
/* 장면: 처음 화면                                                         */
/* ==================================================================== */
// r30: 출동 본부(로비). 큰 그림 단추 셋: 출동하기(1~4단계 한 판), 놀이 고르기(한 단계만), 아기 동물(도감·놀이터).
// 키보드는 예전처럼 아무 키나 누르면 출동하기다. 화면의 빈 곳을 눌러서는 시작하지 않는다(단추만)
const FREE_LIST = [['Run', '달리기', 'run'], ['Fly', '하늘 날기', 'fly'], ['house', '집 찾기', 'house'], ['floor', '층 찾기', 'floor'], ['Whack', '두더지 잡기', 'whack'], ['Battle', '제노스', 'xenos']];
const FREE_KO = Object.fromEntries(FREE_LIST.map(([k, n]) => [k, n]));
function tapBtn(el, fn) { el.addEventListener('click', e => { e.stopPropagation(); unlock(); if (wipe) return; fn(e); }); }
function renderThemeRow() {
  const row = $('themeRow'), cur = G.theme || 'city', ts = totalStars();
  row.innerHTML = Wd.THEMES.map(n => { const open = themeOpen(n), need = (CONFIG.themeStars || {})[n]; return `<button class="thb ${n === cur ? 'sel' : ''} ${open ? '' : 'lock'}" data-th="${n}">${ICON[n]}${open ? '' : `<small>별 ${need}</small>`}</button>`; }).join('');
  row.querySelectorAll('[data-th]').forEach(b => tapBtn(b, () => {
    const n = b.dataset.th;
    if (!themeOpen(n)) { SFX.bump(); b.animate([{ transform: 'translateX(-1vmin)' }, { transform: 'translateX(1vmin)' }, { transform: 'none' }], 300); UI.flash(0.15); return; }
    if (n === G.theme) return;
    SFX.select(); Store.set('theme', n); applyTheme(n); prewarm(-30, 30); renderThemeRow();
  }));
  row.title = `모은 별 ${ts}`;
}
function openFreePick(on) {
  const fp = $('freePick');
  if (!on) { fp.classList.remove('on'); return; }
  fp.querySelector('.box').innerHTML = FREE_LIST.map(([k, n, ic]) => `<button class="bigb" data-free="${k}"><i>${ICON[ic] || SVG[ic] || ''}</i><span>${n}</span></button>`).join('');
  fp.querySelectorAll('[data-free]').forEach(b => tapBtn(b, () => { SFX.select(); openFreePick(false); startFreeFlow(b.dataset.free); }));
  fp.classList.add('on'); say('free_ask');
}
tapBtn($('freeBack'), () => { SFX.tap(0); openFreePick(false); });
// 자유 놀이: 팀이 있으면 바로, 없으면 누가 → 짝꿍을 거친다
function startFreeFlow(k) {
  if (Day.left() <= 0) { go(Bye); return; }
  G.freeMode = k;
  if (G.players.length && G.players.every(p => p.hero && p.kid)) startFree(); else go(Who);
}
function startFree() {
  const k = G.freeMode;
  G.players.forEach(buildTeam); resetPlay();
  G.stage3 = k === 'house' || k === 'floor' ? k : k === 'Whack' ? 'whack' : null;
  const sc = { Run, Fly, house: Chase, floor: Chase, Whack, Battle }[k] || Run;
  if (sc !== Run) { REC.begin(); G.playN++; G.playId = REC.cur.at; }
  go(sc);
}
// 단계가 끝났을 때 다음 장면: 자유 놀이면 끝 화면으로
const nextOr = sc => G.freeMode ? FreeEnd : sc;
const Title = {
  enter() {
    setSky('morning'); prewarm(-20, 20);
    Music.start('fly');
    this.rangers = HEROES.map((h, i) => actor().use(rigOf('ranger', h)).at(-2.7 + i * 1.8, 0, -0.4).set('hero', 0.25 - i * 0.12));
    UI.show('logo');
    const lb = $('lobby');
    lb.innerHTML = `<button class="bigb" id="lbFree"><i>${ICON.free}</i><span>놀이 고르기</span></button><button class="bigb main" id="lbGo"><i>${ICON.go}</i><span>출동하기</span></button><button class="bigb" id="lbZoo"><i>${BABY_SVG.chick}</i><span>아기 동물</span></button>`;
    tapBtn($('lbGo'), () => this.press());
    tapBtn($('lbFree'), () => { SFX.select(); openFreePick(true); });
    tapBtn($('lbZoo'), () => { SFX.select(); go(Zoo); });
    lb.classList.add('on'); renderThemeRow(); $('themeRow').classList.add('on');
    this.said = false;
    if (this.openFree) { this.openFree = false; setTimeout(() => openFreePick(true), 700); }
  },
  exit() { $('lobby').classList.remove('on'); $('themeRow').classList.remove('on'); openFreePick(false); },
  update(dt) {
    const t = this.t;
    camTo(V(Math.sin(t * 0.18) * 2.4, 1.75 + Math.sin(t * 0.3) * 0.15, 7.2), V(0, 1.45, 0), t === 0);
    if (!this.said && AC) { this.said = true; say('lobby_hello'); }
    if (Math.random() < dt * 3) sparkle(V(rand(-3, 3), rand(0.5, 2.5), rand(-0.5, 0.5)), '#ffffff', 3, { size: 0.25 });
  },
  press() { if ($('freePick').classList.contains('on')) return; SFX.select(); G.freeMode = null; go(Day.left() <= 0 ? Bye : Who); },
  click() { return true; },
};

/* ---------- 누가 출동할까요 ---------- */
const WAIT = 7;
const Who = {
  enter() {
    setSky('studio'); prewarm(-20, 20);
    Music.start('fly');
    G.players = []; resetPlay();
    this.join = [false, false]; this.jt = [-9, -9]; this.firstAt = null; this.doneAt = null;
    this.kids = KIDS.map((k, i) => actor().use(rigOf('casual', k)).at(i ? 1.15 : -1.15, 0.16, 0).set('idle', i ? -0.18 : 0.18));
    this.pads = KIDS.map((k, i) => platform(i ? 1.15 : -1.15, 0, k.outfit));
    UI.header('누가 출동할까요?');
    const L = $('labels');
    L.innerHTML = KIDS.map((k, i) => `<div class="lab kidlab" id="wl${i}"><b>${k.name} 대원</b>
      <div class="kb ${i ? 'R' : 'L'}"><span></span><span></span></div><em>준비 완료!</em></div>`).join('');
    UI.show('labels');
    say('who_ask');
  },
  exit() { $('soloBtn').classList.remove('on'); },
  joinKid(i) {
    this.jt[i] = this.t;
    if (this.doneAt != null || this.join[i]) { SFX.tap(i * 4); return; }
    this.join[i] = true;
    SFX.select(); SFX.sparkle();
    starBurst(V(i ? 1.15 : -1.15, 1.0, 0.2), 22);
    this.pads[i].userData.ring.emissiveIntensity = 3;
    $('wl' + i).classList.add('on');
    if (this.join[0] && this.join[1]) { say('who_both', { kid: KIDS[i] }); this.finish(); }
    else { this.firstAt = this.t; say('who_first', { kid: KIDS[i] }); }
  },
  finish() {
    if (this.doneAt != null) return;
    this.doneAt = this.t;
    const ids = [0, 1].filter(i => this.join[i]);
    G.players = ids.map(i => ({ kid: KIDS[i], side: ids.length === 2 ? i : -1, idx: i }));
    UI.show('count', false); $('soloBtn').classList.remove('on');
  },
  update(dt) {
    const t = this.t;
    camTo(V(0, 1.05, 4.3), V(0, 0.72, 0), t === 0);
    this.kids.forEach((a, i) => {
      const jt = (t - this.jt[i]) / 0.55, up = Math.sin(k01(jt) * PI) * 0.45;
      a.at(i ? 1.15 : -1.15, 0.16 + up, 0);
      a.set(jt < 1 ? 'jump' : this.join[i] ? 'cheer' : 'idle', null, { jump: jt < 0.5 ? 'rise' : 'fall' });
      const s = toScreen(V(i ? 1.15 : -1.15, -0.05, 0.4));
      const el = $('wl' + i); el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    });
    if (this.firstAt != null && this.doneAt == null) {
      const rem = clamp(WAIT - (t - this.firstAt), 0, WAIT);
      UI.show('count'); $('count').textContent = Math.ceil(rem); $('soloBtn').classList.add('on');
      $('count').style.setProperty('--k', rem / WAIT);
      if (rem <= 0) { say('who_solo'); this.finish(); }
    }
    if (this.doneAt != null && talkDone(t - this.doneAt, 2.4, 9)) go(Partner);
  },
  press(side) { if (side >= 0) this.joinKid(side); else if (this.firstAt != null) { say('who_solo'); this.finish(); } },
  click(x) { this.joinKid(x < innerWidth / 2 ? 0 : 1); return true; },
};

tapBtn($('soloBtn'), () => { if (G.scene === Who && Who.firstAt != null && Who.doneAt == null) { say('who_solo'); Who.finish(); } });
/* ---------- 짝꿍 고르기 ---------- */
const PX = [-2.55, -0.85, 0.85, 2.55];
const Partner = {
  enter() {
    setSky('studio'); prewarm(-20, 20);
    this.idx = 0; this.taken = []; this.doneAt = null; this.lastNag = 0; this.pickT = [-9, -9, -9, -9];
    this.an = HEROES.map((h, i) => actor().use(rigOf('animal', h)).at(PX[i], 0.16, 0).set('idle', 0.1 * -Math.sign(PX[i])));
    this.pads = HEROES.map((h, i) => platform(PX[i], 0, h.color, 0.6));
    $('labels').innerHTML = HEROES.map((h, i) => `<div class="lab herolab" id="hl${i}" style="--c:${h.color}"><div class="badge">${i + 1}</div><b>${h.name}</b><div class="owner"></div></div>`).join('');
    UI.show('labels');
    this.prompt(false);
  },
  prompt(interrupt) {
    const p = G.players[this.idx];
    UI.header(`<span class="face sm" style="${faceStyle(p.kid)}"></span>${p.kid.name} 대원의 짝꿍은?`);
    say('partner_ask', { kid: p.kid }, { interrupt });
  },
  digit(i) { this.pick(i); },
  pick(i) {
    if (this.doneAt != null) return;
    const hero = HEROES[i];
    if (this.taken.includes(i)) { say('partner_taken', { hero }); return; }
    const p = G.players[this.idx];
    p.hero = hero; this.taken.push(i); this.pickT[i] = this.t;
    SFX.select(); SFX.sparkle();
    starBurst(V(PX[i], 1.2, 0.2), 24); sparkle(V(PX[i], 0.8, 0.2), hero.glow, 20);
    this.pads[i].userData.ring.emissiveIntensity = 3;
    const o = $('hl' + i).querySelector('.owner'); o.setAttribute('style', faceStyle(p.kid)); $('hl' + i).classList.add('taken');
    if (this.idx + 1 < G.players.length) { say('partner_ok', { hero }); this.idx++; this.prompt(false); }
    else { say('partner_done', { hero }); this.doneAt = this.t; }
  },
  update() {
    const t = this.t;
    camTo(V(0, 1.05, 4.9), V(0, 0.72, 0), t === 0);
    this.an.forEach((a, i) => {
      const jt = (t - this.pickT[i]) / 0.6, up = Math.sin(k01(jt) * PI) * 0.5;
      const owned = this.taken.includes(i);
      a.at(PX[i], 0.16 + up, 0).set(jt < 1 ? 'jump' : owned ? 'cheer' : 'idle', null, { jump: jt < 0.5 ? 'rise' : 'fall' });
      const s = toScreen(V(PX[i], 1.42, 0)), el = $('hl' + i);
      el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    });
    if (this.doneAt != null && talkDone(t - this.doneAt, 2.8, 9)) { if (G.freeMode) startFree(); else go(Alert); }
  },
  press() { if (this.doneAt == null && this.t - this.lastNag > 4) { this.lastNag = this.t; say('partner_nag'); } },
  click(x) {
    let best = 0, bd = 1e9;
    PX.forEach((px, i) => { const s = toScreen(V(px, 0.6, 0)); const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = i; } });
    this.pick(best); return true;
  },
};

/* ---------- 출동 경보 ---------- */
let XEN = null;
function xenos() { if (!XEN) { XEN = Wd.makeXenos(); slimShadows(XEN); } return XEN; }
const Alert = {
  enter() {
    setSky('alert'); prewarm(-20, 80);
    Music.stop(); SFX.siren();
    for (const p of G.players) buildTeam(p);
    this.team = [];
    G.players.forEach((p, i) => {
      const z = G.players.length === 2 ? (i ? -0.9 : 0.9) : 0;
      this.team.push(actor().use(p.casual).at(0, 0, z).set('idle', PI / 2 - 0.55));
      this.team.push(actor().use(p.animal).at(-0.9, 0, z).set('idle', PI / 2 - 0.5));
    });
    const X = xenos(); add3(X.root); X.root.position.set(46, 0, -10); X.root.scale.setScalar(5); X.root.rotation.y = -PI / 2 + 0.5;
    UI.show('alarm'); UI.header('<span class="warn">출동 경보!</span>');
    say('alert2');
  },
  update(dt) {
    const t = this.t, X = xenos();
    camTo(V(-6.2, 1.5, 5.6), V(10, 2.9, -3), t === 0);
    const stomp = (t * 0.8) % 1;
    poseXenos2(X, stomp < 0.5 ? 'idle' : 'stomp', t, (stomp - 0.5) * 2);
    if (Math.floor(t * 0.8 + 0.5) !== Math.floor((t - dt) * 0.8 + 0.5)) { G.shake = 0.25; SFX.land(); dust(V(46, 0.3, -10), 14); }
    this.team.forEach((a, i) => a.set(Math.sin(t * 3 + i) > 0.7 ? 'jump' : 'idle', null, { jump: 'crouch' }));
    if (talkDone(t, 3.5, 12)) go(Transform);
  },
  press() { if (this.t > (G.playN ? 0.8 : 2.5)) { Voice.stop(); go(Transform); } },
  exit() { UI.show('alarm', false); },
};
function poseXenos2(X, st, t, k) { Wd.poseXenos(X, st, t, k); }

/* ---------- 팀 만들기 ---------- */
function buildTeam(p) {
  p.casual = rigOf('casual', p.kid);
  p.suit = rigOf('suit', p.kid, p.hero);
  p.animal = rigOf('animal', p.hero);
  p.ranger = rigOf('ranger', p.hero);
}

/* ---------- 변신 ---------- */
const Transform = {
  enter() {
    setSky('studio'); prewarm(-20, 20);
    Music.start('fly');
    const n = G.players.length;
    this.slots = G.players.map((p, i) => {
      const cx = n === 2 ? (i ? 1.35 : -1.35) : 0;
      p.charge = 0; p.tf = null; p.done = false;
      const kid = actor().use(p.casual).at(cx - 0.42, 0.16, 0.15).set('idle', 0.2);
      const hero = actor().use(p.animal).at(cx + 0.45, 0.16, -0.1).set('idle', -0.2);
      const pad = platform(cx, 0, p.hero.color, 0.95);
      const pil = add3(Wd.makePillar(p.hero.glow)); pil.position.set(cx, 3, 0); pil.scale.set(1.5, 0.001, 1.5); pil.visible = false;
      return { p, cx, kid, hero, pad, pil };
    });
    UI.header(TOUCH ? '화면을 콩콩콩 두드려서 변신!' : '키보드를 콩콩콩 눌러서 변신!');
    $('labels').innerHTML = G.players.map((p, i) => `<div class="lab meterlab" id="tl${i}"><div class="face" style="${faceStyle(p.kid)}"></div><div class="mbar"><i></i></div></div>`).join('');
    UI.show('labels');
    sayOnce('transform_ask');
    this.lastPress = 0; this.allAt = null; this.goAt = null;
  },
  press(side) {
    const p = playerOf(side);
    if (!p || p.tf != null) return;
    this.lastPress = this.t;
    p.charge++;
    const s = this.slots.find(s => s.p === p), k = p.charge / CONFIG.transformPresses;
    SFX.charge(k);
    sparkle(V(s.cx, 0.3, 0.4), p.hero.glow, 8, { speed: 2.5, lift: 2 });
    s.pad.userData.ring.emissiveIntensity = 0.5 + k * 5;
    if (p.charge >= CONFIG.transformPresses) {
      p.tf = this.t; SFX.transform(); say('transform_call', { kid: p.kid, hero: p.hero });
    }
  },
  update(dt) {
    const t = this.t;
    camTo(V(0, 1.35, G.players.length === 2 ? 6.4 : 5.0), V(0, 0.85, 0), t === 0);
    for (const s of this.slots) {
      const p = s.p, el = $('tl' + this.slots.indexOf(s));
      const sc = toScreen(V(s.cx, -0.15, 0.6)); el.style.left = sc.x + 'px'; el.style.top = sc.y + 'px';
      el.querySelector('i').style.width = clamp(p.charge / CONFIG.transformPresses, 0, 1) * 100 + '%';
      if (p.tf == null) {
        const wig = Math.sin(t * 20) * 0.04 * k01((t - this.lastPress) < 0.3 ? 1 : 0);
        s.kid.set('idle', 0.2 + wig); s.hero.set('idle', -0.2 - wig);
        continue;
      }
      const k = t - p.tf;
      s.pil.visible = k < 2.2;
      s.pil.scale.set(1.5, Math.max(0.001, ease(k / 0.5) * (1 - k01((k - 1.4) / 0.8))), 1.5);
      s.pil.userData.mat.uniforms.t.value = t; s.pil.userData.mat.uniforms.k.value = 1 - k01((k - 1.4) / 0.8);
      const spin = k < 1.1 ? easeInOut(k / 1.1) * PI * 4 : 0;
      const lift = Math.sin(k01(k / 1.3) * PI) * 0.6;
      s.kid.at(s.cx - 0.42, 0.16 + lift, 0.15).set(k < 1.3 ? 'jump' : 'hero', 0.2, { spin, jump: 'apex' });
      s.hero.at(s.cx + 0.45, 0.16 + lift, -0.1).set(k < 1.3 ? 'jump' : 'hero', -0.2, { spin, jump: 'apex' });
      if (k > 0.75 && !p.done) {
        p.done = true;
        s.kid.use(p.suit); s.hero.use(p.ranger);
        UI.flash(0.9); SFX.sparkle(); SFX.boom();
        starBurst(V(s.cx, 1.2, 0.3), 40, { speed: 7 }); sparkle(V(s.cx, 1.2, 0.3), p.hero.glow, 40, { speed: 6 });
      }
      if (k < 1.2 && Math.random() < 0.6) sparkle(V(s.cx + rand(-0.8, 0.8), rand(0, 2.5), rand(-0.5, 0.6)), p.hero.glow, 1, { speed: 0.5, lift: 3 });
    }
    if (this.allAt == null && G.players.every(p => p.done)) this.allAt = t;
    if (this.allAt != null && this.goAt == null && t - this.allAt > 1.5) { this.goAt = t; say('transform_go'); confetti(V(0, 2.5, 0), 60); SFX.fanfare(); }
    if (this.goAt != null && talkDone(t - this.goAt, 1.6, 5)) go(Run);
    if (this.allAt == null && t - this.lastPress > 6 && t > 6) { this.lastPress = t; say('transform_nag'); }
  },
};

/* ==================================================================== */
/* 달리기·날기·전투에 쓰는 팀 배치                                           */
/* ==================================================================== */
const LANES2 = [1.5, -1.5];
function laneZ(i) { return G.players.length === 2 ? LANES2[i] : 0; }
function setupTeams(suit = true) {
  G.players.forEach((p, i) => {
    p.z = laneZ(i); p.x = 0; p.y = 0; p.vy = 0; p.inv = 0; p.hits = 0; p.power = 0; p.dash = 0; p.parade = []; p.combo = 0; p.ring = 0; p.dj = false; p.air = false; p.hist = []; p.land = -9; p.buf = -9; p.coy = 0;
    p.kidA = actor().use(suit ? p.suit : p.casual).at(0, 0, p.z); p.kidA.g.scale.setScalar(KID_S);
    p.heroA = actor().use(suit ? p.ranger : p.animal).at(-1.5, 0, p.z);
    p.skill = null;
    p.blob = add3(Wd.makeBlob()); p.blobH = add3(Wd.makeBlob());
  });
}
const RUN_YAW = PI / 2 - 0.75;
const KID_S = 1.3;   // 게임 장면에서 딸 대원을 키워 잘 보이게 한다   // 앞(+x)을 보되 카메라 쪽으로 돌려 얼굴이 보이게
function jumpStage(vy) { return vy > 2.5 ? 'rise' : vy < -2.5 ? 'fall' : 'apex'; }
function poseRunner(p, t, mode) {
  const blink = p.inv > 0 && Math.sin(p.inv * 30) > 0.3;
  p.kidA.g.visible = !blink;
  const air = p.y > 0.02;
  if (mode === 'fly') p.kidA.set('fly', PI / 2 - 0.45, { tilt: clamp(-p.vy * 0.05, -0.25, 0.25) });
  else if (mode === 'stand') p.kidA.set('hero', RUN_YAW + 0.4);
  else if (mode === 'cheer') p.kidA.set('cheer', RUN_YAW + 0.5);
  else if (p.atk != null && t - p.atk < 0.35) p.kidA.set('attack', RUN_YAW + 0.2, { atk: (t - p.atk) / 0.35 });
  else p.kidA.set(air ? 'jump' : t - p.land < 0.12 ? 'land' : 'run', RUN_YAW, { jump: jumpStage(p.vy) });
  p.kidA.at(p.x, p.y, p.z);
  // 발밑 그림자: 높이 뜰수록 작고 옅게
  if (p.blob) {
    const on = mode !== 'fly', hk = k01(p.y / 3.2);
    p.blob.visible = on && !blink; p.blobH.visible = on;
    p.blob.position.set(p.x, 0.035, p.z); p.blob.scale.setScalar(1.25 * (1 - 0.5 * hk)); p.blob.material.opacity = 0.34 * (1 - 0.6 * hk);
    const hp = p.heroA.g.position, hk2 = k01(hp.y / 3.2);
    p.blobH.position.set(hp.x, 0.035, hp.z); p.blobH.scale.setScalar(1.15 * (1 - 0.5 * hk2)); p.blobH.material.opacity = 0.3 * (1 - 0.6 * hk2);
  }
  // 짝꿍은 아이의 움직임을 조금 늦게 따라 한다
  p.hist.push(p.y); if (p.hist.length > 8) p.hist.shift();
  const hy = p.hist[0] || 0;
  if (p.skill) return;
  const hx = p.x - 1.25, hz = p.z - 0.6;
  if (mode === 'fly') p.heroA.at(hx, p.y + 0.35, hz).set('fly', PI / 2 - 0.45);
  else if (mode === 'stand') p.heroA.at(p.x - 1.4, 0, p.z - 0.2).set('hero', RUN_YAW + 0.4);
  else if (mode === 'cheer') p.heroA.at(p.x - 1.4, 0, p.z - 0.2).set('cheer', RUN_YAW + 0.5);
  else p.heroA.at(hx, hy, hz).set(hy > 0.02 ? 'jump' : 'run', RUN_YAW, { jump: 'apex' });
}
function loseStars(p, n, mode) {
  const k = Math.min(n, G.stars);
  G.stars -= k; UI.setCounts();
  for (let i = 0; i < k; i++) {
    if (mode === 'fly') STARS.add(p.x + 2.5 + i * 1.2, clamp(p.y + rand(-0.4, 1.4), FLY_LO + 0.3, FLY_HI + 0.5), p.z, { loose: true, age: 0, ttl: 6 });
    else STARS.add(p.x + 0.5, 0.9, p.z, { loose: true, age: 0, ttl: 4.5, vy: rand(4, 7), vx: rand(2.5, 6), floor: 0.45 });
  }
}
function addCombo(p) {
  p.combo = (p.combo || 0) + 1;
  if (p.combo % 10 === 0) {
    G.stars += 3; UI.setCounts(); SFX.sparkle(); SFX.fanfare && p.combo % 30 === 0 && SFX.fanfare();
    starBurst(V(p.x, p.y + 1.6, p.z), 16, { speed: 4 }); flyToHud(V(p.x, p.y + 1.6, p.z), 'star', 3);
    p.comboPop = G.t;
  }
}
// 머리 위 콤보 글자(3 이상일 때)
function comboLabels() {
  const box = $('labels');
  G.players.forEach(p => {
    if (!p.cEl || !p.cEl.isConnected) { p.cEl = document.createElement('div'); p.cEl.className = 'lab combo'; p.cEl.innerHTML = '<b></b>'; box.appendChild(p.cEl); }
    const on = (p.combo || 0) >= 3;
    p.cEl.style.display = on ? '' : 'none';
    if (!on) return;
    const sc = toScreen(V(p.x, p.y + 2.25, p.z));
    p.cEl.style.left = sc.x + 'px'; p.cEl.style.top = sc.y + 'px';
    const b = p.cEl.firstChild, txt = `콤보 ${p.combo}`;
    if (b.textContent !== txt) b.textContent = txt;
    p.cEl.classList.toggle('big', G.t - (p.comboPop || -9) < 0.6);
  });
  UI.show('labels');
}
function gotStar(p, s, n = 1) {
  s.alive = false; addCombo(p);
  G.stars += n; UI.setCounts();
  starTone(p); sparkle(V(s.x, s.y, s.z), '#fff3a0', 6, { speed: 2 });
  flyToHud(V(s.x, s.y, s.z), 'star', 1);
}
function hitPlayer(p, mode) {
  if (p.inv > 0 || p.power > 0) return false;
  p.inv = 1.6; p.hits = (p.hits || 0) + 1; shake(0.32); hitStop(0.07); UI.flash(0.2, '#ff6a78'); p.kidA.bump(-5); SFX.bump();
  if (mode === 'battle') REC.boss(p, 'hit');
  p.combo = 0;
  loseStars(p, mode === 'battle' ? 2 : 3, mode);
  sparkle(V(p.x, p.y + 0.6, p.z), '#ffffff', 12, { speed: 3 });
  if (mode !== 'battle') say('run_bump');
  return true;
}
function progressBar(k) {
  UI.show('prog');
  $('progFill').style.width = k01(k) * 100 + '%';
}
function progressFaces() {
  $('progFaces').innerHTML = G.players.map(p => `<div class="face sm" style="${faceStyle(p.kid)}"></div>`).join('');
}
function progressFacesAt(arr) {
  const els = $('progFaces').children;
  // 둘이 겹치면 위아래로 엇갈려 두 얼굴이 다 보이게(r27). r30 마감: 위 얼굴을 -42% 올리면 화면 위끝에 잘려 -20%/+62%로 내렸다
  const near = arr.length === 2 && Math.abs(k01(arr[0]) - k01(arr[1])) < 0.08;
  arr.forEach((k, i) => { if (els[i]) { els[i].style.left = k01(k) * 100 + '%'; els[i].style.transform = near ? `translate(-50%, ${i ? 62 : -20}%)` : ''; } });
}

/* ==================================================================== */
/* 1단계: 도시 달리기                                                      */
/* ==================================================================== */
const SPEED = () => CONFIG.runSpeed || 7.4;
const RAMP = () => CONFIG.runRamp ?? 0.2;       // 결승 무렵 이만큼 더 빨라진다
const GRAV = 22, JUMP_V = 7.6, JUMP2_V = 6.8;     // JUMP2_V: 공중에서 한 번 더 누르는 2단 점프
// 2단 점프: 공중에서 한 번 더 누르면 조금 더 높이 뛴다. 땅에 닿으면 다시 쓸 수 있다
function airJump(p) {
  if (p.dj || p.y < 0.12) return false;
  p.dj = true; p.vy = JUMP2_V; SFX.jump();
  sparkle(V(p.x, p.y + 0.2, p.z), p.hero.glow, 10, { speed: 2.5 });
  p.kidA.bump(3); ring(V(p.x, p.y + 0.1, p.z), p.hero.glow, 0.9, 0.28);
  return true;
}
// 쌓은 상자 두 개(2단 점프로 넘는다)
function tallCrate() {
  const g = new THREE.Group(), a = Wd.makeCrate(), b = Wd.makeCrate();
  b.position.y = 0.6; b.rotation.y = 0.25; g.add(a, b);
  g.userData.h = 1.2; g.userData.w = 0.4; g.userData.tall = true;
  return g;
}
const TRAMP_V = 12.5;
function babyBubble(out, x, y, z, r) {
  const kind = Wd.BABIES[Math.floor(r() * Wd.BABIES.length)];
  const g = new THREE.Group(), baby = Wd.makeBaby(kind), bub = Wd.makeBubble();
  g.add(baby, bub); add3(g); g.position.set(x, y, z);
  out.push({ type: 'baby', x, z, y, mesh: g, baby, bub, kind });
}
function rollBall() {
  const g = new THREE.Group();
  const m = Wd.toy('#9b4fe0', { rough: 0.12, coat: 1, emissive: '#5a1f99', ei: 0.5 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), m));
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), Wd.toy('#ffd23b')); b.position.set(Math.cos(i) * 0.3, Math.sin(i * 1.7) * 0.3, Math.sin(i) * 0.2); g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// 달리기 코스는 손으로 짠 묶음(패턴)을 이어 붙여 만든다(r17, Cave Runner 방식).
// 앞쪽은 쉬운 묶음(1), 가운데는 1~2, 결승 무렵은 2~3 단계 묶음을 고른다. 같은 묶음은 연달아 나오지 않는다.
const PATTERNS = [
  { id: 'warm', tier: 1, seq: [['row'], ['obs', 'cones']] },
  { id: 'hop', tier: 1, seq: [['obs', 'crate'], ['row']] },
  { id: 'friend', tier: 1, seq: [['bubble'], ['minion']] },
  { id: 'boing', tier: 1, seq: [['tramp'], ['row']] },
  { id: 'zoom', tier: 1, seq: [['dash']] },
  { id: 'double', tier: 2, seq: [['cones2'], ['bubble']] },
  { id: 'stomp', tier: 2, seq: [['minion'], ['minion']] },
  { id: 'tower', tier: 2, seq: [['tall'], ['row', 'hi']] },
  { id: 'ball', tier: 2, seq: [['roll'], ['obs']] },
  { id: 'spring', tier: 2, seq: [['tramp'], ['tall']] },
  { id: 'rush', tier: 3, seq: [['obs'], ['obs'], ['roll']] },
  { id: 'hopper', tier: 3, seq: [['minion', 'hop'], ['bubble', 'hi']] },
  { id: 'gauntlet', tier: 3, seq: [['cones2'], ['tall']] },
  { id: 'dashjump', tier: 3, seq: [['dash', 'jump']] },
  { id: 'roll2', tier: 3, seq: [['roll'], ['roll']] },
];
function buildCourse(L, lane, seed) {
  const r = Wd.rng(seed), z = laneZ(lane), out = [];
  const gates = G.players.length === 2 ? (lane ? [105, 185] : [65, 145, 225]) : [65, 140, 215];
  const p = G.players[lane];
  const star = (sx, sy) => STARS.add(sx, sy, z);
  const obsAt = (x, kind) => {
    const m = add3(kind === 'cones' ? Wd.makeCones() : kind === 'crate' ? Wd.makeCrate() : kind === 'goo' ? Wd.makeGoo() : [Wd.makeCones, Wd.makeCrate, Wd.makeGoo][Math.floor(r() * 3)]());
    m.position.set(x, 0, z); m.rotation.y = r() < 0.5 ? 0 : PI;
    out.push({ type: 'obs', x, z, mesh: m, h: m.userData.h, w: m.userData.w });
  };
  // 조각 하나를 x에 놓고 다음 조각까지 거리를 돌려준다
  const PIECE = {
    obs(x, kind) { obsAt(x, kind); for (let i = -2; i <= 2; i++) star(x + i * 0.8, 0.7 + Math.cos(i / 2.2 * PI / 2) * 1.15); return 8 + r() * 3; },
    tall(x) {   // 높은 상자: 2단 점프. 위에 별 무지개
      const m = add3(tallCrate()); m.position.set(x, 0, z);
      out.push({ type: 'obs', x, z, mesh: m, h: m.userData.h, w: m.userData.w, tall: true });
      for (let i = -2; i <= 2; i++) star(x + i * 0.9, 1.2 + Math.cos(i / 2.2 * PI / 2) * 1.4);
      return 10 + r() * 3;
    },
    cones2(x) {   // 고깔 두 개 연속: 길게 한 번 또는 두 번 뛴다
      for (const dx of [0, 2.4]) obsAt(x + dx, 'cones');
      for (let i = 0; i < 4; i++) star(x - 0.4 + i * 1.05, 1.5);
      return 11 + r() * 3;
    },
    row(x, hi) { for (let i = 0; i < 6; i++) star(x + i * 1.05, hi ? 2.75 : 0.55); return 8 + r() * 2; },   // 높은 별 줄은 2단 점프
    minion(x, hop) {   // 통통 뛰는 졸병은 내려올 때를 노려 밟는다
      const rig = Wd.makeMinion(); slimShadows(rig); add3(rig.root);
      rig.root.position.set(x + 4, 0, z); rig.root.rotation.y = -PI / 2 + 0.6;
      out.push({ type: 'minion', x: x + 4, z, rig, state: 'walk', t0: r() * 5, hop: hop === 'hop', y: 0 });
      star(x + 4, 1.9); star(x + 4.8, 1.6);
      return 12 + r() * 3;
    },
    bubble(x, hi) { babyBubble(out, x + 2, hi ? 2.3 : 1.25, z, r); star(x, 0.55); star(x + 1, 0.55); return 10 + r() * 3; },
    tramp(x) {   // 트램펄린: 밟으면 높이 튀어 올라 하늘 별과 아기 동물을 얻는다
      const m = add3(Wd.makeTrampoline()); m.position.set(x, 0, z);
      out.push({ type: 'tramp', x, z, mesh: m, bt: -9 });
      const v = SPEED() * (1 + RAMP() * x / L);
      for (let d = 1; d <= 7; d++) { const tt = d / v; star(x + d, 0.55 + TRAMP_V * tt - GRAV / 2 * tt * tt); }
      const at = TRAMP_V / GRAV; babyBubble(out, x + at * v, 0.4 + TRAMP_V * at - GRAV / 2 * at * at, z, r);
      return 13 + r() * 2;
    },
    dash(x, jump) {   // 대시 발판: 잠깐 빨라지며 별 줄을 쓸어 담는다. jump면 대시 끝에 상자가 기다린다
      const m = add3(Wd.makeDashPad(p.hero.glow)); m.position.set(x, 0.02, z);
      out.push({ type: 'dash', x, z, mesh: m });
      for (let i = 0; i < 10; i++) star(x + 1.6 + i * 1.0, 0.55);
      if (jump) { obsAt(x + 15, 'crate'); for (let i = -1; i <= 1; i++) star(x + 15 + i * 1.2, 1.9 - Math.abs(i) * 0.4); return 26 + r() * 2; }
      return 20 + r() * 2;
    },
    roll(x) {   // 굴러오는 끈적이 공: 다가오면 점프로 넘는다
      const m = add3(rollBall()); m.position.set(x + 6, 0.32, z);
      out.push({ type: 'obs', roll: true, x: x + 6, z, mesh: m, h: 0.62, w: 0.5 });
      star(x + 6, 1.9);
      return 13 + r() * 2;
    },
  };
  let x = 26, last = null;
  this_course: while (x < L - 18) {
    const far = x / L;
    const tiers = far < 0.28 ? [1] : far < 0.62 ? [1, 2] : [2, 3];
    const pool = PATTERNS.filter(pt => tiers.includes(pt.tier) && pt.id !== last);
    const pat = pool[Math.floor(r() * pool.length)]; last = pat.id;
    for (const [kind, arg] of pat.seq) {
      if (x >= L - 18) break this_course;
      const g = gates.find(gx => gx >= x - 2 && gx < x + 14);
      if (g != null) {
        const m = add3(Wd.makeGate(p.hero.power)); m.position.set(g, 0, z);
        const sign = add3(Wd.makeSign(p.hero.power, p.hero.color)); sign.position.set(g, 2.9, z); sign.scale.setScalar(0.001);
        out.push({ type: 'gate', x: g, z, mesh: m, sign, state: 'wait', power: p.hero.power, parts: m.userData.parts });
        for (let i = 0; i < 4; i++) star(g + 4 + i * 1.1, 0.55);
        x = g + 14;
      }
      x += PIECE[kind](x, arg);
    }
    (out.patterns = out.patterns || []).push(pat.id);
  }
  // 무지개 별(길마다 하나): 5초 동안 무적, 별을 끌어당기고 장애물을 튕겨 낸다
  let rx = L * (lane ? 0.5 : 0.42);
  while (out.some(o => Math.abs(o.x - rx) < 5)) rx += 3;
  const rm = new THREE.Mesh(Wd.STAR_GEO, new THREE.MeshStandardMaterial({ color: '#ff5fa8', emissive: '#ff5fa8', emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.3 }));
  rm.scale.setScalar(2.6); add3(rm); rm.position.set(rx, 1.05, z);
  out.push({ type: 'rainbow', x: rx, z, y: 1.05, mesh: rm });
  return out;
}
const Run = {
  enter() {
    setSky('morning');
    this.L = SPEED() * CONFIG.runSeconds;
    prewarm(-20, this.L + 30);
    setupTeams(true);
    REC.begin();
    G.playN++; G.playId = REC.cur.at;
    // 판마다 다른 코스(두 길은 같은 씨앗에서 출발해 비슷한 어려움)
    const seed = Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6);
    this.objs = G.players.map((p, i) => buildCourse(this.L, i, seed + i * 37));
    const arch = add3(Wd.makeFinishArch()); arch.position.set(this.L, 0, 0); arch.scale.set(1, 1, 1.15);
    // 내 길 띠: 짝꿍(수트) 색. 둘이 할 때 어느 길이 내 길인지 보인다
    this.strips = G.players.map(p => { const m = add3(Wd.makeLaneStrip(p.hero.color)); m.position.z = p.z; return m; });
    Music.start('run');
    UI.show('hudTop'); UI.setCounts(); progressFaces();
    UI.card('1', '도시를 달려요', 'jump');
    if (Day.left() === 1) { say('last_play'); say('intro_run', {}, { interrupt: false }); } else say('intro_run');
    sayOnce('run_howto3', {}, { interrupt: false });
    this.done = null; this.loose = []; this.camGap = 0; this.camY = 0;
    this.flyers = [];
  },
  press(side) {
    const p = playerOf(side);
    if (!p || this.done != null) return;
    // 관문 신호가 켜져 있으면 짝꿍 기술
    const gate = this.objs[G.players.indexOf(p)].find(o => o.type === 'gate' && o.state === 'active');
    if (gate && gate.x - p.x > 0.8) { openGate(p, gate, true, this.t); return; }
    if (airJump(p)) return;
    p.buf = this.t;
  },
  update(dt) {
    const t = this.t, sp = SPEED();
    let minX = 1e9, sumX = 0;
    const lead = Math.max(...G.players.map(p => p.x));
    G.players.forEach((p, li) => {
      // 결승 뒤에는 천천히 멈춘다
      const run = sp * (1 + RAMP() * k01(p.x / this.L));   // 결승 무렵 RAMP만큼 빨라진다
      let v = this.done != null ? Math.max(0, run * (1 - (t - this.done) / 1.2)) : run;
      // 따라붙기(r21): 대시로 앞선 아이와 벌어지면 뒤의 아이가 조금(최대 18%) 빨리 달려 몇 초 안에 다시 나란히 선다.
      // r20까지는 벌어진 채 끝까지 가서 한 아이가 화면 밖에 있었다
      if (this.done == null && p.dash <= 0) v *= 1 + 0.18 * k01((lead - p.x - 0.3) / 3);
      if (p.dash > 0) {
        p.dash -= dt; v *= 1.75; fovKick(7);
        if (Math.random() < 0.8) FX.emit({ pos: V(p.x + rand(-1, 3), rand(0.2, 2), p.z + rand(-0.6, 0.6)), vel: V(-18, 0, 0), life: 0.25, size: 0.1, tile: T.dot, color: '#ffffff', k: 1.5 });
        // 몸 뒤로 남는 빛 자국(짝꿍 색)
        FX.emit({ pos: V(p.x - 0.35, p.y + rand(0.25, 1.5), p.z + rand(-0.2, 0.2)), vel: V(-5, 0, 0), life: 0.3, size: 0.34, tile: T.spark, color: p.hero.glow, k: 1.8 });
        if (p.dash <= 0) { dust(V(p.x, 0.05, p.z), 8); p.kidA.bump(-2.5); }
      }
      p.x += v * dt;
      p.inv = Math.max(0, p.inv - dt);
      // 점프(누름을 0.15초 기억, 땅을 떠난 뒤 0.1초까지 허용)
      const grounded = p.y <= 0.0001 && !p.bridge;
      if (grounded || p.bridge) { p.coy = t; p.dj = false; }
      if (t - p.buf < 0.15 && (grounded || t - p.coy < 0.1 || p.bridge) && p.vy <= 0.5) { p.vy = JUMP_V; p.buf = -9; p.coy = -9; p.bridge = false; SFX.jump(); dust(V(p.x, 0.05, p.z), 5); p.kidA.bump(3.5); }
      p.vy -= GRAV * dt; p.y += p.vy * dt;
      p.bridge = false;
      // 루시 무지개 다리 위
      for (const o of this.objs[li]) if (o.type === 'gate' && o.power === 'magic' && o.state === 'open' && Math.abs(p.x - o.x) < 2.1) {
        const by = Math.sin(PI * (p.x - o.x + 2.1) / 4.2) * 0.88 + 0.05;
        if (p.y <= by && p.vy <= 0) { p.y = by; p.vy = 0; p.bridge = true; }
      }
      if (p.y <= 0) { if (p.vy < -3) { p.land = t; landFx(p, -p.vy); } p.y = 0; p.vy = 0; }
      // 트램펄린으로 솟는 동안 발밑에 빛줄기
      if (p.vy > 8 && Math.random() < 0.7) FX.emit({ pos: V(p.x + rand(-0.3, 0.3), p.y + rand(0, 0.5), p.z + rand(-0.25, 0.25)), vel: V(-2, -7, 0), life: 0.25, size: 0.14, tile: T.dot, color: '#ffd0e6', k: 1.6 });
      this.collide(p, li, t);
      // 구한 아기 동물이 짝꿍 뒤를 졸졸 따라온다
      (p.parade || []).forEach((b, i) => {
        const tx = p.x - 2.25 - i * 0.55;
        b.position.x = lerp(b.position.x, tx, Math.min(1, dt * 8)); b.position.z = p.z - 0.15;
        b.position.y = Math.abs(Math.sin(t * 9 + i * 1.3)) * 0.28; b.rotation.y = PI / 2 - 0.5;
      });
      if (!(this.done != null)) poseRunner(p, t, 'run');
      else poseRunner(p, t, v > 0.5 ? 'run' : 'cheer');
      updSkill(p, t, dt);
      if (p.power > 0) {
        // 끝나기 1.2초 전부터 똑·똑·똑 소리와 옅어지는 빛으로 알린다
        if (p.power < 1.2 && Math.floor(p.power / 0.4) !== Math.floor((p.power + dt) / 0.4)) SFX.tap(Math.max(0, Math.floor(p.power / 0.4)));
        p.power -= dt;
        if (p.power > 1.2 || Math.random() < 0.35) FX.emit({ pos: V(p.x - 0.2, p.y + rand(0.2, 1.2), p.z + rand(-0.3, 0.3)), vel: V(-3, rand(-0.5, 0.5), 0), life: 0.5, size: 0.3, tile: T.spark, color: pickOne(['#ff5252', '#ff9f1c', '#ffe14d', '#7ed957', '#4fc3f7', '#9b6bff']), k: 2.2 });
        for (const st of STARS.list) if (st.alive && st.z === p.z && st.x - p.x > 0 && st.x - p.x < 5) { st.x = lerp(st.x, p.x + 0.3, dt * 6); st.y = lerp(st.y, p.y + 0.6, dt * 6); }
        UI.prompt('star', '무지개 파워!', 'go');
        if (p.power <= 0) UI.prompt();
      }
      if (p.y < 0.01 && this.done == null && (p.dustT = (p.dustT || 0) + dt) > 0.22) { p.dustT = 0; FXN.emit({ pos: V(p.x - 0.2, 0.08, p.z), vel: V(-1.5, 0.6, rand(-0.3, 0.3)), life: 0.45, size: 0.28, tile: T.dot, color: '#efe3d0', grow: 0.9 }); }
      minX = Math.min(minX, p.x); sumX += p.x;
    });
    // 졸병·아기 동물·관문 움직임
    for (const list of this.objs) for (const o of list) {
      if (o.type === 'minion') {
        if (o.state === 'walk') {
          o.x -= 1.1 * dt; o.rig.root.position.x = o.x;
          o.y = o.hop ? Math.abs(Math.sin((t + o.t0) * 3.2)) * 1.0 : 0; o.rig.root.position.y = o.y;
          Wd.poseMinion(o.rig, 'walk', t + o.t0);
        }
        else { o.vy -= 18 * dt; o.rig.root.position.x += 5 * dt; o.rig.root.position.y = Math.max(-2, o.rig.root.position.y + o.vy * dt); o.rig.root.rotation.z += 10 * dt; Wd.poseMinion(o.rig, 'ko', t); }
      } else if (o.type === 'baby' && o.mesh.visible) {
        o.mesh.position.y = o.y + Math.sin(t * 2.4 + o.x) * 0.12; o.baby.rotation.y = Math.sin(t * 1.5 + o.x) * 0.6;
      } else if (o.type === 'gate') updGate(o, t, dt);
      else if (o.type === 'tramp') { const k = t - o.bt; o.mesh.userData.pad.scale.y = k < 0.3 ? 1 - Math.sin(k / 0.3 * PI) * 0.6 : 1; o.mesh.userData.pad.position.y = 0.32 - (k < 0.3 ? Math.sin(k / 0.3 * PI) * 0.12 : 0); }
      else if (o.type === 'dash') { o.mesh.userData.tex.offset.y -= dt * 1.5; }
      else if (o.roll && !o.knock) {
        const P = G.players.find(q => q.z === o.z) || G.players[0];
        if (o.x - P.x < 16) { o.x -= 3.2 * dt; o.mesh.position.x = o.x; o.mesh.rotation.z += 3.2 / 0.32 * dt; }
      }
      else if (o.type === 'rainbow' && o.mesh.visible) {
        o.mesh.material.color.setHSL((t * 0.6) % 1, 0.9, 0.6); o.mesh.material.emissive.setHSL((t * 0.6) % 1, 0.9, 0.5);
        o.mesh.rotation.y = t * 3; o.mesh.position.y = o.y + Math.sin(t * 3) * 0.15;
        if (Math.random() < 0.4) FX.emit({ pos: o.mesh.position, vel: V(rand(-1, 1), rand(0, 1.5), rand(-1, 1)), life: 0.6, size: 0.25, tile: T.spark, color: pickOne(['#ff5252', '#ffe14d', '#4fc3f7', '#9b6bff']), k: 2 });
      }
      if (o.knock) { o.knock.vy -= 18 * dt; o.mesh.position.x += o.knock.vx * dt; o.mesh.position.y += o.knock.vy * dt; o.mesh.rotation.z += 8 * dt; if (o.mesh.position.y < -3) o.mesh.visible = false; }
      if ((o.type === 'obs' || (o.type === 'minion' && o.state === 'walk'))) cueFor(o, t);
    }
    const fx = sumX / G.players.length;
    for (const m of this.strips) m.position.x = Math.round(fx / m.userData.period) * m.userData.period + 30;
    const zMid = 0;
    const two = G.players.length === 2;
    const hy = Math.max(0, Math.max(...G.players.map(p => p.y)) - 1.2) * 0.55;   // 트램펄린으로 높이 뜨면 카메라도 따라 올린다
    this.camY = lerp(this.camY || 0, hy, Math.min(1, dt * 3));
    // 둘이 벌어지면 카메라가 물러나 둘 다 화면에 담는다(r21)
    const gap = two ? Math.min(14, Math.abs(G.players[0].x - G.players[1].x)) : 0;
    this.camGap = lerp(this.camGap || 0, gap, Math.min(1, dt * 2.5));
    camTo(V(fx - 0.9, (two ? 2.9 : 1.75) + this.camY + this.camGap * 0.14, zMid + (two ? 8.8 : 6.3) + this.camY * 0.8 + this.camGap * 0.45), V(fx + 2.8, (two ? 0.85 : 1.0) + this.camY, zMid - 0.3), t === 0);
    cam.k = 6;
    progressBar(minX / this.L); progressFacesAt(G.players.map(p => p.x / this.L));
    comboLabels();
    if (this.done == null && minX >= this.L) {
      this.done = t; SFX.fanfare(); confetti(V(this.L, 3.5, 0), 80);
      showMedal('run', '1단계 메달'); say('run_end', {}, { interrupt: false });
    }
    if (this.done != null && talkDone(t - this.done, 3.4, 9)) go(nextOr(Fly));
  },
  collide(p, li, t) {
    for (const s of STARS.list) {
      if (!s.alive || s.z !== p.z) continue;
      if (s.loose && s.age < 0.35) continue;
      const dx = s.x - p.x; if (dx < -0.7 || dx > 0.7) continue;
      if (Math.abs(s.y - (p.y + 0.55)) < 0.75) gotStar(p, s);
    }
    for (const o of this.objs[li]) {
      const dx = o.x - p.x;
      if (dx < -1.5 || dx > 1.5) continue;
      if (o.type === 'tramp' && Math.abs(dx) < 0.6 && p.y < 0.45 && p.vy <= 0.5) {
        p.vy = TRAMP_V; p.buf = -9; o.bt = t; SFX.jump(); tone && tone(300, 0.35, { type: 'sine', to: 900, vol: 0.18 }); say('tramp_boing');
        sparkle(V(o.x, 0.4, o.z), '#ff9ec8', 14, { speed: 3 });
        p.kidA.bump(7); ring(V(o.x, 0.42, o.z), '#ff9ec8', 1.6, 0.4); fovKick(3);
      }
      if (o.type === 'dash' && !o.used && Math.abs(dx) < 0.9 && p.y < 0.4) {
        o.used = true; p.dash = 1.4; SFX.whoosh(); say('dash_go');
        tone(220, 0.3, { type: 'sawtooth', to: 1100, vol: 0.07, filter: 2600 });
        shake(0.14); ring(V(o.x, 0.08, o.z), '#3fe0ff', 2.2, 0.4); p.kidA.bump(3);
        FX.burst(V(p.x, 0.5, p.z), 16, { tile: T.spark, color: ['#ffffff', '#7ff0ff'], size: 0.3, speed: 5, life: 0.5, grav: 0, k: 2 });
      }
      if (o.type === 'rainbow' && o.mesh.visible && Math.abs(dx) < 0.9 && Math.abs(o.y - (p.y + 0.5)) < 1.0) {
        o.mesh.visible = false; p.power = 5; SFX.transform(); SFX.sparkle(); say('rainbow_power');
        hitStop(0.08); UI.flash(0.3); shake(0.2); fovKick(5); p.kidA.bump(5);
        ring(V(o.x, o.y, o.z), '#ffffff', 2.8, 0.5, true); ring(V(o.x, o.y, o.z), '#ffe14d', 1.7, 0.35, true);
        FX.burst(V(o.x, o.y, o.z), 40, { tile: T.star, color: ['#ff5252', '#ff9f1c', '#ffe14d', '#7ed957', '#4fc3f7', '#9b6bff'], size: 0.35, speed: 6, life: 0.9, k: 2 });
      }
      if (p.power > 0 && (o.type === 'obs' || (o.type === 'minion' && o.state === 'walk')) && !o.knock && Math.abs(dx) < 0.7) {
        // 무지개 파워: 부딪힌 장애물은 튕겨 나가고 별이 된다
        if (o.type === 'minion') { o.state = 'ko'; o.vy = 7; } else { o.knock = { vx: 7, vy: 8 }; o.type = 'gone'; }
        if (o.cue) o.cue.visible = false;
        if (o.cue2) o.cue2.visible = false;
        SFX.hit(); starBurst(V(o.x, 0.8, o.z), 12); G.stars++; UI.setCounts(); flyToHud(V(o.x, 0.8, o.z), 'star', 1);
        hitStop(0.035); shake(0.14); ring(V(o.x, 0.8, o.z), '#ffe14d', 1.3, 0.3, true);
        continue;
      }
      if (o.type === 'obs' && Math.abs(dx) < o.w / 2 + 0.16 && p.y < o.h - 0.05) hitPlayer(p, 'run');
      else if (o.type === 'minion' && o.state === 'walk' && Math.abs(dx) < 0.42) {
        if (p.vy < 0 && p.y > o.y + 0.22) {
          o.state = 'ko'; o.vy = 6; p.vy = 7; p.dj = false; addCombo(p); SFX.pop(); SFX.hit(); starBurst(V(o.x, 0.8, o.z), 14);
          hitStop(0.05); shake(0.14); ring(V(o.x, o.y + 0.5, o.z), '#ffffff', 1.3, 0.3); p.kidA.bump(4);
          G.stars += 2; UI.setCounts(); flyToHud(V(o.x, 0.8, o.z), 'star', 2);
          say('whack_yay' + (1 + Math.floor(Math.random() * 3)));
        } else if (p.y < o.y + 0.7 && p.y + 1.3 > o.y) hitPlayer(p, 'run');
      } else if (o.type === 'baby' && o.mesh.visible && Math.abs(dx) < 0.8 && Math.abs(o.mesh.position.y - (p.y + 0.5)) < 0.85) {
        o.mesh.visible = false; G.saved++; UI.setCounts();
        SFX.pop(); SFX.sparkle(); sparkle(o.mesh.position.clone(), '#bfe9ff', 18, { speed: 3 });
        flyToHud(o.mesh.position.clone(), 'baby', 1);
        G.babies = G.babies || []; G.babies.push(o.kind);
        if ((p.parade = p.parade || []).length < 5) { const b = add3(Wd.makeBaby(o.kind)); b.position.copy(o.mesh.position); p.parade.push(b); }
        say('baby_thanks');
      }
    }
  },
};
// 장애물·졸병 위 점프 신호: 가까워지면 커지며 통통 튄다. 지나가면 사라진다
function cueFor(o, t) {
  const P = G.players.find(p => p.z === o.z) || G.players[0];
  const dx = o.x - P.x;
  if (!o.cue) { if (dx > 9 || dx < 0) return; o.cue = add3(Wd.makeJumpCue(P.hero.color)); if (o.tall) o.cue2 = add3(Wd.makeJumpCue(P.hero.color)); }
  const k = dx < -0.3 ? 0 : clamp((9 - dx) / 3, 0, 1);
  o.cue.scale.setScalar(Math.max(0.001, k * (0.62 + (dx < 3.2 ? Math.sin(t * 16) * 0.08 : 0))));
  o.cue.position.set(o.x, (o.type === 'minion' ? 1.35 + (o.y || 0) : (o.h || 0.5) + 0.85) + Math.abs(Math.sin(t * 6)) * 0.18, o.z);
  if (o.cue2) { o.cue2.scale.copy(o.cue.scale); o.cue2.position.copy(o.cue.position); o.cue2.position.y += 0.62; o.cue2.visible = o.cue.visible; }
}
// 관문 열기: 짝꿍이 앞으로 달려가 기술을 쓴다. bonus면 보물 상자
function openGate(p, g, bonus, t) {
  if (g.state === 'open' || g.state === 'opening') return;
  g.state = 'opening'; g.t0 = t; g.bonus = bonus;
  p.skill = { g, t0: t, from: p.heroA.g.position.clone() };
  if (bonus) { SFX.select(); say('whack_yay3'); }
  UI.prompt();
}
function updSkill(p, t, dt) {
  const s = p.skill;
  if (!s) return;
  const k = t - s.t0;
  const g = s.g;
  const tx = g.x - 0.9;
  if (k < 0.3) {
    // 앞으로 돌진(아이를 앞질러 관문 앞까지)
    const e = ease(k / 0.3);
    p.heroA.at(lerp(s.from.x, Math.max(tx, p.x + 0.6), e), Math.sin(e * PI) * 0.8, p.z + 0.25).set('jump', RUN_YAW, { jump: 'apex' });
  } else if (k < 0.65) {
    p.heroA.at(Math.max(tx, p.x + 0.6), 0, p.z + 0.25).set('attack', RUN_YAW + 0.3, { atk: (k - 0.3) / 0.35 });
    if (!g.hit && k > 0.42) { g.hit = true; breakGate(p, g); }
  } else if (k < 1.1) {
    const e = ease((k - 0.65) / 0.45);
    p.heroA.at(lerp(Math.max(tx, p.x + 0.6), p.x - 1.55, e), 0, p.z - 0.2 * e).set('run', RUN_YAW);
  } else p.skill = null;
}
function breakGate(p, g) {
  g.state = 'open';
  const h = p.hero, at = V(g.x, 1, g.z);
  shake(0.3); hitStop(0.06); ring(at, h.glow, 2.4, 0.45, true);
  if (g.power === 'bolt') { SFX.boom(); SFX.clank(); sparkle(at, h.glow, 30, { speed: 7 }); }
  else if (g.power === 'wind') { SFX.whoosh(); FX.burst(at, 24, { tile: T.spark, color: ['#ffffff', h.glow], size: 0.4, speed: 6, life: 0.8, grav: 2, k: 2 }); }
  else if (g.power === 'punch') { SFX.boom(); dust(V(g.x, 0.3, g.z), 20); sparkle(at, h.glow, 20, { speed: 6 }); }
  else {
    SFX.sparkle(); FX.burst(at, 30, { tile: T.star, color: ['#ff9ce6', '#b48cff', '#ffffff'], size: 0.3, speed: 5, life: 0.9, grav: 0, k: 2.5 });
    const br = add3(Wd.makeRainbowBridge(4.2)); br.position.set(g.x, 0, g.z); br.rotation.y = PI / 2; br.scale.set(0.001, 0.001, 1); g.bridge = br;
  }
  for (const m of g.parts) {
    m.userData.v = V(rand(1, 6), rand(4, 9), rand(-3, 3));
    if (g.power === 'magic') m.userData.v = V(0, -0.3, 0);
    m.userData.w = V(rand(-6, 6), rand(-6, 6), rand(-6, 6));
  }
  if (g.bonus) {
    const ch = add3(Wd.makeChest()); ch.position.set(g.x + 1.6, 0, g.z + 0.9); ch.rotation.y = -0.6; g.chest = ch; g.chestT = 0;
  }
}
function updGate(g, t, dt) {
  const P = G.players.find(p => p.z === g.z) || G.players[0];
  const dx = g.x - P.x;
  if (g.state === 'wait' && dx < 12) {
    g.state = 'active'; g.on = t;
    SFX.select(); say('gate_call', { hero: P.hero });
  }
  if (g.state === 'active') {
    const s = 0.9 + Math.sin(t * 10) * 0.12;
    g.sign.scale.setScalar(s); g.sign.position.y = 2.9 + Math.sin(t * 4) * 0.1;
    UI.prompt('tap', `${P.hero.name} 관문! 지금 눌러요!`, 'gate');
    if (dx < 1.0) { hitPlayer(P, 'run'); openGate(P, g, false, t); }
  } else g.sign.scale.setScalar(Math.max(0.001, g.sign.scale.x - dt * 4));
  if (g.state === 'open') {
    for (const m of g.parts) {
      const v = m.userData.v; if (!v) continue;
      if (g.power === 'magic') { m.scale.multiplyScalar(Math.exp(-dt * 3)); continue; }
      v.y -= 18 * dt; m.position.addScaledVector(v, dt);
      m.rotation.x += m.userData.w.x * dt; m.rotation.y += m.userData.w.y * dt;
      if (m.position.y < -3) m.visible = false;
    }
    if (g.bridge) { const k = ease((t - g.t0 - 0.42) / 0.5); g.bridge.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1); }
    if (g.chest) {
      g.chestT += dt;
      g.chest.userData.lid.rotation.x = -ease((g.chestT - 0.25) / 0.3) * 1.9;
      if (!g.paid && g.chestT > 0.4) {
        g.paid = true; SFX.fanfare();
        starBurst(V(g.x + 1.6, 0.7, g.z + 0.9), 30, { speed: 6, lift: 3 });
        G.stars += 5; UI.setCounts(); flyToHud(V(g.x + 1.6, 0.7, g.z + 0.9), 'star', 5);
      }
    }
  }
}

/* ==================================================================== */
/* 2단계: 하늘 날기                                                        */
/* ==================================================================== */
const FLY_LO = 9, FLY_HI = 15.5;   // 앞줄 지붕(7~19) 높이를 난다
const FLY_V = () => CONFIG.flySpeed || 8.2;
// 숫자 고리(r17, GCompris planegame 방식): 아이 수학 레벨에 맞춰 순서대로 통과한다.
// 고리 묶음마다 다음 숫자가 반드시 하나 있고, 나머지는 바로 옆 숫자로 헷갈리게 한다.
function numSeqFor(lv) {
  const R = a => a[Math.floor(Math.random() * a.length)];
  if (lv <= 1) return { seq: [1, 2, 3, 4, 5, 6], mode: 1 };
  if (lv === 2) return { seq: [3, 4, 5, 6, 7, 8, 9], mode: 1 };
  if (lv === 3) return R([{ seq: [2, 4, 6, 8, 10], mode: 2 }, { seq: [9, 8, 7, 6, 5, 4], mode: -1 }]);
  return R([{ seq: [10, 8, 6, 4, 2], mode: -2 }, { seq: [1, 3, 5, 7, 9], mode: 2 }]);
}
const NUM_TEX = {};
function numTex(n, col) {
  const k = n + col; if (NUM_TEX[k]) return NUM_TEX[k];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const grd = g.createRadialGradient(100, 90, 10, 128, 128, 120); grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#e6f4ff');
  g.beginPath(); g.arc(128, 128, 112, 0, PI * 2); g.fillStyle = grd; g.fill();
  g.lineWidth = 16; g.strokeStyle = col; g.stroke();
  g.font = `900 ${n >= 10 ? 128 : 160}px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = '#ffffff'; g.strokeText(String(n), 128, 140);
  g.fillStyle = '#1b3f8a'; g.fillText(String(n), 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (NUM_TEX[k] = t);
}
const NUM_RING_MAT = Wd.toy('#45c8ff', { metal: 0.45, rough: 0.2, emissive: '#1a8fe0', ei: 0.7 });
function numRing() {
  const m = Wd.makeRing(); m.children[0].material = NUM_RING_MAT;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(1, '#45c8ff'), transparent: true, depthWrite: false }));
  sp.scale.setScalar(1.25); sp.visible = false; m.add(sp); m.userData.badge = sp;
  return m;
}
// 다음 숫자에 가까운 헷갈리는 숫자들
function numDecoys(t, d, n) {
  const out = [], ok = v => v >= 1 && v <= 10 && v !== t && !out.includes(v);
  for (const v of shuffle([t + d, t - d]).concat(shuffle([t + 2 * d, t + 1, t - 1, t + 2, t - 2]))) if (out.length < n && ok(v)) out.push(v);
  return out;
}
const NUM_WORD = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const UInum = {
  render() {
    const el = $('numSeq'); if (!el) return;
    el.innerHTML = G.players.map(p => {
      const N = p.num; if (!N) return '';
      const cars = N.seq.map((v, i) => i < N.i ? `<span class="car ok">${v}</span>` : i === N.i ? `<span class="car q${N.show ? ' show' : ''}">${N.show ? v : '?'}</span>` : `<span class="car fut"></span>`).join('');
      return `<div class="row${N.i >= N.seq.length ? ' done' : ''}">${G.players.length === 2 ? `<span class="face sm" style="${faceStyle(p.kid)}"></span>` : ''}${cars}</div>`;
    }).join('');
  },
};
const Fly = {
  enter() {
    REC.mark('fly');
    setSky('sky');
    this.L = FLY_V() * CONFIG.flySeconds;
    prewarm(-20, this.L + 30);
    setupTeams(true);
    G.players.forEach(p => {
      p.y = 11; p.lastHeart = 0; p.everHeld = false;
      const ns = numSeqFor(LV.get(p.kid));
      p.num = { ...ns, i: 0, show: false, miss: 0, lv: LV.get(p.kid) };
    });
    this.objs = G.players.map((p, li) => {
      const r = Wd.rng(500 + li * 11), z = laneZ(li), out = [];
      let chain = 0, slot = 0, gatesLeft = p.num.seq.length + 3;
      for (let x = 18; x < this.L - 10; x += 6.5 + r() * 2.5) {
        const y = FLY_LO + 0.8 + r() * (FLY_HI - FLY_LO - 0.6);
        const roll = r(), far = x / this.L;
        slot++;
        if (gatesLeft > 0 && x > 22 && slot % 2 === 0) {
          // 숫자 고리 묶음: 위아래로 2개(레벨 4는 3개). 숫자는 가까이 왔을 때 정한다
          gatesLeft--;
          const k = p.num.lv >= 4 ? 3 : 2, y0 = k === 3 ? FLY_LO + 0.8 + r() * 0.8 : FLY_LO + 0.8 + r() * 3.4;
          const rings = [];
          for (let j = 0; j < k; j++) { const m = add3(numRing()); m.position.set(x, y0 + j * 2.6, z); rings.push({ m, y: y0 + j * 2.6, v: 0 }); }
          out.push({ type: 'numgate', x, z, rings, done: false, set: false });
          continue;
        }
        if (roll < 0.22 && x < this.L - 30) {
          // 고리 세 개가 물결 모양으로 이어진다. 셋 다 지나면 별 5개 더
          chain++;
          const y0 = clamp(y, FLY_LO + 1.5, FLY_HI - 1.5), up = r() < 0.5 ? 1 : -1;
          for (let i = 0; i < 3; i++) {
            const rx = x + i * 4.2, ry = y0 + up * (i - 1) * 1.6;
            const m = add3(Wd.makeRing()); m.position.set(rx, ry, z);
            out.push({ type: 'ring', x: rx, y: ry, z, mesh: m, done: false, chain });
          }
          x += 9;
        } else if (roll < 0.45) {
          const m = add3(Wd.makeRing()); m.position.set(x, y, z);
          out.push({ type: 'ring', x, y, z, mesh: m, done: false });
          for (let i = 0; i < 3; i++) STARS.add(x - 0.6 + i * 0.6, y, z);
        } else {
          // 뒤로 갈수록 위아래로 떠다니는 구름이 많아진다
          const m = add3(Wd.makeSadCloud(Math.floor(r() * 1000))); m.position.set(x, y, z); m.rotation.y = -0.5;
          const amp = r() < 0.3 + far * 0.5 ? 1.0 + r() * 0.8 : 0;
          out.push({ type: 'cloud', x, y, y0: clamp(y, FLY_LO + amp, FLY_HI - amp + 0.6), amp, ph: r() * 6, z, mesh: m, healed: false });
        }
      }
      // 풍선에 매달린 아기 동물(길마다 둘)
      for (const fx of [0.33, 0.7]) {
        let bx = this.L * fx + li * 6; while (out.some(o => Math.abs(o.x - bx) < 3)) bx += 2;
        const by = FLY_LO + 1 + r() * (FLY_HI - FLY_LO - 2), kind = Wd.BABIES[Math.floor(r() * Wd.BABIES.length)];
        const m = add3(Wd.makeSkyBaby(kind)); m.position.set(bx, by, z);
        out.push({ type: 'skybaby', x: bx, y: by, z, mesh: m, kind });
      }
      return out;
    });
    this.hearts = [];
    // 날아가는 높이 주변 장식 구름(앞뒤로 지나가며 속도감을 준다)
    this.deco = [];
    for (let x = -10; x < this.L + 60; x += 6 + Math.random() * 6) {
      const front = Math.random() < 0.35;
      const c = add3(Wd.makeCloud(Math.floor(Math.random() * 4), front ? 0.5 + Math.random() * 0.3 : 0.9 + Math.random() * 0.8));
      c.position.set(x, FLY_LO - 3 + Math.random() * 11, front ? 3.2 + Math.random() * 1.5 : -5 - Math.random() * 9);
      this.deco.push(c);
    }
    Music.start('sky');
    UI.show('hudTop'); UI.setCounts(); progressFaces();
    UI.card('2', '하늘을 날아요', 'hold');
    say('intro_fly'); sayOnce('fly_start', {}, { interrupt: false });
    const modes = [...new Set(G.players.map(p => p.num.mode))];
    for (const md of modes) sayOnce(md === 1 ? 'num_intro1' : md === 2 ? 'num_intro2' : md === -1 ? 'num_intro_back' : 'num_intro_back2', {}, { interrupt: false });
    UInum.render(); UI.show('numSeq');
    this.done = null; this.hinted = 0;
  },
  press() {},
  // 숫자 고리 묶음: 가까이 오면 숫자를 정하고, 지나가면 맞았는지 본다
  numGate(p, o, dx, t) {
    const N = p.num, doneSeq = N.i >= N.seq.length;
    if (!o.set && dx < 24) {
      o.set = true;
      if (doneSeq) { for (const rg of o.rings) rg.m.userData.badge.visible = false; o.free = true; }
      else {
        const tgt = N.seq[N.i], d = N.seq.length > 1 ? N.seq[1] - N.seq[0] : 1;
        const vals = shuffle([tgt, ...numDecoys(tgt, d, o.rings.length - 1)]);
        o.rings.forEach((rg, j) => { rg.v = vals[j]; const b = rg.m.userData.badge; b.material.map = numTex(rg.v, '#45c8ff'); b.visible = true; });
      }
    }
    if (dx > 0 || dx < -0.6) { if (dx < -0.6) { o.done = true; if (!o.passed && !o.free && N.i < N.seq.length) { N.miss++; REC.num(p, 'miss'); if (N.miss >= 2) { N.show = true; UInum.render(); } } } return; }
    if (o.passed) return;
    const rg = o.rings.find(rg => Math.abs(rg.y - (p.y + 0.5)) < 1.1);
    if (!rg) return;
    o.passed = true; const pos = V(o.x, rg.y, o.z);
    if (o.free) { G.stars += 2; UI.setCounts(); SFX.sparkle(); starBurst(pos, 16); flyToHud(pos, 'star', 2); rg.m.visible = false; return; }
    if (rg.v === N.seq[N.i]) {
      N.i++; N.miss = 0; N.show = false; addCombo(p); REC.num(p, 'ok'); if (N.i >= N.seq.length) REC.num(p, 'full');
      G.stars += 2; UI.setCounts(); SFX.sparkle(); SFX.coin(); starBurst(pos, 22); flyToHud(pos, 'star', 2);
      rg.m.userData.badge.scale.setScalar(1.8); rg.m.userData.pop = t;
      for (const other of o.rings) if (other !== rg) other.m.visible = false;
      if (N.i >= N.seq.length) {
        G.stars += 5; UI.setCounts(); flyToHud(pos, 'star', 5); confetti(pos, 50); SFX.fanfare();
        UI.prompt('star', '숫자 고리 완성! 별 +5', 'go'); this.comboT = t; say('num_done');
      } else say('num_w_' + rg.v, {}, { interrupt: true });
    } else {
      // 틀린 숫자: 벌은 없고 그 고리만 흐려진다. 다음 숫자를 잠깐 보여 준다
      REC.num(p, 'bad'); SFX.bump(); p.ring = 0; rg.m.scale.setScalar(0.7); rg.m.userData.badge.material.opacity = 0.35;
      N.show = true; N.miss = 0; say('num_wrong');
    }
    UInum.render();
  },
  update(dt) {
    const t = this.t;
    let sumX = 0, sumY = 0, minX = 1e9;
    G.players.forEach((p, li) => {
      p.inv = Math.max(0, p.inv - dt);
      const v = this.done != null ? FLY_V() * (1 + (t - this.done)) : FLY_V();
      p.x += v * dt;
      const hold = isHeld(p);
      if (hold) p.everHeld = true;
      if (this.done != null) p.vy = lerp(p.vy, 6, dt * 2);
      else if (hold) p.vy = Math.min(4.6, p.vy + 17 * dt);
      else p.vy = Math.max(-4.2, p.vy - 11 * dt);
      p.y += p.vy * dt;
      if (this.done == null) { if (p.y < FLY_LO) { p.y = FLY_LO; p.vy = Math.max(0, p.vy); } if (p.y > FLY_HI) { p.y = FLY_HI; p.vy = Math.min(0, p.vy); } }
      // 하트 자동 발사
      if (this.done == null && t - p.lastHeart > 0.55) {
        p.lastHeart = t;
        const m = add3(Wd.makeHeartShot()); m.position.set(p.x + 0.4, p.y + 0.55, p.z); this.hearts.push({ m, li, life: 1.4 });
      }
      // 별·고리·구름
      for (const s of STARS.list) {
        if (!s.alive || s.z !== p.z) continue;
        if (Math.abs(s.x - p.x) < 0.7 && Math.abs(s.y - (p.y + 0.5)) < 0.8) gotStar(p, s);
      }
      for (const o of this.objs[li]) {
        const dx = o.x - p.x;
        if (o.type === 'ring' && !o.done && dx < 0 && dx > -0.6 && Math.abs(o.y - (p.y + 0.5)) < 1.1) {
          // 연속으로 통과할수록 별이 늘어난다(최대 5개)
          o.done = true; p.ring = (p.ring || 0) + 1; addCombo(p);
          const n = Math.min(5, 1 + p.ring);
          G.stars += n; UI.setCounts(); SFX.sparkle(); starBurst(V(o.x, o.y, o.z), 14 + n * 6); flyToHud(V(o.x, o.y, o.z), 'star', n);
          for (let k = 0; k < p.ring; k++) setTimeout(() => SFX.coin(), k * 70);
          if (p.ring >= 2) { UI.prompt('star', `고리 ${p.ring}개 연속!`, 'go'); this.comboT = t; }
          if (p.ring === 3 || p.ring === 5) say('ring_combo');
        }
        if (o.type === 'skybaby' && o.mesh.visible && Math.abs(dx) < 0.9 && Math.abs(o.y - (p.y + 0.4)) < 1.1) {
          o.mesh.visible = false; G.saved++; UI.setCounts(); (G.babies = G.babies || []).push(o.kind);
          SFX.pop(); SFX.sparkle(); sparkle(V(o.x, o.y + 0.8, o.z), '#ffd1ec', 20, { speed: 3 }); flyToHud(V(o.x, o.y, o.z), 'baby', 1);
          say('baby_thanks');
        }
        if (o.type === 'ring' && !o.done && dx < -0.6) { o.done = true; o.missed = true; p.ring = 0; o.mesh.scale.setScalar(0.6); }
        if (o.type === 'numgate' && !o.done) this.numGate(p, o, dx, t);
        if (o.type === 'cloud' && !o.healed && Math.abs(dx) < 1.0 && Math.abs(o.y - (p.y + 0.4)) < 0.75) {
          if (hitPlayer(p, 'fly')) { o.healed = true; healCloud(o); }
        }
      }
      poseRunner(p, t, 'fly');
      sumX += p.x; sumY += p.y; minX = Math.min(minX, p.x);
    });
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.life -= dt; h.m.position.x += 15 * dt; h.m.rotation.y += dt * 6;
      if (Math.random() < 0.5) FX.emit({ pos: h.m.position, vel: V(-1, rand(-0.3, 0.3), 0), life: 0.35, size: 0.18, tile: T.heart, color: '#ff8fc8', k: 1.5 });
      let hit = false;
      for (const o of this.objs[h.li]) if (o.type === 'cloud' && !o.healed && Math.abs(o.x - h.m.position.x) < 1.0 && Math.abs(o.y - h.m.position.y) < 0.9) {
        o.healed = true; hit = true; healCloud(o);
        G.stars++; UI.setCounts(); flyToHud(V(o.x, o.y, o.z), 'star', 1); SFX.pop(); SFX.star();
        break;
      }
      if (hit || h.life <= 0) { del3(h.m); this.hearts.splice(i, 1); }
    }
    for (const list of this.objs) for (const o of list) {
      if (o.type === 'cloud') {
        if (!o.healed && o.amp) o.y = o.y0 + Math.sin(t * 1.4 + o.ph) * o.amp;
        o.mesh.position.y = o.y + Math.sin(t * 1.6 + o.x) * 0.15 + (o.healed ? (t - o.ht) * 1.2 : 0);
      }
      if (o.type === 'ring') o.mesh.rotation.x = Math.sin(t * 2 + o.x) * 0.15;
      if (o.type === 'numgate') for (const rg of o.rings) {
        rg.m.rotation.x = Math.sin(t * 2 + o.x + rg.y) * 0.12;
        if (rg.m.userData.pop != null) { const k = t - rg.m.userData.pop; rg.m.scale.setScalar(1 + k * 2); rg.m.position.y = rg.y + k * 2; if (k > 0.5) rg.m.visible = false; }
      }
      if (o.type === 'skybaby' && o.mesh.visible) { o.mesh.position.y = o.y + Math.sin(t * 1.8 + o.x) * 0.25; o.mesh.rotation.y = Math.sin(t + o.x) * 0.5; }
    }
    const n = G.players.length, fx = sumX / n, fy = sumY / n;
    const ys = G.players.map(p => p.y), spread = Math.max(...ys) - Math.min(...ys);
    camTo(V(fx - 2.2 - spread * 0.3, fy + (n === 2 ? 1.6 : 1.4), (n === 2 ? 9.4 : 7.8) + spread * 1.1), V(fx + 4.5, fy + 0.1, -0.5), t === 0);
    if (Math.random() < 0.5) FX.emit({ pos: V(fx + rand(4, 14), fy + rand(-3, 4), rand(-3, 3)), vel: V(-26, 0, 0), life: 0.35, size: 0.12, tile: T.dot, color: '#ffffff', k: 1.2 });
    cam.k = 3.5;
    progressBar(minX / this.L); progressFacesAt(G.players.map(p => p.x / this.L));
    if (this.done == null && t > 6 && t < 14 && !G.players.some(p => p.everHeld) && t - this.hinted > 5) { this.hinted = t; say('fly_hint'); }
    if (!(this.comboT && t - this.comboT < 1.4)) UI.prompt(this.done == null && t > 2.5 && t < 9 ? 'hold' : '', this.done == null && t > 2.5 && t < 9 ? '꾹 누르면 위로!' : '');
    comboLabels();
    if (this.done == null && minX >= this.L) { this.done = t; SFX.fanfare(); showMedal('fly', '2단계 메달'); say('fly_end2', {}, { interrupt: false }); }
    if (this.done != null && talkDone(t - this.done, 3.4, 9)) go(G.freeMode ? FreeEnd : stage3Pick());
  },
};
function healCloud(o) {
  o.ht = Fly.t; o.mesh.userData.heal();
  FX.burst(V(o.x, o.y, o.z), 24, { tile: T.heart, color: ['#ff9ce6', '#ffd1ec', '#ffffff'], size: 0.3, speed: 4, life: 0.9, grav: 1, k: 1.8 });
}

/* ---------- 로봇 합체 퍼즐(r15): 아이별 레벨 1~4, 문제 4개, 답은 모두 한 자리 숫자 ---------- */
// 레벨은 아이마다 브라우저에 기억한다. 첫 번에 두 번 연속 맞히면 오르고, 한 문제에서 두 번 틀리면 내려간다.
// 그림·숫자 식·음성 문장이 같은 내용을 말한다. 문제를 바꾸면 HTML 대사 목록(q2_*·q3_*)도 맞춘다.
const QP = {
  count: { 1: [4, 5, 6, 7] },
  frame: { 2: [5, 6, 7, 8, 9] },
  add: {
    1: [[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [1, 3], [3, 2], [2, 3], [4, 1], [1, 4]],
    2: [[3, 3], [4, 2], [2, 4], [5, 1], [4, 3], [3, 4], [5, 2], [2, 5], [4, 4], [5, 3], [3, 5], [5, 4], [4, 5]],
    3: [[6, 2], [2, 6], [6, 3], [3, 6], [7, 2], [2, 7], [7, 1], [8, 1], [5, 4], [4, 5]],
  },
  sub: {
    1: [[3, 1], [4, 1], [5, 1], [4, 2], [5, 2], [3, 2], [5, 3], [4, 3]],
    2: [[6, 2], [6, 3], [7, 2], [7, 3], [6, 4], [7, 4], [5, 4], [6, 1]],
    3: [[8, 3], [9, 4], [8, 5], [9, 3], [8, 6], [9, 5], [7, 5], [9, 6]],
  },
  miss: { 3: [[2, 5], [3, 5], [4, 6], [2, 6], [3, 7], [5, 7]], 4: [[5, 8], [4, 9], [6, 8], [3, 8], [6, 9], [5, 9]] },
  take: { 4: [[6, 4], [7, 3], [8, 5], [9, 6], [7, 5], [8, 4]] },
  seq: { 2: [[1, 2, 3], [2, 3, 4], [4, 5, 6], [5, 6, 7]], 3: [[6, 5, 4], [9, 8, 7], [7, 6, 5], [3, 4, 5]], 4: [[2, 4, 6], [1, 3, 5], [3, 5, 7], [8, 6, 4]] },
  more: { 3: [[4, 2], [5, 3], [5, 4], [6, 3]], 4: [[7, 4], [8, 5], [6, 2], [9, 6], [7, 3]] },
  // r17: 주사위 눈 한눈에 세기(GCompris smallnumbers), 마법 모자(magic-hat-plus/minus)
  dice: { 1: [3, 4, 5, 6] },
  dice2: { 2: [[2, 3], [3, 3], [4, 2], [3, 4], [4, 4], [5, 3], [2, 5], [6, 2], [5, 4], [6, 3]] },
  hat: { 3: [[2, 1], [3, 1], [2, 2], [3, 2], [4, 2], [2, 3], [4, 3], [3, 3]], 4: [[4, 3], [5, 2], [5, 3], [4, 4], [6, 2], [5, 4], [6, 3]] },
  hatm: { 4: [[5, 2], [6, 3], [7, 2], [6, 4], [7, 3], [8, 3], [5, 3]] },
};
// 레벨마다 나올 문제 종류와 그 종류의 문제 묶음(레벨 번호)
const QLV = {
  1: { count: 1, add: 1, sub: 1, dice: 1 },
  2: { frame: 2, add: 2, sub: 2, seq: 2, dice2: 2 },
  3: { add: 3, sub: 3, miss: 3, seq: 3, more: 3, hat: 3 },
  4: { miss: 4, take: 4, seq: 4, more: 4, sub: 3, hat: 4, hatm: 4 },
};
const QN = 4;   // 문제 수 = 로봇 부품 수(다리·몸·팔·머리)
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const LVQ = Q.get('lv');
const LV_N = 5, LV_OK = 4;
const LV = {
  get(kid) {
    if (LVQ) return clamp(+LVQ | 0, 1, 4);
    const v = +Store.get('lv_' + kid.id, 0); if (v) return clamp(v, 1, 4);
    return clamp(CONFIG.quizStartLevel || 2, 1, 4);
  },
  // 레벨이 바뀌면 풀이 이력을 비우고 새 레벨에서 다시 센다
  set(kid, v) { if (LVQ) return; Store.set('lv_' + kid.id, v); Store.set('qh_' + kid.id, []); },
  // 레벨 업 판단(r20): 레벨이 바뀐 뒤 푼 최근 다섯 문제 가운데 넷 이상을 첫 번에 맞히고, 그 다섯이 두 판 이상에 걸쳐 있어야 오른다.
  // r19까지는 두 번 연속 맞히면 올라서 한 판에 두 단계가 올랐다. 내려가는 규칙(한 문제를 두 번 틀림)은 그대로다
  note(kid, first, play) {
    if (LVQ) return false;
    let h = Store.get('qh_' + kid.id, []); if (!Array.isArray(h)) h = [];
    h = h.concat([[first ? 1 : 0, play]]).slice(-LV_N);
    Store.set('qh_' + kid.id, h);
    return h.length >= LV_N && h.filter(x => x[0]).length >= LV_OK && new Set(h.map(x => x[1])).size >= 2;
  },
};
// 보기 넷: 정답 바로 옆 수(±1)를 먼저 넣고, 문제에 나온 수는 헷갈리지 않게 뺀다
function numChoices(ans, avoid = []) {
  const set = new Set([ans]);
  const ok = v => v >= 1 && v <= 9 && !avoid.includes(v) && !set.has(v);
  for (const ring of [[ans - 1, ans + 1], [ans - 2, ans + 2], [ans - 3, ans + 3], [ans + 4, ans - 4]]) for (const c of shuffle(ring)) if (set.size < 4 && ok(c)) set.add(c);
  for (let v = 1; set.size < 4 && v <= 9; v++) if (ok(v)) set.add(v);
  for (let v = 1; set.size < 4 && v <= 9; v++) if (!set.has(v)) set.add(v);
  return [...set].sort((a, b) => a - b);
}
// 한 문제 만들기. kind·item을 주면 그 문제(검증용)
function buildQ(kind, it) {
  switch (kind) {
    case 'count': return { kind, n: it, ans: it, avoid: [], key: 'q_count' };
    case 'frame': return { kind, n: it, ans: it, avoid: [], key: 'q3_frame' };
    case 'add': { const [a, b] = it; return { kind, a, b, ans: a + b, avoid: [a, b], key: `q2_add_${a}_${b}` }; }
    case 'sub': { const [a, b] = it; return { kind, a, b, ans: a - b, avoid: [a, b], key: `q2_sub_${a}_${b}` }; }
    case 'miss': { const [a, c] = it; return { kind, a, c, ans: c - a, avoid: [a, c], key: `q3_miss_${a}_${c}` }; }
    case 'take': { const [a, c] = it; return { kind, a, c, ans: a - c, avoid: [a, c], key: `q3_take_${a}_${c}` }; }
    case 'seq': { const d = it[1] - it[0]; return { kind, s: it, d, ans: it[2] + d, avoid: it, key: 'q3_seq' }; }
    case 'more': { const [x, y] = it; return { kind, x, y, ans: x - y, avoid: [x, y], key: 'q3_more' }; }
    case 'dice': return { kind, n: it, ans: it, avoid: [], key: 'q_dice1' };
    case 'dice2': { const [a, b] = it; return { kind, a, b, ans: a + b, avoid: [a, b], key: 'q_dice2' }; }
    case 'hat': { const [a, b] = it; return { kind, a, b, ans: a + b, avoid: [a, b], key: `q4_hat_${a}_${b}` }; }
    case 'hatm': { const [a, b] = it; return { kind, a, b, ans: a - b, avoid: [a, b], key: `q4_hatm_${a}_${b}` }; }
  }
}
function makeQ(lv, lastKind, used) {
  const map = QLV[lv];
  let kinds = Object.keys(map).filter(k => k !== lastKind);
  const kind = pickOne(kinds);
  const pool = QP[kind][map[kind]];
  const fresh = pool.filter(it => !used.has(kind + JSON.stringify(it)));
  const it = pickOne(fresh.length ? fresh : pool);
  const q = buildQ(kind, it);
  q.id = kind + JSON.stringify(it);
  q.choices = numChoices(q.ans, q.avoid);
  return q;
}
const BALLOON = c => `<svg viewBox="0 0 60 90"><path d="M30 4C14 4 6 18 6 32c0 16 12 28 24 30 12-2 24-14 24-30C54 18 46 4 30 4z" fill="${c}" stroke="#fff" stroke-width="4"/><path d="M30 62l-5 7h10z" fill="${c}"/><path d="M30 69c-4 8 4 12 0 20" stroke="#8a8fa8" stroke-width="2" fill="none"/><ellipse cx="20" cy="22" rx="5" ry="9" fill="#fff" opacity=".5"/></svg>`;
const BCOL = ['#ff5b7f', '#4fa3ff', '#ffd23b', '#58c472', '#b07cff'];
const COUNT_HINT = ['count', 'frame', 'add', 'sub', 'dice', 'dice2'];
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const DIE = (n, cls = '') => `<span class="die ${cls}">${Array.from({ length: 9 }, (_, k) => PIPS[n].includes(k) ? '<span class="it pip"></span>' : '<i></i>').join('')}</span>`;
const HAT = '<svg viewBox="0 0 120 100"><ellipse cx="60" cy="88" rx="56" ry="10" fill="#3a2466"/><path d="M28 86L34 22Q60 12 86 22L92 86Z" fill="#5b3a9e" stroke="#2a1850" stroke-width="4" stroke-linejoin="round"/><ellipse cx="60" cy="22" rx="26" ry="6" fill="#2a1850"/><rect x="31" y="62" width="58" height="12" fill="#ff5fa8"/><path d="M60 32l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffd23b"/></svg>';
// 마법 모자: 별이 모자 속으로 떨어져 안 보인다. 더 들어가거나(덧셈) 빠져나온다(뺄셈)
function hatPic(q) {
  const minus = q.kind === 'hatm', gap = 0.5;
  const st = (k, n, d, extra = '') => `<span class="it" style="--x:${(k - (n - 1) / 2) * 6.4}vmin;animation-delay:${d.toFixed(2)}s;${extra}">${SVG.star}</span>`;
  const g1 = Array.from({ length: q.a }, (_, k) => st(k, q.a, 0.3 + k * gap)).join('');
  const t2 = 0.3 + q.a * gap + 0.9;
  const g2 = Array.from({ length: q.b }, (_, k) => st(k, q.b, t2 + k * gap, minus ? `--ox:${(k + 1) * 7.4}vmin;` : '')).join('');
  const inside = Array.from({ length: q.ans }, () => `<span class="it">${SVG.star}</span>`).join('');
  return `<span class="hatbox wait ${minus ? 'm' : ''}"><span class="fall">${g1}</span><span class="${minus ? 'out' : 'fall g2'}">${g2}</span><span class="inside">${inside}</span><span class="hat">${HAT}</span></span>`;
}
const Quiz = {
  start(B) {
    this.B = B; this.i = 0; this.done = false; this.wait = 0; this.used = new Set(); this.lastKind = {};
    this.log = []; this.saidConfirm = {};
    // r27: 마법 모자 그림은 문제 음성이 실제로 나오기 시작할 때 움직인다(r26은 카드를 그리자마자 움직여, 둘이 할 때 "차례" 대사 뒤 문제를 읽는 동안 별이 이미 다 들어가 있었다)
    if (!this.onVoice) { this.onVoice = e => { if (this.q && !this.done && e.detail === this.q.key) this.playHat(); }; addEventListener('mf-voice', this.onVoice); }
    G.players.forEach(p => { p.lv = LV.get(p.kid); p.lv0 = p.lv; });
    this.next(); UI.show('quiz');
  },
  who() { return G.players[this.i % G.players.length]; },
  // 차례 지키기(r20). 둘이 키보드로 할 때: 숫자는 누구나 고를 수 있지만 차례인 아이가 자기 쪽 키를 눌러야 답이 정해진다.
  // 둘이 터치로 할 때: 답 단추를 차례인 아이 쪽 절반에 띄운다. 혼자 할 때는 누르면 바로 답이다
  needConfirm() { return G.players.length === 2 && !TOUCH; },
  select(v) {
    if (this.lock || this.done || !this.q) return;
    const btn = $('quiz').querySelector(`button[data-v="${v}"]`);
    if (!btn) { this.nag(); return; }                 // 보기에 없는 숫자는 오답으로 세지 않는다
    if (btn.classList.contains('x')) return;          // 이미 틀린 보기
    if (!this.needConfirm()) { this.answer(v); return; }
    const p = this.who();
    this.sel = v; this.selAt = this.B.t;
    $('quiz').querySelectorAll('.ch button').forEach(b => b.classList.toggle('sel', b === btn));
    SFX.tap(v % 6);
    $('qTip').innerHTML = `<span class="face sm" style="${faceStyle(p.kid)}"></span>${p.kid.name} 대원, 맞으면 ${p.side ? '오른쪽' : '왼쪽'} 키를 콩!`;
    $('qTip').classList.add('go');
    if (!this.saidConfirm[p.kid.id]) { this.saidConfirm[p.kid.id] = true; say('quiz_confirm', {}, { interrupt: false }); }
  },
  confirm(side) {
    if (this.lock || this.done || !this.q) return;
    if (!this.needConfirm() || this.sel == null) { this.nag(); return; }
    const p = this.who();
    if (side !== p.side) {                             // 차례가 아닌 쪽: 차례 표시만 흔든다
      const w = $('quiz').querySelector('.who'); if (w) { w.classList.remove('nudge'); void w.offsetWidth; w.classList.add('nudge'); }
      SFX.tap(0); return;
    }
    if (this.B.t - this.selAt < 0.3) return;           // 마구 누르다가 바로 정해지지 않게
    const v = this.sel; this.sel = null; this.answer(v);
  },
  next() {
    const p = this.who();
    const q = this.q = makeQ(p.lv, this.lastKind[p.kid.id], this.used);
    this.lastKind[p.kid.id] = q.kind; this.used.add(q.id); q.lv = p.lv;
    this.wrong = 0; this.lock = false; this.askedAt = this.B.t; this.lvUp = false; this.sel = null; this.selAt = 0;
    this.render();
    voicePrep([q.key]);
    if (G.players.length === 2) say('puzzle_turn', { kid: p.kid }, { interrupt: false });
    say(q.key, {}, { interrupt: false });
  },
  playHat() { const box = $('quiz').querySelector('.hatbox.wait'); if (box) box.classList.remove('wait'); },
  // 다시 보기: 별이 모자에 들어가고 나오는 장면을 처음부터 다시 보여 준다
  replayHat() {
    const box = $('quiz').querySelector('.hatbox'); if (!box || !this.q) return;
    const tmp = document.createElement('span'); tmp.innerHTML = hatPic(this.q);
    const nb = tmp.firstChild; nb.classList.remove('wait'); if (box.classList.contains('peek')) nb.classList.add('peek');
    box.replaceWith(nb); SFX.tap(3);
  },
  render() {
    const q = this.q, p = this.who(), el = $('quiz');
    const lv = `<span class="lv" id="qLv">레벨 ${p.lv}</span>`;
    const head = G.players.length === 2
      ? `<div class="who"><span class="face sm" style="${faceStyle(p.kid)}"></span>${p.kid.name} 대원 차례! ${lv}<small>${this.i + 1}/${QN}</small></div>`
      : `<div class="who">로봇 합체 퍼즐 ${lv}<small>${this.i + 1}/${QN}</small></div>`;
    const stars = (n, cls = 'st') => `<span class="grp">${Array.from({ length: n }, () => `<span class="it ${cls}">${SVG.star}</span>`).join('')}</span>`;
    const balloons = (n, popFrom = 99) => `<span class="grp">${Array.from({ length: n }, (_, k) => `<span class="it bal ${k >= popFrom ? 'pop' : ''}">${BALLOON(BCOL[k % 5])}</span>`).join('')}</span>`;
    const QM = '<span class="qm">?</span>';
    let pic, eq;
    switch (q.kind) {
      case 'count': pic = stars(q.n); eq = `별은 ${QM} 개`; break;
      case 'frame':
        pic = `<span class="tf">${Array.from({ length: 10 }, (_, k) => `<span class="cell">${k < q.n ? '<span class="it dot"></span>' : ''}</span>`).join('')}</span>`;
        eq = `점은 ${QM} 개`; break;
      case 'add': pic = `${stars(q.a)}<b class="op">+</b>${stars(q.b, 'st2')}`; eq = `${q.a} <b>+</b> ${q.b} <b>=</b> ${QM}`; break;
      case 'sub': pic = balloons(q.a, q.a - q.b); eq = `${q.a} <b>−</b> ${q.b} <b>=</b> ${QM}`; break;
      case 'miss': pic = `${stars(q.a)}<b class="op">+</b><span class="grp slot"><span class="qbox">?</span></span>`; eq = `${q.a} <b>+</b> ${QM} <b>=</b> ${q.c}`; break;
      case 'take': pic = balloons(q.a); eq = `${q.a} <b>−</b> ${QM} <b>=</b> ${q.c}`; break;
      case 'seq':
        pic = `<span class="train">${q.s.map(v => `<span class="car">${v}</span>`).join('<i class="lk"></i>')}<i class="lk"></i><span class="car q">?</span></span>`;
        eq = `다음 숫자는 ${QM}`; break;
      case 'more':
        pic = `<span class="rows"><span class="grp row r1">${Array.from({ length: q.x }, () => `<span class="it st2">${SVG.star}</span>`).join('')}</span><span class="grp row r2">${Array.from({ length: q.y }, () => `<span class="it st">${SVG.star}</span>`).join('')}</span></span>`;
        eq = `파랑이 ${QM} 개 더 많아요`; break;
      case 'dice': pic = DIE(q.n); eq = `눈은 ${QM} 개`; break;
      case 'dice2': pic = `${DIE(q.a)}<b class="op">+</b>${DIE(q.b, 'b')}`; eq = `눈은 모두 ${QM} 개`; break;
      case 'hat': pic = hatPic(q); eq = `${q.a} <b>+</b> ${q.b} <b>=</b> ${QM}`; break;
      case 'hatm': pic = hatPic(q); eq = `${q.a} <b>−</b> ${q.b} <b>=</b> ${QM}`; break;
    }
    const ch = q.choices.map(v => `<button data-v="${v}"><i>${v}</i></button>`).join('');
    const two = G.players.length === 2;
    const tip = !two ? (TOUCH ? '맞는 숫자를 눌러요' : '맞는 숫자 키를 눌러요') : TOUCH ? `${p.kid.name} 대원 쪽 숫자를 눌러요` : `숫자 키로 고르고, ${p.kid.name} 대원이 ${p.side ? '오른쪽' : '왼쪽'} 키를 콩!`;
    el.classList.toggle('sideR', two && TOUCH && p.side === 1);
    const replay = q.kind === 'hat' || q.kind === 'hatm' ? `<button class="replay" aria-label="다시 보기"><svg viewBox="0 0 100 100"><path d="M50 18a32 32 0 1 1-30 21" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><path d="M8 30l14 14 14-16z" fill="currentColor"/></svg></button>` : '';
    el.innerHTML = `${head}<div class="q">${pic}${replay}</div><div class="eq">${eq}</div><div class="ch">${ch}</div><div class="tip" id="qTip">${tip}</div>`;
    el.querySelectorAll('button[data-v]').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); unlock(); this.select(+b.dataset.v); }));
    const rb = el.querySelector('button.replay'); if (rb) rb.addEventListener('pointerdown', e => { e.stopPropagation(); unlock(); this.replayHat(); });
  },
  answer(v) {
    if (this.lock || this.done || !this.q) return;
    const btn = $('quiz').querySelector(`button[data-v="${v}"]`);
    if (btn && btn.classList.contains('x')) return;   // 이미 틀린 보기
    const p = this.who();
    if (Voice.cur && Voice.cur.key === this.q.key) Voice.stop();   // 답을 정했으면 아직 읽던 문제는 끊는다(r27)
    this.playHat();
    $('quiz').querySelectorAll('.ch button.sel').forEach(b => b.classList.remove('sel'));
    $('qTip').classList.remove('go');
    if (v === this.q.ans) {
      this.lock = true;
      if (btn) btn.classList.add('ok');
      const qm = $('quiz').querySelector('.qm'); if (qm) { qm.textContent = v; qm.classList.add('done'); }
      SFX.select(); SFX.sparkle();
      // 첫 번에 맞히면 별 3개, 두 번째면 1개
      const bonus = this.wrong === 0 ? 3 : this.wrong === 1 ? 1 : 0;
      if (bonus) { G.stars += bonus; UI.setCounts(); flyToHud(V(ROBO_X, 2.2, 0.5), 'star', bonus); }
      $('qTip').textContent = this.wrong === 0 ? '첫 번에 정답! 별 +3' : bonus ? '정답! 별 +1' : '정답!';
      say('quiz_right' + (1 + (this.i % 2)));
      if (LV.note(p.kid, this.wrong === 0, G.playId) && p.lv < 4) {
        p.lv++; LV.set(p.kid, p.lv); this.lvUp = true;
        const b = $('qLv'); if (b) { b.textContent = `레벨 ${p.lv}`; b.classList.add('up'); }
        say('quiz_levelup', {}, { interrupt: false });
      }
      this.log.push({ kid: p.kid.id, kind: this.q.kind, ans: this.q.ans, wrong: this.wrong, lv: p.lv });
      REC.quiz(p, this.q, this.wrong, this.q.lv);
      this.B.attachPart(this.i);
      this.i++;
      this.wait = this.B.t + (this.lvUp ? 3.2 : 2.2);
    } else {
      this.wrong++; SFX.bump();
      if (btn) { btn.classList.remove('no'); void btn.offsetWidth; btn.classList.add('no', 'x'); }
      if (this.wrong === 1) { say('quiz_retry'); $('qTip').textContent = '다시 생각해 봐요'; }
      else if (this.wrong === 2) {
        say(COUNT_HINT.includes(this.q.kind) ? 'quiz_wrong2' : 'quiz_hint'); this.hint();
        $('qTip').textContent = '힌트를 봐요';
        if (p.lv > 1) { p.lv--; LV.set(p.kid, p.lv); }
      } else { const b = $('quiz').querySelector(`button[data-v="${this.q.ans}"]`); if (b) b.classList.add('glow'); }
    }
  },
  // 두 번 틀리면 문제 종류에 맞는 힌트를 보여 준다
  hint() {
    const q = this.q, el = $('quiz');
    const count = items => items.forEach((it, k) => setTimeout(() => { if (this.q !== q) return; it.classList.add('hl'); it.setAttribute('data-n', k + 1); SFX.tap(k % 6); }, 350 + k * 450));
    if (COUNT_HINT.includes(q.kind)) count([...el.querySelectorAll('.q .it')].filter(it => !it.classList.contains('pop')));
    else if (q.kind === 'miss') {
      const slot = el.querySelector('.slot');
      slot.innerHTML = Array.from({ length: q.ans }, () => `<span class="it ghost">${SVG.star}</span>`).join('');
      count([...slot.querySelectorAll('.it')]);
    } else if (q.kind === 'take') {
      const its = [...el.querySelectorAll('.q .it')].slice(q.c);
      its.forEach(it => it.classList.add('pop'));
      count(its);
    } else if (q.kind === 'seq') {
      el.querySelectorAll('.lk').forEach((lk, k) => setTimeout(() => { if (this.q !== q) return; lk.setAttribute('data-d', (q.d > 0 ? '+' : '−') + Math.abs(q.d)); SFX.tap(k); }, 300 + k * 500));
    } else if (q.kind === 'hat' || q.kind === 'hatm') {
      // 모자를 투명하게 해서 속에 있는 별을 하나씩 센다
      const box = el.querySelector('.hatbox'); box.classList.add('peek');
      count([...box.querySelectorAll('.inside .it')]);
    } else if (q.kind === 'more') {
      const r1 = [...el.querySelectorAll('.r1 .it')], r2 = [...el.querySelectorAll('.r2 .it')];
      r1.slice(0, q.y).concat(r2).forEach(it => it.classList.add('gone'));
      count(r1.slice(q.y));
    }
  },
  nag() { if (this.B.t - (this.lastNag || -9) > 5) { this.lastNag = this.B.t; say('quiz_digit'); } },
  update() {
    if (this.wait && this.B.t > this.wait) {
      this.wait = 0;
      if (this.i >= QN) { this.done = true; UI.show('quiz', false); }
      else this.next();
    }
    // 소리를 껐거나 음성이 없으면 문제 음성을 기다리지 않고 모자 그림을 시작한다
    if (!this.done && this.B.t - this.askedAt > 1.2 && (Voice.idle() || this.B.t - this.askedAt > 15)) this.playHat();
    if (!this.done && !this.lock && this.B.t - this.askedAt > 14) { this.askedAt = this.B.t; say(this.q.key); }
    // 숫자를 골라 놓고 기다리면 한 번 더 알려 준다
    if (!this.done && !this.lock && this.sel != null && this.B.t - this.selAt > 7) { this.selAt = this.B.t - 0.3; say('quiz_confirm', {}, { interrupt: false }); }
  },
};
// 단계 메달: 부딪힌 횟수(한 사람 평균)로 1~3개
function medalOf(hits, n) { const h = hits / n; return h <= 1 ? 3 : h <= 3 ? 2 : 1; }
function showMedal(stage, title) {
  const n = G.players.length, hits = G.players.reduce((a, p) => a + (p.hits || 0), 0), m = medalOf(hits, n);
  G.medals = G.medals || {}; G.medals[stage] = m; REC.hits(stage);
  const el = $('medal');
  el.innerHTML = `<div class="ttl">${title}</div><div class="row">${[0, 1, 2].map(i => `<span class="m ${i < m ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.35}s">${SVG.medal}</span>`).join('')}</div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(showMedal._t); showMedal._t = setTimeout(() => el.classList.remove('on'), 3400);
  for (let i = 0; i < m; i++) SFX.star && setTimeout(() => SFX.star(), 300 + i * 350);
  say('medal_' + m);
  return m;
}

/* ==================================================================== */
/* 3단계(r23, r24): 졸병 추격. 덧셈·뺄셈으로 졸병이 숨은 집과 층을 찾는다      */
/* ==================================================================== */
// 집 찾기(r23): 집 열 채가 1번부터 10번까지 한 줄로 서 있다(옆으로 누운 수직선). 졸병이 S번 집에 들어갔다가 뒷길로 b칸 옮겨 숨는다.
// 층 찾기(r24): 10층 건물이 서 있다(위로 선 수직선). 졸병이 S층 발코니에 나왔다가 안에서 b층 올라가거나 내려가 숨는다.
// 한 번 누를 때마다 한 칸(한 층)씩 가며 세고(이어 세기), 맞는 곳에서 문을 두드린다. 틀려도 벌은 없고 처음 자리로 돌아간다.
// 둘이 할 때는 문제마다 한 아이가 옮기고 다른 아이가 두드린다. 혼자 할 때는 맞는 곳에서 기다리면 두드린다.
// 한 판에 집 찾기 CONFIG.chaseRounds문제 뒤에 층 찾기 CONFIG.floorRounds문제를 잇는다.
// 문제를 바꾸면 HTML 대사 목록(ch_*·fl_*)도 맞춘다. "2번 집"은 "이번 집"으로 들려 출발 자리로 쓰지 않는다.
const CH_N = 10, CH_D = 1.5, CH_Z = -2.0, CH_TZ = 0.8;
const chX = n => (n - (CH_N + 1) / 2) * CH_D;
const FL_X = chX(CH_N) + 10, FL_H = 1.0, FL_W = 2.6, FL_D = 1.6, FL_DOOR = -0.62;   // 건물 자리, 층 높이, 발코니 문 위치
const FL_KX = FL_X + 0.66, FL_KZ = CH_Z + FL_D / 2 + 0.78, FL_BZ = CH_Z + FL_D / 2 + 0.18;   // 리프트(아이들) 자리, 발코니에 서는 자리
const flY = n => (n - 1) * FL_H;
// [출발 자리, 칸 수]. 레벨은 아이 수학 레벨(1~4)을 그대로 쓴다. 뺄셈(뒤로·아래로 가기)은 레벨 3부터
const CH_POOL = {
  add: {
    1: [[1, 2], [3, 1], [3, 2], [1, 3], [4, 1], [1, 1]],
    2: [[3, 3], [4, 2], [5, 2], [4, 3], [6, 2], [5, 3], [7, 2]],
    3: [[4, 4], [5, 4], [6, 3], [3, 5], [6, 4]],
    4: [[4, 6], [3, 6], [4, 5], [5, 5], [3, 7]],
  },
  sub: {
    3: [[5, 2], [6, 2], [7, 3], [8, 2], [6, 3]],
    4: [[9, 4], [10, 3], [8, 5], [10, 5], [7, 4], [9, 3]],
  },
};
const HOUSE_COL = ['#ff9db0', '#ffbe7a', '#ffe38a', '#a6e596', '#8adfd6', '#8fc4ff', '#b3a6ff', '#e6a6ff', '#ffa6d6', '#ffb08f'];
const H_GEO = {
  wall: new THREE.BoxGeometry(1.2, 1.6, 1.2), roof: new THREE.ConeGeometry(1.02, 0.75, 4), frame: new THREE.BoxGeometry(0.7, 1.08, 0.04),
  hole: new THREE.PlaneGeometry(0.56, 0.98), door: new THREE.BoxGeometry(0.56, 0.98, 0.05), knob: new THREE.SphereGeometry(0.045, 12, 8), win: new THREE.CircleGeometry(0.15, 24),
};
const T_GEO = {
  wall: new THREE.BoxGeometry(FL_W, FL_H - 0.06, FL_D), frame: new THREE.BoxGeometry(0.62, 0.8, 0.04), hole: new THREE.PlaneGeometry(0.5, 0.72),
  door: new THREE.BoxGeometry(0.5, 0.72, 0.05), ledge: new THREE.BoxGeometry(0.95, 0.07, 0.4), roof: new THREE.ConeGeometry(2.0, 1.1, 4), lift: new THREE.BoxGeometry(1.5, 0.1, 0.62),
};
const H_DARK = new THREE.MeshBasicMaterial({ color: '#1a1030' });
const HOUSE_TEX = {};
function houseTex(n) {
  if (HOUSE_TEX[n]) return HOUSE_TEX[n];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.beginPath(); g.arc(128, 128, 116, 0, PI * 2); g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 16; g.strokeStyle = '#1b3f8a'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b3f8a';
  g.font = `900 ${n >= 10 ? 130 : 164}px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif`; g.fillText(String(n), 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (HOUSE_TEX[n] = t);
}
// 장난감 집: 벽·지붕·문(경첩으로 열린다)·지붕 위 번호판
function makeHouse(n) {
  const g = new THREE.Group(), col = HOUSE_COL[n - 1];
  const wall = new THREE.Mesh(H_GEO.wall, Wd.toy(col, { rough: 0.55, coat: 0.3 })); wall.position.y = 0.8; wall.castShadow = true; wall.receiveShadow = true;
  const roof = new THREE.Mesh(H_GEO.roof, Wd.toy('#e8524f', { rough: 0.5, coat: 0.4, flat: true })); roof.rotation.y = PI / 4; roof.position.y = 1.975; roof.castShadow = true;
  const frame = new THREE.Mesh(H_GEO.frame, Wd.toy('#ffffff', { rough: 0.5 })); frame.position.set(0, 0.54, 0.6);
  const hole = new THREE.Mesh(H_GEO.hole, H_DARK); hole.position.set(0, 0.51, 0.625);
  const hinge = new THREE.Group(); hinge.position.set(-0.28, 0.02, 0.655);
  const door = new THREE.Mesh(H_GEO.door, Wd.toy('#8a5a3c', { rough: 0.6, coat: 0.2 })); door.position.set(0.28, 0.49, 0);
  const knob = new THREE.Mesh(H_GEO.knob, Wd.toy('#ffcf3a', { metal: 0.6, rough: 0.25 })); knob.position.set(0.47, 0.47, 0.04);
  hinge.add(door, knob);
  const win = new THREE.Mesh(H_GEO.win, Wd.toy('#fff3c0', { rough: 0.2, emissive: '#ffe9a0', ei: 0.5 })); win.position.set(0, 1.33, 0.602);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: houseTex(n), transparent: true })); sign.position.set(0, 2.9, 0.1); sign.scale.setScalar(0.95);
  g.add(wall, roof, frame, hole, hinge, win, sign);
  g.userData = { hinge, sign, open: 0, want: 0, glow: false, s0: 0.95 };
  return g;
}
// 10층 장난감 건물(r24): 층마다 색이 다른 블록, 발코니 문(경첩), 왼쪽에 층 번호판
function makeTower() {
  const g = new THREE.Group(), floors = [];
  for (let n = 1; n <= CH_N; n++) {
    const f = new THREE.Group(); f.position.y = flY(n);
    const wall = new THREE.Mesh(T_GEO.wall, Wd.toy(HOUSE_COL[n - 1], { rough: 0.55, coat: 0.3 })); wall.position.y = FL_H / 2; wall.castShadow = true; wall.receiveShadow = true;
    const frame = new THREE.Mesh(T_GEO.frame, Wd.toy('#ffffff', { rough: 0.5 })); frame.position.set(FL_DOOR, 0.44, FL_D / 2);
    const hole = new THREE.Mesh(T_GEO.hole, H_DARK); hole.position.set(FL_DOOR, 0.42, FL_D / 2 + 0.025);
    const hinge = new THREE.Group(); hinge.position.set(FL_DOOR - 0.25, 0.06, FL_D / 2 + 0.055);
    const door = new THREE.Mesh(T_GEO.door, Wd.toy('#8a5a3c', { rough: 0.6, coat: 0.2 })); door.position.set(0.25, 0.36, 0);
    const knob = new THREE.Mesh(H_GEO.knob, Wd.toy('#ffcf3a', { metal: 0.6, rough: 0.25 })); knob.position.set(0.42, 0.36, 0.04);
    hinge.add(door, knob);
    const ledge = new THREE.Mesh(T_GEO.ledge, Wd.toy('#ffffff', { rough: 0.45 })); ledge.position.set(FL_DOOR, 0.035, FL_D / 2 + 0.2); ledge.castShadow = true;
    const win = new THREE.Mesh(H_GEO.win, Wd.toy('#fff3c0', { rough: 0.2, emissive: '#ffe9a0', ei: 0.5 })); win.position.set(0.66, 0.5, FL_D / 2 + 0.002); win.scale.setScalar(1.25);
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: houseTex(n), transparent: true })); sign.position.set(-FL_W / 2 - 0.55, 0.5, 0.4); sign.scale.setScalar(0.8);
    f.add(wall, frame, hole, hinge, ledge, win, sign);
    f.userData = { hinge, sign, open: 0, want: 0, glow: false, s0: 0.8 };
    g.add(f); floors.push(f);
  }
  const roof = new THREE.Mesh(T_GEO.roof, Wd.toy('#e8524f', { rough: 0.5, coat: 0.4, flat: true })); roof.rotation.y = PI / 4; roof.scale.set(1, 1, 0.68); roof.position.y = CH_N * FL_H + 0.52; roof.castShadow = true;
  g.add(roof);
  g.userData.floors = floors;
  return g;
}
// 아이들이 타는 리프트(층 찾기): 한 번 누르면 한 층 오르내린다
function makeLift() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(T_GEO.lift, Wd.toy('#ffffff', { rough: 0.3, coat: 1 })); top.position.y = 0.05; top.castShadow = true;
  const glow = new THREE.Mesh(T_GEO.lift, new THREE.MeshStandardMaterial({ color: '#45c8ff', emissive: '#2aa8ff', emissiveIntensity: 1.2 })); glow.scale.set(1.04, 0.4, 1.06); glow.position.y = 0.0;
  g.add(top, glow);
  return g;
}
// 바닥 화살표(r28): 위 단서 띠의 화살표와 같은 모양·색. 한 번 누를 때마다 지나온 칸 사이에 하나씩 놓인다
const STEP_TEX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.moveTo(10, 46); g.lineTo(64, 46); g.lineTo(64, 18); g.lineTo(118, 64); g.lineTo(64, 110); g.lineTo(64, 82); g.lineTo(10, 82); g.closePath();
  g.fillStyle = '#ffd23b'; g.fill(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#1b3f8a'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const CH_ARROW = '<svg viewBox="0 0 100 100"><path d="M10 38h44V14l38 36-38 36V62H10z" fill="currentColor" stroke="#1b3f8a" stroke-width="7" stroke-linejoin="round"/></svg>';
// 이번 판에 할 문제 차례(r27). 기본은 판마다 집 찾기와 층 찾기를 번갈아 한쪽만 한다(한 판을 줄이려고)
function chasePlan(peek) {
  const nh = Math.max(0, CONFIG.chaseRounds | 0), nf = Math.max(0, CONFIG.floorRounds | 0), m = CONFIG.chaseMode || 'alternate';
  const H = Array(nh).fill('house'), F = Array(nf).fill('floor');
  if (m === 'both') return [...H, ...F];
  if (m === 'house') return H;
  if (m === 'floor') return F;
  let next = Store.get('chase_next', 'house');
  if (next === 'floor' ? !nf : !nh) next = next === 'floor' ? 'house' : 'floor';
  if (!peek) Store.set('chase_next', next === 'house' ? 'floor' : 'house');
  return next === 'floor' ? F : H;
}
const Chase = {
  enter() {
    REC.mark('chase');
    setSky('morning'); prewarm(-60, 90);
    setupTeams(true);
    const two = G.players.length === 2;
    this.houses = Array.from({ length: CH_N }, (_, i) => { const h = add3(makeHouse(i + 1)); h.position.set(chX(i + 1), 0, CH_Z); return h; });
    this.tower = add3(makeTower()); this.tower.position.set(FL_X, 0, CH_Z);
    this.lift = add3(makeLift()); this.lift.visible = false;
    // 지금 있는 층을 노랗게 비추는 띠(아이 키가 한 층보다 커서 어느 층인지 헷갈리지 않게)
    this.band = add3(new THREE.Mesh(new THREE.PlaneGeometry(FL_W + 0.16, FL_H), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.42, depthWrite: false }))); this.band.visible = false;
    this.min = Wd.makeMinion(); slimShadows(this.min); add3(this.min.root);
    this.M = { x: chX(1) - 5, y: 0, z: -0.55, s: 1.45, st: 'walk', vis: true, yaw: PI / 2, from: 0, to: 0, dur: 1, inside: false };
    this.chest = add3(Wd.makeChest()); this.free = null;
    this.peek = Wd.BABIES.map(k => { const b = add3(Wd.makeBaby(k)); b.visible = false; return b; });
    this.freeKind = pickOne(Wd.BABIES); this.freeB = add3(Wd.makeBaby(this.freeKind)); this.freeB.visible = false; this.freeB.scale.setScalar(1.5);
    this.marks = []; this.pk = null;
    // r29: 하늘 단계 끝에서 고른 쪽(G.stage3)을 한다. 그냥 들어왔으면(시험) 예전처럼 번갈아
    const nh = Math.max(0, CONFIG.chaseRounds | 0) || 2, nf = Math.max(0, CONFIG.floorRounds | 0) || 2;
    this.plan = G.stage3 === 'house' ? Array(nh).fill('house') : G.stage3 === 'floor' ? Array(nf).fill('floor') : chasePlan();
    if (!this.plan.length) this.plan = ['house'];
    this.rounds = this.plan.length; this.round = 0; this.mode = this.plan[0]; this.cm = this.mode === 'floor' ? 1 : 0;
    this.used = new Set(); this.lastKind = null;
    this.stat = { n: 0, first: 0, bad: 0, over: 0 }; this.statF = { n: 0, first: 0, bad: 0, over: 0 };
    if (REC.cur) { if (this.plan.includes('house')) REC.cur.chase = this.stat; if (this.plan.includes('floor')) REC.cur.floor = this.statF; }
    this.pos = 1; this.tx = this.mode === 'floor' ? FL_KX : chX(1); this.ty = 0; this.hop0 = 0; this.mv = null; this.hops = 0; this.lastHop = -9; this.R = null;
    this.trav = false; this.run = false; this.landed = false; this.tx0 = 0;
    this.done = null; this.asked = 0; this.dwell = 0; this.popT = -9; this.nagT = -9; this.cEl = null; this.dEl = null;
    if (this.mode === 'floor') { this.M.x = FL_X + 6; this.lift.visible = true; }
    $('chase').innerHTML = '';
    Music.start('fly');
    UI.show('hudTop'); UI.setCounts();
    UI.card('3', '졸병을 찾아라', 'xenos');
    say(this.mode === 'floor' ? 'intro_floor' : 'intro_chase');   // r27: 층 찾기로 시작하면 그 소개만(도입을 7초 안으로)
    this.howto();
    this.set('wait');
  },
  get fl() { return this.mode === 'floor'; },
  slots() { return this.fl ? this.tower.userData.floors : this.houses; },
  line(id) { return (this.fl ? 'floor_' : 'chase_') + id; },
  howto() { sayOnce(this.line(G.players.length === 2 ? 'howto2' : 'howto1'), {}, { interrupt: false }); },
  set(st) { this.st = st; this.st0 = this.t; },
  // 집 찾기는 옆으로 통통 뛰어 한 칸, 층 찾기는 리프트가 한 층 오르내린다
  moveTo(n, dur = 0.26, h = 0.45) {
    const fl = this.fl;
    this.mv = { a0: fl ? this.ty : this.tx, a1: fl ? flY(n) : chX(n), t0: this.t, dur: fl ? Math.max(0.3, dur) : dur, h: fl ? 0 : h, fl };
    this.pos = n;
  },
  clearMarks() { for (const m of this.marks) del3(m); this.marks.length = 0; },
  clearSteps() { for (const m of this.steps || []) del3(m); this.steps = []; },
  // 한 칸(한 층) 갈 때마다 지나온 사이에 화살표를 놓는다(r28). 위 단서 띠의 화살표와 하나씩 짝이 된다
  addStep(from, to) {
    const m = add3(new THREE.Sprite(new THREE.SpriteMaterial({ map: STEP_TEX, transparent: true, depthWrite: false })));
    m.material.rotation = this.fl ? (to > from ? PI / 2 : -PI / 2) : to > from ? 0 : PI;
    if (this.fl) m.position.set(FL_X + FL_W / 2 + 0.45, (flY(from) + flY(to)) / 2 + 0.5, CH_Z + FL_D / 2 + 0.3);
    else m.position.set((chX(from) + chX(to)) / 2, 0.5, CH_TZ + 1.6);   // 아이들 발 앞쪽 보도에
    m.scale.setScalar(this.fl ? 0.7 : 1.0); m.userData.t0 = this.t;
    (this.steps = this.steps || []).push(m);
  },
  // 레벨 1(r28): 졸병이 옮겨 가는 칸마다 그 집(층)에서 먼지가 일고 번호판이 통 튄다
  puffAt(n) {
    const u = this.slots()[n - 1].userData; u.bump = this.t;
    const at = this.fl ? V(FL_X + FL_DOOR, flY(n) + 0.5, FL_BZ) : V(chX(n), 1.1, CH_Z + 0.75);
    dust(at, 10); sparkle(at, '#ffffff', 6, { speed: 1.5 });
  },
  // 두 번 틀리면 처음 자리부터 칸마다 숫자 표를 놓아 준다
  showMarks() {
    const R = this.R; if (this.marks.length) return;
    for (let i = 1; i <= R.b; i++) {
      const s = add3(new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(i, '#ff9f1c'), transparent: true }))), n = R.S + R.dir * i;
      s.scale.setScalar(0.62);
      if (this.fl) s.position.set(FL_X + FL_W / 2 + 1.2, flY(n) + 0.5, CH_Z + 0.5); else s.position.set(chX(n), 0.42, CH_TZ + 1.25);
      s.userData.y0 = s.position.y; this.marks.push(s);
    }
  },
  // 다음 문제로. 집 찾기에서 층 찾기로 바뀌면 먼저 건물로 옮겨 간다
  next() { if (this.plan[this.round] !== this.mode) this.set('travel'); else this.startRound(); },
  startRound() {
    const two = G.players.length === 2, mover = G.players[this.round % G.players.length], knocker = two ? G.players[(this.round + 1) % 2] : mover;
    const lv = LV.get(mover.kid), tag = this.fl ? 'fl' : 'ch';
    let kinds = Object.keys(CH_POOL).filter(k => CH_POOL[k][lv]);
    if (kinds.length > 1 && this.lastKind) kinds = kinds.filter(k => k !== this.lastKind);
    const kind = pickOne(kinds), pool = CH_POOL[kind][lv], fresh = pool.filter(it => !this.used.has(tag + kind + it));
    const [S, b] = pickOne(fresh.length ? fresh : pool), dir = kind === 'add' ? 1 : -1;
    this.used.add(tag + kind + [S, b]); this.lastKind = kind;
    this.R = { kind, S, b, dir, T: S + dir * b, mover, knocker, wrong: 0, lv, key: `${tag}_${kind}_${S}_${b}`, shown: 0, in: false, out: 0, solved: false };
    this.hops = 0; this.clearMarks(); this.clearSteps(); for (const h of this.slots()) h.userData.glow = false;
    const M = this.M; M.st = 'walk'; M.y = 0; M.s = 1.45;
    if (this.fl) {
      // 층 찾기: 건물 1층 문으로 뛰어 들어간 뒤 S층 발코니에 잠깐 나온다
      M.z = -0.3; M.vis = !M.inside; M.x = clamp(M.x, FL_X - 8, FL_X + 8);
      M.from = M.x; M.to = FL_X + FL_DOOR; M.dur = M.inside ? 0.1 : Math.max(0.6, Math.abs(M.to - M.from) / 10);
    } else {
      M.vis = true; M.z = -0.55; M.x = clamp(M.x, chX(1) - 5, chX(CH_N) + 5);
      M.from = M.x; M.to = chX(S); M.dur = Math.max(0.7, Math.abs(M.to - M.from) / 10);
    }
    this.set('show'); this.renderHud(); UI.show('chase');
    voicePrep([this.R.key]);
    if (two) say(this.line('turn'), { kid: mover.kid }, { interrupt: false });
  },
  hopSound(i) { if (this.fl) tone(784 + i * 40, 0.14, { type: 'sine', vol: 0.2 }); else tone(170, 0.1, { type: 'sine', to: 90, vol: 0.3 }); SFX.tap(i % 6); },
  press(side) {
    if (this.st !== 'ask') return;
    if (G.players.length === 2) { const p = playerOf(side); if (!p) return; if (p === this.R.mover) this.hop(); else this.knock(); }
    else if (side === -1) this.knock();   // 혼자 할 때 스페이스바는 바로 똑똑(r27)
    else this.hop();
  },
  // 혼자 할 때 화면 오른쪽 아래 "똑똑" 단추(r27). 기다리면 저절로 두드리는 것은 그대로 둔다
  knockBtn(on) {
    if (on && !this.kb) {
      const b = this.kb = document.createElement('button'); b.id = 'knockBtn'; b.innerHTML = `<i>${SVG.tap}</i><span>똑똑</span>`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlock(); this.knock(); });
      document.body.appendChild(b);
    }
    if (this.kb) { this.kb.classList.toggle('on', on); this.kb.classList.toggle('ready', on && this.hops > 0 && !this.mv); }
  },
  exit() { if (this.kb) { this.kb.remove(); this.kb = null; } },
  // 한 칸(한 층) 가기. 끝을 넘어가면 처음 자리로 돌아온다
  hop() {
    const R = this.R, t = this.t;
    if (this.mv || t - this.lastHop < 0.22) return;
    const n = this.pos + R.dir;
    this.lastHop = t;
    if (n < 1 || n > CH_N) { this.clearSteps(); (this.fl ? this.statF : this.stat).over++; this.hops = 0; this.moveTo(R.S, 0.55, 0.9); SFX.bump(); say(this.line('over')); this.renderHud(); return; }
    if (Voice.cur && Voice.cur.key === R.key) Voice.stop();   // 움직이기 시작했으면 아직 읽던 문제는 끊고 세기를 들려준다(r27)
    this.addStep(this.pos, n);
    this.hops++; this.moveTo(n); if (this.fl) SFX.charge(Math.min(1, this.hops / 7)); else SFX.jump(); this.popT = t;
    say('num_w_' + Math.min(10, this.hops), {}, { interrupt: true });
    this.renderHud();
  },
  knock() {
    if (this.st !== 'ask' || this.mv) return;
    if (this.hops === 0) { if (this.t - this.nagT > 3) { this.nagT = this.t; SFX.tap(0); } return; }
    this.dwell = 0; this.kn = 0; this.set('knock');
  },
  // 문 앞(안쪽)과 문 밖에 서는 자리
  doorAt(n) { return this.fl ? V(FL_X + FL_DOOR, flY(n) + 0.07, FL_BZ) : V(chX(n), 0, -0.4); },
  right() {
    const R = this.R, M = this.M, at = this.doorAt(R.T), st = this.fl ? this.statF : this.stat;
    this.slots()[R.T - 1].userData.want = 1;
    M.vis = true; M.inside = false; M.x = at.x; M.y = at.y; M.z = this.fl ? at.z : CH_Z + 0.2; M.st = 'ko'; M.yaw = 0; M.s = this.fl ? 0.85 : 1.45;
    const bonus = R.wrong === 0 ? 3 : R.wrong === 1 ? 1 : 0;
    st.n++; if (R.wrong === 0) st.first++;
    if (bonus) { G.stars += bonus; UI.setCounts(); flyToHud(V(at.x, at.y + 1.4, 0), 'star', bonus); }
    SFX.select(); SFX.sparkle(); SFX.hit(); starBurst(V(at.x, at.y + 0.9, at.z + 0.3), 22); hitStop(0.06); shake(0.16);
    ring(this.fl ? V(at.x, at.y + 0.5, at.z + 0.3) : V(at.x, 0.06, CH_TZ), '#ffe14d', 2.2, 0.45, this.fl);
    say('chase_right' + (1 + this.round % 2));
    R.solved = true; this.clearMarks(); this.last = this.round + 1 >= this.rounds; this.landed = false;
    this.set('right'); this.renderHud(); UI.prompt();
  },
  wrong() {
    const R = this.R;
    R.wrong++; (this.fl ? this.statF : this.stat).bad++; this.slots()[this.pos - 1].userData.want = 1;
    this.pk = { b: this.peek[(this.stat.bad + this.statF.bad - 1) % this.peek.length], n: this.pos, back: false };
    SFX.bump(); say('baby_nothere');
    this.set('wrong'); UI.prompt();
  },
  finish() {
    this.done = this.t; SFX.fanfare(); confetti(V(this.free.x, 3.2, 0.4), 70);
    G.stars += 5; G.saved++; UI.setCounts(); (G.babies = G.babies || []).push(this.freeKind);
    flyToHud(V(this.free.x, 1, this.free.z), 'star', 5); flyToHud(V(this.free.x, 1, this.free.z), 'baby', 1);
    G.players.forEach(p => { p.hits = this.stat.bad + this.statF.bad; });   // 메달: 틀리게 두드린 횟수로 정한다
    showMedal('chase', '3단계 메달'); say('chase_end', {}, { interrupt: false });
    $('chase').innerHTML = ''; UI.show('chase', false);
    this.set('end');
  },
  renderHud() {
    const R = this.R, el = $('chase'); if (!R) { el.innerHTML = ''; return; }
    const two = G.players.length === 2, unit = this.fl ? '층' : '번';
    const tile = (v, cls = '') => `<span class="hs ${cls}">${v}<small>${unit}</small></span>`;
    // 화살표는 칸 수만큼 보여 주고, 한 번 누를 때마다 하나씩 노랗게 켠다(r28: r27은 틀린 뒤에만 켜서 "화살표 하나 = 한 칸"이 안 보였다)
    const nAr = this.st === 'show' ? R.shown : R.b, onN = R.solved ? R.b : this.st === 'show' ? 0 : Math.min(this.hops, R.b);
    const ars = Array.from({ length: nAr }, (_, i) => `<i class="ar${i < onN ? ' on' : ''}">${CH_ARROW}</i>`).join('');
    const q = R.solved ? tile(R.T, 'ok') : '<span class="hs q">?</span>';
    const turn = two ? `<div class="turn"><span class="face sm" style="${faceStyle(R.mover.kid)}"></span><b>${this.fl ? '한 층씩' : '한 칸씩'}</b><span class="face sm" style="${faceStyle(R.knocker.kid)}"></span><b>똑똑</b></div>` : '';
    const eq = R.solved ? `<div class="eq">${R.S} ${R.dir > 0 ? '+' : '−'} ${R.b} = ${R.T}</div>` : '';
    el.classList.toggle('sub', R.dir < 0); el.classList.toggle('floor', this.fl);
    el.innerHTML = `${turn}<div class="clue">${tile(R.S)}${ars}${q}</div>${eq}`;
  },
  // 머리 위 숫자(지금까지 간 칸 수)와 혼자 할 때의 기다림 고리
  labels() {
    const box = $('labels');
    if (!this.cEl || !this.cEl.isConnected) {
      this.cEl = document.createElement('div'); this.cEl.className = 'lab chn'; this.cEl.innerHTML = '<b></b>'; box.appendChild(this.cEl);
      this.dEl = document.createElement('div'); this.dEl.className = 'lab chd'; box.appendChild(this.dEl);
    }
    const on = (this.st === 'ask' || this.st === 'knock') && this.hops > 0;
    this.cEl.style.display = on ? '' : 'none';
    if (on) {
      const s = toScreen(this.fl ? V(FL_KX + 1.25, this.ty + 1.55, FL_KZ) : V(this.tx, this.hop0 + 2.6, CH_TZ)); this.cEl.style.left = s.x + 'px'; this.cEl.style.top = s.y + 'px';
      const b = this.cEl.firstChild; if (b.textContent !== String(this.hops)) b.textContent = this.hops;
      this.cEl.classList.toggle('big', this.t - this.popT < 0.25);
    }
    const dw = this.st === 'ask' && this.dwell > 0;
    this.dEl.style.display = dw ? '' : 'none';
    if (dw) {
      const s = toScreen(this.fl ? V(FL_X + FL_DOOR, this.ty + 0.45, FL_BZ) : V(this.tx, 1.15, CH_Z + 0.7)); this.dEl.style.left = s.x + 'px'; this.dEl.style.top = s.y + 'px';
      this.dEl.style.background = `conic-gradient(#ffd23b ${Math.round(this.dwell * 360)}deg, rgba(255,255,255,.5) 0)`;
    }
    UI.show('labels');
  },
  // 졸병이 집에 들어가거나(집 찾기) 건물에 들어가 S층 발코니에 나왔다가 들어가는(층 찾기) 장면. 끝나면 묻는다
  show(k, t) {
    const R = this.R, M = this.M, d = M.dur;
    let th;
    if (!this.fl) {
      if (k < d) { M.x = lerp(M.from, M.to, k / d); M.yaw = M.to >= M.from ? PI / 2 : -PI / 2; M.st = 'walk'; return; }
      const j = k01((k - d - 0.15) / 0.4);
      M.x = M.to; M.yaw = PI; M.z = lerp(-0.55, CH_Z + 0.2, j); M.y = Math.sin(PI * j) * 0.35; M.vis = j < 1;
      this.houses[R.S - 1].userData.want = k < d + 0.75 ? 1 : 0;
      if (!R.in && j >= 1) { R.in = true; SFX.pop(); if (this.pos !== R.S) this.moveTo(R.S, 0.5, 0.5); }
      th = d + 1.3;
    } else {
      const F = this.tower.userData.floors;
      if (k < d) { if (!M.inside) { M.x = lerp(M.from, M.to, k / d); M.yaw = M.to >= M.from ? PI / 2 : -PI / 2; M.st = 'walk'; } return; }
      if (!M.inside) {
        const j = k01((k - d - 0.1) / 0.35);
        M.x = M.to; M.yaw = PI; M.z = lerp(-0.3, FL_BZ, j); M.y = Math.sin(PI * j) * 0.3; M.vis = j < 1;
        F[0].userData.want = j < 1 ? 1 : 0;
        if (j >= 1) { M.inside = true; SFX.pop(); }
        return;
      }
      // 여기부터는 건물 안. d0: 안에 들어간 때부터 센 시간
      if (R.d0 == null) R.d0 = k;
      const q = k - R.d0, at = this.doorAt(R.S), u = F[R.S - 1].userData;
      u.want = q > 0.3 && q < 1.75 ? 1 : 0;
      M.vis = q > 0.45 && q < 1.6; M.s = 0.85; M.st = 'walk'; M.yaw = Math.sin(q * 9) * 0.5; M.x = at.x; M.y = at.y; M.z = at.z;
      if (R.out === 0 && q > 0.45) { R.out = 1; SFX.pop(); }
      if (!R.in && q > 1.6) { R.in = true; SFX.pop(); if (this.pos !== R.S) this.moveTo(R.S, 0.6); }
      th = R.d0 + 2.3;
    }
    const i = Math.floor((k - th) / 0.5);
    if (k >= th && i + 1 > R.shown && R.shown < R.b) { R.shown++; this.hopSound(R.shown); this.renderHud(); if (R.lv <= 1) this.puffAt(R.S + R.dir * R.shown); }
    if (k > th + R.b * 0.5 + 0.35) { this.set('ask'); this.renderHud(); say(R.key, {}, { interrupt: false }); sayOnce(this.line('arrow'), {}, { interrupt: false }); this.asked = t; this.lastHop = t; }
  },
  update(dt) {
    const t = this.t, k = t - this.st0, R = this.R, M = this.M, two = G.players.length === 2;
    let fl = this.fl;
    if (this.st === 'wait') { if ((k > 1.4 && Voice.idle()) || k > 12) this.startRound(); }   // 안내가 끝난 뒤 첫 문제(r27)
    else if (this.st === 'travel') {
      // 집 찾기가 끝나고 층 찾기 건물로 옮겨 간다: 졸병이 먼저 달려가 1층 문으로 들어가고 아이들이 따라간다
      const D = 2.4, j = k01(k / D);
      if (!this.trav) { this.trav = true; this.tx0 = this.tx; M.vis = true; M.st = 'walk'; M.yaw = PI / 2; M.y = 0; M.z = -0.3; M.s = 1.45; M.x = clamp(M.x, chX(1), FL_X - 9); M.from = M.x; say('intro_floor'); $('chase').innerHTML = ''; }
      const mj = k01(k / 1.5), ej = k01((k - 1.5) / 0.35);
      M.x = lerp(M.from, FL_X + FL_DOOR, mj);
      if (mj >= 1) { M.yaw = PI; M.z = lerp(-0.3, FL_BZ, ej); M.y = Math.sin(PI * ej) * 0.3; M.vis = ej < 1; this.tower.userData.floors[0].userData.want = ej < 1 ? 1 : 0; if (ej >= 1) M.inside = true; }
      this.cm = easeInOut(j); this.tx = lerp(this.tx0, FL_KX, easeInOut(j)); this.run = j < 1;
      if (j >= 1) { this.run = false; this.mode = 'floor'; this.pos = 1; this.ty = 0; this.tx = FL_KX; this.lift.visible = true; this.howto(); this.set('wait'); this.st0 = t - 0.6; }
    }
    else if (this.st === 'show') this.show(k, t);
    else if (this.st === 'ask') {
      if (Voice.idle() && t - this.asked > 12 && t - this.lastHop > 5) { this.asked = t; say(R.key, {}, { interrupt: false }); }
      if (!two && this.hops > 0 && !this.mv) { this.dwell = k01((t - this.lastHop - 1.2) / 2.0); if (this.dwell >= 1) this.knock(); }
      else this.dwell = 0;
      if (two && this.hops > 0 && t - this.lastHop > 7 && t - this.nagT > 9) { this.nagT = t; say(this.line('nag')); }
      const u = fl ? '층' : '칸', w = fl ? '층' : '집';
      const side = fl ? ' side' : '';
      this.knockBtn(!two);
      if (two) UI.prompt(this.hops ? 'tap' : 'jump', this.hops ? `맞는 ${w}이면 ${R.knocker.kid.name} 대원이 똑똑!` : `${R.mover.kid.name} 대원, 한 ${u}씩 가요!`, (this.hops ? 'go' : '') + side);
      else UI.prompt(this.hops ? 'tap' : 'jump', this.hops ? `맞으면 ${TOUCH ? '똑똑 단추' : '스페이스로 똑똑'}, 기다려도 돼요` : `${TOUCH ? '화면을 ' : ''}한 번 누르면 한 ${u}!`, side + (this.kb ? ' kb' : ''));
    } else if (this.st === 'knock') {
      this.knockBtn(false);
      if (this.kn === 0 && k > 0.08) { this.kn = 1; tone(230, 0.06, { type: 'square', vol: 0.12, filter: 900 }); }
      if (this.kn === 1 && k > 0.3) { this.kn = 2; tone(230, 0.06, { type: 'square', vol: 0.12, filter: 900 }); }
      if (k > 0.6) { if (this.pos === R.T) this.right(); else this.wrong(); }
    } else if (this.st === 'right') {
      this.knockBtn(false);
      // 문이 열리고 졸병이 깜짝 놀라 튀어나온다. 층 찾기에서는 발코니에서 뛰어내려 달아난다
      const at = this.doorAt(R.T), runTo = (fl ? FL_X : chX(CH_N)) + 7;
      if (k < 1.3) { M.st = 'ko'; if (!fl) { const j = k01(k / 0.35); M.z = lerp(CH_Z + 0.2, -0.4, j); M.y = Math.sin(PI * j) * 0.7; } }
      else {
        const j = fl ? k01((k - 1.3) / 0.45) : 1;
        if (fl && j < 1) { M.st = 'ko'; M.y = lerp(at.y, 0, j * j); M.z = lerp(at.z, -0.3, j); M.s = lerp(0.85, 1.45, j); }
        else {
          if (!this.landed) { this.landed = true; if (fl) { SFX.land(); dust(V(M.x, 0.05, -0.3), 8); M.z = -0.3; M.s = 1.45; } }
          if (this.last && !this.free) {
            this.free = fl ? { x: FL_X + 2.5, z: 0.4 } : { x: chX(R.T) + (R.T >= CH_N ? -0.8 : 0.8), z: 0.1 };
            SFX.land(); dust(V(this.free.x, 0.05, this.free.z), 8); if (fl && this.pos !== 1) this.moveTo(1, 0.8);
          }
          M.st = 'walk'; M.yaw = PI / 2; M.y = 0; M.x += 11 * dt; M.vis = M.x < runTo;
        }
      }
      if (k > 2.0) this.slots()[R.T - 1].userData.want = 0;
      if (this.last && k > (fl ? 2.3 : 1.7) && this.free) this.finish();
      else if (!this.last && k > 2.6) { this.round++; this.next(); }
    } else if (this.st === 'wrong') {
      // 빈집·빈 층: 아기 동물이 얼굴을 내밀고 "여기 아니에요"
      const P = this.pk, at = this.doorAt(P.n);
      if (k < 1.5) {
        P.b.visible = true; P.b.rotation.y = Math.sin(k * 5) * 0.4;
        if (fl) { P.b.scale.setScalar(1.25); P.b.position.set(at.x, at.y + 0.36 + Math.abs(Math.sin(k * 6)) * 0.08, at.z); }
        else { P.b.scale.setScalar(1.7); P.b.position.set(at.x, 0.5 + Math.abs(Math.sin(k * 6)) * 0.12, lerp(CH_Z + 0.3, CH_Z + 0.85, ease(k / 0.3))); }
      } else if (!P.back) {
        P.back = true; P.b.visible = false; this.slots()[P.n - 1].userData.want = 0;
        this.moveTo(R.S, 0.5, 0.6); this.hops = 0; this.clearSteps(); this.renderHud();
        if (R.wrong === 1) say(this.line('wrong'), {}, { interrupt: false });
        else { say(this.line('hint'), {}, { interrupt: false }); this.showMarks(); if (R.wrong >= 3) this.slots()[R.T - 1].userData.glow = true; }
      }
      if (k > 2.1) { this.set('ask'); this.lastHop = t; this.asked = t; }
    } else if (this.st === 'end') {
      // 되찾은 상자가 열리고 아기 동물이 나온다. 졸병은 제노스에게 달아난다
      M.st = 'walk'; M.yaw = PI / 2; M.x += 9 * dt; M.vis = M.x < (fl ? FL_X : chX(CH_N)) + 7;
      this.chest.userData.lid.rotation.x = -1.9 * ease((k - 0.3) / 0.5);
      const b = this.freeB; b.visible = k > 0.55;
      if (b.visible) { b.position.set(this.free.x, 0.5 + Math.abs(Math.sin((k - 0.55) * 5)) * 0.5, this.free.z + 0.25); b.rotation.y = Math.sin(t * 3) * 0.5; }
      if (talkDone(t - this.done, 3.8, 10)) go(nextOr(Battle));
    }
    fl = this.fl;   // 옮겨 가기가 방금 끝났으면 여기서부터 층 찾기 자리로 그린다
    // 팀 옮기기
    if (this.mv) {
      const m = this.mv, j = k01((t - m.t0) / m.dur), v = lerp(m.a0, m.a1, easeInOut(j));
      if (m.fl) this.ty = v; else this.tx = v;
      this.hop0 = Math.sin(PI * j) * m.h;
      if (j >= 1) { this.mv = null; this.hop0 = 0; if (m.fl) SFX.tap(2); else { dust(V(this.tx, 0.05, CH_TZ), 4); SFX.land(); G.players.forEach(p => p.kidA.bump(-2)); } }
    }
    const face = R ? R.dir : 1, joy = this.st === 'right' || this.st === 'end', cm = this.cm;
    G.players.forEach((p, i) => {
      let x, y, z;
      if (fl) { x = FL_KX + (two ? (i ? 0.36 : -0.36) : 0); y = this.ty + 0.1; z = FL_KZ; }
      else { x = this.tx + (two ? (i ? 0.5 : -0.5) : -0.48); y = this.hop0; z = CH_TZ; }   // 문을 가리지 않게 문 옆에 선다
      if (this.st === 'travel') z = lerp(CH_TZ, FL_KZ, cm);
      p.x = x; p.y = y; p.z = z; p.kidA.at(x, y, z); p.kidA.g.visible = true;
      if (!p.kidA.sv && !p.kidA.sq) p.kidA.g.scale.setScalar(lerp(KID_S, 1.05, cm));   // 층 찾기에서는 조금 작게(한 층 높이에 가깝게)
      if (this.st === 'knock') p.kidA.set('attack', fl ? -PI / 2 - 0.55 : PI + (i ? 0.3 : -0.3), { atk: k01(k / 0.5) });
      else if (joy) p.kidA.set('cheer', i ? -0.15 : 0.15);
      else if (this.st === 'travel' && this.run) p.kidA.set('run', RUN_YAW);
      else if (!fl && this.hop0 > 0.02) p.kidA.set('jump', face * (PI / 2 - 0.75), { jump: 'apex' });
      else p.kidA.set('hero', fl ? -0.45 : face * 0.5);
      const low = y < 0.4;
      p.blob.visible = low; p.blob.position.set(x, 0.035, z); p.blob.scale.setScalar(1.25 * (1 - 0.3 * k01(y)));
      // 짝꿍은 집 줄 양 끝(집 찾기), 건물 양옆(층 찾기)에서 응원한다
      const hx = lerp(i ? chX(CH_N) + 1.3 : chX(1) - 1.3, FL_X + (i ? 3.1 : -3.1), cm), hz = lerp(CH_TZ - 0.2, 0.4, cm);
      p.heroA.at(hx, 0, hz).set(joy ? 'cheer' : this.st === 'travel' && this.run ? 'run' : 'idle', this.st === 'travel' && this.run ? RUN_YAW : i ? -0.55 : 0.55);
      p.blobH.visible = true; p.blobH.position.set(hx, 0.035, hz); p.blobH.scale.setScalar(1.15);
    });
    this.lift.position.set(FL_KX, this.ty, FL_KZ);
    this.band.visible = this.lift.visible && (this.st === 'ask' || this.st === 'knock' || this.st === 'show' && R && R.in);
    this.band.position.set(FL_X, this.ty + FL_H / 2, CH_Z + FL_D / 2 + 0.012);
    const mr = this.min.root; mr.visible = M.vis; mr.scale.setScalar(M.s); mr.position.set(M.x, M.y, M.z); mr.rotation.y = M.st === 'ko' ? k * 11 : M.yaw; Wd.poseMinion(this.min, M.st, t);
    // 별 상자: 졸병이 머리 위로 들고 다닌다. 마지막에 떨어뜨린다
    if (this.free) { this.chest.visible = true; this.chest.scale.setScalar(0.85); this.chest.position.set(this.free.x, 0, this.free.z); this.chest.rotation.y = 0; }
    else { this.chest.visible = M.vis; this.chest.scale.setScalar(0.55 * M.s / 1.45); this.chest.position.set(M.x, M.y + 1.22 * M.s / 1.45, M.z); this.chest.rotation.y = mr.rotation.y; }
    const cur = (this.st === 'ask' || this.st === 'knock') && !this.mv ? this.slots()[this.pos - 1] : null;   // 지금 서 있는 집·층은 번호판을 키운다
    for (const h of this.houses.concat(this.tower.userData.floors)) {
      const u = h.userData; u.open = lerp(u.open, u.want, Math.min(1, dt * 12)); u.hinge.rotation.y = -u.open * 2.0;
      const bump = u.bump != null && t - u.bump < 0.35 ? 1 + 0.35 * Math.sin(PI * (t - u.bump) / 0.35) : 1;
      u.sign.scale.setScalar(u.s0 * bump * (u.glow ? 1.18 + 0.14 * Math.sin(t * 8) : h === cur ? (this.hops === 0 && this.st === 'ask' ? 1.25 + 0.1 * Math.sin(t * 6) : 1.25) : 1));
    }
    (this.steps || []).forEach(m => { const a = k01((t - m.userData.t0) / 0.2); m.material.opacity = a; });
    this.marks.forEach((m, i) => { m.position.y = m.userData.y0 + Math.abs(Math.sin(t * 4 - i * 0.6)) * 0.12; });
    // 카메라: 집 찾기는 집 열 채와 양 끝 짝꿍이, 층 찾기는 1층부터 지붕까지 다 보이는 거리
    const tanH = Math.tan(BASE_FOV * PI / 360);
    const hx = this.st === 'travel' ? this.tx0 * 0.1 : fl ? 0 : this.tx * 0.1;
    // r27: 양 끝 짝꿍(집 줄 밖 1.3칸, 집보다 2.6 앞)까지 몸 전체가 들어오는 거리. r26은 집 줄만 맞춰 짝꿍이 가장자리에서 잘렸다
    const distH = Math.max(11.5, (chX(CH_N) + 3.0) / (tanH * camera.aspect), (chX(CH_N) + 2.3 + Math.abs(hx)) / (tanH * camera.aspect) + 2.6), distF = Math.max(6.2 / tanH, 4.6 / (tanH * camera.aspect));
    // 층 찾기(r27): 조금 물러나 낮게 보아 건물 양옆 짝꿍의 발까지 들어오게 한다
    camTo(V(lerp(hx, FL_X + 0.1, cm), lerp(3.5, 5.0, cm), CH_Z + lerp(distH, distF * 1.1, cm)), V(lerp(hx, FL_X + 0.1, cm), lerp(1.3, 4.85, cm), CH_Z + 0.6), t === 0);
    cam.k = 4;
    this.labels();
  },
};

/* ==================================================================== */
/* 3단계(r29): 졸병을 잡아라. 구멍에서 튀어나오는 졸병을 직접 눌러 잡는다(두더지 잡기)  */
/* ==================================================================== */
// 구멍 여섯 개가 한 줄로 있다. 폰·마우스는 튀어나온 졸병을 직접 누르고, 키보드는 자기 쪽 키를 누르면 자기 쪽에 나온 졸병을 잡는다.
// 둘이 할 때는 왼쪽 구멍 셋이 첫째, 오른쪽 셋이 둘째 아이 몫이다. 놓쳐도 벌은 없다. 가끔 금빛 졸병(별 3개)이 나온다.
// 판마다 집 찾기 → 층 찾기 → 졸병 잡기를 돌아가며 한다(stage3Pick, CONFIG.stage3).
// r30: 구멍 여섯을 앞줄 셋·뒷줄 셋으로 엇갈려 놓는다(폰에서 누를 자리가 넓다). 둘이 하면 왼쪽 셋·오른쪽 셋이 각자 짝꿍 색 테두리
const WH_Z = 0.4, WH_UP = 0.05, WH_DOWN = -1.15;
const WH_POS = [[-3.5, -0.8], [-2.1, 0.8], [-0.7, -0.8], [0.7, 0.8], [2.1, -0.8], [3.5, 0.8]];   // [x, z 차이] 뒷줄(-)·앞줄(+)
const WH_GEO = { hole: new THREE.CircleGeometry(0.62, 40), rim: new THREE.TorusGeometry(0.64, 0.08, 10, 40), hit: new THREE.SphereGeometry(0.92, 12, 8) };
const WH_HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });
const WH_RAY = new THREE.Raycaster();
function makeHole(col) {
  const g = new THREE.Group();
  const hole = new THREE.Mesh(WH_GEO.hole, new THREE.MeshBasicMaterial({ color: '#1a1030' })); hole.rotation.x = -PI / 2; hole.position.y = 0.025; hole.renderOrder = 2;
  const rim = new THREE.Mesh(WH_GEO.rim, col ? Wd.toy(col, { rough: 0.3, coat: 0.8, emissive: col, ei: 0.25 }) : Wd.toy('#c9ced8', { metal: 0.5, rough: 0.3 })); rim.rotation.x = -PI / 2; rim.position.y = 0.04; rim.receiveShadow = true;
  g.add(hole, rim);
  return g;
}
// 3단계 고르기(r29): 판마다 집 찾기 → 층 찾기 → 졸병 잡기 차례로. CONFIG.stage3: 'rotate'(기본), 'chase'(찾기만), 'whack'(잡기만)
function stage3Pick() {
  const m = CONFIG.stage3 || 'rotate';
  if (m === 'whack') { G.stage3 = 'whack'; return Whack; }
  if (m === 'chase') { G.stage3 = null; return chasePlan(true).length ? Chase : Battle; }
  const order = ['house', 'floor', 'whack'];
  const i = (Store.get('stage3_i', 0) | 0) % order.length;
  Store.set('stage3_i', (i + 1) % order.length);
  G.stage3 = order[i];
  return G.stage3 === 'whack' ? Whack : Chase;
}
const Whack = {
  enter() {
    REC.mark('whack');
    setSky('morning'); prewarm(-30, 30);
    setupTeams(true);
    const two = G.players.length === 2;
    this.holes = WH_POS.map(([x, dz], i) => {
      const side = two ? (x < 0 ? 0 : 1) : 0, z = WH_Z + dz;
      const g = add3(makeHole(two ? G.players[side].hero.color : null)); g.position.set(x, 0, z);
      const rig = Wd.makeMinion(); slimShadows(rig); add3(rig.root); rig.root.scale.setScalar(1.6); rig.root.position.set(x, WH_DOWN, z);
      const hit = add3(new THREE.Mesh(WH_GEO.hit, WH_HIT_MAT)); hit.position.set(x, 0.7, z + 0.2);
      return { i, x, z, side, g, rig, hit, st: 'down', t0: 0, y: WH_DOWN, upFor: 1.5, gold: false, spin: 0 };
    });
    this.goldMat = Wd.toy('#ffcf3a', { metal: 0.6, rough: 0.25, emissive: '#ffb300', ei: 0.35 });
    this.score = G.players.map(() => 0); this.total = 0; this.spawned = 0;
    this.T = CONFIG.whackSeconds || 24; this.startAt = null; this.next = 0; this.done = null; this.lastSide = 1; this.atk = [-9, -9];
    this.cool = [-9, -9]; this.shots = [];
    this.stat = { n: 0, hit: 0, gold: 0 }; if (REC.cur) REC.cur.whack = this.stat;
    Music.start('whack');
    UI.show('hudTop'); UI.setCounts();
    UI.card('3', '졸병을 잡아라', 'tap');
    say('intro_whack');
    sayOnce(TOUCH ? 'whack_howto_t' : two ? 'whack_howto2' : 'whack_howto1', {}, { interrupt: false });
    this.renderHud();
  },
  exit() { UI.header(''); },
  renderHud() {
    const left = this.startAt == null ? this.T : Math.max(0, Math.ceil(this.T - (this.t - this.startAt)));
    const who = G.players.map((p, i) => `<span class="face sm" style="${faceStyle(p.kid)}"></span><b>${this.score[i]}</b>`).join('&nbsp;&nbsp;&nbsp;');
    UI.header(`${who}<small class="whT">${this.done == null ? left : ''}</small>`);
    this._hud = this.score.join(',') + '|' + left;
  },
  // 폰·마우스: 누른 자리에 튀어나온 졸병이 있으면 잡는다. 이 장면에서는 화면 반쪽 누르기를 쓰지 않는다
  click(x, y) {
    if (this.startAt == null || this.done != null) return true;
    camera.updateMatrixWorld();
    WH_RAY.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    const up = this.holes.filter(h => h.st === 'rise' || h.st === 'up');
    for (const h of up) h.hit.updateMatrixWorld();
    const hits = WH_RAY.intersectObjects(up.map(h => h.hit), false);
    if (hits.length) this.whack(up.find(h => h.hit === hits[0].object));
    else SFX.tap(0);
    return true;
  },
  // 키보드: 자기 쪽(혼자면 아무 쪽)에 다 올라온 졸병 가운데 가장 먼저 나온 것을 잡는다.
  // r30: 올라오는 순간(rise)은 잡히지 않고, 헛누름 뒤 0.45초는 누름을 받지 않는다(마구 두드리기로 다 잡히지 않게)
  press(side) {
    if (this.startAt == null || this.done != null) return;
    const two = G.players.length === 2, s = two ? Math.max(0, side) : 0, t = this.t;
    if (t < this.cool[s]) return;
    const mine = this.holes.filter(h => h.st === 'up' && (!two || h.side === side)).sort((a, b) => a.t0 - b.t0);
    if (mine.length) this.whack(mine[0]); else { this.cool[s] = t + 0.45; SFX.tap(0); }
  },
  whack(h) {
    if (!h) return;
    const t = this.t, pi = h.side, p = G.players[pi] || G.players[0];
    h.st = 'ko'; h.t0 = t;
    const n = h.gold ? 3 : 1;
    this.score[pi]++; this.total++; this.stat.hit++; if (h.gold) this.stat.gold++;
    G.stars += n; UI.setCounts();
    const pos = V(h.x, 1.0, h.z + 0.3);
    flyToHud(pos, 'star', n); starBurst(pos, h.gold ? 24 : 12, { speed: 4 });
    SFX.pop(); SFX.hit(); hitStop(0.04); shake(0.1); ring(V(h.x, 0.06, h.z), h.gold ? '#ffe14d' : '#ffffff', 1.6, 0.35);
    this.atk[pi] = t; p.kidA.bump(3);
    // 아이 손에서 하트(금 졸병이면 별빛)가 날아가 맞힌다
    const m = add3(Wd.makeHeartShot(h.gold ? '#ffd23b' : p.hero.glow || '#ff5fa8', 0.3));
    this.shots.push({ m, t0: t, from: V(p.x + (p.x < 0 ? 0.4 : -0.4), 1.1, p.z), to: V(h.x, 0.95, h.z + 0.2), gold: h.gold });
    if (Math.random() < 0.35) say('whack_yay' + (1 + Math.floor(Math.random() * 3)));
    this.renderHud();
  },
  screenOf(h) { camera.updateMatrixWorld(); return toScreen(V(h.x, 0.7, h.z + 0.2)); },   // 시험용(봇)
  spawn() {
    const two = G.players.length === 2, t = this.t;
    // 둘이 할 때는 양쪽에 번갈아 낸다(공평하게)
    let side = two ? 1 - this.lastSide : 0;
    let free = this.holes.filter(h => h.st === 'down' && (!two || h.side === side));
    if (!free.length && two) { side = 1 - side; free = this.holes.filter(h => h.st === 'down' && h.side === side); }
    if (!free.length) return;
    this.lastSide = side;
    const h = pickOne(free);
    const k = k01((t - this.startAt) / this.T);   // 뒤로 갈수록 조금 빨리 들어간다
    h.st = 'rise'; h.t0 = t; h.upFor = rand(1.5, 2.0) - 0.4 * k; h.gold = Math.random() < 0.12;
    h.rig.root.traverse(o => { if (o.isMesh) { if (!o.userData.mat0) o.userData.mat0 = o.material; o.material = h.gold && o.userData.mat0 !== WH_HIT_MAT && o.userData.mat0.color && o.userData.mat0.color.getHex() === 0x6cc957 ? this.goldMat : o.userData.mat0; } });
    this.spawned++; this.stat.n++;
    tone(520, 0.08, { type: 'sine', to: 780, vol: 0.12 });
  },
  update(dt) {
    const t = this.t, two = G.players.length === 2;
    // 안내가 끝나면(길어도 6초) 시작
    if (this.startAt == null && t > 1.2 && (Voice.idle() || t > 6)) { this.startAt = t; this.next = t + 0.4; }
    const playing = this.startAt != null && this.done == null && t - this.startAt < this.T;
    if (playing && t >= this.next) {
      const upNow = this.holes.filter(h => h.st !== 'down').length;
      if (upNow < (two ? 3 : 2)) this.spawn();
      this.next = t + rand(0.55, 0.95) * (two ? 0.8 : 1);
    }
    for (const h of this.holes) {
      const k = t - h.t0, r = h.rig.root;
      if (h.st === 'rise') { h.y = lerp(WH_DOWN, WH_UP, easeBack(k / 0.22)); if (k > 0.22) { h.st = 'up'; h.t0 = t; } }
      else if (h.st === 'up') { h.y = WH_UP + Math.abs(Math.sin(k * 7)) * 0.06; if (k > h.upFor) { h.st = 'sink'; h.t0 = t; } }
      else if (h.st === 'sink') { h.y = lerp(WH_UP, WH_DOWN, ease(k / 0.25)); if (k > 0.25) { h.st = 'down'; h.y = WH_DOWN; } }
      else if (h.st === 'ko') { h.y = WH_UP + Math.sin(PI * k01(k / 0.45)) * 0.8 - k01((k - 0.45) / 0.3) * 1.2; if (k > 0.75) { h.st = 'down'; h.y = WH_DOWN; } }
      r.position.set(h.x, h.y, h.z); r.visible = h.st !== 'down';
      r.rotation.y = h.st === 'ko' ? k * 14 : Math.sin(t * 2 + h.i) * 0.35;
      Wd.poseMinion(h.rig, h.st === 'ko' ? 'ko' : 'walk', t + h.i);
      if (h.st === 'up' && h.gold && Math.random() < 0.15) sparkle(V(h.x, 1.0, h.z), '#fff2a8', 1, { speed: 1 });
    }
    // 날아가는 하트: 0.16초에 걸쳐 살짝 포물선으로 날아가 맞힌 자리에서 터진다
    this.shots = this.shots.filter(s => {
      const k = (t - s.t0) / 0.16;
      if (k >= 1) { del3(s.m); FX.burst(s.to, 10, { tile: s.gold ? T.star : T.heart, color: s.gold ? ['#ffe14d', '#fff6b0'] : ['#ff9ce6', '#ffd1ec', '#ffffff'], size: 0.28, speed: 3.2, life: 0.5, k: 1.6 }); return false; }
      s.m.position.lerpVectors(s.from, s.to, k); s.m.position.y += Math.sin(PI * k) * 0.6;
      s.m.quaternion.copy(camera.quaternion); s.m.scale.setScalar(0.8 + k * 0.5);
      if (Math.random() < 0.7) FX.emit({ pos: s.m.position.clone(), vel: V(0, 0.3, 0), life: 0.3, size: 0.16, tile: T.spark, color: s.gold ? '#fff2a8' : '#ffd1ec', k: 1.5 });
      return true;
    });
    // 아이들은 양 끝에서 지켜보다가 잡을 때 팔을 휘두른다. r30: 카메라 쪽으로 더 돌려 얼굴이 보이게
    G.players.forEach((p, i) => {
      const x = two ? (i ? 5.0 : -5.0) : -5.0, yaw = (two && i) ? -(PI / 2 - 0.75) : PI / 2 - 0.75, kz = WH_Z + 1.9;
      p.x = x; p.y = 0; p.z = kz; p.kidA.at(x, 0, kz); p.kidA.g.visible = true;
      if (t - this.atk[i] < 0.35) p.kidA.set('attack', yaw, { atk: (t - this.atk[i]) / 0.35 });
      else p.kidA.set(this.done != null ? 'cheer' : 'hero', yaw);
      p.blob.visible = true; p.blob.position.set(x, 0.035, kz); p.blob.scale.setScalar(1.25);
      const hx = x + (two ? (i ? 0.6 : -0.6) : -0.6);
      p.heroA.at(hx, 0, WH_Z - 0.6).set(this.done != null ? 'cheer' : 'idle', yaw);
      p.blobH.visible = true; p.blobH.position.set(hx, 0.035, WH_Z - 0.6); p.blobH.scale.setScalar(1.15);
    });
    const left = this.startAt == null ? this.T : Math.max(0, Math.ceil(this.T - (t - this.startAt)));
    if (this._hud !== this.score.join(',') + '|' + left) this.renderHud();
    if (playing) UI.prompt('tap', TOUCH ? '튀어나온 졸병을 톡!' : two ? '내 쪽에 나오면 내 키를 콩!' : '나오면 콩! 마우스로 눌러도 돼요', 'go');
    // 끝: 시간이 다 되고 구멍이 다 비면
    if (this.done == null && this.startAt != null && t - this.startAt >= this.T && this.holes.every(h => h.st === 'down')) {
      this.done = t; UI.prompt(); SFX.fanfare(); confetti(V(0, 3.2, 0.5), 60);
      // 메달: 한 사람이 잡은 수로(10마리 이상 3개, 6마리 이상 2개)
      G.players.forEach((p, i) => { const s = this.score[i]; p.hits = s >= 10 ? 0 : s >= 6 ? 2 : 5; });
      showMedal('whack', '3단계 메달'); say('whack_end', {}, { interrupt: false });
      this.renderHud();
    }
    if (this.done != null && talkDone(t - this.done, 3.6, 9)) go(nextOr(Battle));
    const tanH = Math.tan(BASE_FOV * PI / 360), dz = Math.max(10.6, 6.6 / (tanH * camera.aspect) + 1.9);   // 양 끝 아이들(±5.0)까지 들어오는 거리
    camTo(V(0, 3.6, WH_Z + dz), V(0, 0.6, 0), t === 0);
    cam.k = 4;
  },
};

/* ==================================================================== */
/* r30: 자유 놀이 끝 화면                                                   */
/* ==================================================================== */
const FreeEnd = {
  enter() {
    REC.finish('win'); bankPlay();
    setSky('morning'); prewarm(-20, 20);
    Music.start('win'); SFX.fanfare();
    const n = G.players.length, xs = n === 2 ? [-2.1, -0.75, 0.75, 2.1] : [-0.55, 0.55];
    G.players.forEach((p, i) => {
      actor().use(p.suit).at(xs[i * 2 + (i ? 1 : 0)] ?? xs[0], 0, 0.5).set('cheer', i ? -0.15 : 0.15).g.scale.setScalar(KID_S);
      actor().use(p.ranger).at(xs[i * 2 + (i ? 0 : 1)] ?? xs[1], 0, -0.2).set('cheer', i ? -0.2 : 0.2);
    });
    UI.show('hudTop'); UI.setCounts();
    UI.header(`${FREE_KO[G.freeMode] || '놀이'} 끝! 별 ${G.stars}개`);
    const fe = $('freeEnd');
    fe.innerHTML = `<button class="bigb main" id="feAgain"><i>${ICON[(FREE_LIST.find(f => f[0] === G.freeMode) || [])[2]] || SVG.xenos}</i><span>한 번 더</span></button><button class="bigb" id="feOther"><i>${ICON.free}</i><span>다른 놀이</span></button><button class="bigb" id="feHome"><i>${ICON.go}</i><span>본부로</span></button>`;
    tapBtn($('feAgain'), () => this.press());
    tapBtn($('feOther'), () => { SFX.select(); Title.openFree = true; G.freeMode = null; go(Title); });
    tapBtn($('feHome'), () => { SFX.select(); G.freeMode = null; go(Title); });
    this.lastConf = 0;
    say('free_end', {}, { interrupt: false });
  },
  exit() { $('freeEnd').classList.remove('on'); $('freeEnd').innerHTML = ''; },
  update() {
    const t = this.t;
    camTo(V(0, 1.25, G.players.length === 2 ? 6.0 : 4.6), V(0, 1.15, 0), t === 0);
    if (t > 1.2) $('freeEnd').classList.add('on');
    if (t - this.lastConf > 1.6) { this.lastConf = t; confetti(V(rand(-2, 2), 3.2, 0.5), 30); }
  },
  press() { if (this.t < 1.5 || wipe) return; if (Day.left() <= 0) { go(Bye); return; } SFX.select(); startFree(); },
};

/* ==================================================================== */
/* r30: 아기 동물 도감과 놀이터                                              */
/* ==================================================================== */
const ZOO_RAY = new THREE.Raycaster();
// 도감 카메라(z 10.6)에서 깊이 z의 아기 동물이 몸째 보이는 x 반폭(r30 마감)
const zooHalfW = z => Math.min(3, Math.max(0.8, (10.6 - z) * Math.tan(camera.fov * Math.PI / 360) * camera.aspect - 0.75));
const Zoo = {
  enter() {
    setSky('morning'); prewarm(-20, 20);
    Music.start('fly');
    const have = ZooDB.get();
    this.babies = [];
    Wd.BABIES.forEach(kind => {
      const n = Math.min(3, have[kind] || 0);
      for (let j = 0; j < n; j++) {
        const b = add3(Wd.makeBaby(kind)); b.scale.setScalar(1.25);
        const z = rand(4.0, 6.4), hw = zooHalfW(z);
        const o = { b, kind, x: rand(-hw, hw), z, tx: 0, tz: 0, nextT: rand(0, 2), hopT: -9, ph: rand(0, 6) };
        o.tx = o.x; o.tz = o.z; b.position.set(o.x, 0.2, o.z);
        this.babies.push(o);
      }
    });
    const cards = Wd.BABIES.map(k => { const n = have[k] || 0; return `<div class="zc ${n ? '' : 'no'}"><i>${BABY_SVG[k]}</i>${n ? Wd.BABY_NAME[k] : '?'}<b>${n ? '×' + n : '아직'}</b></div>`; }).join('');
    $('zooUi').innerHTML = cards; $('zooUi').classList.add('on'); $('zooBack').classList.add('on');
    renderThemeRow(); $('themeRow').classList.add('on');
    const got = Wd.BABIES.filter(k => have[k]).length;
    UI.header(got ? `아기 동물 ${got} / ${Wd.BABIES.length} · 모은 별 ${totalStars()}` : '아직 구한 친구가 없어요');
    if (got) say('zoo_hello'); else say('lobby_hello');
  },
  exit() { $('zooUi').classList.remove('on'); $('zooBack').classList.remove('on'); $('themeRow').classList.remove('on'); },
  click(x, y) {
    camera.updateMatrixWorld();
    ZOO_RAY.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    const hits = ZOO_RAY.intersectObjects(this.babies.map(o => o.b), true);
    if (hits.length) {
      const o = this.babies.find(o => { let p = hits[0].object; while (p) { if (p === o.b) return true; p = p.parent; } return false; });
      if (o) this.hop(o, true);
    }
    return true;
  },
  hop(o, tap) {
    o.hopT = this.t;
    if (tap) {
      FX.burst(V(o.b.position.x, 1.0, o.b.position.z), 12, { tile: T.heart, color: ['#ff9ce6', '#ffd1ec', '#ffffff'], size: 0.3, speed: 3, life: 0.8, grav: 1, k: 1.6 });
      tone(880 + Wd.BABIES.indexOf(o.kind) * 110, 0.12, { type: 'sine', to: 1400, vol: 0.18 }); SFX.pop();
      if (Math.random() < 0.5) say('baby_thanks');
    }
  },
  update(dt) {
    const t = this.t;
    camTo(V(0, 1.9, 10.6), V(0, 0.5, 4.6), t === 0);
    for (const o of this.babies) {
      if (t > o.nextT) {
        o.nextT = t + rand(1.5, 3.5); o.tz = clamp(o.z + rand(-0.8, 0.8), 3.8, 6.6);
        // r30 마감: 화면 가장자리에서 몸이 잘리지 않게 그 깊이에서 보이는 폭 안에서만 걷는다(좁은 화면일수록 좁게)
        const hw = zooHalfW(o.tz);
        o.tx = clamp(o.x + rand(-1.4, 1.4), -hw, hw);
      }
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { o.x += dx / d * Math.min(d, dt * 0.8); o.z += dz / d * Math.min(d, dt * 0.8); o.b.rotation.y = Math.atan2(dx, dz); }
      const hk = (t - o.hopT) / 0.6, hop = hk < 1 ? Math.sin(PI * hk) * 0.9 : 0;
      const walk = d > 0.05 ? Math.abs(Math.sin(t * 9 + o.ph)) * 0.12 : 0;
      o.b.position.set(o.x, 0.2 + hop + walk, o.z);
      if (hk < 1) o.b.rotation.y += dt * 12;
    }
  },
  press() { const o = pickOne(this.babies.length ? this.babies : [null]); if (o) this.hop(o, true); },
};
tapBtn($('zooBack'), () => { SFX.tap(0); go(Title); });

/* ==================================================================== */
/* 마지막 단계: 제노스                                                     */
/* ==================================================================== */
const XPOS = V(8.6, 0, -0.6);
const ROBO_X = 4.4;
const ghostMat = new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.3, depthWrite: false });
function gooBall() {
  const g = new THREE.Group();
  const m = Wd.toy('#9b4fe0', { rough: 0.12, coat: 1, emissive: '#5a1f99', ei: 0.6 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), m));
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 2) * 0.04, 12, 8), m); b.position.set(Math.cos(i * 1.3) * 0.3, Math.sin(i * 2.1) * 0.3, Math.sin(i) * 0.3); g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const THREAT = ['windup', 'aim', 'summon', 'attack'];
const JUMP_NOW = 0.6;    // 공격이 도착하기 이 시간 안에 뛰면 피한다(점프 체공 약 0.69초). 이때 신호가 초록으로 바뀐다
// 공격 순서(r16): 쿵 → 끈적이 공 → 졸병 돌격 → 쿵쿵 두 번 → 공 두 개씩 → 빠른 쿵 → 졸병 돌격(빠르게) → 공 세 개씩, 그다음은 4번째부터 되풀이
const PATTERN = ['wave', 'goo', 'rush', 'wave2', 'goo2', 'fast', 'rush', 'goo3'];
const PAT_LOOP = 3;
const GOO_GAPS = { goo: [0], goo2: [0, 0.85], goo3: [0, 0.75, 1.3] };
const ATK_VOICE = { wave: 'battle_watch', goo: 'goo_warn', rush: 'minion_warn2', wave2: 'double_warn', goo2: 'goo_many', fast: 'fast_warn', goo3: 'goo_many' };
const RUSH_V = 4.4;       // 돌격 졸병 빠르기
const DIZZY_CAP = 0.25;   // 한 번 어지러울 때 깎을 수 있는 체력 비율(네 번쯤 공격을 피하면 끝난다. r26까지 0.17로 여섯 번)
// 합체 박자(r25): 판정 앞뒤 시간(초), 시작 전에 세는 박 수, 악보(L 왼쪽 아이, R 오른쪽 아이, B 큰 구슬, X 혼자 할 때, . 쉼)
const RH_WIN = 0.28, RH_LEAD = 4;
const RH_CHART = { 1: 'X.X.XX.XX.X.XXXB', 2: 'L.L.R.R.LRLRB.BB' };
const Battle = {
  enter() {
    REC.mark('boss');
    setSky('sunset');
    prewarm(-30, 40);
    setupTeams(true);
    G.players.forEach(p => { p.x = 1.6; p.atk = null; p.lastAtk = -9; p.buf = -9; p.dj = false; p.nowCue = false; });
    const X = xenos(); add3(X.root); X.root.position.copy(XPOS); X.root.scale.setScalar(2.0); X.root.rotation.y = -PI / 2 + 0.5; X.root.position.y = 0;
    this.hp = this.max = G.players.length === 2 ? CONFIG.battleHits2P : CONFIG.battleHits1P;
    this.st = 'intro'; this.st0 = 0; this.cycle = 0; this.hurt = -9; this.waves = []; this.shots = []; this.balls = []; this.stompQ = []; this.saidAtk = {};
    // 머리 위 신호: 빨강 '!'(기다려요) → 초록 '!'(지금 점프)
    this.signs = G.players.map(() => { const s = add3(Wd.makeSign('!', '#ff4f6a')); s.scale.setScalar(0.001); return s; });
    this.signsGo = G.players.map(() => { const s = add3(Wd.makeSign('!', '#2fbf4f')); s.scale.setScalar(0.001); return s; });
    Music.start('battle');
    UI.show('hudTop'); UI.setCounts();
    UI.show('boss'); $('bossFill').style.width = '100%';
    UI.card(chasePlan(true).length ? '4' : '3', '제노스를 막아라', 'xenos');
    say('intro_boss'); say('xenos_intro', {}, { interrupt: false }); sayOnce('battle_howto3', {}, { interrupt: false });
    this.robot = null; this.ghost = null; this.merged = false; this.beam = null; this.boomed = false; this.gooSaid = false; this.rushers = [];
    // 제노스 발밑 보라 마법진과 빛
    this.circle = add3(Wd.makeMagicCircle()); this.circle.position.set(XPOS.x, 0.03, XPOS.z); this.circle.scale.setScalar(6.5);
    this.plight = add3(new THREE.PointLight('#b06cff', 40, 14, 1.6)); this.plight.position.set(XPOS.x - 1.4, 2.4, XPOS.z + 2.8);   // r27: 배에서 조금 떨어뜨려 몸통이 하얗게 타지 않게
    grade.uniforms.vig.value = 0.46; bloom.strength = 0.5;   // 무대 느낌: 가장자리를 조금 더 어둡게, 빛 번짐을 조금 더
    // 구한 아기 동물들이 뒤에서 응원한다
    this.fans = (G.babies || []).slice(0, 6).map((k, i) => { const b = add3(Wd.makeBaby(k)); b.position.set(-0.6 - (i % 3) * 0.6, 0, (i < 3 ? 0.45 : -0.45)); b.rotation.y = PI / 2 - 0.4; return b; });
  },
  set(st) { this.st = st; this.st0 = this.t; },
  num(d) { if (this.st !== 'puzzle') return false; Quiz.select(d); return true; },
  press(side) {
    if (this.st === 'rhythm') { this.rhPress(side); return; }
    if (this.st === 'puzzle') { Quiz.confirm(side); return; }
    const p = playerOf(side);
    if (!p) return;
    if (this.st === 'final' || this.st === 'flee') return;
    if (this.st === 'dizzy') {
      if (this.t - p.lastAtk < 0.18) return;
      p.lastAtk = this.t; p.atk = this.t;
      this.shoot(p);
      return;
    }
    // 그 밖에는 점프: 땅이면 점프, 공중이면 2단 점프, 2단 점프까지 썼으면 착지하자마자 뛴다
    if (p.y <= 0.001) this.jump(p);
    else if (!airJump(p)) p.buf = this.t;
  },
  jump(p) { p.vy = JUMP_V; p.buf = -9; SFX.jump(); dust(V(p.x, 0.05, p.z), 5); p.kidA.bump(3.5); },
  shoot(p) {
    SFX.shoot();
    const a = add3(Wd.makeHeartShot('#ff5fa8', 0.2)); a.position.set(p.x + 0.3, 0.7, p.z);
    const b = add3(Wd.makePowerShot(p.hero, 0.26)); b.position.copy(p.heroA.g.position).add(V(0.3, 1.3, 0));
    this.shots.push({ m: a, from: a.position.clone(), t0: this.t }, { m: b, from: b.position.clone(), t0: this.t, power: true, hero: p.hero });
    p.heroAtk = this.t;
  },
  // 아이마다 가장 먼저 도착할 공격까지 남은 시간
  etaOf(p) {
    let e = Infinity;
    for (const w of this.waves) if (!w.hit.has(p)) e = Math.min(e, (Math.hypot(p.x - XPOS.x, p.z - XPOS.z) - w.r) / w.v);
    for (const b of this.balls) if (b.p === p) e = Math.min(e, b.t0 + 1.05 - this.t);
    for (const m of this.rushers) if (m.p === p && m.st === 'run') e = Math.min(e, Math.max(0, m.t0 - this.t) + (m.x - p.x - 0.45) / RUSH_V);
    return e;
  },
  showSigns(t, on) {
    let anyNow = false;
    this.signs.forEach((s, i) => {
      const p = G.players[i], g = this.signsGo[i];
      const eta = on ? this.etaOf(p) : Infinity, now = on && eta < JUMP_NOW && eta > -0.05;
      const air = p.y > 0.05;
      s.position.set(p.x + 0.1, 2.0 + Math.sin(t * 8) * 0.08, p.z); g.position.copy(s.position);
      s.scale.setScalar(on && !now ? 0.5 + Math.sin(t * 14) * 0.05 : 0.001);
      g.scale.setScalar(now && !air ? 0.72 + Math.sin(t * 22) * 0.08 : 0.001);
      if (now && !p.nowCue) { p.nowCue = true; SFX.tap(5); }
      if (!now) p.nowCue = false;
      if (now && !air) anyNow = true;
    });
    return anyNow;
  },
  // 도착 순간 판정: 공중에 있으면 피한다
  resolve(p) {
    if (p.y > 0.05) this.dodged(p); else hitPlayer(p, 'battle');
  },
  dodged(p) {
    REC.boss(p, 'dodge');
    G.stars++; UI.setCounts(); starTone(p); starBurst(V(p.x, p.y + 0.8, p.z), 12); flyToHud(V(p.x, 1, p.z), 'star', 1);
    // 피한 순간(r21): 아주 잠깐 느려지고 발밑에 짝꿍 색 고리, 휙 소리
    hitStop(0.1, 0.3); ring(V(p.x, 0.06, p.z), p.hero.glow, 2.0, 0.45); ring(V(p.x, p.y + 0.6, p.z), '#ffffff', 1.2, 0.3, true);
    tone(600, 0.16, { type: 'sine', to: 1500, vol: 0.12 }); p.kidA.bump(2.5);
    addCombo(p);
    if (Math.random() < 0.5) say('whack_yay2');
  },
  toDizzy() {
    this.cycle++; this.showSigns(this.t, false);
    this.dmg = 0; this.set('dizzy'); say('battle_now'); setTimeout(() => say('xenos_dizzy'), 900);
    hitStop(0.06); UI.flash(0.18); ring(V(XPOS.x - 0.4, 2.4, XPOS.z + 0.6), '#fff2a8', 3.2, 0.5, true);
  },
  // 다음 공격 고르기
  nextAttack() {
    const c = this.cycle, kind = PATTERN[c < PATTERN.length ? c : PAT_LOOP + (c - PAT_LOOP) % (PATTERN.length - PAT_LOOP)];
    this.atk = kind;
    if (!this.saidAtk[kind]) { this.saidAtk[kind] = true; say(ATK_VOICE[kind]); }
    this.set(kind.startsWith('goo') ? 'aim' : kind === 'rush' ? 'summon' : 'windup');
  },
  // 체력이 다 닳으면: 로봇 합체 퍼즐
  startPuzzle() {
    this.set('puzzle'); UI.prompt(); UI.show('boss', false); REC.mark('quiz');
    G.medals = G.medals || {}; G.medals.battle = medalOf(G.players.reduce((a, p) => a + (p.hits || 0), 0), G.players.length);
    const A = G.players[0].hero, B = (G.players[1] || G.players[0]).hero;
    const rig = makeRobot(A, B);
    this.robot = actor().use(rig).at(ROBO_X, 0, 0.3).set('hero', 0.35);
    const ghost = makeRobot(A, B);
    ghost.root.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } });
    this.ghost = actor().use(ghost).at(ROBO_X, 0, 0.3).set('hero', 0.35); this.ghost.phase = this.robot.phase;
    rig.root.traverse(o => { if (o.isMesh) o.visible = false; });
    const meshesOf = js => js.flatMap(j => j.children.filter(c => c.isMesh));
    this.parts = [
      { lead: [rig.legL.hp, rig.legR.hp], meshes: meshesOf([rig.hips, rig.legL.hp, rig.legL.kn, rig.legL.an, rig.legR.hp, rig.legR.kn, rig.legR.an]) },
      { lead: [rig.spine], meshes: meshesOf([rig.spine]) },
      { lead: [rig.armL.sh, rig.armR.sh], meshes: meshesOf([rig.armL.sh, rig.armL.el, rig.armL.hand, rig.armR.sh, rig.armR.el, rig.armR.hand]) },
      { lead: [rig.head], meshes: meshesOf([rig.head]) },
    ];
    this.partT = [null, null, null, null];
    say('puzzle_intro');
    Quiz.start(this);
  },
  attachPart(i) {
    const P = this.parts[i];
    P.meshes.forEach(m => { m.visible = true; });
    this.partT[i] = this.t;
    SFX.clank(); SFX.whoosh();
    G.shake = 0.12;
  },
  update(dt) {
    const t = this.t, X = xenos(), st = this.st, k = t - this.st0;
    // 무대 빛(r21): 힘을 모으면 밝아지고, 맞으면 번쩍, 어지러우면 깜빡인다
    if (this.plight) {
      const charge = st === 'windup' || st === 'aim' || st === 'summon' ? ease(k / 1.0) : 0;
      const hurt = k01(1 - (t - this.hurt) / 0.18);
      const to = st === 'dizzy' ? 22 + Math.sin(t * 14) * 10 : st === 'attack' ? 70 + 90 * k01(1 - k / 0.5) : 40 + charge * 95;
      this.plight.intensity = lerp(this.plight.intensity, to + hurt * 55, Math.min(1, dt * 14));
      this.plight.color.set(hurt > 0.01 ? '#ffd9f4' : '#b06cff');
      if (st === 'dizzy' || st === 'idle') X.root.scale.setScalar(2.0 * (1 + 0.035 * Math.sin(hurt * PI)));
    }
    // 제노스 상태
    if (st === 'intro') { Wd.poseXenos(X, 'idle', t); if (talkDone(t, 4, 14)) this.set('idle'); }
    else if (st === 'idle') {
      Wd.poseXenos(X, t - this.hurt < 0.25 ? 'hurt' : 'idle', t);
      if (k > (this.cycle ? 1.2 : 0.6)) { SFX.charge(0.2); this.nextAttack(); }
    } else if (st === 'windup') {
      // 몸을 부풀린다(뒤로 갈수록 짧아진다)
      const W = this.cycle >= 4 ? 0.85 : 1.1;
      Wd.poseXenos(X, 'windup', t, ease(k / W));
      if (k > W) {
        this.set('attack');
        this.stompQ = this.atk === 'wave2' ? [0, 0.95] : [0]; this.stompI = 0;
        this.waveV = this.atk === 'fast' ? 12 : 8.5;
      }
    } else if (st === 'aim') {
      // 끈적이 공: 팔을 들어 올렸다가 아이마다 정한 간격으로 던진다
      Wd.poseXenos(X, 'windup', t, ease(k / 0.9) * 0.7);
      if (k > 0.95) {
        const gaps = GOO_GAPS[this.atk] || [0];
        G.players.forEach((p, i) => gaps.forEach(gp => {
          const m = add3(gooBall()); m.visible = false;
          this.balls.push({ p, m, t0: t + gp + i * 0.3, from: V(XPOS.x - 1.0, 4.2, XPOS.z + 0.4), to: V(p.x, 0.35, p.z) });
        }));
        this.stompQ = []; this.stompI = 0;
        this.set('attack'); SFX.whoosh();
      }
    } else if (st === 'attack') {
      // 쿵: 정한 시각마다 발을 굴러 충격파를 보낸다
      const sq = this.stompQ, si = this.stompI;
      if (si < sq.length && k >= sq[si] - 0.05) {
        const e = (k - sq[si]) / 0.35;
        Wd.poseXenos(X, 'stomp', t, e);
        if (e >= 1) {
          this.stompI++;
          shake(0.4); camPunch(1.6); hitStop(0.04); SFX.boom(); dust(V(XPOS.x, 0.3, XPOS.z), 26);
          const w = add3(Wd.makeShockwave()); w.position.set(XPOS.x, 0.15, XPOS.z);
          this.waves.push({ m: w, r: 1.6, v: this.waveV, hit: new Set() });
        }
      } else Wd.poseXenos(X, si < sq.length ? 'windup' : this.balls.length ? 'windup' : 'idle', t, 0.5);
      if (this.stompI >= sq.length && !this.waves.length && !this.balls.length && this.rushers.every(m => m.st === 'done')) {
        this.rushers.forEach(m => del3(m.rig.root)); this.rushers = [];
        this.toDizzy();
      }
    } else if (st === 'summon') {
      // 졸병 돌격: 아이마다 졸병 둘이 차례로 달려온다. 가까이 왔을 때 점프하면 밟고 넘는다
      Wd.poseXenos(X, 'windup', t, ease(k / 0.9) * 0.6);
      if (k > 0.95) {
        const gap = this.cycle >= 5 ? 1.0 : 1.35;
        G.players.forEach((p, i) => { for (let n = 0; n < 2; n++) {
          const rig = Wd.makeMinion(); slimShadows(rig); add3(rig.root); rig.root.visible = false;
          rig.root.position.set(XPOS.x - 1.3, 0, p.z); rig.root.rotation.y = -PI / 2 + 0.35;
          this.rushers.push({ p, rig, x: XPOS.x - 1.3, t0: t + n * gap + i * 0.25, st: 'run', vy: 0 });
        } });
        this.stompQ = []; this.stompI = 0;
        this.set('attack'); SFX.whoosh();
      }
    } else if (st === 'dizzy') {
      Wd.poseXenos(X, t - this.hurt < 0.22 ? 'hurt' : 'dizzy', t);
      UI.prompt('tap', '지금 공격! 콩콩콩!', 'go');
      if (k > (CONFIG.dizzySeconds || 3.2)) { this.set('idle'); UI.prompt(); }
    } else if (st === 'puzzle') {
      Wd.poseXenos(X, 'tired', t);
      Quiz.update();
      this.parts.forEach((P, i) => {
        const pt = this.partT[i];
        const s = pt == null ? 1 : Math.max(0.001, easeBack((t - pt) / 0.5));
        P.lead.forEach(j => j.scale.setScalar(s));
        if (pt != null && t - pt < 0.5 && Math.random() < 0.8) sparkle(V(ROBO_X + rand(-0.8, 0.8), [0.8, 2.2, 2.6, 3.6][i] + rand(-0.4, 0.4), 0.6), '#fff2a8', 2, { speed: 2 });
      });
      if (Quiz.done) {
        this.ghost.g.visible = false;
        if (CONFIG.rhythm) this.startRhythm();
        else { UI.flash(0.8); SFX.transform(); confetti(V(ROBO_X, 3.5, 0.5), 60); say('final_merge'); this.set('final'); }
      }
    } else if (st === 'rhythm') this.rhythm(k, t);
    else if (st === 'final') this.finale(k, dt);
    else if (st === 'flee') {
      Wd.poseXenos(X, 'flee', t);
      X.root.rotation.y = PI / 2 - 0.3;
      X.root.position.x += 9 * dt; X.root.position.y = Math.abs(Math.sin(k * 6)) * 0.6 + k * 1.5;
      X.root.scale.setScalar(Math.max(0.6, 2.0 - k * 0.7));
      if (talkDone(k, 3, 8)) go(nextOr(Win));
    }
    // 충격파
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += w.v * dt; w.m.scale.set(w.r, w.r, w.v > 10 ? 2.2 : 1.6); w.m.material.opacity = 0.9 * (1 - k01((w.r - 10) / 4));
      let far = 0;
      for (const p of G.players) {
        const d = Math.hypot(p.x - XPOS.x, p.z - XPOS.z); far = Math.max(far, d);
        if (!w.hit.has(p) && w.r >= d) { w.hit.add(p); this.resolve(p); }
      }
      if (w.r > far + 1.2) { del3(w.m); this.waves.splice(i, 1); }
    }
    // 위험 신호와 안내
    if (THREAT.includes(this.st)) {
      const now = this.showSigns(t, true);
      UI.prompt('jump', now ? '지금 점프!' : '잘 보고 기다려요!', now ? 'go' : 'warn');
    }
    // 돌격 졸병: 도착 순간 공중이면 밟고(다시 튀어 오른다), 땅이면 부딪힌다
    for (const m of this.rushers) {
      if (t < m.t0 || m.st === 'done') continue;
      const R0 = m.rig.root; R0.visible = true;
      if (m.st === 'run') {
        m.x -= RUSH_V * dt; R0.position.x = m.x; Wd.poseMinion(m.rig, 'walk', t * 1.6);
        if (m.x <= m.p.x + 0.45) {
          const p = m.p;
          if (p.y > 0.05) { this.dodged(p); SFX.pop(); p.vy = Math.max(p.vy, 6); p.dj = false; starBurst(V(m.x, 0.8, p.z), 12); }
          else hitPlayer(p, 'battle');
          m.st = 'ko'; m.vy = 7;
        }
      } else if (m.st === 'ko') {
        m.vy -= 18 * dt; R0.position.x += 3 * dt; R0.position.y += m.vy * dt; R0.rotation.z += 10 * dt; Wd.poseMinion(m.rig, 'ko', t);
        if (R0.position.y < -1.5) { m.st = 'done'; R0.visible = false; }
      }
    }
    // 마법진·빛·응원
    if (this.circle) {
      this.circle.rotation.z = t * 0.4;
      const calm = this.st === 'puzzle' || this.st === 'rhythm' || this.st === 'final' || this.st === 'flee';
      const glow = calm ? 0.15 : THREAT.includes(this.st) ? 1.4 + Math.sin(t * 12) * 0.4 : 0.8;
      this.circle.material.opacity = Math.min(1, glow); this.plight.intensity = glow * 20;
      if (!calm && Math.random() < 0.5) FX.emit({ pos: V(XPOS.x + rand(-3, 3), 0.1, XPOS.z + rand(-2.5, 2.5)), vel: V(0, rand(1, 2.5), 0), life: 1.2, size: 0.18, tile: T.spark, color: '#c48cff', k: 2 });
      this.fans.forEach((b, i) => { b.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.25; });
    }
    // 끈적이 공
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i], e = (t - b.t0) / 1.05;
      if (e < 0) continue;
      b.m.visible = true;
      b.m.position.lerpVectors(b.from, b.to, k01(e)); b.m.position.y += Math.sin(k01(e) * PI) * 2.6; b.m.rotation.x += dt * 6;
      if (Math.random() < 0.5) FXN.emit({ pos: b.m.position, vel: V(0, -0.5, 0), life: 0.4, size: 0.18, tile: T.dot, color: '#b07cff' });
      if (e >= 1) {
        const p = b.p;
        FXN.burst(b.to, 18, { tile: T.dot, color: ['#9b4fe0', '#c48cff'], size: 0.22, speed: 3.5, life: 0.7, grav: -9, up: 0.8 });
        SFX.pop(); SFX.land();
        this.resolve(p);
        del3(b.m); this.balls.splice(i, 1);
      }
    }
    // 탄
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], e = (t - s.t0) / 0.38, to = V(XPOS.x - 0.6, 2.4, XPOS.z + 0.4);
      s.m.position.lerpVectors(s.from, to, ease(e)); s.m.position.y += Math.sin(k01(e) * PI) * 0.8; s.m.rotation.z += dt * 10;
      if (Math.random() < 0.7) FX.emit({ pos: s.m.position, vel: V(-1, 0, 0), life: 0.3, size: 0.2, tile: s.power ? T.spark : T.heart, color: s.power ? s.hero.glow : '#ff8fc8', k: 2 });
      if (e >= 1) {
        del3(s.m); this.shots.splice(i, 1);
        if (this.st === 'dizzy' || this.st === 'idle') {
          this.hp = Math.max(0, this.hp - 0.5); this.hurt = t;
          SFX.hit(); sparkle(to, s.power ? s.hero.glow : '#ff9ce6', 10, { speed: 4 }); shake(0.12);
          if (Math.random() < 0.3) say('xenos_hit' + (1 + Math.floor(Math.random() * 5)));
          $('bossFill').style.width = (this.hp / this.max) * 100 + '%';
          if (this.hp <= 0 && this.st !== 'puzzle' && this.st !== 'rhythm') this.startPuzzle();
          // 한 번 어지러울 때 체력의 DIZZY_CAP만큼만 깎인다
          else if (this.st === 'dizzy' && (this.dmg = (this.dmg || 0) + 0.5) >= this.max * DIZZY_CAP) { this.set('idle'); UI.prompt(); G.shake = 0.2; }
        }
      }
    }
    // 아이들
    G.players.forEach(p => {
      p.inv = Math.max(0, p.inv - dt);
      p.vy -= GRAV * dt; p.y += p.vy * dt; if (p.y <= 0) { if (p.vy < -3) { p.land = t; landFx(p, -p.vy); } p.y = 0; p.vy = 0; p.dj = false; }
      if (p.y <= 0 && t - p.buf < 0.15 && this.st !== 'dizzy' && this.st !== 'puzzle' && this.st !== 'rhythm') this.jump(p);
      if (this.st === 'final' || this.st === 'flee') { p.blob.visible = p.blobH.visible = false; return; }
      poseRunner(p, t, 'stand');
      const air = p.y > 0.02;
      if (air) p.kidA.set('jump', RUN_YAW + 0.4, { jump: jumpStage(p.vy) });
      else if (p.atk != null && t - p.atk < 0.35) p.kidA.set('attack', RUN_YAW + 0.3, { atk: (t - p.atk) / 0.35 });
      else if (this.st === 'puzzle') p.kidA.set('hero', RUN_YAW + 0.4);
      else if (this.st === 'rhythm') p.kidA.set(t - (p.rhT ?? -9) < 0.3 ? 'cheer' : 'hero', RUN_YAW + 0.4);
      if (p.heroAtk != null && t - p.heroAtk < 0.35) p.heroA.set('attack', RUN_YAW + 0.3, { atk: (t - p.heroAtk) / 0.35 });
      p.heroA.g.position.y = (p.hist[0] || 0);
    });
    const two = G.players.length === 2;
    if (this.st === 'puzzle' || this.st === 'rhythm') camTo(V(ROBO_X - 2.0, 2.4, 9.6), V(ROBO_X - 1.8, 2.2, 0));
    else if (this.st !== 'final' && this.st !== 'flee') camTo(V(4.4, two ? 2.3 : 2.1, two ? 10.4 : 9.4), V(4.9, 1.6, -0.3), t === 0);
    cam.k = 3;
  },
  /* ---------- 합체 박자(r25): 완성된 로봇에 박자에 맞춰 힘을 모은다 ---------- */
  // 구슬이 박자에 맞춰 내려와 아래 동그라미에 닿을 때 누른다. 왼쪽 줄은 첫째, 오른쪽 줄은 둘째 아이의 줄이고
  // 두 줄에 걸친 큰 구슬은 둘이 같이 누른다. 박자마다만 구슬이 오고(엇박 없음) 놓쳐도 감점이 없다.
  // 시각은 게임 시간으로 세고, 북소리는 다음 박이 0.1초 안으로 오면 그 시각에 맞춰 예약한다.
  startRhythm() {
    const two = G.players.length === 2, spb = 60 / (CONFIG.rhythmBpm || 84), chart = RH_CHART[two ? 2 : 1], el = $('rhythm');
    el.classList.toggle('n2', two); el.classList.toggle('n1', !two);
    el.innerHTML = `<div class="lanes">${G.players.map(p => `<div class="lane" style="--c:${p.hero.color}"><div class="tgt"><span class="face" style="${faceStyle(p.kid)}"></span></div></div>`).join('')}</div><div class="pow"><i></i></div>`;
    UI.show('rhythm'); UI.prompt();
    const notes = [];
    [...chart].forEach((c, i) => { if (c !== '.') notes.push({ t: (RH_LEAD + i) * spb, lane: c === 'B' ? -1 : c === 'R' ? 1 : 0, hit: [false, false], done: false, miss: false, el: null }); });
    const total = notes.reduce((a, n) => a + (n.lane === -1 && two ? 2 : 1), 0);
    this.rh = { t0: null, spb, notes, total, got: 0, both: 0, beat: -1, end: (RH_LEAD + chart.length) * spb + 0.7, flash: [-9, -9], pulse: -9 };
    Music.stop();
    voicePrep(/^(rhythm_|num_w_[1-4]$|final_)/);
    say(two ? 'rhythm_intro2' : 'rhythm_intro1');
    this.set('rhythm');
  },
  rhNow() { return this.rh && this.rh.t0 != null ? this.t - this.rh.t0 : -99; },
  rhPress(side) {
    const rh = this.rh; if (!rh || rh.t0 == null) return;
    const two = G.players.length === 2, li = two ? side : 0; if (li < 0) return;
    const now = this.rhNow() + (CONFIG.rhythmOffset || 0);
    let best = null, bd = RH_WIN;
    for (const n of rh.notes) { if ((n.lane === li || n.lane === -1) && !n.hit[li]) { const d = Math.abs(n.t - now); if (d <= bd) { bd = d; best = n; } } }
    if (!best) { SFX.tap(0); return; }   // 구슬이 없을 때 누른 것은 벌 없이 넘어간다
    best.hit[li] = true; rh.got++; rh.flash[li] = this.t; G.stars++; UI.setCounts();
    const p = G.players[li]; p.rhT = this.t; p.kidA.bump(2.5);
    const f = 523 * Math.pow(2, STAR_STEPS[(rh.got - 1) % STAR_STEPS.length] / 12);
    tone(f, 0.16, { type: 'triangle', vol: 0.2 }); tone(f * 2, 0.22, { type: 'sine', vol: 0.08, delay: 0.03 });
    this.robot.bump(2); sparkle(V(ROBO_X + rand(-0.9, 0.9), rand(0.8, 3.6), 0.7), p.hero.glow, 6, { speed: 2.5 });
    if (best.lane === -1 && (!two || (best.hit[0] && best.hit[1]))) {
      // 큰 구슬을 둘이 함께 맞혔다
      rh.both++; G.stars++; UI.setCounts(); SFX.sparkle(); shake(0.1); this.robot.bump(4);
      ring(V(ROBO_X, 2.3, 0.9), '#ffe14d', 3.2, 0.45, true); starBurst(V(ROBO_X, 2.4, 0.8), 18, { speed: 5 });
    }
  },
  rhythm(k, t) {
    const rh = this.rh;
    Wd.poseXenos(xenos(), 'tired', t);
    this.parts.forEach(P => P.lead.forEach(j => j.scale.setScalar(1)));
    // 안내 음성이 다 끝난 뒤(소리를 끈 경우에는 1초 뒤, 길어도 12초 뒤) 0.5초 쉬고 첫 박을 센다(r27. r25는 7초에 끊고 시작해 안내와 겹쳤다)
    if (rh.t0 == null) { if ((k > 1.0 && Voice.idle()) || k > 12) rh.t0 = t + 0.5; this.rhDraw(-99); return; }
    const now = t - rh.t0, nb = Math.floor((now + 0.1) / rh.spb);
    if (nb > rh.beat && nb >= 0 && now < rh.end - 0.7) {
      rh.beat = nb; const dly = Math.max(0, nb * rh.spb - now);
      tone(150, 0.14, { type: 'sine', to: 55, vol: 0.32, delay: dly });
      if (nb % 2) noise(0.05, { ftype: 'highpass', freq: 6500, vol: 0.06, delay: dly });
      if (nb < RH_LEAD) say('num_w_' + (nb + 1), {}, { interrupt: true, short: true, delay: dly });   // 하나, 둘, 셋, 넷: 북소리와 같은 때에, 가장 짧게 읽은 것으로
      rh.pulse = t + dly;
    }
    for (const n of rh.notes) if (!n.done && now > n.t + RH_WIN) { n.done = true; n.miss = !(n.hit[0] || n.hit[1]); }
    this.rhDraw(now);
    if (now > rh.end) this.endRhythm();
  },
  rhDraw(now) {
    const rh = this.rh, el = $('rhythm'), lanes = el.querySelector('.lanes'); if (!lanes) return;
    const two = G.players.length === 2, ty = lanes.clientHeight * 0.84, travel = rh.spb * 4;
    for (const n of rh.notes) {
      const d = n.t - now;
      if (d > travel) continue;
      if (!n.el) {
        n.el = document.createElement('div'); n.el.className = 'note ' + (n.lane === -1 ? 'big' : 'l' + n.lane);
        if (n.lane >= 0) n.el.style.setProperty('--c', G.players[n.lane].hero.color);
        lanes.appendChild(n.el);
      }
      const all = n.lane === -1 && two ? n.hit[0] && n.hit[1] : n.hit[0] || n.hit[1];
      n.el.style.transform = `translate(-50%, -50%) translateY(${(all ? ty : ty * (1 - d / travel)).toFixed(1)}px)`;
      n.el.classList.toggle('ok', all); n.el.classList.toggle('half', !all && (n.hit[0] || n.hit[1])); n.el.classList.toggle('miss', n.miss);
      if (d < -1.2) n.el.style.display = 'none';
    }
    lanes.querySelectorAll('.tgt').forEach((g, i) => g.classList.toggle('hit', this.t - rh.flash[i] < 0.18));
    lanes.classList.toggle('beat', this.t >= rh.pulse && this.t - rh.pulse < 0.13);
    el.querySelector('.pow i').style.width = k01(rh.got / rh.total) * 100 + '%';
  },
  endRhythm() {
    const rh = this.rh, r = rh.total ? rh.got / rh.total : 0;
    if (REC.cur) REC.cur.rhythm = { n: rh.total, hit: rh.got, both: rh.both };
    this.pow = r;
    UI.show('rhythm', false); $('rhythm').innerHTML = '';
    UI.flash(0.8); SFX.transform(); confetti(V(ROBO_X, 3.5, 0.5), 60);
    Music.start('battle');
    say(r >= 0.7 ? 'rhythm_end1' : 'rhythm_end2'); say('final_merge', {}, { interrupt: false });
    this.set('final');
  },
  // 완성된 로봇에 두 팀(혼자면 한 팀)이 빛이 되어 타고, 빔을 쏜다
  finale(k, dt) {
    const X = xenos(), mid = V(ROBO_X, 0, 0.3);
    camTo(V(2.2, 2.8, 12.5), V(5.4, 2.4, -0.3));
    G.players.forEach(p => {
      const e = ease(k / 0.9);
      p.kidA.at(lerp(p.x, mid.x, e), e * 3, lerp(p.z, mid.z, e)).set('fly', PI / 2 - 0.4);
      p.heroA.at(lerp(p.x - 1.4, mid.x, e), e * 3.4, lerp(p.z, mid.z, e)).set('fly', PI / 2 - 0.4);
      p.kidA.g.visible = p.heroA.g.visible = k < 0.9 || k > 3.9;
    });
    if (!this.merged && k > 0.9) { this.merged = true; UI.flash(1); SFX.boom(); starBurst(V(mid.x, 2.8, 0.8), 50, { speed: 8 }); }
    this.robot.set(k < 2.1 ? 'hero' : 'attack', k < 2.1 ? 0.35 : PI / 2 - 0.45, { atk: k01((k - 2.1) / 0.5) });
    if (k > 3.9) this.robot.g.visible = false;
    const fireAt = 2.2;
    if (k > fireAt && !this.beam) {
      SFX.shoot(); SFX.boom();
      const b = add3(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff2a8', emissiveIntensity: 5, transparent: true, opacity: 0.9 })));
      b.rotation.z = PI / 2; this.beam = b;
    }
    if (this.beam) {
      const e = k01((k - fireAt) / 0.5);
      const x0 = mid.x + 0.8, x1 = XPOS.x - 0.4, len = (x1 - x0) * e;
      const pw = 0.75 + 0.6 * (this.pow ?? 0.6);   // 합체 박자에서 모은 힘만큼 빔이 굵다
      this.beam.position.set(x0 + len / 2, 2.9, 0); this.beam.scale.set((1 + Math.sin(k * 40) * 0.1) * pw, Math.max(0.01, len), (1 + Math.sin(k * 40) * 0.1) * pw);
      this.beam.material.opacity = 0.9 * (1 - k01((k - 3.6) / 0.4));
      if (Math.random() < 0.9) FX.emit({ pos: V(x0 + len, 2.9, 0), vel: V(rand(-2, 2), rand(-2, 2), rand(-2, 2)), life: 0.4, size: 0.5, tile: T.spark, color: '#fff2a8', k: 3 });
      if (e >= 1 && !this.boomed) { this.boomed = true; G.shake = 0.5; UI.flash(0.7); SFX.hit(); SFX.boom(); starBurst(V(XPOS.x, 2.4, XPOS.z), 60, { speed: 9 }); confetti(V(XPOS.x, 3, 0), 50); }
    }
    Wd.poseXenos(X, this.boomed ? 'hurt' : 'tired', this.t);
    if (k > 4.2) {
      if (this.beam) { del3(this.beam); this.beam = null; }
      G.players.forEach(p => { p.kidA.g.visible = p.heroA.g.visible = true; p.kidA.at(p.x, 0, p.z); p.heroA.at(p.x - 1.4, 0, p.z - 0.2); p.kidA.set('cheer', RUN_YAW + 0.5); p.heroA.set('cheer', RUN_YAW + 0.5); });
      say('xenos_flee'); this.set('flee'); SFX.fanfare();
    }
  },
};

/* ==================================================================== */
/* 기념사진                                                               */
/* ==================================================================== */
const Win = {
  enter() {
    REC.finish('win'); Day.add(); bankPlay();
    setSky('morning'); prewarm(-20, 20);
    Music.start('win'); SFX.fanfare();
    const n = G.players.length;
    const xs = n === 2 ? [-2.1, -0.75, 0.75, 2.1] : [-0.55, 0.55];
    G.players.forEach((p, i) => {
      actor().use(p.suit).at(xs[i * 2 + (i ? 1 : 0)] ?? xs[0], 0, 0.5).set('cheer', i ? -0.15 : 0.15).g.scale.setScalar(KID_S);
      actor().use(p.ranger).at(xs[i * 2 + (i ? 0 : 1)] ?? xs[1], 0, -0.2).set('cheer', i ? -0.2 : 0.2);
    });
    // 구한 아기 동물(최대 6)
    this.babies = (G.babies || []).slice(0, 6).map((k, i) => {
      const b = add3(Wd.makeBaby(k)); b.position.set((i - ((G.babies || []).slice(0, 6).length - 1) / 2) * 0.62, 0.17, 1.6); b.scale.setScalar(0.85); return b;
    });
    const d = new Date();
    // 최고 기록(같은 대원 구성끼리 별 수를 비교한다)
    const bk = 'best_' + G.players.map(p => p.kid.id).join('_');
    const best = +Store.get(bk, 0) || 0;
    const isNew = G.stars > best;
    if (isNew) Store.set(bk, G.stars);
    const lvs = G.players.map(p => `${p.kid.name} 레벨 ${p.lv || LV.get(p.kid)}`).join(' · ');
    $('photo').innerHTML = `<div class="frame"></div><div class="cap"><span class="who"><b>미니특공대 출동 기념</b><i>${G.players.map(p => p.kid.name + ' 대원').join(' · ')}</i></span>
      <span class="st">${SVG.star}<b>${G.stars}</b>${SVG.chick}<b>${G.saved}</b>${SVG.medal}<b>${Object.values(G.medals || {}).reduce((a, b) => a + b, 0)}</b></span><span class="rec">${isNew ? '<em>새 기록!</em>' : `<i>최고 기록 별 ${best}</i>`}<i>수학 ${lvs}</i></span><span class="dt">${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}</span></div>
      <div class="again" id="winAgain"></div><button class="swap" id="winSwap">짝꿍 바꾸기</button>`;
    this.last = Day.left() <= 0; this.shown = false;
    $('winSwap').addEventListener('pointerdown', e => { e.stopPropagation(); unlock(); this.swap(); });
    UI.show('photo');
    say('win', { kids: G.players.map(p => p.kid) });
    if (isNew && best > 0) say('new_record', {}, { interrupt: false });
    this.lastConf = 0;
  },
  update(dt) {
    const t = this.t;
    camTo(V(0, 1.25, G.players.length === 2 ? 6.0 : 4.6), V(0, 0.95, 0), t === 0);
    this.babies.forEach((b, i) => { b.position.y = 0.17 + Math.abs(Math.sin(t * 5 + i)) * 0.25; b.rotation.y = Math.sin(t * 2 + i) * 0.5; });
    if (t - this.lastConf > 1.6) { this.lastConf = t; confetti(V(rand(-2, 2), 3.2, 0.5), 40); }
    // 5초 뒤부터 다시 하기 안내를 띄운다. 오늘 판을 다 했으면 끝인사로 간다
    if (t > 5 && !this.shown) {
      this.shown = true;
      $('winAgain').textContent = this.last ? '오늘 출동 끝!' : TOUCH ? '한 번 더! 화면을 톡' : '한 번 더! 아무 키나';
      $('winAgain').classList.add('on');
      if (!this.last) $('winSwap').classList.add('on');
    }
    if (this.last && t > 25) go(Bye);
  },
  // 같은 팀으로 바로 달리기부터 다시(r20). 누가·짝꿍·경보·변신을 건너뛴다
  press() {
    if (this.t <= 5) return;
    if (this.last) { go(Bye); return; }
    say('win_again'); resetPlay(); go(Run);
  },
  // 짝꿍만 다시 고른다(같은 아이들)
  swap() { if (this.t <= 5 || this.last || wipe) return; SFX.select(); resetPlay(); go(Partner); },
};

/* ==================================================================== */
/* 끝인사(r20): 오늘 정한 판 수를 다 했을 때. 눌러도 넘어가지 않는다          */
/* ==================================================================== */
const Bye = {
  enter() {
    setSky('sunset'); prewarm(-20, 20);
    Music.start('win');
    const kids = G.players.length ? G.players.map(p => p.kid) : KIDS;
    // 동물 넷은 양옆으로 벌리고 아이들은 가운데 앞에 세운다(서로 가리지 않게)
    const AX = [-3.0, -1.85, 1.85, 3.0];
    this.an = HEROES.map((h, i) => actor().use(rigOf('animal', h)).at(AX[i], 0, -0.3).set('cheer', -AX[i] * 0.1));
    this.kids = kids.map((k, i) => { const a = actor().use(rigOf('casual', k)).at(kids.length === 2 ? (i ? 0.62 : -0.62) : 0, 0, 0.5).set('cheer', i ? -0.15 : 0.15); a.g.scale.setScalar(KID_S); return a; });
    UI.header('오늘 출동 끝! 내일 또 만나요');
    say('bye_today');
    this.tap = -9;
  },
  update(dt) {
    const t = this.t;
    camTo(V(Math.sin(t * 0.15) * 1.6, 1.45, 6.6), V(0, 1.0, 0), t === 0);
    this.an.forEach((a, i) => a.set(Math.sin(t * 2.2 + i * 1.7) > 0.2 ? 'cheer' : 'idle'));
    if (Math.random() < dt * 2) sparkle(V(rand(-3, 3), rand(0.6, 2.6), rand(-0.5, 0.8)), '#fff3c4', 3, { size: 0.25 });
  },
  press() { if (this.t - this.tap > 0.4) { this.tap = this.t; SFX.tap(Math.floor(Math.random() * 6)); starBurst(V(rand(-2, 2), 1.6, 0.6), 8); } },
};

/* ==================================================================== */
/* 실행                                                                   */
/* ==================================================================== */
const SCENES = { Title, Who, Partner, Alert, Transform, Run, Fly, Chase, Whack, Battle, Win, Bye, FreeEnd, Zoo };
let last = performance.now(), acc = 0, accN = 0, warm = 0, fpsT = 0, fpsN = 0, fps = 60, worst = 0;
function tick(dt) {
  const real = dt;
  if (FEEL.hs > 0) { FEEL.hs -= real; dt *= FEEL.hsK; }
  FEEL.clk += real;
  G.t += dt;
  pollPads();
  updWipe(dt);
  const sc = G.scene;
  if (sc) { sc.t += dt; sc.update && sc.update(dt); if (sc._snap) { sc._snap = false; camera.position.copy(cam.pos); cam.lp.copy(cam.look); } }
  for (const a of ACTORS) a.update(G.t);
  // 카메라
  const kk = 1 - Math.exp(-cam.k * dt);
  camera.position.lerp(cam.pos, kk); cam.lp.lerp(cam.look, kk);
  camera.lookAt(cam.lp);
  // 흔들림(r21): 세기의 제곱으로 줄어들고, 부드러운 물결로 흔든다(위치와 살짝 기울기)
  if (G.shake > 0) {
    G.shake = Math.max(0, G.shake - real * 1.6);
    const a = G.shake * G.shake * 1.6, c = FEEL.clk;
    camera.position.x += a * 0.5 * (Math.sin(c * 61) + Math.sin(c * 37 + 1.7) * 0.5);
    camera.position.y += a * 0.5 * (Math.sin(c * 73 + 1.3) + Math.sin(c * 29 + 0.4) * 0.5);
    camera.rotateZ(a * 0.035 * Math.sin(c * 47 + 2.1));
  }
  // 카메라 눌림(세게 내려앉을 때)과 시야 튐(대시·무지개 별)
  if (FEEL.punch !== 0 || FEEL.pv !== 0) {
    FEEL.pv += (-FEEL.punch * 120 - FEEL.pv * 14) * real; FEEL.punch += FEEL.pv * real;
    if (Math.abs(FEEL.punch) < 0.0008 && Math.abs(FEEL.pv) < 0.01) { FEEL.punch = 0; FEEL.pv = 0; }
    camera.position.y += FEEL.punch;
  }
  FEEL.fovS = lerp(FEEL.fovS, FEEL.fov, 1 - Math.exp(-12 * real)); FEEL.fov *= Math.exp(-5 * real);
  if (FEEL.fov < 0.02) FEEL.fov = 0;
  const fv = BASE_FOV + (FEEL.fovS < 0.02 ? 0 : FEEL.fovS);
  if (Math.abs(camera.fov - fv) > 0.005) { camera.fov = fv; camera.updateProjectionMatrix(); }
  updRings(dt);
  const focus = V(cam.lp.x, 0, cam.lp.z * 0.3);
  aimLights(focus);
  streamCity(camera.position.x);
  ground.userData.follow(camera.position.x);
  far.position.x = camera.position.x * 0.85;
  clouds.position.x = camera.position.x * 0.92 + G.t * 0.6;
  // 가만히 보는 장면(추격·기념사진·끝인사)에서는 배경의 자동차·새 떼를 감추고 관람차·풍선을 멈춘다(r27: 산만함과 폰 부하를 줄인다)
  const calm = G.scene === Chase || G.scene === Win || G.scene === Bye || G.scene === Whack || G.scene === Zoo || G.scene === FreeEnd;   // r30: 졸병 잡기·도감도
  const sky2 = G.scene === Fly;   // 하늘 단계는 도시를 감추고 구름 바다 위를 난다(r27)
  city.visible = !sky2; CLOUDSEA.visible = sky2;
  ground.visible = !sky2;   // r30: 구름 바다 틈으로 찻길이 보이지 않게
  // r30 무대 테마 입자: 겨울은 눈송이, 바닷가는 먼 바다 반짝임
  if (!sky2 && G.theme === 'winter' && Math.random() < real * 45) FXN.emit({ pos: V(camera.position.x + rand(-14, 14), rand(5, 9), camera.position.z - rand(2, 16)), vel: V(rand(-0.3, 0.3), -rand(0.9, 1.5), 0), life: 6, size: rand(0.12, 0.22), tile: T.dot, color: '#ffffff' });
  if (!sky2 && G.theme === 'beach' && Math.random() < real * 10) FX.emit({ pos: V(camera.position.x + rand(-50, 50), 0.3, rand(-90, -40)), vel: V(0, 0, 0), life: 0.7, size: rand(0.5, 1.1), tile: T.spark, color: '#ffffff', k: 1.3 });
  if (sky2) CLOUDSEA.userData.follow(camera.position.x, G.t * 1.5);
  for (const c of TRAFFIC) c.visible = !calm && !sky2 && G.theme !== 'beach';
  for (const f of FLOCKS) f.visible = !calm;
  if (!calm) {
    FERRIS.userData.spin(G.t);
    BALLOONS.forEach((b, i) => { b.position.y = 30 + (i % 2) * 9 + Math.sin(G.t * 0.4 + i) * 1.2; });
    FLOCKS.forEach((f, i) => { f.position.set(camera.position.x - 70 + ((G.t * (5 + i) + f.userData.off) % 150), 16 + i * 5 + Math.sin(G.t * 0.7 + i) * 1.5, -22 - i * 10); f.userData.flap(G.t); });
    updTraffic(dt, camera.position.x);
  }
  STARS.update(dt, G.t, camera.position.x);
  FX.update(dt); FXN.update(dt);
}
function render() { renderer.info.reset(); composer.render(); }
// 느리면 화질을 한 단계씩 낮춘다. 낮췄는데도 빨라지지 않으면(브라우저가 30프레임으로 묶은 경우. 아이폰 저전력 모드가 그렇다)
// 그리기가 느린 것이 아니므로 되돌리고 더 낮추지 않는다(r21)
let aqPrev = 0, aqOff = false;
function autoQuality(raw) {
  warm += raw; if (warm < 2.5 || QFIX !== null || wipe || aqOff) return;
  acc += raw; accN++;
  if (acc > 1.5) {
    const avg = acc / accN; acc = 0; accN = 0;
    if (aqPrev) {
      if (avg > aqPrev * 0.9) { quality = Math.max(0, quality - 1); resize(); aqOff = true; return; }
      aqPrev = 0;
    }
    if (avg > 0.022 && quality < 3) { aqPrev = avg; quality++; resize(); warm = 0; }
  }
}
function frame(now) {
  if (window.__pause) { last = now; requestAnimationFrame(frame); return; }   // 디버그: 화면 멈춤
  const raw = (now - last) / 1000; last = now;
  const dt = Math.min(0.05, raw);
  const t0 = performance.now();
  tick(dt); render();
  const ms = performance.now() - t0;
  autoQuality(raw);
  if (DEBUG) {
    fpsT += raw; fpsN++; worst = Math.max(worst, raw);
    if (fpsT > 0.5) { fps = fpsN / fpsT; fpsT = 0; fpsN = 0; }
    const i = renderer.info.render;
    $('dbg').textContent = `${fps.toFixed(0)} fps · 최악 ${(worst * 1000).toFixed(0)}ms · 계산 ${ms.toFixed(1)}ms · 그리기 ${i.calls} · 삼각형 ${(i.triangles / 1000).toFixed(0)}k · q${quality} · ${G.scene && Object.keys(SCENES).find(k => SCENES[k] === G.scene)}`;
    if (Math.random() < 0.02) worst = 0;
  }
  requestAnimationFrame(frame);
}
// 디버그: 원하는 장면부터, 화면 없이 시간 돌리기
window.dbg = {
  G, SCENES, go, setScene, press, renderer, camera, scene, Quiz, QP, QLV, buildQ, makeQ, numChoices, LV, REC, recText, Day, Store, HEARD,
  applyTheme, startFreeFlow, gamePause, gameResume, bankPlay, ZooDB,
  step(sec, dt = 1 / 60) { for (let i = 0; i < sec / dt; i++) tick(dt); },
  render, hold(side, on) { HELD[side][on ? 'add' : 'delete']('dbg'); },
  start(name, n = 2) { quick(n); setScene(SCENES[name]); },
};
function quick(n) {
  const heroes = [HEROES[0], HEROES[3]];
  G.players = (n === 2 ? [0, 1] : [0]).map(i => ({ kid: KIDS[i], side: n === 2 ? i : -1, idx: i, hero: heroes[i] }));
  G.players.forEach(buildTeam);
  G.medals = {}; G.babies = [];
}
function goHome() {
  Voice.stop(); G.freeMode = null;
  if (REC.cur) REC.finish('stop:' + (Object.keys(SCENES).find(k => SCENES[k] === G.scene) || '?'));
  go(Title);
}
document.getElementById('bHome').addEventListener('click', e => { e.currentTarget.blur(); goHome(); });
/* ---------- r30: 멈춤. 화면이 숨으면(홈 단추·다른 앱) 저절로 멈추고, 돌아오면 "계속하기"를 눌러 소리와 게임을 함께 잇는다 ---------- */
const PauseUI = { on: null };
function gamePause(kind) {
  if (PauseUI.on || !G.scene) return;
  if (kind === 'hidden' && Q.has('nopause')) return;   // 시험용: 미리 보기 창이 가려져도 멈추지 않게
  if (kind === 'menu' && (REC.open || (typeof FacePick !== 'undefined' && FacePick && FacePick.isOpen()))) return;
  PauseUI.on = kind; window.__pause = true; HELD_CLEAR(); Voice.stop();
  try { if (AC && AC.state === 'running') AC.suspend(); } catch (e) {}
  $(kind === 'menu' ? 'pauseOv' : 'resumeOv').classList.add('on');
}
function gameResume() {
  if (!PauseUI.on) return;
  $('pauseOv').classList.remove('on'); $('resumeOv').classList.remove('on');
  PauseUI.on = null; HELD_CLEAR();
  if (!REC.open && !(typeof FacePick !== 'undefined' && FacePick && FacePick.isOpen())) window.__pause = false;
  audio(); try { if (AC) AC.resume(); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) gamePause('hidden'); });
addEventListener('pagehide', () => gamePause('hidden'));
for (const id of ['rvGo', 'pvGo']) tapBtn($(id), () => { SFX.select(); gameResume(); });
tapBtn($('pvHome'), () => { gameResume(); goHome(); });
tapBtn($('pvBgm'), () => bgmCycle());
for (const id of ['pauseOv', 'resumeOv']) $(id).addEventListener('pointerdown', e => e.stopPropagation());
// 멈춤 단추: 0.3초 꾹 눌러야 멈춘다(스치는 손에 멈추지 않게)
{
  const pb = $('pauseBtn'); let ht = 0;
  pb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pb.classList.add('hold'); clearTimeout(ht); ht = setTimeout(() => { pb.classList.remove('hold'); unlock(); gamePause('menu'); }, 300); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) pb.addEventListener(ev, () => { clearTimeout(ht); pb.classList.remove('hold'); });
  pb.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('keydown', e => { if (PauseUI.on && (e.code === 'Space' || e.code === 'Enter')) { e.stopImmediatePropagation(); gameResume(); } }, true);
/* ---- 아빠 화면: 판별 기록 ---------------------------------------------- */
const KIND_KO = { count: '별 세기', frame: '10칸 틀', add: '덧셈', sub: '뺄셈', take: '풍선 빼기', seq: '숫자 기차', miss: '빈칸 셈', more: '몇 개 더', dice: '주사위', dice2: '주사위 더하기', hat: '마법 모자', hatm: '마법 모자 빼기' };
const STAGE_KO = { Title: '처음', Who: '누가', Partner: '짝꿍', Alert: '경보', Transform: '변신', Run: '달리기', Fly: '하늘', Chase: '추격', Whack: '졸병 잡기', Battle: '제노스', Win: '사진', Bye: '끝인사', FreeEnd: '놀이 끝', Zoo: '아기 동물' };
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : null;
const f1 = v => v == null ? '-' : (Math.round(v * 10) / 10).toString();
function endKo(e) { return e === 'win' ? '끝까지' : '중단(' + (STAGE_KO[(e || '').split(':')[1]] || '?') + ')'; }
function dateKo(t) { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; }
// 아이별 최근 10판 요약과 조정 후보
function recSummary(list) {
  return KIDS.map(kid => {
    const rows = list.filter(r => !r.free && r.kids && r.kids.some(k => k.id === kid.id)).slice(-10);   // r30: 자유 놀이 판은 요약에 넣지 않는다
    const ks = rows.map(r => r.kids.find(k => k.id === kid.id));
    const done = rows.filter(r => r.end === 'win');
    const run = avg(ks.filter(k => k.run != null).map(k => k.run)), fly = avg(ks.filter(k => k.fly != null).map(k => k.fly));
    const bh = ks.reduce((a, k) => a + k.boss.hit, 0), bd = ks.reduce((a, k) => a + k.boss.dodge, 0);
    const no = ks.reduce((a, k) => a + k.num.ok, 0), nb = ks.reduce((a, k) => a + k.num.bad, 0), nm = ks.reduce((a, k) => a + k.num.miss, 0);
    const qs = ks.flatMap(k => k.quiz), q1 = qs.filter(q => q[2] === 0).length;
    const byKind = {};
    qs.forEach(([kd, , w]) => { const b = byKind[kd] = byKind[kd] || [0, 0]; b[1]++; if (w === 0) b[0]++; });
    const hints = [];
    if (rows.length >= 3) {
      if (run != null && run <= 1) hints.push('달리기가 쉬워 보임: CONFIG.runSpeed를 올리거나 어려운 묶음을 앞당길 후보');
      if (run != null && run >= 5) hints.push('달리기가 어려워 보임: CONFIG.runSpeed를 낮출 후보');
      if (bh + bd >= 10 && bd / (bh + bd) >= 0.85) hints.push('제노스 공격을 거의 다 피함: 공격 간격을 줄이거나 체력을 올릴 후보');
      if (bh + bd >= 10 && bd / (bh + bd) <= 0.5) hints.push('제노스 공격에 자주 맞음: "지금 점프" 시간을 늘릴 후보');
      if (no + nb >= 8 && nb / (no + nb) >= 0.4) hints.push('숫자 고리를 자주 틀림: 숫자 고리 레벨을 퀴즈 레벨보다 한 단계 낮출 후보');
      const ds = done.map(r => r.sec); if (ds.length && avg(ds) > 420) hints.push('한 판이 7분을 넘음: 단계 길이를 줄일 후보(CONFIG.chaseRounds·floorRounds 등)');
      if (rows.length - done.length >= 2 && rows.length - done.length >= rows.length / 2) hints.push('중간에 그만둔 판이 많음: 그만둔 단계를 확인');
    }
    const lv = LV.get(kid);
    return { kid, rows, done, run, fly, bh, bd, no, nb, nm, qs, q1, byKind, hints, lv };
  });
}
function recText(list) {
  const S = recSummary(list), out = ['미니특공대 판별 기록 (' + dateKo(Date.now()) + ', 최근 ' + list.length + '판)'];
  out.push(`하루 판 수 한도 ${Day.max() || '없음'} · 오늘 끝까지 ${Day.st().n}판`);
  S.forEach(s => {
    if (!s.rows.length) return;
    out.push(`[${s.kid.name}] 최근 ${s.rows.length}판(끝까지 ${s.done.length}) · 수학 레벨 ${s.lv}`);
    out.push(`  달리기 부딪힘 평균 ${f1(s.run)} · 하늘 부딪힘 평균 ${f1(s.fly)} · 제노스 피함 ${s.bd}/맞음 ${s.bh}(${pct(s.bd, s.bd + s.bh)})`);
    out.push(`  숫자 고리 맞음 ${s.no}/틀림 ${s.nb}/놓침 ${s.nm} · 퀴즈 첫 번 정답 ${s.q1}/${s.qs.length}(${pct(s.q1, s.qs.length)})`);
    const kinds = Object.entries(s.byKind).map(([k, [a, b]]) => `${KIND_KO[k] || k} ${a}/${b}`).join(', ');
    if (kinds) out.push('  종류별 첫 번 정답: ' + kinds);
    s.hints.forEach(h => out.push('  조정 후보: ' + h));
  });
  out.push('최근 판:');
  list.slice(-12).reverse().forEach(r => {
    const who = r.kids.map(k => `${k.name}·${k.hero}`).join(' + ');
    const per = r.kids.map(k => `${k.name} 달${k.run ?? '-'}/하${k.fly ?? '-'}/제노스 ${k.boss.dodge}피${k.boss.hit}맞/고리 ${k.num.ok}-${k.num.bad}/퀴즈 ${k.quiz.filter(q => q[2] === 0).length}of${k.quiz.length}/레벨 ${k.lv0}→${k.lv1}`).join('; ');
    const cf = (c, nm) => c ? ` ${nm} 첫 번 ${c.first}of${c.n}(틀림 ${c.bad}, 지나침 ${c.over})` : '';
    const ch = cf(r.chase, '집 찾기') + cf(r.floor, '층 찾기') + (r.whack ? ` 졸병 잡기 ${r.whack.hit}of${r.whack.n}` : '') + (r.rhythm ? ` 박자 ${r.rhythm.hit}of${r.rhythm.n}` : '');
    out.push(`  ${dateKo(r.at)} ${who}${r.free ? ' 자유(' + (FREE_KO[r.free] || r.free) + ')' : ''} ${endKo(r.end)} ${r.sec}초 별${r.stars}${r.touch ? ' 폰' : ''}${ch} | ${per}`);
  });
  return out.join('\n');
}
function recRender() {
  const list = REC.load(), el = $('rec'), S = recSummary(list);
  const cards = S.map(s => `<div class="kc"><h3>${s.kid.name} <small>최근 ${s.rows.length}판 · 끝까지 ${s.done.length} · 수학 레벨 ${s.lv}</small></h3>${s.rows.length ? `
    <table class="kv"><tr><th>달리기 부딪힘(판 평균)</th><td>${f1(s.run)}</td></tr><tr><th>하늘 부딪힘(판 평균)</th><td>${f1(s.fly)}</td></tr>
    <tr><th>제노스 공격 피함</th><td>${s.bd} / ${s.bd + s.bh} (${pct(s.bd, s.bd + s.bh)})</td></tr>
    <tr><th>숫자 고리 맞음·틀림·놓침</th><td>${s.no} · ${s.nb} · ${s.nm}</td></tr>
    <tr><th>퀴즈 첫 번 정답</th><td>${s.q1} / ${s.qs.length} (${pct(s.q1, s.qs.length)})</td></tr></table>
    <p class="kinds">${Object.entries(s.byKind).map(([k, [a, b]]) => `<span>${KIND_KO[k] || k} ${a}/${b}</span>`).join('')}</p>
    ${s.hints.length ? `<ul class="hint">${s.hints.map(h => `<li>${h}</li>`).join('')}</ul>` : `<p class="muted">${s.rows.length < 3 ? '3판 이상 쌓이면 조정 후보를 보여 줍니다.' : '조정 후보 없음'}</p>`}` : '<p class="muted">아직 기록이 없습니다.</p>'}</div>`).join('');
  const rows = list.slice(-12).reverse().map(r => `<tr><td>${dateKo(r.at)}${r.touch ? ' 폰' : ''}${r.free ? '<br>자유 ' + (FREE_KO[r.free] || r.free) : ''}</td><td>${r.kids.map(k => `${k.name}·${k.hero}`).join('<br>')}</td><td>${endKo(r.end)}</td><td class="n">${r.sec}초</td>
    <td class="n">${r.kids.map(k => k.run ?? '-').join('<br>')}</td><td class="n">${r.kids.map(k => k.fly ?? '-').join('<br>')}</td>
    <td class="n">${r.kids.map(k => `${k.boss.dodge}/${k.boss.dodge + k.boss.hit}`).join('<br>')}</td>
    <td class="n">${r.kids.map(k => `${k.num.ok}-${k.num.bad}`).join('<br>')}</td>
    <td class="n">${r.kids.map(k => `${k.quiz.filter(q => q[2] === 0).length}/${k.quiz.length}`).join('<br>')}</td>
    <td class="n">${r.kids.map(k => `${k.lv0}→${k.lv1}`).join('<br>')}</td><td class="n">${r.stars}</td></tr>`).join('');
  const dm = Day.max(), ds = Day.st();
  const setRow = `<div class="set"><b>하루 판 수</b>${[0, 2, 3, 4, 5].map(n => `<button data-max="${n}" class="${n === dm ? 'sel' : ''}">${n ? n + '판' : '제한 없음'}</button>`).join('')}
    <span>오늘 끝까지 ${ds.n}판${dm ? ` · 남은 판 ${Day.left()}` : ''}</span>${dm ? '<button id="recMore">오늘 한 판 더</button>' : ''}</div>
    <p class="muted">정한 판 수를 끝까지 하면 끝인사 장면이 나오고 다음 날 다시 열립니다. 중간에 그만둔 판은 세지 않습니다.</p>`;
  el.innerHTML = `<div class="box"><div class="hd"><h2>플레이 기록${DEBUG ? ' (시험용)' : ''}</h2><span>
    <button id="recCopy">글로 복사</button><button id="recClear">기록 지우기</button><button id="recClose">닫기</button></span></div>
    ${setRow}
    <div class="cards">${cards}</div>
    <h3>최근 판 ${list.length ? `(${Math.min(12, list.length)} / ${list.length})` : ''}</h3>
    ${list.length ? `<div class="tw"><table class="log"><tr><th>날짜</th><th>누가</th><th>끝</th><th>시간</th><th>달리기<br>부딪힘</th><th>하늘<br>부딪힘</th><th>제노스<br>피함</th><th>숫자 고리<br>맞음-틀림</th><th>퀴즈<br>첫 번 정답</th><th>레벨</th><th>별</th></tr>${rows}</table></div>` : '<p class="muted">판을 끝내거나 "처음으로"를 누르면 기록이 쌓입니다.</p>'}
    <p class="muted">이 기기 브라우저에만 저장됩니다(최근 ${REC.MAX}판). 노트북과 폰 기록은 따로 쌓입니다.</p></div>`;
  $('recClose').onclick = recClose;
  el.querySelectorAll('[data-max]').forEach(b => { b.onclick = () => { Day.setMax(+b.dataset.max); recRender(); }; });
  if ($('recMore')) $('recMore').onclick = () => { Day.more(); recRender(); };
  $('recClear').onclick = () => { if (confirm('이 기기의 플레이 기록을 모두 지울까요? 수학 레벨은 그대로 둡니다.')) { REC.save([]); recRender(); } };
  $('recCopy').onclick = async () => {
    const txt = recText(REC.load()), b = $('recCopy');
    try { await navigator.clipboard.writeText(txt); b.textContent = '복사했어요'; }
    catch (e) { const ta = document.createElement('textarea'); ta.value = txt; el.querySelector('.box').appendChild(ta); ta.select(); b.textContent = '아래 글을 복사하세요'; }
  };
}
function recClose() { REC.open = false; $('rec').classList.remove('on'); window.__pause = false; }
document.getElementById('bRec').addEventListener('click', e => {
  e.currentTarget.blur(); Voice.stop();
  REC.open = true; window.__pause = true; HELD_CLEAR(); recRender(); $('rec').classList.add('on');
});
$('rec').addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target.id === 'rec') recClose(); });
addEventListener('resize', resize);
$('loading').textContent = '준비 중...';
applyTheme(Q.get('theme') || Store.get('theme', 'city'));
loadFaces().then(() => {
  resize();
  const s = Q.get('scene');
  if (s && SCENES[s]) { quick(+(Q.get('players') || 2)); setScene(SCENES[s]); }
  else setScene(Title);
  camera.position.copy(cam.pos); cam.lp.copy(cam.look);
  $('loading').remove();
  if (DEBUG) UI.show('dbg');
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
});
