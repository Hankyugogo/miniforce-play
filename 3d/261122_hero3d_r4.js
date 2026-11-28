// 미니특공대 3D 캐릭터 r4(r3 + 딸 대원 얼굴 평면 투영): 기본 도형(구·캡슐·회전체·둥근 상자)을 조합한 장난감 모델.
// 대원 4명(볼트 다람쥐, 세미 부엉이, 맥스 비버, 루시 여우)의 동물·레인저 모습과 딸 대원(얼굴 사진 헬멧)을 만든다.
// 관절(그룹) 회전으로 자세를 잡는다. 공식 모델을 본뜨지 않고 프로젝트 자체 설정(동물·색·장비)으로 만든다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

/* ---------- 재질 ---------- */
const MAT_CACHE = new Map();
export function materials(h) {
  if (MAT_CACHE.has(h.id)) return MAT_CACHE.get(h.id);
  const glow = new THREE.Color(h.glow);
  const M = {
    armor: new THREE.MeshPhysicalMaterial({ color: h.color, metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    armorDark: new THREE.MeshPhysicalMaterial({ color: h.dark, metalness: 0.3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    suit: new THREE.MeshPhysicalMaterial({ color: '#171c33', metalness: 0.15, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
    silver: new THREE.MeshStandardMaterial({ color: '#f2f5fa', metalness: 0.75, roughness: 0.22 }),
    visor: new THREE.MeshPhysicalMaterial({ color: '#06080f', metalness: 0.5, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }),
    glow: new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 6, roughness: 0.4 }),
    accent: new THREE.MeshPhysicalMaterial({ color: h.accent, metalness: 0.2, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, emissive: new THREE.Color(h.accent), emissiveIntensity: 0.12 }),
    fur: new THREE.MeshPhysicalMaterial({ color: h.fur, roughness: 0.62, sheen: 0.35, sheenColor: new THREE.Color(h.furLight), sheenRoughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    furDark: new THREE.MeshPhysicalMaterial({ color: h.furDark || h.dark, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.3 }),
    furLight: new THREE.MeshPhysicalMaterial({ color: h.furLight, roughness: 0.7, sheen: 0.2, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, clearcoat: 0.2 }),
    earInner: new THREE.MeshPhysicalMaterial({ color: h.earInner, roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }),
    beak: new THREE.MeshPhysicalMaterial({ color: '#ffb22e', roughness: 0.3, clearcoat: 1 }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02 }),
    iris: new THREE.MeshPhysicalMaterial({ color: h.iris, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02 }),
    pupil: new THREE.MeshPhysicalMaterial({ color: '#0a0a14', roughness: 0.05, clearcoat: 1 }),
    shine: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    nose: new THREE.MeshPhysicalMaterial({ color: '#2a2340', roughness: 0.2, clearcoat: 1 }),
    blush: new THREE.MeshStandardMaterial({ color: '#ff8fb0', roughness: 0.8, transparent: true, opacity: 0.55 }),
    glove: new THREE.MeshPhysicalMaterial({ color: '#1d2238', roughness: 0.45, clearcoat: 0.6 }),
    scarf: new THREE.MeshPhysicalMaterial({ color: h.scarf || '#ffffff', roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') }),
    heart: new THREE.MeshPhysicalMaterial({ color: '#ff5fa8', roughness: 0.25, clearcoat: 1, emissive: new THREE.Color('#ff5fa8'), emissiveIntensity: 0.25 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.12, depthWrite: false }),
  };
  MAT_CACHE.set(h.id, M);
  return M;
}

/* ---------- 도형 도구 ---------- */
// 정면에서 비추는 평면 UV(사진이 늘어나지 않는다). cy: 사진 가운데 높이, half: 사진 반폭(세계 단위)
export function planarUV(geo, cy, half) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * half), 0.5 + (p.getY(i) - cy) / (2 * half));
  uv.needsUpdate = true;
  return geo;
}
function mesh(geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) m.scale.set(scl[0], scl[1], scl[2]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const sphere = (r, ws = 40, hs = 28) => new THREE.SphereGeometry(r, ws, hs);
const rb = (w, hh, d, r, seg = 4) => new RoundedBoxGeometry(w, hh, d, seg, Math.min(r, w / 2 - 1e-4, hh / 2 - 1e-4, d / 2 - 1e-4));
// 위에서 아래로 굵기가 변하는 둥근 팔다리(피벗은 맨 위, -y 방향으로 len)
function taper(len, r1, r2, seg = 32) {
  const pts = [];
  const n = 8;
  for (let i = 0; i <= n; i++) { const a = PI / 2 * (1 - i / n); pts.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, Math.sin(a) * r1)); }
  for (let i = 1; i < 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(r1 + (r2 - r1) * t, -len * t)); }
  for (let i = 0; i <= n; i++) { const a = PI / 2 * (i / n); pts.push(new THREE.Vector2(Math.cos(a) * r2 + 1e-4, -len - Math.sin(a) * r2)); }
  return new THREE.LatheGeometry(pts.reverse(), seg);
}
// 프로필 점([반지름, 높이])을 돌려 만든 회전체
function lathe(profile, seg = 40, phiStart = 0, phiLen = PI * 2) {
  if (profile[0][1] > profile[profile.length - 1][1]) profile = [...profile].reverse();  // 아래→위 순서여야 면이 바깥을 향한다
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg, phiStart, phiLen);
}
function tube(points, r, mat, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  return mesh(new THREE.TubeGeometry(curve, 64, r, 10, closed), mat);
}
function extrude(shapes, depth, bevel = 0.006) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 });
  g.center();
  return g;
}
function joint(parent, pos) { const g = new THREE.Group(); g.position.copy(pos); parent.add(g); return g; }

/* ---------- 문양 ---------- */
function polyShape(pts, s) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0] * s, pts[0][1] * s);
  for (const q of pts.slice(1)) sh.lineTo(q[0] * s, q[1] * s);
  sh.closePath();
  return sh;
}
const boltShape = s => polyShape([[0.2, 1], [-0.45, -0.05], [-0.02, -0.05], [-0.25, -1], [0.5, 0.15], [0.06, 0.15], [0.35, 1]], s);
function starShape(s, inner = 0.45) {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? inner : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return polyShape(p, s);
}
function heartShape(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.9 * s);
  sh.bezierCurveTo(-0.3 * s, -0.6 * s, -1.0 * s, -0.2 * s, -1.0 * s, 0.3 * s);
  sh.bezierCurveTo(-1.0 * s, 0.85 * s, -0.35 * s, 1.0 * s, 0, 0.55 * s);
  sh.bezierCurveTo(0.35 * s, 1.0 * s, 1.0 * s, 0.85 * s, 1.0 * s, 0.3 * s);
  sh.bezierCurveTo(1.0 * s, -0.2 * s, 0.3 * s, -0.6 * s, 0, -0.9 * s);
  return sh;
}
function featherShape(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 1 * s);
  sh.bezierCurveTo(0.55 * s, 0.6 * s, 0.5 * s, -0.4 * s, 0.08 * s, -0.8 * s);
  sh.lineTo(0.05 * s, -1.0 * s); sh.lineTo(-0.05 * s, -1.0 * s); sh.lineTo(-0.08 * s, -0.8 * s);
  sh.bezierCurveTo(-0.5 * s, -0.4 * s, -0.55 * s, 0.6 * s, 0, 1 * s);
  return sh;
}
function pawShapes(s) {
  const c = (x, y, r) => { const sh = new THREE.Shape(); sh.absellipse(x * s, y * s, r * s, r * s * 0.9, 0, PI * 2, false, 0); return sh; };
  const pad = new THREE.Shape(); pad.absellipse(0, -0.25 * s, 0.5 * s, 0.4 * s, 0, PI * 2, false, 0);
  return [pad, c(-0.55, 0.35, 0.2), c(-0.2, 0.62, 0.21), c(0.2, 0.62, 0.21), c(0.55, 0.35, 0.2)];
}
export function emblemGeo(kind, s, depth = 0.012) {
  const shapes = kind === 'bolt' ? boltShape(s) : kind === 'wind' ? featherShape(s) : kind === 'punch' ? pawShapes(s)
    : kind === 'magic' ? starShape(s) : heartShape(s);
  return extrude(shapes, depth, Math.max(0.002, s * 0.08));
}

/* ==================================================================== */
/* 레인저(변신 후): 키 약 1.85. h.build로 체격이 달라진다                   */
/* ==================================================================== */
export function makeRanger(h) {
  const M = materials(h);
  const root = new THREE.Group();
  const rig = { root, kind: 'ranger', M, h };
  const B = h.build || { sh: 40, waist: 19, limb: 1 };
  const sS = B.sh / 40, wS = B.waist / 19, L = B.limb;
  const slim = h.animal === 'fox';

  // 골반
  const hips = joint(root, V(0, 0.95, 0)); rig.hips = hips;
  hips.add(mesh(rb(0.27 * wS, 0.16, 0.17, 0.06), M.suit, V(0, -0.02, 0)));
  const cod = polyShape([[-0.11, 0.03], [0.11, 0.03], [0.05, -0.09], [-0.05, -0.09]], wS);
  hips.add(mesh(extrude(cod, 0.025, 0.012), M.armorDark, V(0, -0.03, 0.085), [-0.08, 0, 0]));
  for (const s of [-1, 1]) {
    if (slim) hips.add(mesh(rb(0.07, 0.13, 0.15, 0.03), M.armor, V(s * 0.135 * wS, -0.06, 0), [0, 0, s * 0.32]));
    else hips.add(mesh(rb(0.06, 0.1, 0.13, 0.025), M.armor, V(s * 0.14 * wS, -0.04, 0), [0, 0, s * 0.18]));
  }
  hips.add(mesh(rb(0.3 * wS, 0.05, 0.2, 0.024), M.silver, V(0, 0.06, 0)));
  hips.add(mesh(rb(0.11, 0.075, 0.035, 0.014), M.silver, V(0, 0.06, 0.105)));
  hips.add(mesh(rb(0.08, 0.05, 0.01, 0.005, 2), M.visor, V(0, 0.06, 0.122)));
  hips.add(mesh(emblemGeo(h.power, 0.02, 0.008), M.glow, V(0, 0.06, 0.13)));

  // 몸통
  const spine = joint(hips, V(0, 0.08, 0)); rig.spine = spine;
  spine.add(mesh(lathe([[0.0, 0.0], [0.12 * wS, 0.01], [0.125 * wS, 0.1], [0.16 * sS, 0.22], [0.185 * sS, 0.32], [0.17 * sS, 0.4], [0.08, 0.45], [0.0, 0.46]]), M.suit, V(0, 0, 0), null, [1, 1, 0.68 / sS]));
  spine.add(mesh(rb(0.36 * sS, 0.16 * (sS > 1.1 ? 1.15 : 1), 0.2, 0.06), M.armor, V(0, 0.34, 0.012)));
  const vplate = polyShape([[-0.17, 0.0], [0.17, 0.0], [0.1, -0.08], [0.0, -0.12], [-0.1, -0.08]], 1);
  spine.add(mesh(extrude(vplate, 0.05, 0.016), M.armor, V(0, 0.255, 0.07), null, [sS, 1, 1]));
  spine.add(mesh(rb(0.006, 0.12, 0.01, 0.003, 1), M.armorDark, V(0, 0.33, 0.115)));
  const cz = 0.118;
  spine.add(mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.03, 32), M.silver, V(0, 0.33, cz), [PI / 2, 0, 0]));
  spine.add(mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.034, 32), M.glow, V(0, 0.33, cz + 0.003), [PI / 2, 0, 0]));
  for (const s of [-1, 1]) spine.add(tube([V(s * 0.13 * wS, 0.2, 0.08), V(s * 0.09 * wS, 0.13, 0.086), V(s * 0.04, 0.06, 0.084), V(0, 0.02, 0.082)], 0.0045, M.glow));
  for (const s of [-1, 1]) spine.add(tube([V(s * 0.175 * sS, 0.28, 0.0), V(s * 0.15 * wS, 0.18, 0.02), V(s * 0.125 * wS, 0.06, 0.02)], 0.0045, M.glow));
  spine.add(mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 20), M.suit, V(0, 0.47, 0)));

  // 머리
  const head = joint(spine, V(0, 0.5, 0)); rig.head = head;
  buildRangerHelmet(head, h, M);

  // 등 장비
  if (h.power === 'bolt') spine.add(mesh(emblemGeo('bolt', 0.15, 0.03), M.accent, V(0.02, 0.3, -0.13), [0, 0, -0.3]));
  if (h.power === 'wind') {
    // 날개 추진기: 등 양쪽으로 뻗은 깃털 날개 두 장 + 분사구
    for (const s of [-1, 1]) {
      const w = joint(spine, V(s * 0.08, 0.34, -0.12)); w.rotation.set(0.15, s * -0.35, s * -0.95);
      w.add(mesh(emblemGeo('wind', 0.17, 0.02), M.armor, V(0, 0.15, 0)));
      w.add(mesh(emblemGeo('wind', 0.11, 0.022), M.accent, V(0, 0.14, 0.006)));
    }
    for (const s of [-1, 1]) {
      spine.add(mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.1, 20), M.silver, V(s * 0.05, 0.22, -0.13)));
      spine.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), M.glow, V(s * 0.05, 0.165, -0.13)));
    }
  }

  // 팔
  for (const side of [-1, 1]) {
    const sh = joint(spine, V(side * 0.215 * sS, 0.38, 0));
    const padS = sS > 1.1 ? 1.18 : slim ? 0.85 : 1;
    sh.add(mesh(rb(0.15 * padS, 0.075 * padS, 0.17 * padS, 0.035), M.armor, V(side * 0.035, 0.035, 0), [0, 0, side * -0.38]));
    sh.add(mesh(rb(0.13 * padS, 0.05, 0.15 * padS, 0.022), M.armor, V(side * 0.06, -0.015, 0), [0, 0, side * -0.65]));
    sh.add(mesh(sphere(0.055 * L, 20, 14), M.suit));
    sh.add(mesh(taper(0.24, 0.05 * L, 0.043 * L), M.suit));
    sh.add(mesh(lathe([[0.051 * L, 0], [0.056 * L, 0.03], [0.056 * L, 0.07], [0.05 * L, 0.09]]), M.armorDark, V(0, -0.17, 0)));
    const el = joint(sh, V(0, -0.265, 0));
    el.add(mesh(sphere(0.045 * L, 20, 14), M.suit));
    el.add(mesh(taper(0.22, 0.042 * L, 0.038 * L), M.suit));
    el.add(mesh(lathe([[0.046 * L, 0.0], [0.064 * L, 0.025], [0.062 * L, 0.12], [0.05 * L, 0.16]]), M.armor, V(0, -0.2, 0), null, [1, 1, 1.1]));
    el.add(mesh(new THREE.TorusGeometry(0.063 * L, 0.004, 8, 40), M.glow, V(0, -0.168, 0), [PI / 2, 0, 0], [1, 1.1, 1]));
    el.add(mesh(rb(0.03, 0.09, 0.05, 0.012), M.silver, V(side * 0.06 * L, -0.11, 0), [0, 0, side * 0.08]));
    const hand = joint(el, V(0, -0.24, 0));
    hand.add(mesh(rb(0.07 * L, 0.085, 0.07, 0.026), M.glove, V(0, -0.035, 0.005)));
    hand.add(mesh(taper(0.045, 0.015, 0.014), M.glove, V(-side * 0.035, -0.01, 0.025), [0.4, 0, side * 0.5]));
    rig[side < 0 ? 'armR' : 'armL'] = { sh, el, hand };
  }
  // 손 장비: 맥스 망치(오른손), 루시 별 지팡이(오른손)
  if (h.power === 'punch') {
    const g = joint(rig.armR.hand, V(0, -0.04, 0.0)); g.rotation.x = -PI / 2;
    g.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 16), M.armorDark, V(0, -0.1, 0)));
    g.add(mesh(rb(0.12, 0.13, 0.22, 0.03), M.armor, V(0, -0.31, 0)));
    for (const z of [-0.115, 0.115]) g.add(mesh(rb(0.13, 0.14, 0.025, 0.01, 2), M.silver, V(0, -0.31, z)));
    g.add(mesh(emblemGeo('punch', 0.03, 0.008), M.accent, V(0.064, -0.31, 0), [0, PI / 2, 0]));
  }
  if (h.power === 'magic') {
    const g = joint(rig.armR.hand, V(0, -0.04, 0.0)); g.rotation.x = -PI / 2;
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 12), M.silver, V(0, -0.08, 0)));
    g.add(mesh(emblemGeo('magic', 0.075, 0.03), M.accent, V(0, -0.3, 0), [0, 0, PI]));
    g.add(mesh(new THREE.SphereGeometry(0.02, 12, 10), M.glow, V(0, -0.3, 0.02)));
  }

  // 다리
  for (const side of [-1, 1]) {
    const hp = joint(hips, V(side * 0.085 * wS, -0.06, 0));
    hp.add(mesh(taper(0.4, 0.072 * L, 0.056 * L), M.suit));
    hp.add(mesh(rb(0.1 * L, 0.17, 0.05, 0.022), M.armor, V(side * 0.01, -0.16, 0.05), [-0.06, 0, 0]));
    hp.add(tube([V(side * 0.072 * L, -0.05, 0), V(side * 0.074 * L, -0.2, 0.0), V(side * 0.062 * L, -0.34, 0)], 0.0045, M.glow));
    const kn = joint(hp, V(0, -0.42, 0));
    kn.add(mesh(sphere(0.056 * L, 20, 14), M.suit));
    kn.add(mesh(taper(0.38, 0.054 * L, 0.045 * L), M.suit));
    kn.add(mesh(lathe([[0.06, -0.36], [0.064, -0.3], [0.072, -0.16], [0.08, -0.05], [0.074, -0.02]].map(([r, y]) => [r * L, y])), M.armor, V(0, 0, 0.006), null, [1, 1, 1.12]));
    kn.add(mesh(rb(0.12 * L, 0.022, 0.13 * L, 0.01, 2), M.silver, V(0, -0.035, 0.006)));
    const kp = polyShape([[-0.045, 0.05], [0.045, 0.05], [0.05, -0.02], [0, -0.07], [-0.05, -0.02]], L);
    kn.add(mesh(extrude(kp, 0.03, 0.01), M.armor, V(0, 0.0, 0.07 * L), [-0.15, 0, 0]));
    kn.add(tube([V(side * 0.075 * L, -0.08, 0.02), V(side * 0.074 * L, -0.2, 0.02), V(side * 0.064 * L, -0.3, 0.01)], 0.0045, M.glow));
    const an = joint(kn, V(0, -0.4, 0));
    an.add(mesh(rb(0.11 * L, 0.085, 0.21, 0.035), M.armor, V(0, -0.02, 0.035)));
    an.add(mesh(rb(0.116 * L, 0.025, 0.216, 0.01, 2), M.silver, V(0, -0.06, 0.035)));
    an.add(mesh(rb(0.08, 0.03, 0.05, 0.012), M.silver, V(0, 0.0, 0.12)));
    rig[side < 0 ? 'legR' : 'legL'] = { hp, kn, an };
  }
  return rig;
}

// 헬멧 위 동물 귀(레인저·딸 대원 공용). s: 크기 배율
function helmetEars(helm, h, M, R, s = 1) {
  const a = h.animal;
  for (const sd of [-1, 1]) {
    const ear = new THREE.Group(); helm.add(ear);
    if (a === 'squirrel') {
      ear.position.set(sd * R * 0.52, R * 0.72, -R * 0.12); ear.rotation.set(-0.15, 0, sd * -0.28);
      ear.add(mesh(new THREE.ConeGeometry(0.045 * s, 0.14 * s, 4), M.armor, V(0, 0.065 * s, 0), [0, PI / 4, 0], [1, 1, 0.42]));
      ear.add(mesh(new THREE.ConeGeometry(0.026 * s, 0.09 * s, 4), M.glow, V(0, 0.055 * s, 0.012 * s), [0, PI / 4, 0], [1, 1, 0.25]));
    } else if (a === 'owl') {
      // 바깥 45도로 뻗은 깃각
      ear.position.set(sd * R * 0.6, R * 0.62, 0); ear.rotation.set(-0.1, 0, sd * -0.85);
      ear.add(mesh(new THREE.ConeGeometry(0.05 * s, 0.17 * s, 4), M.armor, V(0, 0.08 * s, 0), [0, PI / 4, 0], [1, 1, 0.4]));
      ear.add(mesh(new THREE.ConeGeometry(0.028 * s, 0.11 * s, 4), M.glow, V(0, 0.07 * s, 0.012 * s), [0, PI / 4, 0], [1, 1, 0.25]));
    } else if (a === 'beaver') {
      // 낮고 둥근 귀
      ear.position.set(sd * R * 0.78, R * 0.55, -R * 0.1); ear.rotation.set(0, 0, sd * -0.6);
      ear.add(mesh(sphere(1, 28, 20), M.armor, V(0, 0.02 * s, 0), null, [0.05 * s, 0.045 * s, 0.03 * s]));
      ear.add(mesh(sphere(1, 20, 14), M.glow, V(0, 0.02 * s, 0.016 * s), null, [0.026 * s, 0.022 * s, 0.012 * s]));
    } else if (a === 'fox') {
      // 길고 뾰족한 여우 귀
      ear.position.set(sd * R * 0.5, R * 0.74, -R * 0.1); ear.rotation.set(-0.1, 0, sd * -0.22);
      ear.add(mesh(new THREE.ConeGeometry(0.052 * s, 0.2 * s, 4), M.armor, V(0, 0.095 * s, 0), [0, PI / 4, 0], [1, 1, 0.42]));
      ear.add(mesh(new THREE.ConeGeometry(0.03 * s, 0.13 * s, 4), M.glow, V(0, 0.08 * s, 0.013 * s), [0, PI / 4, 0], [1, 1, 0.25]));
    }
  }
}

function buildRangerHelmet(head, h, M) {
  const R = 0.14;
  const helm = new THREE.Group(); helm.position.y = 0.085; head.add(helm);
  const wide = h.animal === 'beaver' ? 1.08 : 1;
  const S = [wide, 1.1, 1.08];
  helm.add(mesh(sphere(R, 48, 32), M.armor, V(0, 0, 0), null, S));
  // 바이저(눈 높이 가로 띠)
  helm.add(mesh(new THREE.SphereGeometry(R * 1.03, 48, 16, PI / 2 - 0.95, 1.9, 1.24, 0.5), M.visor, V(0, 0, 0), null, S));
  // 은색 입가리개: 좁고 앞으로 살짝 튀어나온 턱
  helm.add(mesh(new THREE.SphereGeometry(R, 40, 16, PI / 2 - 0.42, 0.84, 1.8, 0.5), M.silver, V(0, -0.004, 0.008), null, [wide, 1.1, 1.13]));
  // 입가리개 양옆은 갑옷색 볼 판
  for (const s of [-1, 1]) helm.add(mesh(new THREE.SphereGeometry(R * 1.01, 24, 12, PI / 2 + s * 0.42 - (s < 0 ? 0.5 : 0), 0.5, 1.78, 0.55), M.armorDark, V(0, -0.004, 0.004), null, [wide, 1.1, 1.1]));
  // V자 챙(바이저 위). 부엉이는 깊게 꺾인 눈썹, 비버는 이마 띠
  const deep = h.animal === 'owl' ? 1.6 : 1;
  const brim = polyShape([[-0.115, 0.035], [0, -0.012 * deep], [0.115, 0.035], [0.105, 0.052], [0, 0.016 * (deep > 1 ? 0.4 : 1)], [-0.105, 0.052]], 1);
  helm.add(mesh(extrude(brim, 0.03, 0.006), h.animal === 'owl' ? M.accent : M.armorDark, V(0, 0.04, R * 0.98), [-0.3, 0, 0], [wide, 1, 1]));
  if (h.animal === 'owl') helm.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 4), M.armor, V(0, 0.15, 0.03), [-0.3, PI / 4, 0], [1, 1, 0.4]));
  // 귀 덮개
  for (const s of [-1, 1]) {
    helm.add(mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.03, 32), M.silver, V(s * R * 0.98 * wide, -0.01, 0), [0, 0, PI / 2]));
    helm.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.034, 24), M.glow, V(s * R * 0.98 * wide, -0.01, 0), [0, 0, PI / 2]));
  }
  helmetEars(helm, h, M, R, 1);
  // 이마 문양
  helm.add(mesh(emblemGeo(h.power, 0.04, 0.014), M.accent, V(0.0, 0.115, 0.085), [-0.55, 0, 0]));
}

/* ==================================================================== */
/* 동물(변신 전): 키 약 1.0, 큰 머리                                        */
/* ==================================================================== */
function cuteEye(head, M, x, y, z, s = 1, turn = 0.35) {
  for (const sd of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sd * x, y, z); eye.rotation.set(0, sd * turn, 0); head.add(eye);
    eye.add(mesh(sphere(1, 32, 24), M.eyeWhite, V(0, 0, 0), null, [0.068 * s, 0.085 * s, 0.04 * s]));
    eye.add(mesh(sphere(1, 32, 24), M.iris, V(0, -0.006 * s, 0.02 * s), null, [0.055 * s, 0.07 * s, 0.03 * s]));
    eye.add(mesh(sphere(1, 24, 16), M.pupil, V(0, -0.006 * s, 0.032 * s), null, [0.03 * s, 0.04 * s, 0.022 * s]));
    eye.add(mesh(sphere(0.016 * s, 12, 10), M.shine, V(-0.016 * s, 0.024 * s, 0.052 * s)));
    eye.add(mesh(sphere(0.008 * s, 10, 8), M.shine, V(0.018 * s, -0.026 * s, 0.05 * s)));
  }
}
function smile(head, M, y, z, w = 0.035) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const a = PI * (0.15 + 0.7 * i / 12); pts.push(V(Math.cos(a) * w, y - Math.sin(a) * w * 0.63, z - Math.abs(Math.cos(a)) * 0.012)); }
  head.add(tube(pts, 0.005, M.nose));
}

export function makeAnimal(h) {
  const M = materials(h);
  const a = h.animal;
  const root = new THREE.Group();
  const rig = { root, kind: 'animal', M, h };
  const hips = joint(root, V(0, 0.3, 0)); rig.hips = hips;
  const spine = joint(hips, V(0, 0, 0)); rig.spine = spine;
  const fat = a === 'beaver' ? 1.12 : a === 'fox' ? 0.92 : 1;
  spine.add(mesh(sphere(1), M.fur, V(0, 0.1, 0), null, [0.19 * fat, 0.22, 0.17 * fat]));
  spine.add(mesh(sphere(1), M.furLight, V(0, 0.08, 0.06), null, [0.14 * fat, 0.17, 0.13 * fat]));
  spine.add(mesh(emblemGeo(h.power, 0.05, 0.012), M.accent, V(0, 0.12, 0.19 * fat), [-0.15, 0, 0]));
  if (a === 'owl') for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
    const y = 0.02 + i * 0.06, x = sd * (0.04 + (i % 2) * 0.03);
    spine.add(tube([V(x - 0.018, y + 0.012, 0.185), V(x, y, 0.19), V(x + 0.018, y + 0.012, 0.185)], 0.005, M.fur));
  }
  if (a === 'fox') spine.add(mesh(new THREE.TorusGeometry(0.11, 0.035, 16, 40), M.scarf, V(0, 0.27, 0.01), [PI / 2 - 0.15, 0, 0]));

  // 머리
  const head = joint(spine, V(0, 0.32, 0)); rig.head = head;
  const headS = a === 'owl' ? [1.08, 0.92, 0.95] : a === 'beaver' ? [1.1, 0.93, 0.97] : a === 'fox' ? [1.02, 0.93, 0.95] : [1.05, 0.95, 0.95];
  head.add(mesh(sphere(0.3, 56, 40), M.fur, V(0, 0.2, 0), null, headS));
  if (a === 'owl') {
    // 하트형 얼굴 원반(밝은 깃털 두 장), 부리, 깃각
    for (const sd of [-1, 1]) head.add(mesh(sphere(1, 40, 28), M.furLight, V(sd * 0.1, 0.22, 0.16), [0, sd * 0.3, sd * 0.25], [0.15, 0.17, 0.12]));
    cuteEye(head, M, 0.105, 0.23, 0.255, 1.12, 0.3);
    head.add(mesh(new THREE.ConeGeometry(0.035, 0.08, 20), M.beak, V(0, 0.13, 0.29), [PI / 2 + 0.6, 0, 0], [1, 1, 0.8]));
    for (const sd of [-1, 1]) {
      const t = joint(head, V(sd * 0.21, 0.4, 0.02)); t.rotation.set(-0.15, 0, sd * -0.95);
      for (const [dz, len, rr, tilt] of [[0, 0.2, 0.034, 0], [-0.02, 0.15, 0.028, 0.35], [0.02, 0.13, 0.026, -0.35]])
        t.add(mesh(new THREE.ConeGeometry(rr, len, 16), M.fur, V(Math.sin(tilt) * 0.03 * sd, len / 2 - 0.01, dz), [0, 0, tilt * sd * 0.5], [1, 1, 0.55]));
    }
    for (const sd of [-1, 1]) head.add(mesh(sphere(1, 20, 14), M.blush, V(sd * 0.2, 0.12, 0.2), [0, sd * 0.6, 0], [0.045, 0.028, 0.02]));
  } else {
    // 주둥이·코·입
    if (a === 'fox') {
      // 여우: 볼까지 하얀 가면 + 앞으로 뾰족한 주둥이
      for (const sd of [-1, 1]) head.add(mesh(sphere(1, 32, 24), M.furLight, V(sd * 0.11, 0.08, 0.17), [0, sd * 0.4, 0], [0.13, 0.1, 0.11]));
      head.add(mesh(new THREE.ConeGeometry(0.075, 0.2, 32), M.furLight, V(0, 0.105, 0.3), [PI / 2, 0, 0], [1, 1, 0.8]));
      head.add(mesh(sphere(1, 24, 16), M.nose, V(0, 0.11, 0.4), null, [0.028, 0.022, 0.022]));
      head.add(mesh(sphere(0.007, 10, 8), M.shine, V(-0.008, 0.12, 0.42)));
      smile(head, M, 0.06, 0.33, 0.028);
    } else {
      const mw = a === 'beaver' ? 0.18 : 0.15;
      head.add(mesh(sphere(1, 40, 28), M.furLight, V(0, 0.1, 0.22), null, [mw, 0.105, 0.1]));
      head.add(mesh(sphere(1, 24, 16), M.nose, V(0, 0.15, 0.315), null, [a === 'beaver' ? 0.05 : 0.035, 0.028, 0.025]));
      head.add(mesh(sphere(0.009, 10, 8), M.shine, V(-0.01, 0.164, 0.336)));
      smile(head, M, 0.085, 0.318);
      if (a === 'beaver') {
        for (const sd of [-1, 1]) head.add(mesh(rb(0.03, 0.05, 0.012, 0.006, 2), M.eyeWhite, V(sd * 0.017, 0.045, 0.312)));
      } else {
        head.add(mesh(rb(0.03, 0.025, 0.01, 0.004, 2), M.eyeWhite, V(0, 0.06, 0.315)));
        for (const sd of [-1, 1]) head.add(mesh(sphere(0.085, 32, 24), M.fur, V(sd * 0.215, 0.09, 0.05)));
      }
    }
    cuteEye(head, M, 0.11, 0.24, 0.235, a === 'fox' ? 0.95 : 1);
    for (const sd of [-1, 1]) head.add(mesh(sphere(1, 20, 14), M.blush, V(sd * 0.19, 0.12, 0.22), [0, sd * 0.6, 0], [0.05, 0.03, 0.02]));
    if (a !== 'beaver') head.add(mesh(emblemGeo(h.power, 0.045, 0.012), M.accent, V(0, 0.38, 0.22), [-0.6, 0, 0]));
    // 귀
    for (const sd of [-1, 1]) {
      const ear = new THREE.Group(); head.add(ear);
      if (a === 'squirrel') {
        ear.position.set(sd * 0.17, 0.42, -0.02); ear.rotation.set(-0.1, 0, sd * -0.3);
        ear.add(mesh(sphere(1, 32, 24), M.fur, V(0, 0.08, 0), null, [0.075, 0.12, 0.04]));
        ear.add(mesh(sphere(1, 24, 16), M.earInner, V(0, 0.07, 0.022), null, [0.048, 0.085, 0.022]));
        ear.add(mesh(new THREE.ConeGeometry(0.03, 0.08, 16), M.fur, V(0, 0.215, -0.005), null, [1, 1, 0.6]));
      } else if (a === 'beaver') {
        ear.position.set(sd * 0.26, 0.36, -0.03); ear.rotation.set(0, 0, sd * -0.5);
        ear.add(mesh(sphere(1, 28, 20), M.fur, V(0, 0, 0), null, [0.06, 0.055, 0.035]));
        ear.add(mesh(sphere(1, 20, 14), M.earInner, V(0, 0, 0.02), null, [0.035, 0.032, 0.015]));
      } else if (a === 'fox') {
        ear.position.set(sd * 0.16, 0.43, -0.03); ear.rotation.set(-0.1, 0, sd * -0.32);
        ear.add(mesh(new THREE.ConeGeometry(0.1, 0.27, 32), M.fur, V(0, 0.11, 0), null, [1, 1, 0.45]));
        ear.add(mesh(new THREE.ConeGeometry(0.065, 0.19, 24), M.earInner, V(0, 0.09, 0.025), null, [1, 1, 0.3]));
      }
    }
  }

  // 팔(부엉이는 날개)
  for (const side of [-1, 1]) {
    const sh = joint(spine, V(side * 0.16 * fat, 0.2, 0.02));
    if (a === 'owl') {
      sh.add(mesh(sphere(1, 32, 20), M.fur, V(side * 0.01, -0.09, -0.01), [0, 0, side * 0.12], [0.05, 0.13, 0.1]));
      sh.add(mesh(sphere(1, 24, 16), M.furLight, V(side * 0.03, -0.17, 0), [0, 0, side * 0.15], [0.03, 0.06, 0.07]));
      rig[side < 0 ? 'armR' : 'armL'] = { sh, el: sh, hand: sh };
      continue;
    }
    sh.add(mesh(taper(0.13, 0.045, 0.04), M.fur));
    const hand = joint(sh, V(0, -0.15, 0));
    hand.add(mesh(sphere(0.045, 20, 16), M.furLight));
    rig[side < 0 ? 'armR' : 'armL'] = { sh, el: hand, hand };
  }
  // 다리
  for (const side of [-1, 1]) {
    const hp = joint(hips, V(side * 0.09 * fat, 0.0, 0));
    hp.add(mesh(taper(0.15, 0.06, 0.05), a === 'owl' ? M.furLight : M.fur));
    const an = joint(hp, V(0, -0.2, 0));
    if (a === 'owl') for (const dx of [-0.03, 0, 0.03]) an.add(mesh(taper(0.07, 0.016, 0.012), M.beak, V(dx, -0.035, 0.0), [-1.35, dx * 8, 0]));
    else an.add(mesh(sphere(1, 24, 16), M.furLight, V(0, -0.03, 0.04), null, [0.065, 0.045, 0.1]));
    rig[side < 0 ? 'legR' : 'legL'] = { hp, kn: an, an };
  }
  // 꼬리
  const tail = joint(hips, V(0, 0.05, -0.15)); rig.tail = tail;
  if (a === 'squirrel' || a === 'fox') {
    // 몸 뒤에서 위로 말려 올라가는 큰 털 꼬리(구를 이어 붙인다). 여우는 옆으로 휘고 끝이 하얗다
    const N = 16;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      let p, r, mat;
      if (a === 'squirrel') {
        const an = t * PI * 1.25;
        r = 0.06 + Math.sin(t * PI) * 0.075 + t * 0.04;
        p = V(0.02 * Math.sin(t * 3), 0.05 + Math.sin(an) * 0.34 + t * 0.32, -0.08 - (1 - Math.cos(an)) * 0.2 + t * 0.06);
        mat = i % 3 === 2 ? M.furLight : M.fur;
      } else {
        r = 0.05 + Math.sin(t * PI * 0.9) * 0.08;
        p = V(t * 0.28, 0.02 + t * 0.3 - t * t * 0.1, -0.05 - t * 0.22);
        mat = t > 0.78 ? M.furLight : M.fur;
      }
      tail.add(mesh(sphere(r, 28, 20), mat, p));
    }
  } else if (a === 'beaver') {
    // 넓적한 격자 꼬리
    const pad = joint(tail, V(0, -0.15, -0.12)); pad.rotation.x = -0.45;
    pad.add(mesh(sphere(1, 32, 20), M.furDark, V(0, 0, -0.12), null, [0.12, 0.028, 0.18]));
    for (let i = -2; i <= 2; i++) {
      pad.add(mesh(rb(0.008, 0.008, 0.28, 0.003, 1), M.fur, V(i * 0.04, 0.026, -0.12)));
      pad.add(mesh(rb(0.18, 0.008, 0.008, 0.003, 1), M.fur, V(0, 0.026, -0.12 + i * 0.05)));
    }
  } else if (a === 'owl') {
    for (const sd of [-1, 0, 1]) tail.add(mesh(sphere(1, 20, 14), sd ? M.fur : M.furLight, V(sd * 0.05, -0.06, -0.03), [0.9, 0, sd * 0.4], [0.035, 0.1, 0.02]));
  }
  return rig;
}

/* ==================================================================== */
/* 딸 대원: 2.6등신 꼬마 히어로, 헬멧 창으로 얼굴 사진                         */
/* ==================================================================== */
// faceTex: THREE.Texture(얼굴 사진). kid.fx·fy·fr: 사진 안 얼굴 가운데와 반폭(0~1)
export function makeKid(kid, h, faceTex) {
  const M = materials(h);
  const root = new THREE.Group();
  const rig = { root, kind: 'kid', M, h, kid };
  const hips = joint(root, V(0, 0.36, 0)); rig.hips = hips;
  hips.add(mesh(rb(0.2, 0.11, 0.14, 0.05), M.suit, V(0, 0, 0)));
  hips.add(mesh(rb(0.22, 0.04, 0.16, 0.018), M.silver, V(0, 0.05, 0)));
  hips.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 24), M.glow, V(0, 0.05, 0.085), [PI / 2, 0, 0]));
  const spine = joint(hips, V(0, 0.06, 0)); rig.spine = spine;
  spine.add(mesh(lathe([[0, 0], [0.1, 0.005], [0.105, 0.08], [0.12, 0.16], [0.11, 0.21], [0.05, 0.24], [0, 0.245]]), M.suit, V(0, 0, 0), null, [1, 1, 0.78]));
  spine.add(mesh(rb(0.25, 0.12, 0.18, 0.05), M.armor, V(0, 0.16, 0.01)));
  spine.add(mesh(emblemGeo('heart', 0.035, 0.014), M.heart, V(0, 0.16, 0.104)));
  for (const s of [-1, 1]) spine.add(tube([V(s * 0.09, 0.1, 0.07), V(s * 0.06, 0.05, 0.08), V(0, 0.0, 0.08)], 0.004, M.glow));
  spine.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 24), M.scarf, V(0, 0.235, 0)));

  // 머리(헬멧)
  const head = joint(spine, V(0, 0.25, 0)); rig.head = head;
  const R = 0.2, hc = V(0, 0.17, 0);
  const helm = joint(head, hc);
  // 앞 창 범위(경도 phi, 위도 theta)
  const P0 = PI / 2 - 0.95, PW = 1.9, T0 = 0.72, TW = 1.42;
  helm.add(mesh(new THREE.SphereGeometry(R, 48, 32, P0 + PW, PI * 2 - PW), M.armor));          // 뒤쪽
  helm.add(mesh(new THREE.SphereGeometry(R, 24, 12, P0, PW, 0, T0), M.armor));                  // 창 위
  helm.add(mesh(new THREE.SphereGeometry(R, 24, 12, P0, PW, T0 + TW, PI - T0 - TW), M.armor));  // 창 아래(턱)
  // 얼굴 사진(창 안쪽 곡면). 사진을 앞에서 비추듯 평면으로 투영해 가장자리가 늘어나지 않게 한다.
  // faceTex: 얼굴만 잘라 가장자리를 부드럽게 한 정사각형 사진(게임 쪽 faceCanvas)
  helm.add(mesh(new THREE.SphereGeometry(R * 0.9, 32, 24, P0 - 0.05, PW + 0.1, T0 - 0.05, TW + 0.1), new THREE.MeshStandardMaterial({ color: '#ffd9c4', roughness: 0.7 })));
  if (faceTex) {
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.75, transparent: true });
    const fg = new THREE.SphereGeometry(R * 0.93, 40, 30, P0 - 0.05, PW + 0.1, T0 - 0.05, TW + 0.1);
    planarUV(fg, 0.012, 0.142);
    helm.add(mesh(fg, faceMat));
  }
  // 유리(반사광만)
  helm.add(mesh(new THREE.SphereGeometry(R * 1.005, 32, 24, P0 - 0.02, PW + 0.04, T0 - 0.02, TW + 0.04), M.glass));
  // 창 테두리(은색 관)
  const rim = [];
  const onS = (ph, th, r = R * 1.01) => V(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th));
  const n = 18;
  for (let i = 0; i < n; i++) rim.push(onS(P0 + PW * i / n, T0));
  for (let i = 0; i < n; i++) rim.push(onS(P0 + PW, T0 + TW * i / n));
  for (let i = 0; i < n; i++) rim.push(onS(P0 + PW - PW * i / n, T0 + TW));
  for (let i = 0; i < n; i++) rim.push(onS(P0, T0 + TW - TW * i / n));
  helm.add(tube(rim, 0.012, M.silver, true));
  // 귀 덮개와 동물 귀
  for (const s of [-1, 1]) {
    helm.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 28), M.silver, V(s * R * 0.99, -0.01, -0.02), [0, 0, PI / 2]));
    helm.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.034, 20), M.glow, V(s * R * 0.99, -0.01, -0.02), [0, 0, PI / 2]));
  }
  helmetEars(helm, h, M, R, 1.35);
  helm.add(mesh(emblemGeo('heart', 0.03, 0.012), M.heart, V(0, R * 0.92, R * 0.38), [-1.1, 0, 0]));

  // 팔
  for (const side of [-1, 1]) {
    const sh = joint(spine, V(side * 0.14, 0.2, 0));
    sh.add(mesh(sphere(1, 24, 16), M.armor, V(side * 0.015, 0.015, 0), null, [0.06, 0.05, 0.065]));
    sh.add(mesh(taper(0.11, 0.035, 0.032), M.suit));
    const el = joint(sh, V(0, -0.12, 0));
    el.add(mesh(lathe([[0.036, 0], [0.045, 0.02], [0.044, 0.08], [0.036, 0.1]]), M.armor, V(0, -0.1, 0)));
    const hand = joint(el, V(0, -0.12, 0));
    hand.add(mesh(sphere(0.035, 20, 14), M.glove, V(0, -0.01, 0)));
    rig[side < 0 ? 'armR' : 'armL'] = { sh, el, hand };
  }
  // 하트 지팡이(오른손)
  const wand = joint(rig.armR.hand, V(0, -0.02, 0)); wand.rotation.x = -PI / 2;
  wand.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 12), M.silver, V(0, -0.06, 0)));
  wand.add(mesh(emblemGeo('heart', 0.04, 0.02), M.heart, V(0, -0.18, 0), [0, 0, PI]));
  // 다리
  for (const side of [-1, 1]) {
    const hp = joint(hips, V(side * 0.055, -0.04, 0));
    hp.add(mesh(taper(0.13, 0.042, 0.038), M.suit));
    const kn = joint(hp, V(0, -0.14, 0));
    kn.add(mesh(lathe([[0.045, 0.0], [0.05, -0.04], [0.046, -0.12], [0.05, -0.14]]), M.armor));
    const an = joint(kn, V(0, -0.15, 0));
    an.add(mesh(rb(0.075, 0.06, 0.13, 0.026), M.armor, V(0, -0.01, 0.025)));
    an.add(mesh(rb(0.078, 0.018, 0.133, 0.008, 2), M.silver, V(0, -0.04, 0.025)));
    rig[side < 0 ? 'legR' : 'legL'] = { hp, kn, an };
  }
  return rig;
}

/* ---------- 메시 합치기 ----------
   관절(움직이는 그룹)마다 아래 매달린 고정 메시를 재질별로 하나로 합친다.
   캐릭터 하나가 그리기 호출 150개 안팎에서 50개 안팎으로 줄어든다. */
export function bake(rig) {
  const joints = new Set([rig.root, rig.hips, rig.spine, rig.head, rig.tail]);
  for (const k of ['armL', 'armR', 'legL', 'legR']) if (rig[k]) for (const j of Object.values(rig[k])) joints.add(j);
  joints.delete(undefined);
  rig.root.updateMatrixWorld(true);
  const buckets = new Map();   // joint → Map(material → [geometry])
  const doomed = [];
  rig.root.traverse(o => {
    if (!o.isMesh) return;
    let j = o.parent;
    while (j && !joints.has(j)) j = j.parent;
    if (!j) return;
    const rel = new THREE.Matrix4().copy(j.matrixWorld).invert().multiply(o.matrixWorld);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(rel);
    if (!buckets.has(j)) buckets.set(j, new Map());
    const m = buckets.get(j);
    if (!m.has(o.material)) m.set(o.material, []);
    m.get(o.material).push(g);
    doomed.push(o);
  });
  for (const o of doomed) o.parent.remove(o);
  // 비어 버린 고정 그룹 정리
  const empties = [];
  rig.root.traverse(o => { if (!o.isMesh && !joints.has(o) && o.children.length === 0) empties.push(o); });
  for (const o of empties) o.parent && o.parent.remove(o);
  for (const [j, m] of buckets) for (const [mat, list] of m) {
    const merged = mergeGeometries(list, false);
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
    j.add(mesh);
  }
  return rig;
}

/* ---------- 자세 ----------
   pose(rig, name, t, o): name = idle | hero | pose | run | jump | land | cheer | fly | attack
   o.jump: crouch | rise | apex | fall, o.atk: 0~1(공격 진행) */
/* ---------- 자세 ---------- */
// name: 'idle' | 'run' | 'jump' | 'hero'(결정 자세). t: 초
export function pose(rig, name, t, o = {}) {
  const r = rig, A = r.armL, B = r.armR, L = r.legL, R = r.legR;
  const reset = g => g && g.rotation.set(0, 0, 0);
  [r.hips, r.spine, r.head, r.tail, A.sh, A.el, A.hand, B.sh, B.el, B.hand, L.hp, L.kn, L.an, R.hp, R.kn, R.an].forEach(reset);
  const isR = r.kind === 'ranger', isK = r.kind === 'kid', isA = r.kind === 'animal';
  const tool = isR && (r.h.power === 'punch' || r.h.power === 'magic');
  r.hips.position.y = r.hipY ?? (r.hipY = r.hips.position.y);
  const lift = v => { r.hips.position.y = r.hipY + v; };
  if (name === 'pose') name = 'hero';
  const br = Math.sin(t * 2.2);
  const rest = () => {
    r.spine.rotation.x = br * 0.015;
    r.head.rotation.x = -br * 0.02;
    A.sh.rotation.z = (isR ? 0.18 : 0.3) + br * 0.02; B.sh.rotation.z = -(isR ? 0.18 : 0.3) - br * 0.02;
    A.el.rotation.x = -0.15; B.el.rotation.x = -0.15;
    L.hp.rotation.z = 0.05; R.hp.rotation.z = -0.05;
  };
  if (name === 'idle') {
    rest(); r.head.rotation.y = Math.sin(t * 0.7) * 0.08;
    if (r.tail) r.tail.rotation.y = Math.sin(t * 1.6) * 0.15;
  } else if (name === 'hero') {
    rest(); r.head.rotation.y = 0.12;
    if (isA) { A.sh.rotation.set(-0.4, 0, 0.9); B.sh.rotation.z = -0.3; }
    else {
      A.sh.rotation.set(-1.2, 0, 0.25); A.el.rotation.set(-0.9, 0, 0);
      B.sh.rotation.set(-0.35, 0, -0.35); B.el.rotation.set(-0.9, 0, 0);
      L.hp.rotation.z = 0.12; R.hp.rotation.z = -0.1; R.hp.rotation.x = 0.08;
    }
  } else if (name === 'cheer') {
    const b = Math.abs(Math.sin(t * 6));
    lift(b * (isR ? 0.12 : 0.08));
    A.sh.rotation.set(-0.2, 0, 2.6 - b * 0.25); B.sh.rotation.set(-0.2, 0, -2.6 + b * 0.25);
    A.el.rotation.x = -0.3; B.el.rotation.x = -0.3;
    L.hp.rotation.z = 0.1 + b * 0.1; R.hp.rotation.z = -0.1 - b * 0.1;
    L.kn.rotation.x = b * 0.5; R.kn.rotation.x = b * 0.4; L.hp.rotation.x = -b * 0.3; R.hp.rotation.x = -b * 0.2;
    r.head.rotation.x = -0.15;
    if (r.tail) r.tail.rotation.y = Math.sin(t * 6) * 0.25;
  } else if (name === 'run') {
    const w = t * (isR ? 11 : 13), s = Math.sin(w), cc = Math.cos(w);
    lift(Math.abs(cc) * (isR ? 0.05 : 0.035));
    r.spine.rotation.x = isR ? 0.18 : 0.1; r.spine.rotation.y = s * 0.12;
    r.head.rotation.x = isR ? -0.12 : -0.06;
    L.hp.rotation.x = -s * 0.8; R.hp.rotation.x = s * 0.8;
    L.kn.rotation.x = Math.max(0, cc) * 1.2 + 0.15; R.kn.rotation.x = Math.max(0, -cc) * 1.2 + 0.15;
    A.sh.rotation.x = s * 0.85; B.sh.rotation.x = -s * 0.85;
    A.sh.rotation.z = 0.15; B.sh.rotation.z = -0.15;
    A.el.rotation.x = -1.3; B.el.rotation.x = -1.3;
    if (r.tail) { r.tail.rotation.x = -0.25 + cc * 0.08; r.tail.rotation.y = s * 0.2; }
  } else if (name === 'jump' || name === 'land') {
    const st = name === 'land' ? 'land' : (o.jump || 'apex');
    if (st === 'crouch' || st === 'land') {
      lift(isR ? -0.12 : -0.07);
      L.hp.rotation.x = -0.7; L.kn.rotation.x = 1.3; R.hp.rotation.x = -0.5; R.kn.rotation.x = 1.1;
      r.spine.rotation.x = 0.35; r.head.rotation.x = -0.25;
      A.sh.rotation.set(0.6, 0, 0.3); B.sh.rotation.set(0.6, 0, -0.3); A.el.rotation.x = -0.6; B.el.rotation.x = -0.6;
    } else if (st === 'rise') {
      L.hp.rotation.x = -0.25; R.hp.rotation.x = 0.3; R.kn.rotation.x = 0.4;
      A.sh.rotation.set(-2.7, 0, 0.3); B.sh.rotation.set(0.5, 0, -0.4); A.el.rotation.x = -0.2;
    } else if (st === 'apex') {
      L.hp.rotation.x = -1.0; L.kn.rotation.x = 1.5; R.hp.rotation.x = -0.4; R.kn.rotation.x = 1.0;
      A.sh.rotation.set(-2.2, 0, 0.6); B.sh.rotation.set(0.3, 0, -1.2); A.el.rotation.x = -0.3; B.el.rotation.x = -0.4;
      r.spine.rotation.x = 0.1;
    } else {
      L.hp.rotation.x = -0.5; L.kn.rotation.x = 0.6; R.hp.rotation.x = 0.1; R.kn.rotation.x = 0.3;
      A.sh.rotation.set(-1.4, 0, 0.9); B.sh.rotation.set(-0.2, 0, -1.0);
    }
  } else if (name === 'fly') {
    // 앞으로 누운 채 한 팔을 머리 위로 뻗는다
    r.hips.rotation.x = isA ? 0.5 : 1.15;
    r.head.rotation.x = isA ? -0.3 : -0.9;
    A.sh.rotation.set(-2.9, 0, 0.1); A.el.rotation.x = 0;
    B.sh.rotation.set(0.25, 0, -0.25); B.el.rotation.x = -0.2;
    const k = Math.sin(t * 8) * 0.12;
    L.hp.rotation.x = 0.15 + k; R.hp.rotation.x = 0.3 - k; L.kn.rotation.x = 0.35; R.kn.rotation.x = 0.6;
    if (r.tail) r.tail.rotation.x = -0.5;
  } else if (name === 'attack') {
    const k = o.atk ?? 1;
    rest();
    const P = tool ? B : A;   // 장비가 있으면 장비 든 팔로 친다
    const sd = P === A ? 1 : -1;
    if (k < 0.22) { P.sh.rotation.set(0.9, 0, sd * 0.3); P.el.rotation.x = -1.2; r.spine.rotation.y = sd * 0.35; }
    else {
      const e = Math.min(1, (k - 0.22) / 0.4);
      P.sh.rotation.set(0.9 - e * 2.55, 0, sd * 0.2); P.el.rotation.x = -1.2 + e * 1.15; r.spine.rotation.y = sd * (0.35 - e * 0.6);
    }
    L.hp.rotation.x = -0.35; R.hp.rotation.x = 0.25; L.kn.rotation.x = 0.3;
  }
}
