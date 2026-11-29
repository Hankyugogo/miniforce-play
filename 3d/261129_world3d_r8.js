// 미니특공대 3D 세계 r8(r30): 무대 테마 3종(도시·바닷가·겨울 마을, setTheme), 아기 동물 6종(토끼·판다·아기공룡 추가), 평상복 아이 바지·짧은 머리(kid.style = 'pants').
// r7(r27): 도시 색 한 단계 차분하게, 구름 바다.
// 미니특공대 3D 세계 r6(r21): 창문 유리 재질(거칠기·금속 지도), 하늘색 반사 장면, 발밑 그림자, 충격 고리, 입자 색 캐시.
// r5(r17): 바닥 블록·잔디·아스팔트 무늬, 건물 밑동 그늘·몰딩·옥상, 축제 거리 소품, 구름 바다.
// r4: 하늘·도시·길·소품, 장애물과 관문, 제노스·졸병·아기 동물·평상복 딸, 효과(입자).
// 모든 모델은 기본 도형을 조합한 장난감 모델이다. 공식 모델을 본뜨지 않는다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { emblemGeo, planarUV } from './261122_hero3d_r4.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---------- 재질 ---------- */
const MC = new Map();
// 장난감 플라스틱
export function toy(color, o = {}) {
  const key = color + '|' + JSON.stringify(o);
  let m = MC.get(key);
  if (m) return m;
  m = new THREE.MeshPhysicalMaterial({
    color, roughness: o.rough ?? 0.38, metalness: o.metal ?? 0, clearcoat: o.coat ?? 0.6, clearcoatRoughness: 0.15,
    emissive: new THREE.Color(o.emissive || '#000000'), emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    flatShading: !!o.flat,
  });
  if (o.opacity != null) m.depthWrite = false;
  MC.set(key, m);
  return m;
}
const glowMat = (col, k = 4) => toy(col, { emissive: col, ei: k, coat: 0, rough: 0.5 });

function mesh(geo, mat, pos, rot, scl, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) m.scale.set(scl[0], scl[1], scl[2]);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const sphere = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
function joint(parent, pos) { const g = new THREE.Group(); g.position.copy(pos); parent.add(g); return g; }

/* ---------- 정점 색으로 합치는 도구(도시·소품: 그리기 호출 줄이기) ---------- */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
// r27: 도시 건물·가게·소품의 색을 한 단계 차분하게(채도 0.68배, 밝기 0.92배) 해서 대원·별·장애물이 배경 위로 뜨게 한다.
// makeChunk가 짓는 동안만 켠다(구름·놀이 요소 색은 그대로)
let CALM = false;
// r30 무대 테마: 'city'(기본), 'beach'(파스텔 바닷가), 'winter'(눈 덮인 마을). 도시 조각을 지을 때 색을 바꾸고 지붕에 눈을 얹는다
let THEME = 'city';
export const THEMES = ['city', 'beach', 'winter'];
export function theme() { return THEME; }
const _hsl = {};
class Builder {
  constructor() { this.list = []; }
  add(geo, color, pos, rot, scl, uvMode) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
    _m4.compose(pos || V(0, 0, 0), _q.setFromEuler(_e), scl ? V(scl[0], scl[1], scl[2]) : V(1, 1, 1));
    g.applyMatrix4(_m4);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    _c.set(color);
    if (CALM) { _c.getHSL(_hsl); _c.setHSL(_hsl.h, _hsl.s * 0.68, _hsl.l * 0.92); }
    if (CALM && THEME === 'beach') { _c.getHSL(_hsl); _c.setHSL(_hsl.h, _hsl.s * 0.8, Math.min(0.95, _hsl.l * 0.72 + 0.27)); }
    if (CALM && THEME === 'winter') { _c.getHSL(_hsl); _c.setHSL(_hsl.h, _hsl.s * 0.42, Math.min(0.97, _hsl.l * 0.52 + 0.46)); }
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const uv = g.attributes.uv;
    if (uvMode === 'wall') {
      // 창문 무늬: 세계 좌표로 UV를 깐다(창 칸 2.2 × 3, 무늬 한 장에 4×4칸)
      const p = g.attributes.position, nn = g.attributes.normal;
      for (let i = 0; i < n; i++) {
        const nx = nn.getX(i), ny = nn.getY(i), nz = nn.getZ(i);
        if (Math.abs(ny) > 0.5) { uv.setXY(i, 0.01, 0.01); continue; }
        const along = Math.abs(nz) > Math.abs(nx) ? p.getX(i) : p.getZ(i);
        uv.setXY(i, along / 8.8, (p.getY(i) - 1.2) / 12);
      }
    } else if (uvMode !== 'keep') {
      for (let i = 0; i < n; i++) uv.setXY(i, 0.01, 0.01);
    }
    this.list.push(g);
  }
  build(mat, shadow = false) {
    if (!this.list.length) return null;
    const m = new THREE.Mesh(mergeGeometries(this.list, false), mat);
    m.castShadow = shadow; m.receiveShadow = true;
    this.list.forEach(g => g.dispose());
    this.list = [];
    return m;
  }
}

/* ---------- 텍스처 ---------- */
function canvasTex(w, h, paint, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  paint(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// 창문 무늬 4×4칸. 흰 벽(정점 색으로 물든다), 들어간 창(위·왼쪽 그늘), 창틀, 창턱, 커튼·블라인드·화분
// 창 자리(유리 사각형)는 밤 빛 지도(WIN_EM)와 같아야 한다
const WIN = canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  const r = rng(7), cw = w / 4, ch = h / 4;
  // 벽 잔무늬(아주 옅게)와 층마다 가는 띠
  for (let i = 0; i < 1400; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.5)'; x.fillRect(r() * w, r() * h, 2, 2); }
  for (let j = 0; j < 4; j++) {
    const Y = j * ch + ch * 0.93;
    x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(0, Y + 5, w, 3);
    x.fillStyle = '#f3f3f6'; x.fillRect(0, Y, w, 5);
  }
  const CUR = ['#ff9eb5', '#ffd166', '#8fd3ff', '#a8e6a1', '#c7a8ff', '#ffb38a'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const X = i * cw, Y = j * ch;
    const gx = X + cw * 0.18, gy = Y + ch * 0.2, gw = cw * 0.64, gh = ch * 0.54;
    // 바깥 창틀 + 창 둘레 그림자
    x.fillStyle = 'rgba(40,40,60,.10)'; x.fillRect(gx - 6, gy - 4, gw + 14, gh + 12);
    x.fillStyle = '#e4e6ee'; x.fillRect(gx - 6, gy - 6, gw + 12, gh + 12);
    const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh);
    const lit = r() < 0.5;
    g.addColorStop(0, lit ? '#a9d0f4' : '#86abd4'); g.addColorStop(0.55, '#5f84b3'); g.addColorStop(1, '#3f5a86');
    x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
    // 안쪽(방) 느낌: 아래쪽이 조금 밝은 방 벽
    x.fillStyle = 'rgba(255,240,220,.10)'; x.fillRect(gx, gy + gh * 0.62, gw, gh * 0.38);
    const kind = r();
    if (kind < 0.32) {
      // 양쪽 커튼
      const c = CUR[Math.floor(r() * CUR.length)];
      x.fillStyle = c;
      for (const sd of [0, 1]) {
        const cx0 = sd ? gx + gw * 0.78 : gx, cww = gw * 0.22;
        x.beginPath(); x.moveTo(cx0, gy); x.lineTo(cx0 + cww, gy);
        x.quadraticCurveTo(sd ? cx0 - 2 : cx0 + cww + 2, gy + gh * 0.6, cx0 + (sd ? cww * 0.4 : cww * 0.6), gy + gh);
        x.lineTo(sd ? cx0 + cww : cx0, gy + gh); x.closePath(); x.fill();
      }
      x.fillStyle = 'rgba(0,0,0,.12)'; for (const sd of [0, 1]) for (let k = 1; k < 4; k++) x.fillRect((sd ? gx + gw * 0.78 : gx) + k * gw * 0.055, gy, 2, gh * 0.8);
    } else if (kind < 0.5) {
      // 반쯤 내린 블라인드
      const bh = gh * (0.25 + r() * 0.35);
      x.fillStyle = '#f4efe4'; x.fillRect(gx, gy, gw, bh);
      x.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 6; k < bh; k += 7) x.fillRect(gx, gy + k, gw, 2);
    }
    // 들어간 창: 위·왼쪽 안쪽 그늘
    x.fillStyle = 'rgba(20,30,60,.28)'; x.fillRect(gx, gy, gw, 7); x.fillRect(gx, gy, 6, gh);
    // 반사 줄
    x.fillStyle = 'rgba(255,255,255,.40)';
    x.beginPath(); x.moveTo(gx + gw * 0.06, gy + gh * 0.92); x.lineTo(gx + gw * 0.25, gy + gh * 0.07); x.lineTo(gx + gw * 0.37, gy + gh * 0.07); x.lineTo(gx + gw * 0.18, gy + gh * 0.92); x.fill();
    // 가운데 창살
    x.fillStyle = '#e4e6ee'; x.fillRect(X + cw * 0.495, gy, 5, gh);
    // 창턱(밝은 윗면 + 그림자)
    x.fillStyle = '#ffffff'; x.fillRect(gx - 10, gy + gh + 4, gw + 20, 7);
    x.fillStyle = 'rgba(40,40,60,.22)'; x.fillRect(gx - 8, gy + gh + 11, gw + 16, 4);
    // 창턱 화분(꽃)
    if (r() < 0.28) {
      x.fillStyle = '#c9714a'; x.fillRect(gx + 4, gy + gh - 8, gw - 8, 12);
      x.fillStyle = '#5cbf4a'; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(gx + 8 + k * (gw - 16) / 8, gy + gh - 10, 6, 0, PI * 2); x.fill(); }
      const fc = ['#ff5b7f', '#ffd23b', '#ffffff', '#b07cff'][Math.floor(r() * 4)];
      x.fillStyle = fc; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(gx + 12 + k * (gw - 24) / 4, gy + gh - 15, 4.5, 0, PI * 2); x.fill(); }
    }
  }
});
// 벽 요철: 창은 들어가고 창턱·층 띠는 나온다(빛을 받아 입체감)
const WIN_BUMP = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h);
  const cw = w / 4, ch = h / 4;
  for (let j = 0; j < 4; j++) { x.fillStyle = '#d0d0d0'; x.fillRect(0, j * ch + ch * 0.93, w, 3); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const gx = i * cw + cw * 0.18, gy = j * ch + ch * 0.2, gw = cw * 0.64, gh = ch * 0.54;
    x.fillStyle = '#c4c4c4'; x.fillRect(gx - 3, gy - 3, gw + 6, gh + 6);
    x.fillStyle = '#3a3a3a'; x.fillRect(gx, gy, gw, gh);
    x.fillStyle = '#e6e6e6'; x.fillRect(gx - 5, gy + gh + 2, gw + 10, 4);
  }
}, false);
WIN_BUMP.wrapS = WIN_BUMP.wrapT = THREE.RepeatWrapping;
WIN.wrapS = WIN.wrapT = THREE.RepeatWrapping;
// 밤에 켜지는 창(빛 지도)
const WIN_EM = canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const r = rng(11), cw = w / 4, ch = h / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (r() < 0.42) continue;
    x.fillStyle = r() < 0.5 ? '#ffd27a' : '#ffe9b0';
    x.fillRect(i * cw + cw * 0.18, j * ch + ch * 0.2, cw * 0.64, ch * 0.54);
  }
});
WIN_EM.wrapS = WIN_EM.wrapT = THREE.RepeatWrapping;
// 재질 지도(r21): 벽은 거칠고(0.8) 유리는 매끈해(0.12) 하늘이 비친다. 초록 = 거칠기, 파랑 = 금속.
// 유리 자리는 WIN 그림에서 푸른 점을 골라 만든다(커튼·블라인드·화분은 벽처럼 거칠게 남는다)
const WIN_RM = canvasTex(256, 256, (x, w, h) => {
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const sx = src.getContext('2d'); sx.drawImage(WIN.image, 0, 0, w, h);
  const a = sx.getImageData(0, 0, w, h).data, out = x.createImageData(w, h), o = out.data;
  const cw = w / 4, ch = h / 4;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, u = (i % cw) / cw, v = (j % ch) / ch;
    const inGlass = u > 0.18 && u < 0.82 && v > 0.2 && v < 0.74;
    const glass = inGlass && a[k + 2] - a[k] > 28;
    o[k] = 0; o[k + 1] = glass ? 31 : 204; o[k + 2] = glass ? 150 : 5; o[k + 3] = 255;
  }
  x.putImageData(out, 0, 0);
}, false);
WIN_RM.wrapS = WIN_RM.wrapT = THREE.RepeatWrapping;
// 바닥: 산책로 타일, 연석, 잔디, 찻길, 건너편 보도. x 방향 8단위 반복, z는 -16 ~ +10
export const GROUND_Z0 = -16, GROUND_Z1 = 10, GROUND_PERIOD = 8;
// 가로로 이어 붙여도 이음매가 안 보이게 x를 감아서 그린다
function wrapDraw(w, x0, ww, fn) { fn(x0); if (x0 + ww > w) fn(x0 - w); if (x0 < 0) fn(x0 + w); }
function blotches(x, w, y0, y1, n, cols, r, rmin, rmax) {
  for (let i = 0; i < n; i++) {
    const cx = r() * w, cy = y0 + r() * (y1 - y0), rad = rmin + r() * (rmax - rmin), col = cols[Math.floor(r() * cols.length)];
    wrapDraw(w, cx - rad, rad * 2, X => {
      const g = x.createRadialGradient(X + rad, cy, 0, X + rad, cy, rad);
      g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      x.fillStyle = g; x.fillRect(X, Math.max(y0, cy - rad), rad * 2, Math.min(y1, cy + rad) - Math.max(y0, cy - rad));
    });
  }
}
const GROUND = canvasTex(512, 1664, (x, w, h) => {
  const ppu = h / (GROUND_Z1 - GROUND_Z0);   // 1단위 = 64px
  const Z = z => (z - GROUND_Z0) * ppu;      // 위가 z0(먼 쪽)
  const band = (z0, z1, col) => { x.fillStyle = col; x.fillRect(0, Z(z0), w, Z(z1) - Z(z0)); };
  const r = rng(321);
  const shadeBand = (z0, z1, from, to) => { const g = x.createLinearGradient(0, Z(z0), 0, Z(z1)); g.addColorStop(0, from); g.addColorStop(1, to); x.fillStyle = g; x.fillRect(0, Z(z0), w, Z(z1) - Z(z0)); };
  // 블록 깔기: 행마다 반 칸씩 엇갈린 직사각형 블록. 블록마다 색을 조금씩 다르게, 윗변 밝게·아랫변 어둡게
  function pavers(z0, z1, tw, th, base, grout, alt, altP) {
    band(z0, z1, grout);
    const rows = Math.round((z1 - z0) / th), pw = tw * ppu, ph = (Z(z1) - Z(z0)) / rows, cb = new THREE.Color();
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * pw / 2, y = Z(z0) + j * ph;
      for (let k = -1; k < w / pw + 1; k++) {
        const X = k * pw + off;
        cb.set(r() < altP ? alt : base); const l = (r() - 0.5) * 0.07; cb.offsetHSL(0, 0, l);
        wrapDraw(w, X, pw, XX => {
          x.fillStyle = '#' + cb.getHexString(); x.fillRect(XX + 1.5, y + 1.5, pw - 3, ph - 3);
          x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(XX + 1.5, y + 1.5, pw - 3, 2);
          x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(XX + 1.5, y + 1.5, 2, ph - 3);
          x.fillStyle = 'rgba(90,60,30,.16)'; x.fillRect(XX + 1.5, y + ph - 4, pw - 3, 2.5);
        });
        // 닳은 점
        if (r() < 0.35) { x.fillStyle = 'rgba(120,90,60,.10)'; const sx = X + 4 + r() * (pw - 12), sy = y + 3 + r() * (ph - 8); wrapDraw(w, sx, 8, XX => x.fillRect(XX, sy, 3 + r() * 5, 2 + r() * 3)); }
      }
    }
    for (let i = 0; i < 900 * (z1 - z0) / 6; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.08)' : 'rgba(255,255,255,.12)'; x.fillRect(r() * w, Z(z0) + r() * (Z(z1) - Z(z0)), 1.5, 1.5); }
  }
  function grass(z0, z1, base, n) {
    band(z0, z1, base);
    blotches(x, w, Z(z0), Z(z1), 14 * (z1 - z0), ['rgba(60,140,50,.28)', 'rgba(170,225,110,.30)', 'rgba(110,190,80,.25)'], r, 18, 60);
    const G = ['rgba(40,110,40,.30)', 'rgba(230,255,200,.20)', 'rgba(70,150,50,.28)', 'rgba(150,215,100,.30)'];
    for (let i = 0; i < n; i++) {
      const gx = r() * w, gy = Z(z0) + 4 + r() * (Z(z1) - Z(z0) - 8);
      x.strokeStyle = G[i % 4]; x.lineWidth = 1.6; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (r() - 0.5) * 4, gy - 4 - r() * 5); x.stroke();
    }
    // 토끼풀·작은 꽃 점
    for (let i = 0; i < 10 * (z1 - z0); i++) { x.fillStyle = r() < 0.7 ? 'rgba(255,255,255,.75)' : 'rgba(255,220,80,.8)'; x.beginPath(); x.arc(r() * w, Z(z0) + 4 + r() * (Z(z1) - Z(z0) - 8), 1.6, 0, PI * 2); x.fill(); }
  }
  // 건너편 보도(회색 네모 블록)
  pavers(-16, -13.2, 0.8, 0.7, '#ddd4c8', '#bdb3a6', '#e8d4c4', 0.15);
  band(-13.2, -12.9, '#ecebe6'); shadeBand(-12.98, -12.9, 'rgba(0,0,0,0)', 'rgba(0,0,0,.18)');
  // 찻길: 아스팔트 알갱이, 바퀴 자국, 덧댄 자리
  band(-12.9, -5.4, '#5d6270');
  blotches(x, w, Z(-12.9), Z(-5.4), 26, ['rgba(40,44,56,.22)', 'rgba(120,126,140,.16)'], r, 20, 70);
  for (const zc of [-7.3, -10.9]) for (const dz of [-0.45, 0.45]) {
    const g = x.createLinearGradient(0, Z(zc + dz - 0.25), 0, Z(zc + dz + 0.25));
    g.addColorStop(0, 'rgba(30,32,40,0)'); g.addColorStop(0.5, 'rgba(30,32,40,.16)'); g.addColorStop(1, 'rgba(30,32,40,0)');
    x.fillStyle = g; x.fillRect(0, Z(zc + dz - 0.25), w, Z(zc + dz + 0.25) - Z(zc + dz - 0.25));
  }
  for (let i = 0; i < 2; i++) { const px = r() * w, py = Z(-12.2) + r() * (Z(-6) - Z(-12.2)); x.fillStyle = 'rgba(70,74,86,.55)'; wrapDraw(w, px, 70, XX => x.fillRect(XX, py, 50 + r() * 20, 26 + r() * 14)); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)'; x.fillRect(r() * w, Z(-12.9) + r() * (Z(-5.4) - Z(-12.9)), 1.5, 1.5); }
  shadeBand(-12.9, -12.6, 'rgba(0,0,0,.22)', 'rgba(0,0,0,0)'); shadeBand(-5.7, -5.4, 'rgba(0,0,0,0)', 'rgba(0,0,0,.22)');
  x.fillStyle = '#f7f4e6'; for (let i = 0; i < 2; i++) x.fillRect(i * 256 + 40, Z(-9.25), 150, 14);
  x.fillStyle = '#ffd34d'; x.fillRect(0, Z(-12.5), w, 6); x.fillRect(0, Z(-5.85), w, 6);
  for (let i = 0; i < 600; i++) { x.fillStyle = 'rgba(93,98,112,.35)'; x.fillRect(r() * w, r() < 0.5 ? Z(-12.5) + r() * 6 : Z(-5.85) + r() * 6, 2, 2); }
  for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(93,98,112,.30)'; x.fillRect(r() * w, Z(-9.25) + r() * 14, 2, 2); }
  band(-5.4, -5.1, '#ecebe6');
  grass(-5.1, -3.3, '#74bf58', 900);          // 나무 심은 잔디
  shadeBand(-5.1, -4.85, 'rgba(30,60,20,.30)', 'rgba(30,60,20,0)'); shadeBand(-3.55, -3.3, 'rgba(30,60,20,0)', 'rgba(30,60,20,.30)');
  band(-3.3, -3.0, '#d3ccc2');                 // 연석(입체 연석이 덮는다)
  // 산책로 블록(따뜻한 베이지, 가끔 분홍 블록)
  pavers(-3.0, 3.0, 1.0, 0.5, '#efe0c8', '#cdb99c', '#f4d3c4', 0.08);
  shadeBand(-3.0, -2.7, 'rgba(90,60,30,.20)', 'rgba(90,60,30,0)'); shadeBand(2.7, 3.0, 'rgba(90,60,30,0)', 'rgba(90,60,30,.16)');
  x.fillStyle = 'rgba(255,120,160,.38)'; x.fillRect(0, Z(-0.08), w, Z(0.08) - Z(-0.08));
  x.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 8; i++) x.fillRect(i * 64 + 10, Z(-1.9), 44, 4), x.fillRect(i * 64 + 10, Z(1.9), 44, 4);
  band(3.0, 3.3, '#d3ccc2');
  grass(3.3, 10, '#7fc65c', 2600);            // 앞쪽 잔디
  shadeBand(3.3, 3.65, 'rgba(30,60,20,.30)', 'rgba(30,60,20,0)');
  shadeBand(9.2, 10, 'rgba(127,196,94,0)', 'rgba(127,196,94,1)');   // 먼 바닥 판 색으로 이어진다
});
GROUND.wrapS = THREE.RepeatWrapping;
// r30: 테마 바닥. 도시 바닥 그림 위에 덧칠한다(바닷가: 찻길 → 잔잔한 바다, 잔디 → 모래 / 겨울: 눈 덮개)
const GROUND_T = { city: GROUND };
function themedGround(name) {
  if (GROUND_T[name]) return GROUND_T[name];
  const src = GROUND.image, w = src.width, h = src.height;
  const t = canvasTex(w, h, x => {
    x.drawImage(src, 0, 0);
    const ppu = h / (GROUND_Z1 - GROUND_Z0), Z = z => (z - GROUND_Z0) * ppu, r = rng(777);
    const fill = (z0, z1, col) => { x.fillStyle = col; x.fillRect(0, Z(z0), w, Z(z1) - Z(z0)); };
    const dots = (z0, z1, n, cols, s = 1.6) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(r() * w, Z(z0) + r() * (Z(z1) - Z(z0)), s, s); } };
    if (name === 'beach') {
      const g = x.createLinearGradient(0, Z(-12.9), 0, Z(-5.4)); g.addColorStop(0, '#62c4e6'); g.addColorStop(1, '#a6e6f2');
      x.fillStyle = g; x.fillRect(0, Z(-12.9), w, Z(-5.4) - Z(-12.9));
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3;
      for (let j = 0; j < 9; j++) { const y = Z(-12.5 + j * 0.8); x.beginPath(); for (let X = 0; X <= w; X += 8) x.lineTo(X, y + Math.sin(X / w * PI * 8 + j) * 4); x.stroke(); }
      fill(-5.9, -5.4, 'rgba(255,255,255,.7)');                        // 물가 거품
      for (const [z0, z1] of [[-5.4, -3.0], [3.0, 10]]) { fill(z0, z1, 'rgba(244,222,176,.93)'); dots(z0, z1, 3000 * (z1 - z0) / 6, ['rgba(200,160,110,.35)', 'rgba(255,255,255,.5)']); }
      fill(-16, -13.0, 'rgba(250,236,210,.55)');
      for (let i = 0; i < 30; i++) { x.fillStyle = ['#ff9eb5', '#ffffff', '#ffd166'][i % 3]; x.beginPath(); x.arc(r() * w, Z(3.6) + r() * (Z(9.5) - Z(3.6)), 3, 0, PI * 2); x.fill(); }   // 조개 점
    } else if (name === 'winter') {
      for (const [z0, z1] of [[-5.1, -3.3], [3.3, 10]]) { fill(z0, z1, 'rgba(250,252,255,.86)'); dots(z0, z1, 2500 * (z1 - z0) / 6, ['rgba(170,190,220,.35)', 'rgba(255,255,255,.9)']); }
      fill(-12.9, -5.4, 'rgba(228,235,247,.62)');
      fill(-3.0, 3.0, 'rgba(255,255,255,.6)');
      fill(-16, -13.2, 'rgba(255,255,255,.5)');
      dots(-16, 10, 4000, ['rgba(255,255,255,.95)', 'rgba(190,210,240,.5)'], 2);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return (GROUND_T[name] = t);
}
// 바닥·먼 바닥 색(테마별)
const GROUND_COL = { city: { far: '#b9c7a8', near: '#7fc45e', curb: '#e9e4dc' }, beach: { far: '#6fcbe4', near: '#f2dcae', curb: '#fff6e6' }, winter: { far: '#eef3f9', near: '#f6f9fd', curb: '#ffffff' } };

/* ==================================================================== */
/* 하늘                                                                  */
/* ==================================================================== */
export const SKIES = {
  morning: { top: '#2f7fe8', mid: '#86c4ff', hor: '#fff0d9', sun: '#fff3c4', sunDir: [0.45, 0.42, -0.79], fog: '#cfe3f7', fogNear: 60, fogFar: 300,
    hemi: ['#dbeaff', '#8a7a62', 0.7], key: ['#fff1dc', 2.2], rim: ['#bfe1ff', 1.1], winEm: 0, env: 0.5, exposure: 0.95 },
  sky: { top: '#2a6fe0', mid: '#79b8ff', hor: '#e9f7ff', sun: '#fff7d6', sunDir: [0.5, 0.5, -0.7], fog: '#d3ebff', fogNear: 40, fogFar: 260,
    hemi: ['#e3f1ff', '#9ab0c8', 0.85], key: ['#fff4e2', 2.2], rim: ['#cfe8ff', 1.2], winEm: 0, env: 0.55, exposure: 0.95 },
  sunset: { top: '#2b2466', mid: '#b4559a', hor: '#ffad6b', sun: '#ffcf8a', sunDir: [0.6, 0.12, -0.79], fog: '#c27a8f', fogNear: 35, fogFar: 200,
    hemi: ['#ffb7a0', '#3a2a55', 0.75], key: ['#ffb27a', 2.2], rim: ['#b48cff', 1.6], winEm: 1.4, env: 0.45, exposure: 1.0 },
  alert: { top: '#3a1440', mid: '#a8344c', hor: '#ff8a5c', sun: '#ff9a6a', sunDir: [0.4, 0.1, -0.9], fog: '#a5475a', fogNear: 30, fogFar: 180,
    hemi: ['#ff9f8f', '#2a1a30', 0.7], key: ['#ff9a72', 2.0], rim: ['#ff5f7a', 1.8], winEm: 1.0, env: 0.4, exposure: 1.0 },
  studio: { top: '#3d8af0', mid: '#a5d4ff', hor: '#fff6e8', sun: '#fff7d6', sunDir: [0.3, 0.5, 0.8], fog: '#e8f2ff', fogNear: 50, fogFar: 260,
    hemi: ['#ffffff', '#b8a890', 0.8], key: ['#fff6ea', 2.2], rim: ['#cfe6ff', 1.4], winEm: 0, env: 0.55, exposure: 0.95 },
};
export function makeSky() {
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
    sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 0.3, -1).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, mid, hor, sunCol; uniform vec3 sunDir; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = d.y;
        vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.85, h));
        if (h < 0.0) c = mix(hor, hor * 0.82, smoothstep(0.0, -0.3, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.45 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  m.userData.set = p => {
    u.top.value.set(p.top); u.mid.value.set(p.mid); u.hor.value.set(p.hor); u.sunCol.value.set(p.sun);
    u.sunDir.value.set(...p.sunDir).normalize();
  };
  return m;
}

// 반사용 장면(r21): 하늘 그대로와 땅 색. 장난감 재질의 반사와 그늘진 면이 하늘색을 띤다
export function makeEnvScene(p) {
  const sc = new THREE.Scene();
  const dome = makeSky(); dome.userData.set(p); sc.add(dome);
  const gc = new THREE.Color(p.hemi[1]).lerp(new THREE.Color(p.hor), 0.35);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(480, 24), new THREE.MeshBasicMaterial({ color: gc, fog: false }));
  gnd.rotation.x = -PI / 2; gnd.position.y = -6; sc.add(gnd);
  // 넓은 빛판 둘: 맑은 코팅 재질에 부드러운 하이라이트를 만든다(해 쪽은 따뜻하게, 반대쪽은 하늘색)
  const d = new THREE.Vector3(...p.sunDir).normalize();
  const card = (dir, col, k, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide, fog: false })); m.position.copy(dir).multiplyScalar(60); m.lookAt(0, 0, 0); sc.add(m); };
  card(new THREE.Vector3(d.x, Math.max(0.55, d.y + 0.45), d.z).normalize(), p.key[0], 9, 46);
  card(new THREE.Vector3(-d.x, 0.75, -d.z).normalize(), p.rim[0], 3.5, 60);
  return sc;
}

/* ---------- 구름 ---------- */
function cloudGeo(seed, n = 7) {
  const r = rng(seed), b = new Builder();
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2;
    const s = 1 - Math.abs(a) * 0.45 + r() * 0.2;
    b.add(sphere(1, 20, 14), '#ffffff', V(a * 2.4 + r() * 0.4, Math.abs(a) < 0.5 ? 0.5 * s : 0, r() * 0.6), null, [s * 1.3, s * 1.05, s * 1.0]);
  }
  b.add(sphere(1, 20, 12), '#eef3fb', V(0, -0.35, 0), null, [3.2, 0.5, 1.2]);
  const m = b.build(null);
  return m.geometry;
}
const CLOUD_GEOS = [1, 2, 3, 4].map(s => cloudGeo(s * 13));
export const cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25 });
export function makeCloud(seed, s = 1) {
  const m = new THREE.Mesh(CLOUD_GEOS[seed % 4], cloudMat);
  m.scale.setScalar(s);
  return m;
}

// 구름 바다: 하늘 단계에서 발아래 깔리는 넓은 구름층. 한 타일(period)을 세 장 이어 붙여 카메라를 따라 붙인다(그리기 3번)
// opts: { period 길이(기본 60), z0·z1 깊이 범위, n 타일당 덩어리 수, scale 덩어리 크기 }
export const cloudSeaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.22 });
export function makeCloudSea(opts = {}) {
  const period = opts.period ?? 60, z0 = opts.z0 ?? -95, z1 = opts.z1 ?? -19, n = opts.n ?? 40, sc = opts.scale ?? 1;
  const r = rng(opts.seed ?? 77), B = new Builder();
  for (let i = 0; i < n; i++) {
    const cx = (i + r() * 0.8) / n * period, cz = z0 + r() * (z1 - z0), s = (2.4 + r() * 2.4 + (z1 - cz) * 0.06) * sc;
    // 한 덩어리 = 큰 공 하나 + 작은 공 두셋. 아래쪽은 살짝 푸른 그늘
    B.add(sphere(1, 14, 7), '#ffffff', V(cx, 0, cz), null, [s * 1.6, s * 0.55, s * 1.1]);
    for (let k = 0; k < 2 + (i % 2); k++) B.add(sphere(1, 10, 6), '#ffffff', V(cx + (r() - 0.5) * s * 2, s * 0.25, cz + (r() - 0.5) * s), null, [s * 0.75, s * 0.5, s * 0.7]);
  }
  const geo = B.build(null).geometry;
  // 아래로 갈수록 그늘색(정점 색)
  const pos = geo.attributes.position, col = geo.attributes.color, shade = new THREE.Color('#c9d9f2'), wht = new THREE.Color('#ffffff');
  let ymin = 1e9, ymax = -1e9; for (let i = 0; i < pos.count; i++) { ymin = Math.min(ymin, pos.getY(i)); ymax = Math.max(ymax, pos.getY(i)); }
  for (let i = 0; i < pos.count; i++) { _c.copy(shade).lerp(wht, Math.min(1, (pos.getY(i) - ymin) / ((ymax - ymin) * 0.6))); col.setXYZ(i, _c.r, _c.g, _c.b); }
  const g = new THREE.Group(), tiles = [];
  for (let k = -1; k <= 1; k++) { const m = new THREE.Mesh(geo, cloudSeaMat); m.position.x = k * period; m.receiveShadow = false; g.add(m); tiles.push(m); }
  // camX를 넘기면 타일이 주기에 맞춰 따라온다(구름이 미끄러지지 않는다). drift는 바람에 흘러가는 거리
  g.userData.follow = (camX, drift = 0) => { const base = Math.floor((camX - drift) / period) * period + drift; tiles.forEach((m, i) => { m.position.x = base + (i - 1) * period; }); };
  g.userData.period = period;
  return g;
}
// 해 빛살: 해 쪽에 두는 큰 빛 판(가산 혼합, 안개 무시). 화면 쪽을 늘 바라보는 Sprite
export function makeSunRays(col = '#fff4c8', size = 90) {
  const tex = canvasTex(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    x.save(); x.translate(cx, cy);
    for (let i = 0; i < 18; i++) {
      x.rotate(PI * 2 / 18 + (i % 3) * 0.05);
      const len = w * (0.32 + (i % 4) * 0.045), wd = 0.05 + (i % 3) * 0.025;
      const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, -len * wd); x.lineTo(len, len * wd); x.closePath(); x.fill();
    }
    x.restore();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, w / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.12, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.55 }));
  m.scale.set(size, size, 1); m.renderOrder = -5;
  m.userData.spin = dt => { m.material.rotation += dt * 0.03; };
  return m;
}

/* ==================================================================== */
/* 도시 덩어리: x 방향 40단위씩 만들고 버린다                                */
/* ==================================================================== */
export const CHUNK = 40;
const PALETTE = ['#ff9eb5', '#ffd166', '#8fd3ff', '#a8e6a1', '#c7a8ff', '#ffb38a', '#9ee6e0', '#fff0a8', '#f7a8d8', '#b5d0ff'];
const PALETTE2 = ['#c9d7ea', '#d6cbe8', '#cfe3df', '#e8d6cc', '#d9dfe9', '#bfcfe4'];
export const cityMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: WIN, emissiveMap: WIN_EM, emissive: '#ffd27a', emissiveIntensity: 0, roughness: 1, metalness: 1, roughnessMap: WIN_RM, metalnessMap: WIN_RM, bumpMap: WIN_BUMP, bumpScale: 2.5 });
// 건물 밑동은 어둡게(땅 가까이 빛이 덜 든다), 위로 갈수록 아주 조금 밝게. 세계 높이로 셰이더에서 계산해 그리기 비용이 거의 없다
function groundAO(mat, lo = 0.62, h = 3.5) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(${lo.toFixed(2)}, 1.0, smoothstep(0.0, ${h.toFixed(2)}, vWY)) * mix(0.96, 1.05, smoothstep(4.0, 34.0, vWY));`);
  };
  mat.customProgramCacheKey = () => 'groundAO' + lo + h;
}
groundAO(cityMat);
export const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 });
export const propGlossMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 });
export const lampMat = new THREE.MeshStandardMaterial({ color: '#fff3c8', emissive: '#ffe7a0', emissiveIntensity: 2.2 });

function building(B, P, x, z, w, d, h, col, r) {
  B.add(new THREE.BoxGeometry(w, h, d), col, V(x, h / 2, z), null, null, 'wall');
  const dark = '#' + _c.set(col).multiplyScalar(0.78).getHexString();
  const light = '#' + _c.set(col).lerp(new THREE.Color('#ffffff'), 0.55).getHexString();
  P.add(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), dark, V(x, h + 0.17, z));            // 옥상 난간
  P.add(new THREE.BoxGeometry(w + 0.42, 0.12, d + 0.42), light, V(x, h + 0.4, z));         // 난간 위 갓돌
  if (THEME === 'winter') P.add(rbox(w + 0.5, 0.42, d + 0.5, 0.18), '#ffffff', V(x, h + 0.62, z));   // r30: 지붕에 쌓인 눈
  P.add(new THREE.BoxGeometry(w + 0.16, 0.2, d + 0.16), light, V(x, h - 0.2, z));          // 처마 몰딩
  P.add(new THREE.BoxGeometry(w + 0.12, 0.25, d + 0.12), '#ffffff', V(x, 1.1, z));        // 1층 띠
  P.add(new THREE.BoxGeometry(w + 0.08, 0.3, d + 0.08), dark, V(x, 0.15, z));              // 걸레받이
  // 모서리 기둥(앞쪽 두 모서리): 벽면이 한 장의 판처럼 보이지 않게
  for (const s of [-1, 1]) P.add(new THREE.BoxGeometry(0.32, h - 0.4, 0.32), light, V(x + s * (w / 2 - 0.06), (h - 0.4) / 2 + 0.05, z + d / 2 - 0.06));
  // 옥상: 물탱크, 실외기, 계단실, 안테나, 옥상 정원 중 몇 개
  if (r() < 0.5) {
    P.add(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 12), '#d8dde6', V(x - w * 0.2, h + 1.05, z - d * 0.1));
    P.add(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 14), '#b9c0cc', V(x - w * 0.2, h + 1.68, z - d * 0.1));
    for (const s of [-1, 1]) P.add(new THREE.BoxGeometry(0.08, 0.5, 0.08), '#8d96a8', V(x - w * 0.2 + s * 0.4, h + 0.45, z - d * 0.1));
  }
  const nAC = r() < 0.6 ? 1 + Math.floor(r() * 3) : 0;
  for (let k = 0; k < nAC; k++) {
    const ax = x + w * (0.08 + k * 0.14), az = z + d * 0.15 - k * 0.3;
    P.add(new THREE.BoxGeometry(1.0, 0.6, 0.8), '#c4cad6', V(ax, h + 0.65, az));
    P.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10), '#7d8596', V(ax, h + 0.62, az + 0.41), [PI / 2, 0, 0]);
  }
  if (r() < 0.4) {
    P.add(new THREE.BoxGeometry(1.6, 1.6, 1.4), light, V(x + w * 0.3, h + 1.15, z - d * 0.25));
    P.add(new THREE.BoxGeometry(1.8, 0.12, 1.6), dark, V(x + w * 0.3, h + 2.0, z - d * 0.25));
  }
  if (r() < 0.25) P.add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), '#9aa3b5', V(x, h + 1.6, z));
  if (r() < 0.2) {
    P.add(new THREE.BoxGeometry(w * 0.4, 0.3, d * 0.35), '#9b6a45', V(x - w * 0.1, h + 0.5, z + d * 0.2));
    for (let k = 0; k < 5; k++) P.add(sphere(0.32, 8, 5), k % 2 ? '#5cc25a' : '#7ddc6a', V(x - w * 0.1 + (k - 2) * w * 0.075, h + 0.8, z + d * 0.2));
  }
}
function shopFront(P, G, x, z, w, col, r) {
  // 줄무늬 차양과 큰 유리창
  const n = Math.max(3, Math.round(w / 0.7));
  const c2 = ['#ff6b8b', '#4fa3ff', '#ffb02e', '#58c472', '#b07cff'][Math.floor(r() * 5)];
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + (i + 0.5) * w / n;
    P.add(new THREE.BoxGeometry(w / n, 0.08, 1.3), i % 2 ? '#ffffff' : c2, V(cx, 2.55, z + 0.55), [0.35, 0, 0]);
  }
  G.add(rbox(w * 0.82, 1.5, 0.12, 0.05), '#33496e', V(x, 1.05, z - 0.02));
  P.add(rbox(w * 0.5, 0.55, 0.12, 0.08), col, V(x, 3.05, z + 0.05));
}
function tree(P, x, z, s, r) {
  P.add(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.4 * s, 10), '#8a5a3a', V(x, 0.7 * s, z));
  const greens = ['#5cc25a', '#6fd15e', '#4cb05a'];
  const g = greens[Math.floor(r() * 3)];
  P.add(sphere(1, 18, 14), g, V(x, 1.9 * s, z), null, [0.95 * s, 0.85 * s, 0.95 * s]);
  P.add(sphere(1, 16, 12), '#7ddc6a', V(x - 0.45 * s, 1.6 * s, z + 0.3 * s), null, [0.6 * s, 0.55 * s, 0.6 * s]);
  P.add(sphere(1, 16, 12), '#4aa955', V(x + 0.5 * s, 1.55 * s, z - 0.2 * s), null, [0.62 * s, 0.55 * s, 0.6 * s]);
  P.add(sphere(1, 14, 10), '#86e472', V(x + 0.1 * s, 2.45 * s, z + 0.2 * s), null, [0.45 * s, 0.4 * s, 0.45 * s]);
}
function lamp(P, L, x, z) {
  P.add(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 10), '#3d4660', V(x, 1.6, z));
  P.add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), '#3d4660', V(x, 0.06, z));
  P.add(new THREE.TorusGeometry(0.3, 0.05, 8, 16, PI), '#3d4660', V(x + 0.3, 3.2, z), [0, 0, 0]);
  L.add(sphere(0.2, 14, 10), '#ffffff', V(x + 0.6, 3.05, z));
}
// 가로등 사이 삼각 깃발 줄(늘어진 줄 + 색 깃발)
function bunting(P, x0, x1, z, y, r) {
  const pts = [];
  for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(V(lerp(x0, x1, t), y - Math.sin(t * PI) * 0.7, z)); }
  P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4), '#f4f4f4');
  const cols = ['#ff5b7f', '#ffd23b', '#4fa3ff', '#58c472', '#b07cff', '#ff9e3b'];
  const tri = new THREE.Shape(); tri.moveTo(-0.17, 0); tri.lineTo(0.17, 0); tri.lineTo(0, -0.42); tri.closePath();
  const tg = new THREE.ShapeGeometry(tri);
  const n = Math.floor((x1 - x0) / 0.75);
  for (let k = 1; k < n; k++) {
    const t = k / n, x = lerp(x0, x1, t), yy = y - Math.sin(t * PI) * 0.7;
    P.add(tg, cols[k % cols.length], V(x, yy, z + 0.01), [0, 0, (r() - 0.5) * 0.15]);
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
function balloonBunch(P, x, z, r) {
  const cols = ['#ff5b7f', '#ffd23b', '#4fa3ff', '#58c472', '#b07cff'];
  for (let k = 0; k < 3; k++) {
    const bx = x + (k - 1) * 0.35, by = 3.4 + (k % 2) * 0.35;
    P.add(sphere(1, 14, 10), cols[Math.floor(r() * 5)], V(bx, by, z), null, [0.26, 0.32, 0.26]);
    P.add(new THREE.CylinderGeometry(0.008, 0.008, by - 2.6, 3), '#ffffff', V((bx + x) / 2, (by + 2.6) / 2 - 0.15, z), [0, 0, (x - bx) * 0.3]);
  }
}
function grassTuft(P, x, z, r) {
  const g = ['#5cbf4a', '#6fd15e', '#4aa955'][Math.floor(r() * 3)];
  for (let k = 0; k < 3; k++) P.add(new THREE.ConeGeometry(0.035, 0.18 + r() * 0.12, 3), g, V(x + (k - 1) * 0.05, 0.1, z + (r() - 0.5) * 0.06), [(r() - 0.5) * 0.5, 0, (k - 1) * 0.35]);
}
function bench(P, x, z) {
  P.add(rbox(1.5, 0.08, 0.45, 0.03), '#c98a4b', V(x, 0.48, z));
  P.add(rbox(1.5, 0.35, 0.07, 0.03), '#c98a4b', V(x, 0.75, z - 0.22), [-0.15, 0, 0]);
  for (const s of [-1, 1]) P.add(new THREE.BoxGeometry(0.07, 0.48, 0.4), '#3d4660', V(x + s * 0.6, 0.24, z));
}
function flowerBed(P, x, z, r) {
  P.add(rbox(1.8, 0.35, 0.7, 0.1, 1), '#e8d2b4', V(x, 0.17, z));
  P.add(sphere(1, 12, 7), '#5cbf5a', V(x, 0.38, z), null, [0.85, 0.22, 0.3]);
  const cols = ['#ff6b8b', '#ffd23b', '#ffffff', '#b07cff', '#ff9e3b'];
  for (let i = 0; i < 7; i++) P.add(sphere(0.09, 6, 4), cols[Math.floor(r() * 5)], V(x - 0.7 + i * 0.23, 0.55 + r() * 0.06, z + (r() - 0.5) * 0.3));
}
function hydrant(P, x, z) {
  P.add(new THREE.CylinderGeometry(0.13, 0.15, 0.5, 12), '#ff4f4f', V(x, 0.25, z));
  P.add(sphere(0.14, 10, 6), '#ff4f4f', V(x, 0.52, z), null, [1, 0.8, 1]);
  P.add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 8), '#ffd23b', V(x, 0.36, z), [0, 0, PI / 2]);
  P.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12), '#d94040', V(x, 0.03, z));
}
// 건너편 보도 노천 카페: 줄무늬 파라솔, 둥근 탁자, 의자 둘
function cafe(P, x, z, r) {
  const c = ['#ff6b8b', '#4fa3ff', '#ffb02e', '#58c472', '#b07cff'][Math.floor(r() * 5)];
  P.add(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), '#eeeeee', V(x, 1.1, z));
  for (let k = 0; k < 8; k++) P.add(new THREE.ConeGeometry(0.95, 0.45, 2, 1, true, k * PI / 4, PI / 4), k % 2 ? '#ffffff' : c, V(x, 2.3, z));
  P.add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), '#ffffff', V(x, 0.72, z));
  P.add(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), '#9aa3b5', V(x, 0.36, z));
  for (const s of [-1, 1]) {
    P.add(new THREE.BoxGeometry(0.36, 0.05, 0.36), c, V(x + s * 0.62, 0.45, z));
    P.add(new THREE.BoxGeometry(0.36, 0.4, 0.05), c, V(x + s * 0.62, 0.68, z - 0.17));
    P.add(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 5), '#9aa3b5', V(x + s * 0.62, 0.22, z));
  }
}
function planter(P, x, z, r) {
  P.add(rbox(0.7, 0.45, 0.7, 0.06, 1), '#e7d6bd', V(x, 0.22, z));
  P.add(sphere(0.42, 10, 7), r() < 0.5 ? '#5cc25a' : '#4cb05a', V(x, 0.72, z), null, [1, 0.9, 1]);
  const fc = ['#ff6b8b', '#ffd23b', '#ffffff', '#b07cff'];
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + r(); P.add(sphere(0.07, 6, 4), fc[Math.floor(r() * 4)], V(x + Math.cos(a) * 0.3, 0.82 + r() * 0.15, z + Math.sin(a) * 0.3)); }
}
function car(P, G, x, z, r) {
  const cols = ['#ff5b5b', '#4fa3ff', '#ffd23b', '#58c472', '#ff8ac8', '#ffffff'];
  const col = cols[Math.floor(r() * cols.length)], dir = r() < 0.5 ? 1 : -1;
  G.add(rbox(2.4, 0.7, 1.25, 0.28), col, V(x, 0.62, z));
  G.add(rbox(1.35, 0.55, 1.1, 0.22), col, V(x - 0.1 * dir, 1.1, z));
  P.add(rbox(1.25, 0.4, 1.14, 0.12), '#2f4466', V(x - 0.1 * dir, 1.12, z));
  for (const sx of [-0.75, 0.75]) for (const sz of [-0.58, 0.58]) {
    P.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16), '#2a2a33', V(x + sx, 0.3, z + sz), [PI / 2, 0, 0]);
    P.add(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12), '#d0d4dc', V(x + sx, 0.3, z + sz), [PI / 2, 0, 0]);
  }
}
export function setTheme(name) { THEME = THEMES.includes(name) ? name : 'city'; }
export function makeChunk(i, opts = {}) {
  CALM = true;
  try { return makeChunk0(i, opts); } finally { CALM = false; }
}
function makeChunk0(i, opts = {}) {
  const r = rng(i * 7919 + 17);
  const x0 = i * CHUNK;
  const B = new Builder(), P = new Builder(), Gl = new Builder(), L = new Builder();
  // 앞줄 가게 건물
  let x = x0 + r() * 2;
  while (x < x0 + CHUNK) {
    const w = 5 + r() * 4, h = 7 + Math.floor(r() * 4) * 3, d = 5;
    const col = PALETTE[Math.floor(r() * PALETTE.length)];
    building(B, P, x + w / 2, -16.5 - d / 2, w, d, h, col, r);
    shopFront(P, Gl, x + w / 2, -16.5 + 0.06, w * 0.9, col, r);
    x += w + 0.4 + r() * 1.4;
  }
  // 둘째 줄(높다)
  x = x0 + r() * 4;
  while (x < x0 + CHUNK) {
    const w = 6 + r() * 5, h = 14 + Math.floor(r() * 5) * 3, d = 7;
    building(B, P, x + w / 2, -26 - d / 2, w, d, h, PALETTE2[Math.floor(r() * PALETTE2.length)], r);
    x += w + 1 + r() * 2;
  }
  // 셋째 줄(높은 빌딩)
  x = x0 + r() * 6;
  while (x < x0 + CHUNK) {
    const w = 7 + r() * 5, h = 24 + Math.floor(r() * 6) * 4, d = 8;
    building(B, P, x + w / 2, -40 - d / 2, w, d, h, PALETTE2[Math.floor(r() * PALETTE2.length)], r);
    x += w + 2 + r() * 4;
  }
  // 길가 소품
  for (let tx = x0 + 2 + r() * 3; tx < x0 + CHUNK; tx += 5.5 + r() * 2) tree(P, tx, -4.2, 0.9 + r() * 0.3, r);
  for (let lx = x0 + 5; lx < x0 + CHUNK; lx += 13) {
    lamp(P, L, lx, -3.6);
    const nx = lx + 13 < x0 + CHUNK ? lx + 13 : x0 + CHUNK + 5;
    bunting(P, lx, nx, -3.6, 3.15, r);
  }
  for (let bx = x0 + 3 + r() * 8; bx < x0 + CHUNK; bx += 12 + r() * 10) balloonBunch(P, bx, -15.7, r);
  // 풀 다발(뒤 잔디, 앞 잔디는 무대 근처를 비운다)
  for (let k = 0; k < 70; k++) grassTuft(P, x0 + r() * CHUNK, -5 + r() * 1.6, r);
  if (i > 0) for (let k = 0; k < 120; k++) grassTuft(P, x0 + r() * CHUNK, 3.45 + r() * 3.5, r);
  if (r() < 0.7) bench(P, x0 + 9 + r() * 20, -3.85);
  // 뒤 잔디 꽃밭과 소화전, 건너편 보도 노천 카페와 화분
  for (let fx = x0 + 4 + r() * 6; fx < x0 + CHUNK - 2; fx += 11 + r() * 8) flowerBed(P, fx, -4.55, r);
  for (let hx = x0 + 8 + r() * 10; hx < x0 + CHUNK; hx += 22 + r() * 10) hydrant(P, hx, -3.55);
  for (let cx = x0 + 3 + r() * 6; cx < x0 + CHUNK - 2; cx += 9 + r() * 8) {
    if (r() < 0.55) cafe(P, cx, -14.6, r); else { planter(P, cx - 0.6, -15.4, r); planter(P, cx + 0.6, -15.4, r); }
  }
  // 앞쪽(카메라 쪽) 잔디에는 낮은 꽃만 심는다(캐릭터를 가리지 않게)
  const fl = ['#ff6b8b', '#ffd23b', '#ffffff', '#b07cff', '#ff9e3b'];
  // x 0 근처는 고르기·변신·기념사진 무대라 카메라가 가까워 비워 둔다
  for (let fx = x0 + r() * 2; i > 0 && fx < x0 + CHUNK; fx += 0.9 + r() * 1.6) {
    const fz = 3.6 + r() * 1.2;
    P.add(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 4), '#4f9f45', V(fx, 0.09, fz));
    P.add(sphere(0.07, 8, 6), fl[Math.floor(r() * 5)], V(fx, 0.2, fz));
  }
  for (let cx = x0 + r() * 10; cx < x0 + CHUNK; cx += 9 + r() * 12) { const cz = r() < 0.5 ? -7.3 : -10.9; if (THEME !== 'beach') car(P, Gl, cx, cz, r); else r(); }   // 바닷가에는 찻길 대신 바다
  const g = new THREE.Group();
  for (const m of [B.build(cityMat), P.build(propMat, true), Gl.build(propGlossMat, true), L.build(lampMat)]) if (m) g.add(m);
  g.userData.i = i;
  return g;
}
// 바닥: 카메라를 따라 움직이되 무늬 주기에 맞춰 붙여 무늬가 미끄러지지 않게 한다
export function makeGround() {
  const len = 480;
  const geo = new THREE.PlaneGeometry(len, GROUND_Z1 - GROUND_Z0);
  geo.rotateX(-PI / 2);
  const tex = GROUND.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(len / GROUND_PERIOD, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  m.position.z = (GROUND_Z0 + GROUND_Z1) / 2; m.receiveShadow = true;
  // 바깥쪽(먼 바닥)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1200, 900), new THREE.MeshStandardMaterial({ color: '#b9c7a8', roughness: 1 }));
  far.rotation.x = -PI / 2; far.position.set(0, -0.02, -200);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(1200, 80), new THREE.MeshStandardMaterial({ color: '#7fc45e', roughness: 1 }));
  near.rotation.x = -PI / 2; near.position.set(0, -0.02, GROUND_Z1 + 40);
  // 입체 연석 네 줄(낮은 둥근 턱, 한 번에 그린다)
  const C = new Builder();
  for (const [z0, z1, hh] of [[-13.2, -12.9, 0.12], [-5.4, -5.1, 0.1], [-3.3, -3.0, 0.09], [3.0, 3.3, 0.09]]) {
    C.add(rbox(len, hh * 2, z1 - z0, 0.04, 2), '#e9e4dc', V(0, 0, (z0 + z1) / 2));
  }
  const curb = C.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  curb.receiveShadow = true;
  const g = new THREE.Group(); g.add(m, far, near, curb);
  // r30: 테마를 바꾸면 바닥 그림과 먼 바닥 색을 바꾼다
  g.userData.setTheme = name => {
    const src = themedGround(name), tex = src.clone(); tex.needsUpdate = true; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(len / GROUND_PERIOD, 1);
    if (m.material.map) m.material.map.dispose();
    m.material.map = tex; m.material.needsUpdate = true;
    const c = GROUND_COL[name] || GROUND_COL.city;
    far.material.color.set(c.far); near.material.color.set(c.near);
    far.material.emissive = new THREE.Color(name === 'beach' ? '#2a8fb8' : '#000000'); far.material.emissiveIntensity = name === 'beach' ? 0.35 : 0;
    curb.material.color.set(name === 'city' ? '#ffffff' : c.curb);
  };
  g.userData.follow = camX => { const s = Math.round(camX / GROUND_PERIOD) * GROUND_PERIOD; m.position.x = s; curb.position.x = s; far.position.x = camX; near.position.x = camX; };
  return g;
}
// 먼 산과 도시 실루엣(카메라를 느리게 따라 움직여 끝이 보이지 않는다)
export function makeFar() {
  const g = new THREE.Group(), P = new Builder(), r = rng(99);
  for (let i = 0; i < 14; i++) {
    const s = 30 + r() * 40;
    P.add(sphere(1, 24, 12), i % 2 ? '#8fb4a0' : '#9cc0ae', V(-260 + i * 40 + r() * 20, -s * 0.55, -150 - r() * 40), null, [s * 1.6, s, s * 0.7]);
  }
  const Pb = new Builder();
  for (let i = 0; i < 40; i++) {
    const w = 6 + r() * 10, h = 18 + r() * 40;
    Pb.add(new THREE.BoxGeometry(w, h, 6), r() < 0.5 ? '#a9b9d6' : '#b8c3dc', V(-260 + i * 13 + r() * 5, h / 2, -95 - r() * 20));
  }
  const m = P.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  const mb = Pb.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  g.add(m, mb);
  // r30 테마: 바닷가는 먼 도시를 감추고(산은 섬처럼 남긴다) 바다가 보이게, 겨울은 하얗게
  g.userData.setTheme = name => {
    mb.visible = name !== 'beach';
    for (const o of [m, mb]) { o.material.emissive = new THREE.Color(name === 'winter' ? '#ffffff' : '#000000'); o.material.emissiveIntensity = name === 'winter' ? 0.42 : 0; }
  };
  return g;
}

/* ==================================================================== */
/* 줍는 것: 별, 아기 동물 비눗방울                                            */
/* ==================================================================== */
function starShape(r1 = 1, r2 = 0.48) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
export const STAR_GEO = new THREE.ExtrudeGeometry(starShape(0.32, 0.15), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
STAR_GEO.center();
export const STAR_MAT = new THREE.MeshPhysicalMaterial({ color: '#ffd23b', metalness: 0.55, roughness: 0.22, clearcoat: 1, emissive: '#ffb000', emissiveIntensity: 0.45 });
export function makeStar() { const m = new THREE.Mesh(STAR_GEO, STAR_MAT); m.castShadow = true; return m; }

export const BABIES = ['chick', 'puppy', 'kitten', 'bunny', 'panda', 'dino'];
export const BABY_NAME = { chick: '병아리', puppy: '강아지', kitten: '고양이', bunny: '토끼', panda: '판다', dino: '아기공룡' };
export function makeBaby(kind) {
  const g = new THREE.Group(), body = joint(g, V(0, 0, 0));
  const C = { chick: { fur: '#ffd84a', light: '#fff2b0' }, puppy: { fur: '#e8c08a', light: '#fff3e0' }, kitten: { fur: '#b9bccb', light: '#ffffff' },
    bunny: { fur: '#fff4f6', light: '#ffd9e4' }, panda: { fur: '#f7f7f4', light: '#ffffff' }, dino: { fur: '#7fd36a', light: '#d9f6b8' } }[kind] || { fur: '#b9bccb', light: '#ffffff' };
  const fur = toy(C.fur, { rough: 0.6, coat: 0.2 }), light = toy(C.light, { rough: 0.6, coat: 0.2 });
  body.add(mesh(sphere(0.17), fur, V(0, -0.08, 0), null, [1, 0.95, 0.95]));
  body.add(mesh(sphere(0.11), light, V(0, -0.1, 0.07)));
  body.add(mesh(sphere(0.16), fur, V(0, 0.13, 0.02)));
  const eye = toy('#1a1420', { rough: 0.1 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const s of [-1, 1]) {
    body.add(mesh(sphere(0.032, 12, 10), eye, V(s * 0.06, 0.16, 0.15)));
    body.add(mesh(sphere(0.011, 8, 6), shine, V(s * 0.06 + 0.01, 0.175, 0.178)));
    body.add(mesh(sphere(0.028, 10, 8), toy('#ff9ab8', { opacity: 0.6 }), V(s * 0.1, 0.1, 0.13), null, [1, 0.6, 0.4]));
  }
  if (kind === 'chick') {
    body.add(mesh(new THREE.ConeGeometry(0.035, 0.07, 10), toy('#ff9a2e'), V(0, 0.11, 0.18), [PI / 2, 0, 0]));
    for (const s of [-1, 1]) body.add(mesh(sphere(0.07), fur, V(s * 0.16, -0.06, 0), [0, 0, s * 0.6], [0.5, 1, 0.8]));
    body.add(mesh(sphere(0.04), fur, V(0.02, 0.3, 0), null, [0.6, 1.2, 0.6]));
  } else if (kind === 'puppy') {
    body.add(mesh(sphere(0.06), light, V(0, 0.1, 0.14), null, [1.2, 0.8, 0.8]));
    body.add(mesh(sphere(0.025), toy('#2a1a14'), V(0, 0.12, 0.2)));
    for (const s of [-1, 1]) body.add(mesh(sphere(0.07), toy('#b8864f', { rough: 0.6 }), V(s * 0.15, 0.13, 0), [0, 0, s * 0.4], [0.45, 1.1, 0.7]));
  } else if (kind === 'bunny') {
    body.add(mesh(sphere(0.022), toy('#ff8fb0'), V(0, 0.12, 0.17)));
    for (const s of [-1, 1]) {
      body.add(mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 10), fur, V(s * 0.06, 0.36, -0.01), [0, 0, s * -0.18]));
      body.add(mesh(new THREE.CapsuleGeometry(0.018, 0.12, 4, 8), toy('#ffb3c8', { rough: 0.6 }), V(s * 0.06, 0.36, 0.022), [0, 0, s * -0.18]));
    }
    body.add(mesh(sphere(0.05), light, V(0, -0.12, -0.17)));                  // 동그란 꼬리
  } else if (kind === 'panda') {
    const blk = toy('#2a2630', { rough: 0.6, coat: 0.2 });
    body.add(mesh(sphere(0.022), blk, V(0, 0.12, 0.17)));
    for (const s of [-1, 1]) {
      body.add(mesh(sphere(0.05), blk, V(s * 0.12, 0.27, -0.01)));                                  // 귀
      body.add(mesh(sphere(0.045), blk, V(s * 0.06, 0.165, 0.13), [0, 0, s * 0.5], [1, 1.3, 0.5]));    // 눈 둘레
      body.add(mesh(sphere(0.06), blk, V(s * 0.15, -0.06, 0.02), null, [0.7, 1, 0.8]));              // 팔
    }
  } else if (kind === 'dino') {
    body.add(mesh(sphere(0.06), light, V(0, 0.09, 0.14), null, [1.3, 0.8, 0.8]));
    for (let k = 0; k < 4; k++) body.add(mesh(new THREE.ConeGeometry(0.035, 0.07, 6), toy('#ffb347', { rough: 0.5 }), V(0, 0.3 - k * 0.1, -0.13 - k * 0.03), [-0.6 - k * 0.25, 0, 0]));   // 등 뿔
    body.add(mesh(new THREE.ConeGeometry(0.07, 0.2, 10), fur, V(0, -0.14, -0.2), [-PI / 2 - 0.3, 0, 0]));   // 꼬리
  } else {
    body.add(mesh(sphere(0.022), toy('#ff8fb0'), V(0, 0.12, 0.17)));
    for (const s of [-1, 1]) body.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 4), fur, V(s * 0.09, 0.27, 0), [0, PI / 4, s * -0.3]));
  }
  g.userData.body = body;
  return g;
}
export const BUBBLE_MAT = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, depthWrite: false });
export function makeBubble() {
  const g = new THREE.Group();
  g.add(mesh(sphere(0.48, 32, 24), BUBBLE_MAT, null, null, null, false));
  g.add(mesh(sphere(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }), V(-0.2, 0.25, 0.38), null, [1, 0.6, 0.4], false));
  return g;
}

/* ==================================================================== */
/* 장애물                                                                 */
/* ==================================================================== */
export function makeCones() {
  const g = new THREE.Group();
  const or = toy('#ff7a2a'), wh = toy('#ffffff');
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.ConeGeometry(0.2, 0.55, 20), or, V(0, 0.29, s * 0.45)));
    g.add(mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.09, 20), wh, V(0, 0.3, s * 0.45)));
    g.add(mesh(rbox(0.5, 0.05, 0.5, 0.02), or, V(0, 0.025, s * 0.45)));
  }
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.08, 0.12, 0.15), i % 2 ? wh : toy('#ff4f4f'), V(0, 0.46, -0.375 + i * 0.15)));
  g.userData.h = 0.55; g.userData.w = 0.45;
  return g;
}
export function makeCrate() {
  const g = new THREE.Group();
  const wood = toy('#e0a25c', { rough: 0.55, coat: 0.2 }), band = toy('#b56d32', { rough: 0.5 });
  g.add(mesh(rbox(0.7, 0.6, 0.9, 0.06), wood, V(0, 0.3, 0)));
  for (const y of [0.12, 0.48]) g.add(mesh(rbox(0.72, 0.08, 0.92, 0.02), band, V(0, y, 0)));
  g.add(mesh(emblemGeo('magic', 0.12, 0.02), toy('#ffd23b'), V(0.36, 0.3, 0), [0, PI / 2, 0]));
  g.userData.h = 0.6; g.userData.w = 0.4;
  return g;
}
export function makeGoo() {
  const g = new THREE.Group();
  const goo = toy('#9b4fe0', { rough: 0.15, coat: 1, emissive: '#5a1f99', ei: 0.4 });
  g.add(mesh(sphere(1, 28, 12), goo, V(0, 0, 0), null, [0.65, 0.12, 0.95], false));
  for (let i = 0; i < 4; i++) g.add(mesh(sphere(0.08 + (i % 2) * 0.04), goo, V((i - 1.5) * 0.25, 0.12, (i % 2 - 0.5) * 0.5)));
  g.userData.h = 0.3; g.userData.w = 0.5;
  return g;
}

/* ==================================================================== */
/* 관문: 대원마다 하나. 볼트 상자 벽, 세미 가시 울타리, 맥스 바위, 루시 보라 늪     */
/* ==================================================================== */
export function makeGate(power) {
  const g = new THREE.Group(), parts = [];
  if (power === 'bolt') {
    const cols = ['#7d8db0', '#6b7a9e', '#8a99bb'];
    for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) {
      const b = mesh(rbox(0.55, 0.55, 0.55, 0.06), toy(cols[(y + z + 3) % 3], { rough: 0.5 }), V(0, 0.29 + y * 0.57, z * 0.57 + (y % 2) * 0.1));
      b.add(mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), toy('#ffd23b'), V(0, 0, 0), null, null, false));
      g.add(b); parts.push(b);
    }
  } else if (power === 'wind') {
    const pur = toy('#6b3fb8', { rough: 0.4 }), sp = toy('#c48cff', { emissive: '#7a3fe0', ei: 0.5 });
    for (let z = -1; z <= 1; z++) {
      const b = mesh(rbox(0.22, 1.9, 0.62, 0.05), pur, V(0, 0.95, z * 0.64));
      for (let k = -1; k <= 1; k++) b.add(mesh(new THREE.ConeGeometry(0.09, 0.35, 8), sp, V(0, 1.1, k * 0.2)));
      g.add(b); parts.push(b);
    }
  } else if (power === 'punch') {
    const rock = toy('#9a8f86', { rough: 0.85, coat: 0, flat: true });
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.attributes.position; const r = rng(5);
    for (let i = 0; i < p.count; i++) { const k = 0.85 + r() * 0.25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    geo.computeVertexNormals();
    const b = mesh(geo, rock, V(0, 0.95, 0), null, [0.95, 1.0, 1.05]);
    g.add(b); parts.push(b);
    for (const s of [-1, 1]) { const c = mesh(new THREE.IcosahedronGeometry(0.35, 0), rock, V(0.1, 0.3, s * 0.95)); g.add(c); parts.push(c); }
  } else {
    const goo = toy('#8a3fd6', { rough: 0.1, coat: 1, emissive: '#4a1590', ei: 0.5 });
    const pool = mesh(sphere(1, 32, 12), goo, V(0, 0.02, 0), null, [1.6, 0.1, 1.15], false);
    g.add(pool); parts.push(pool);
    for (let i = 0; i < 6; i++) { const b = mesh(sphere(0.12 + (i % 3) * 0.05), goo, V((i % 3 - 1) * 0.7, 0.12, (Math.floor(i / 3) - 0.5) * 0.9)); g.add(b); parts.push(b); }
  }
  g.userData.parts = parts;
  return g;
}
// 무지개 다리(루시)
export function makeRainbowBridge(len = 4.2) {
  const g = new THREE.Group();
  const cols = ['#ff5252', '#ff9f1c', '#ffe14d', '#7ed957', '#4fc3f7', '#9b6bff'];
  cols.forEach((c, i) => {
    const m = mesh(new THREE.TorusGeometry(len / 2, 0.08, 10, 48, PI), toy(c, { emissive: c, ei: 0.6 }), V(0, 0, (i - 2.5) * 0.17), null, [1, 0.42, 1]);
    g.add(m);
  });
  return g;
}
// 보물 상자
export function makeChest() {
  const g = new THREE.Group();
  const red = toy('#e8424f'), gold = toy('#ffcf3a', { metal: 0.6, rough: 0.25 });
  g.add(mesh(rbox(0.7, 0.42, 0.5, 0.06), red, V(0, 0.21, 0)));
  const lid = joint(g, V(0, 0.42, -0.25));
  lid.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.7, 20, 1, false, 0, PI), red, V(0, 0, 0.25), [0, 0, PI / 2]));
  for (const x of [-0.25, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.44, 0.52), gold, V(x, 0.21, 0)));
  g.add(mesh(rbox(0.12, 0.14, 0.06, 0.02), gold, V(0, 0.38, 0.26)));
  g.userData.lid = lid;
  return g;
}
// 결승 풍선 문
export function makeFinishArch() {
  const g = new THREE.Group();
  const cols = ['#ff5b7f', '#ffd23b', '#4fa3ff', '#58c472', '#b07cff'];
  for (let i = 0; i <= 26; i++) {
    const a = PI * i / 26, x = 0, y = Math.sin(a) * 4.2, z = Math.cos(a) * 3.6;
    g.add(mesh(sphere(0.32, 16, 12), toy(cols[i % 5], { rough: 0.2, coat: 1 }), V(x, y, z)));
  }
  const ban = canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ff4f7a'; x.font = "900 76px 'Apple SD Gothic Neo', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('도착!', w / 2, h / 2 + 4);
  });
  const b = mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshStandardMaterial({ map: ban, side: THREE.DoubleSide }), V(0, 3.3, 0), [0, PI / 2, 0]);
  g.add(b);
  return g;
}
export function makeRing() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(1.05, 0.11, 14, 48), toy('#ffd23b', { metal: 0.5, rough: 0.2, emissive: '#ffb000', ei: 0.6 }), null, [0, PI / 2, 0]));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2;
    g.add(mesh(sphere(0.06, 10, 8), glowMat('#fff6b0', 3), V(0, Math.sin(a) * 1.05, Math.cos(a) * 1.05), null, null, false));
  }
  return g;
}
// 슬픔 구름: 맞히면 무지개 구름이 된다
export function makeSadCloud(seed) {
  const g = new THREE.Group();
  const sad = toy('#6f7894', { rough: 0.9, coat: 0 }), happy = toy('#ffffff', { rough: 0.8, coat: 0, emissive: '#ffe6f4', ei: 0.35 });
  const body = new THREE.Group(); g.add(body);
  const r = rng(seed);
  const blobs = [];
  for (let i = 0; i < 6; i++) {
    const m = mesh(sphere(1, 18, 14), sad, V((i - 2.5) * 0.42, (i % 2) * 0.22 + r() * 0.1, r() * 0.2), null, [0.55 + r() * 0.15, 0.5, 0.5]);
    body.add(m); blobs.push(m);
  }
  const face = new THREE.Group(); body.add(face);
  const dark = toy('#20223a', { rough: 0.3 });
  for (const s of [-1, 1]) face.add(mesh(sphere(0.07, 10, 8), dark, V(s * 0.25, 0.15, 0.48)));
  const mouth = mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16, PI), dark, V(0, -0.08, 0.5), [0, 0, 0]);
  face.add(mouth);
  const tear = mesh(sphere(0.05, 10, 8), toy('#7fc8ff', { emissive: '#3f8fff', ei: 0.4 }), V(0.3, 0.0, 0.5), null, [0.8, 1.3, 0.8]);
  face.add(tear);
  g.userData.heal = () => {
    blobs.forEach(b => { b.material = happy; });
    mouth.rotation.z = PI; mouth.position.y = 0.0; tear.visible = false;
    const rb = makeRainbowBridge(2.4); rb.position.set(0, -0.2, -0.2); rb.scale.setScalar(0.8); g.add(rb);
  };
  return g;
}

/* ==================================================================== */
/* 제노스                                                                 */
/* ==================================================================== */
export function makeXenos() {
  const root = new THREE.Group();
  const rig = { root };
  const green = toy('#58b947', { rough: 0.45, coat: 0.5 }), belly = toy('#dff3a8', { rough: 0.5, coat: 0.3 });
  const purple = toy('#8a4bd8', { rough: 0.3, coat: 0.8 }), dark = toy('#2b1840', { rough: 0.3 });
  const silver = new THREE.MeshStandardMaterial({ color: '#e6eaf2', metalness: 0.8, roughness: 0.22 });
  const cape = new THREE.MeshPhysicalMaterial({ color: '#4a2a7c', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#b48cff'), side: THREE.DoubleSide });
  const capeIn = new THREE.MeshPhysicalMaterial({ color: '#c2304a', roughness: 0.5, side: THREE.BackSide });
  rig.glow = new THREE.MeshStandardMaterial({ color: '#c58cff', emissive: '#a24bff', emissiveIntensity: 3 });
  rig.green = green;
  const hips = joint(root, V(0, 0.62, 0)); rig.hips = hips;
  const body = joint(hips, V(0, 0, 0)); rig.body = body;
  body.add(mesh(sphere(1, 40, 30), green, V(0, 0.32, 0), null, [0.6, 0.66, 0.52]));
  body.add(mesh(sphere(1, 32, 24), belly, V(0, 0.26, 0.2), null, [0.45, 0.52, 0.36]));
  for (let i = 0; i < 4; i++) body.add(mesh(new THREE.TorusGeometry(0.3 - Math.abs(i - 1.5) * 0.05, 0.012, 6, 30, PI * 0.7), toy('#b9d77a'), V(0, 0.05 + i * 0.14, 0.52 - Math.abs(i - 1.5) * 0.03), [0, 0, PI * 0.15 + PI]));
  // 가슴 기계와 보석
  body.add(mesh(rbox(0.36, 0.24, 0.08, 0.04), silver, V(0, 0.62, 0.48), [-0.25, 0, 0]));
  rig.gem = mesh(new THREE.OctahedronGeometry(0.075, 0), rig.glow, V(0, 0.63, 0.53));
  body.add(rig.gem);
  // 등 가시
  for (let i = 0; i < 5; i++) body.add(mesh(new THREE.ConeGeometry(0.09 - i * 0.008, 0.26, 10), purple, V(0, 0.85 - i * 0.2, -0.38 - Math.sin(i * 0.5) * 0.1), [-0.9 - i * 0.12, 0, 0]));
  // 망토
  const capeG = joint(body, V(0, 0.82, -0.05)); rig.cape = capeG;
  capeG.add(mesh(new THREE.CylinderGeometry(0.42, 0.78, 1.25, 28, 4, true, PI * 0.62, PI * 0.76), cape, V(0, -0.62, -0.02)));
  capeG.add(mesh(new THREE.CylinderGeometry(0.415, 0.775, 1.24, 28, 4, true, PI * 0.62, PI * 0.76), capeIn, V(0, -0.62, -0.02)));
  capeG.add(mesh(new THREE.TorusGeometry(0.4, 0.06, 10, 32), purple, V(0, 0.02, 0), [PI / 2, 0, 0]));
  // 머리
  const head = joint(body, V(0, 0.95, 0.05)); rig.head = head;
  head.add(mesh(sphere(1, 40, 30), green, V(0, 0.22, 0), null, [0.5, 0.42, 0.46]));
  head.add(mesh(sphere(1, 32, 24), green, V(0, 0.12, 0.3), null, [0.36, 0.24, 0.3]));
  head.add(mesh(sphere(1, 24, 16), belly, V(0, 0.04, 0.34), null, [0.28, 0.12, 0.24]));
  for (const s of [-1, 1]) head.add(mesh(sphere(0.025, 8, 6), dark, V(s * 0.08, 0.2, 0.58)));
  rig.mouth = mesh(sphere(1, 24, 12), toy('#5a1430', { rough: 0.4 }), V(0, 0.03, 0.5), null, [0.2, 0.06, 0.1]);
  head.add(rig.mouth);
  for (const s of [-1, 1]) head.add(mesh(new THREE.ConeGeometry(0.03, 0.07, 8), toy('#ffffff'), V(s * 0.09, 0.0, 0.57), [PI, 0, 0]));
  for (let i = 0; i < 3; i++) head.add(mesh(new THREE.ConeGeometry(0.08 - i * 0.01, 0.24, 10), purple, V(0, 0.6 - i * 0.04, -0.05 - i * 0.18), [-0.5 - i * 0.35, 0, 0]));
  // 눈과 눈썹
  rig.eyes = [];
  const white = toy('#ffffff', { rough: 0.1, coat: 1 }), pupil = toy('#20122e', { rough: 0.05 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  rig.irisMat = toy('#e0a020', { rough: 0.1, coat: 1 });
  for (const s of [-1, 1]) {
    const e = joint(head, V(s * 0.19, 0.36, 0.3));
    e.add(mesh(sphere(0.15, 28, 20), white, V(0, 0, 0), null, [1, 1.05, 0.75]));
    const iris = joint(e, V(0, 0, 0.1));
    iris.add(mesh(sphere(0.075, 20, 14), rig.irisMat, V(0, 0, 0), null, [1, 1, 0.5]));
    iris.add(mesh(sphere(0.042, 16, 12), pupil, V(0, 0, 0.025), null, [1, 1, 0.5]));
    iris.add(mesh(sphere(0.018, 8, 6), shine, V(0.025, 0.03, 0.05)));
    const lid = joint(e, V(0, 0, 0));
    lid.add(mesh(new THREE.SphereGeometry(0.158, 24, 12, 0, PI * 2, 0, PI * 0.5), green, V(0, 0, 0), [-0.2, 0, 0], [1.05, 1.08, 1.0]));
    const brow = joint(head, V(s * 0.19, 0.53, 0.38));
    brow.add(mesh(new THREE.CapsuleGeometry(0.035, 0.2, 4, 8), dark, V(0, 0, 0), [0, 0, PI / 2]));
    const tear = mesh(sphere(0.05, 10, 8), toy('#7fc8ff', { emissive: '#3f8fff', ei: 0.6 }), V(s * 0.2, 0.18, 0.42), null, [0.8, 1.3, 0.8]);
    tear.visible = false; head.add(tear);
    rig.eyes.push({ e, iris, lid, brow, s, tear });
  }
  // 어지러운 별
  rig.dizzy = joint(head, V(0, 0.78, 0));
  for (let i = 0; i < 5; i++) {
    const m = mesh(STAR_GEO, STAR_MAT, V(Math.cos(i / 5 * PI * 2) * 0.55, 0, Math.sin(i / 5 * PI * 2) * 0.55), null, [0.6, 0.6, 0.6], false);
    rig.dizzy.add(m);
  }
  rig.dizzy.visible = false;
  // 팔(기계 장갑)
  for (const s of [-1, 1]) {
    const sh = joint(body, V(s * 0.5, 0.6, 0.05));
    sh.add(mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 14), green, V(0, -0.17, 0)));
    const el = joint(sh, V(0, -0.36, 0));
    el.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 18), silver, V(0, -0.1, 0)));
    el.add(mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 20), purple, V(0, -0.02, 0), [PI / 2, 0, 0]));
    for (let k = -1; k <= 1; k++) el.add(mesh(new THREE.ConeGeometry(0.035, 0.14, 8), silver, V(k * 0.06, -0.28, 0.04), [PI, 0, 0]));
    rig[s < 0 ? 'armR' : 'armL'] = { sh, el };
  }
  // 다리
  for (const s of [-1, 1]) {
    const hp = joint(hips, V(s * 0.28, 0.05, 0));
    hp.add(mesh(sphere(1, 24, 18), green, V(0, -0.15, 0), null, [0.22, 0.26, 0.22]));
    hp.add(mesh(rbox(0.3, 0.22, 0.4, 0.08), purple, V(0, -0.5, 0.05)));
    hp.add(mesh(rbox(0.32, 0.06, 0.42, 0.03), silver, V(0, -0.6, 0.05)));
    rig[s < 0 ? 'legR' : 'legL'] = { hp };
  }
  // 꼬리
  const tail = joint(hips, V(0, 0.15, -0.4)); rig.tail = tail;
  let prev = tail;
  for (let i = 0; i < 6; i++) {
    const r = 0.2 - i * 0.028;
    const seg = joint(prev, i ? V(0, -0.02, -0.22) : V(0, 0, 0));
    seg.add(mesh(sphere(r, 18, 14), green, V(0, 0, 0)));
    if (i % 2 === 0) seg.add(mesh(new THREE.ConeGeometry(r * 0.45, r * 1.1, 8), purple, V(0, r * 0.9, 0)));
    prev = seg; rig['t' + i] = seg;
  }
  rig.expr = 'angry';
  return rig;
}
// 제노스 자세와 표정. st: idle | windup | stomp | dizzy | hurt | tired | flee | cheer(놀림)
export function poseXenos(rig, st, t, k = 0) {
  const r = rig;
  r.hips.position.y = 0.62; r.hips.rotation.set(0, 0, 0); r.body.rotation.set(0, 0, 0); r.body.scale.set(1, 1, 1);
  r.head.rotation.set(0, 0, 0);
  for (const a of [r.armL, r.armR]) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); }
  r.legL.hp.rotation.set(0, 0, 0); r.legR.hp.rotation.set(0, 0, 0);
  const br = Math.sin(t * 2.4);
  r.body.rotation.x = br * 0.03;
  r.armL.sh.rotation.z = 0.35 + br * 0.05; r.armR.sh.rotation.z = -0.35 - br * 0.05;
  r.armL.el.rotation.x = -0.5; r.armR.el.rotation.x = -0.5;
  for (let i = 0; i < 6; i++) r['t' + i].rotation.set(i ? 0.12 : -0.3, Math.sin(t * 2 - i * 0.6) * 0.18, 0);
  r.cape.rotation.x = Math.sin(t * 1.7) * 0.04;
  let expr = 'angry';
  if (st === 'idle') {
    r.body.rotation.y = Math.sin(t * 1.3) * 0.15;
    r.armL.sh.rotation.set(-0.3 + Math.sin(t * 3) * 0.3, 0, 0.6); r.armR.sh.rotation.set(-0.3 - Math.sin(t * 3) * 0.3, 0, -0.6);
  } else if (st === 'windup') {
    const s = 1 + k * 0.22 + Math.sin(t * 40) * 0.015 * k;
    r.body.scale.set(s, s * 0.98, s);
    r.armL.sh.rotation.set(-2.6 * k, 0, 0.4); r.armR.sh.rotation.set(-2.6 * k, 0, -0.4);
    r.hips.position.y = 0.62 - k * 0.12;
    r.head.rotation.x = -0.25 * k;
    expr = 'mad';
  } else if (st === 'stomp') {
    const up = Math.sin(Math.min(1, k) * PI);
    r.hips.position.y = 0.62 + up * 0.9;
    r.armL.sh.rotation.set(-2.4 + k * 2, 0, 0.5); r.armR.sh.rotation.set(-2.4 + k * 2, 0, -0.5);
    r.legL.hp.rotation.x = -up * 0.5; r.legR.hp.rotation.x = -up * 0.5;
    expr = 'mad';
  } else if (st === 'dizzy') {
    r.body.rotation.z = Math.sin(t * 3) * 0.14; r.head.rotation.z = Math.sin(t * 3 + 1) * 0.2;
    r.armL.sh.rotation.set(0, 0, 0.9 + Math.sin(t * 4) * 0.2); r.armR.sh.rotation.set(0, 0, -0.9 - Math.sin(t * 4) * 0.2);
    expr = 'dizzy';
  } else if (st === 'hurt') {
    r.body.rotation.x = -0.25; r.head.rotation.x = -0.2;
    r.armL.sh.rotation.set(-0.6, 0, 1.4); r.armR.sh.rotation.set(-0.6, 0, -1.4);
    expr = 'hurt';
  } else if (st === 'tired') {
    r.body.rotation.x = 0.35; r.head.rotation.x = 0.3; r.hips.position.y = 0.5;
    r.armL.sh.rotation.set(0.3, 0, 0.15); r.armR.sh.rotation.set(0.3, 0, -0.15);
    expr = 'cry';
  } else if (st === 'flee') {
    const w = t * 14;
    r.legL.hp.rotation.x = Math.sin(w) * 0.8; r.legR.hp.rotation.x = -Math.sin(w) * 0.8;
    r.armL.sh.rotation.set(-2.8, 0, 0.4); r.armR.sh.rotation.set(-2.8, 0, -0.4);
    r.hips.position.y = 0.62 + Math.abs(Math.sin(w)) * 0.12;
    expr = 'cry';
  }
  setXenosExpr(rig, expr, t);
}
function setXenosExpr(rig, ex, t) {
  rig.dizzy.visible = ex === 'dizzy';
  if (rig.dizzy.visible) rig.dizzy.rotation.y = t * 4;
  const open = ex === 'mad' ? 1.9 : ex === 'hurt' || ex === 'cry' ? 1.5 : ex === 'dizzy' ? 0.8 : 1;
  rig.mouth.scale.set(ex === 'cry' ? 0.14 : 0.2, 0.06 * open, 0.1);
  for (const E of rig.eyes) {
    const s = E.s;
    E.tear.visible = ex === 'cry';
    if (E.tear.visible) E.tear.position.y = 0.18 - ((t * 0.8 + (s > 0 ? 0.5 : 0)) % 1) * 0.3;
    E.lid.rotation.x = ex === 'angry' || ex === 'mad' ? -0.3 : ex === 'hurt' ? 0.25 : ex === 'cry' ? -0.35 : -1.25;
    E.lid.rotation.z = ex === 'angry' || ex === 'mad' ? s * 0.35 : ex === 'cry' ? -s * 0.3 : 0;
    E.brow.rotation.z = ex === 'angry' || ex === 'mad' ? s * 0.45 : ex === 'cry' || ex === 'hurt' ? s * -0.45 : 0;
    E.brow.position.y = ex === 'mad' ? 0.5 : ex === 'dizzy' ? 0.6 : 0.53;
    if (ex === 'dizzy') E.iris.position.set(Math.cos(t * 9 * s) * 0.05, Math.sin(t * 9 * s) * 0.05, 0.1);
    else if (ex === 'hurt') E.iris.position.set(0, 0, 0.08), E.iris.scale.setScalar(0.6);
    else E.iris.position.set(-0.03, -0.02, 0.1);
    if (ex !== 'hurt') E.iris.scale.setScalar(1);
  }
  rig.glow.emissiveIntensity = ex === 'mad' ? 6 + Math.sin(t * 20) * 3 : 3;
}

/* ---------- 졸병 ---------- */
export function makeMinion() {
  const root = new THREE.Group(), rig = { root };
  const green = toy('#6cc957', { rough: 0.45 }), belly = toy('#e5f5b5'), silver = new THREE.MeshStandardMaterial({ color: '#dfe4ee', metalness: 0.75, roughness: 0.25 });
  const purple = toy('#8a4bd8'), dark = toy('#20122e');
  const body = joint(root, V(0, 0.32, 0)); rig.body = body;
  body.add(mesh(sphere(1, 24, 18), green, V(0, 0, 0), null, [0.24, 0.27, 0.22]));
  body.add(mesh(sphere(1, 20, 14), belly, V(0, -0.02, 0.1), null, [0.17, 0.2, 0.14]));
  const head = joint(body, V(0, 0.33, 0.02)); rig.head = head;
  head.add(mesh(sphere(0.22, 24, 18), green, V(0, 0, 0)));
  head.add(mesh(sphere(1, 20, 14), green, V(0, -0.05, 0.15), null, [0.14, 0.1, 0.12]));
  head.add(mesh(new THREE.SphereGeometry(0.235, 24, 12, 0, PI * 2, 0, PI * 0.42), silver, V(0, 0.02, 0)));
  head.add(mesh(rbox(0.05, 0.16, 0.3, 0.02), purple, V(0, 0.24, -0.02)));
  rig.eyes = [];
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.07, 16, 12), toy('#ffffff'), V(s * 0.09, 0.04, 0.17)));
    const p = mesh(sphere(0.035, 10, 8), dark, V(s * 0.09, 0.04, 0.23));
    head.add(p); rig.eyes.push(p);
    head.add(mesh(new THREE.CapsuleGeometry(0.015, 0.07, 3, 6), dark, V(s * 0.09, 0.13, 0.2), [0, 0, PI / 2 + s * 0.4]));
  }
  // X 눈(기절)
  rig.xeyes = new THREE.Group(); head.add(rig.xeyes);
  for (const s of [-1, 1]) for (const a of [-1, 1]) rig.xeyes.add(mesh(new THREE.BoxGeometry(0.1, 0.022, 0.02), dark, V(s * 0.09, 0.04, 0.245), [0, 0, a * PI / 4]));
  rig.xeyes.visible = false;
  for (const s of [-1, 1]) {
    const sh = joint(body, V(s * 0.22, 0.08, 0));
    sh.add(mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 8), green, V(0, -0.08, 0)));
    rig[s < 0 ? 'armR' : 'armL'] = sh;
    const hp = joint(body, V(s * 0.12, -0.22, 0));
    hp.add(mesh(new THREE.CapsuleGeometry(0.06, 0.06, 4, 8), green, V(0, -0.05, 0)));
    hp.add(mesh(rbox(0.12, 0.07, 0.17, 0.03), purple, V(0, -0.11, 0.03)));
    rig[s < 0 ? 'legR' : 'legL'] = hp;
  }
  const tail = joint(body, V(0, -0.12, -0.2));
  tail.add(mesh(new THREE.ConeGeometry(0.08, 0.32, 10), green, V(0, 0, -0.12), [-PI / 2 - 0.4, 0, 0]));
  rig.tail = tail;
  return rig;
}
export function poseMinion(rig, st, t) {
  const w = t * 10;
  rig.xeyes.visible = st === 'ko'; rig.eyes.forEach(e => { e.visible = st !== 'ko'; });
  rig.body.position.y = 0.32 + (st === 'walk' ? Math.abs(Math.sin(w)) * 0.05 : 0);
  rig.legL.rotation.x = st === 'walk' ? Math.sin(w) * 0.6 : 0; rig.legR.rotation.x = st === 'walk' ? -Math.sin(w) * 0.6 : 0;
  rig.armL.rotation.set(st === 'walk' ? -Math.sin(w) * 0.6 : -2.4, 0, 0.3); rig.armR.rotation.set(st === 'walk' ? Math.sin(w) * 0.6 : -2.4, 0, -0.3);
  rig.tail.rotation.y = Math.sin(t * 6) * 0.4;
}

/* ==================================================================== */
/* 평상복 딸(변신 전): 얼굴 사진을 둥근 머리 앞에 붙이고 머리카락을 씌운다          */
/* ==================================================================== */
export function faceCanvas(img, kid, size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d');
  const S = Math.min(img.naturalWidth, img.naturalHeight);
  const half = kid.fr * 1.08 * S;
  x.save();
  x.beginPath(); x.ellipse(size / 2, size / 2, size * 0.47, size * 0.49, 0, 0, PI * 2); x.clip();
  x.drawImage(img, kid.fx * img.naturalWidth - half, kid.fy * img.naturalHeight - half * 1.02, half * 2, half * 2, 0, 0, size, size);
  x.restore();
  // 가장자리를 부드럽게
  x.globalCompositeOperation = 'destination-in';
  const g = x.createRadialGradient(size / 2, size / 2, size * 0.36, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return cv;
}
export function makeCasualKid(kid, faceCv) {
  const root = new THREE.Group();
  const rig = { root, kind: 'kid', kid };
  const outfit = toy(kid.outfit, { rough: 0.55, coat: 0.15 }), outfitDark = toy(kid.outfitDark, { rough: 0.55, coat: 0.15 });
  const skin = toy('#ffd9c4', { rough: 0.55, coat: 0.1 }), hair = toy(kid.hair, { rough: 0.45, coat: 0.5 });
  const white = toy('#ffffff', { rough: 0.5 }), shoe = toy('#ffffff', { rough: 0.35, coat: 0.6 });
  const hips = joint(root, V(0, 0.36, 0)); rig.hips = hips;
  const pants = kid.style === 'pants';   // r30: 바지 차림(짧은 머리). 기본은 치마·양갈래
  if (pants) hips.add(mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 24), outfitDark, V(0, -0.01, 0)));
  else hips.add(mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.16, 24), outfitDark, V(0, -0.02, 0)));    // 치마
  const spine = joint(hips, V(0, 0.06, 0)); rig.spine = spine;
  spine.add(mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.22, 24), outfit, V(0, 0.1, 0), null, [1, 1, 0.85]));
  spine.add(mesh(sphere(1, 20, 12), outfit, V(0, 0.21, 0), null, [0.11, 0.05, 0.095]));
  spine.add(mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20), white, V(0, 0.235, 0.01), [PI / 2, 0, 0]));
  spine.add(mesh(emblemGeo('heart', 0.035, 0.012), toy('#ffffff'), V(0, 0.12, 0.1)));
  const head = joint(spine, V(0, 0.25, 0)); rig.head = head;
  const R = 0.19, hc = V(0, 0.17, 0);
  const H = joint(head, hc);
  H.add(mesh(sphere(R, 40, 30), skin));
  if (faceCv) {
    // 사진을 앞에서 비추듯 평면 투영한다(공 모양에 감싸면 가장자리가 늘어난다)
    const tex = new THREE.CanvasTexture(faceCv); tex.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.SphereGeometry(R * 1.006, 40, 30, PI / 2 - 0.95, 1.9, PI / 2 - 0.95, 1.9);
    planarUV(fg, -0.012, R * 0.74);
    H.add(mesh(fg, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true }), null, null, null, false));
  }
  // 머리카락: 뒤통수와 정수리, 양갈래
  H.add(mesh(new THREE.SphereGeometry(R * 1.08, 40, 24, PI * 0.95, PI * 1.1, 0, PI * (pants ? 0.62 : 0.78)), hair));
  H.add(mesh(new THREE.SphereGeometry(R * 1.085, 40, 16, 0, PI * 2, 0, PI * (pants ? 0.26 : 0.2)), hair));
  for (const s of pants ? [] : [-1, 1]) {
    const tail = joint(H, V(s * R * 0.95, 0.03, -0.05));
    tail.add(mesh(sphere(1, 18, 14), hair, V(s * 0.06, -0.05, 0), [0, 0, s * 0.5], [0.07, 0.11, 0.07]));
    tail.add(mesh(new THREE.TorusGeometry(0.03, 0.013, 8, 16), toy('#ff5f9e'), V(s * 0.01, 0.02, 0), [0, PI / 2, s * 0.5]));
    rig[s < 0 ? 'tailR' : 'tailL'] = tail;
  }
  // 팔
  for (const side of [-1, 1]) {
    const sh = joint(spine, V(side * 0.12, 0.19, 0));
    sh.add(mesh(sphere(1, 16, 12), outfit, V(side * 0.01, -0.02, 0), null, [0.05, 0.055, 0.05]));
    sh.add(mesh(new THREE.CapsuleGeometry(0.028, 0.08, 4, 10), skin, V(0, -0.07, 0)));
    const el = joint(sh, V(0, -0.12, 0));
    el.add(mesh(new THREE.CapsuleGeometry(0.026, 0.08, 4, 10), skin, V(0, -0.05, 0)));
    const hand = joint(el, V(0, -0.11, 0));
    hand.add(mesh(sphere(0.032, 14, 10), skin));
    rig[side < 0 ? 'armR' : 'armL'] = { sh, el, hand };
  }
  // 다리
  for (const side of [-1, 1]) {
    const hp = joint(hips, V(side * 0.055, -0.06, 0));
    hp.add(mesh(new THREE.CapsuleGeometry(pants ? 0.04 : 0.034, 0.08, 4, 10), pants ? outfitDark : skin, V(0, -0.06, 0)));
    const kn = joint(hp, V(0, -0.13, 0));
    kn.add(mesh(new THREE.CapsuleGeometry(pants ? 0.038 : 0.032, 0.08, 4, 10), pants ? outfitDark : skin, V(0, -0.05, 0)));
    kn.add(mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 14), white, V(0, -0.11, 0)));
    const an = joint(kn, V(0, -0.15, 0));
    an.add(mesh(rbox(0.075, 0.06, 0.13, 0.028), shoe, V(0, -0.01, 0.025)));
    an.add(mesh(rbox(0.078, 0.02, 0.134, 0.008, 2), outfitDark, V(0, -0.035, 0.025)));
    rig[side < 0 ? 'legR' : 'legL'] = { hp, kn, an };
  }
  return rig;
}

/* ==================================================================== */
/* 효과: 점 입자(별·하트·반짝이·동그라미)                                      */
/* ==================================================================== */
const ATLAS = canvasTex(256, 64, (x) => {
  // 0 부드러운 점, 1 별, 2 하트, 3 반짝이
  let g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 11 : 27; x.lineTo(96 + Math.cos(a) * r, 34 + Math.sin(a) * r); }
  x.fill();
  x.beginPath(); x.moveTo(160, 54);
  x.bezierCurveTo(150, 46, 132, 36, 132, 24); x.bezierCurveTo(132, 12, 150, 8, 160, 20); x.bezierCurveTo(170, 8, 188, 12, 188, 24); x.bezierCurveTo(188, 36, 170, 46, 160, 54); x.fill();
  g = x.createRadialGradient(224, 32, 0, 224, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(224, 2); x.lineTo(228, 28); x.lineTo(254, 32); x.lineTo(228, 36); x.lineTo(224, 62); x.lineTo(220, 36); x.lineTo(194, 32); x.lineTo(220, 28); x.fill();
});
export const TILE = { dot: 0, star: 1, heart: 2, spark: 3 };
const PCOL = new Map();
const pcol = s => { let c = PCOL.get(s); if (!c) { c = new THREE.Color(s); PCOL.set(s, c); } return c; };
export class Particles {
  constructor(max = 1200, additive = true) {
    this.max = max; this.n = 0; this.p = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max); this.tile = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tile', new THREE.BufferAttribute(this.tile, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: ATLAS }, scale: { value: 600 } },
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute float size; attribute float tile; attribute vec4 col; uniform float scale; varying float vT; varying vec4 vC;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; vT = tile; vC = col; }`,
      fragmentShader: `uniform sampler2D map; varying float vT; varying vec4 vC;
        void main(){ vec2 uv = vec2((gl_PointCoord.x + vT) / 4.0, 1.0 - gl_PointCoord.y); vec4 t = texture2D(map, uv); gl_FragColor = vec4(vC.rgb * t.rgb, t.a * vC.a); if (gl_FragColor.a < 0.01) discard; }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    this.geo = g;
  }
  // o: pos(Vector3), vel(Vector3), life, size, tile, color, grav, drag, k(밝기 배수), grow
  emit(o) {
    if (this.p.length >= this.max) this.p.shift();
    const c = pcol(o.color || '#ffffff');
    this.p.push({ x: o.pos.x, y: o.pos.y, z: o.pos.z, vx: o.vel?.x || 0, vy: o.vel?.y || 0, vz: o.vel?.z || 0, life: o.life || 1, max: o.life || 1,
      size: o.size || 0.3, tile: o.tile ?? 0, r: c.r * (o.k || 1), g: c.g * (o.k || 1), b: c.b * (o.k || 1), grav: o.grav ?? 0, drag: o.drag ?? 0, grow: o.grow ?? 0 });
  }
  burst(pos, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI * 2, b = Math.acos(Math.random() * 2 - 1), sp = (o.speed || 4) * (0.4 + Math.random() * 0.8);
      const cols = Array.isArray(o.color) ? o.color : [o.color || '#ffffff'];
      this.emit({ pos, vel: V(Math.sin(b) * Math.cos(a) * sp, Math.abs(Math.cos(b)) * sp * (o.up ?? 1) + (o.lift || 0), Math.sin(b) * Math.sin(a) * sp),
        life: (o.life || 0.8) * (0.6 + Math.random() * 0.6), size: (o.size || 0.3) * (0.6 + Math.random() * 0.8), tile: o.tile ?? 1,
        color: cols[Math.floor(Math.random() * cols.length)], grav: o.grav ?? -6, drag: o.drag ?? 1.5, k: o.k || 1, grow: o.grow || 0 });
    }
  }
  update(dt) {
    const P = this.p;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      q.life -= dt;
      if (q.life <= 0) { P.splice(i, 1); continue; }
      const d = Math.exp(-q.drag * dt);
      q.vx *= d; q.vy = q.vy * d + q.grav * dt; q.vz *= d;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      q.size += q.grow * dt;
    }
    const n = Math.min(P.length, this.max);
    for (let i = 0; i < n; i++) {
      const q = P[i], a = Math.min(1, q.life / q.max * 2.2);
      this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z;
      this.col[i * 4] = q.r; this.col[i * 4 + 1] = q.g; this.col[i * 4 + 2] = q.b; this.col[i * 4 + 3] = a;
      this.size[i] = q.size; this.tile[i] = q.tile;
    }
    this.geo.setDrawRange(0, n);
    for (const k of ['position', 'col', 'size', 'tile']) this.geo.attributes[k].needsUpdate = true;
  }
  clear() { this.p.length = 0; this.geo.setDrawRange(0, 0); }
}
// 발밑 그림자(r21): 뛰어오르면 작고 옅어져 높이와 내려앉을 자리가 보인다
const BLOB_TEX = canvasTex(64, 64, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const BLOB_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
export function makeBlob() {
  const m = new THREE.Mesh(BLOB_GEO, new THREE.MeshBasicMaterial({ map: BLOB_TEX, color: '#1a2140', transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
  m.renderOrder = 1;
  return m;
}
// 충격 고리(r21): 바닥이나 화면을 향해 퍼지는 빛 고리
const RING_TEX = canvasTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,.9)'); g.addColorStop(0.86, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const RING_GEO = new THREE.PlaneGeometry(2, 2);
export function makeRingFx() {
  const m = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ map: RING_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 4;
  return m;
}
// 위로 솟는 빛기둥(변신)
export function makePillar(col) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, k: { value: 1 }, t: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 col; uniform float k, t; varying vec2 vUv;
      void main(){ float a = (1.0 - vUv.y) * 0.9 + 0.1; float band = 0.6 + 0.4 * sin(vUv.y * 30.0 - t * 12.0 + vUv.x * 6.2832 * 2.0);
        gl_FragColor = vec4(col * 2.5 * band, a * k * (0.55 + 0.45 * band)); }`,
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 6, 32, 1, true), mat);
  m.position.y = 3;
  m.userData.mat = mat;
  return m;
}
export function makeShockwave() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 10, 64), new THREE.MeshStandardMaterial({ color: '#c58cff', emissive: '#a040ff', emissiveIntensity: 4, transparent: true, opacity: 0.9 }));
  m.rotation.x = PI / 2;
  return m;
}
export function makeHeartShot(col = '#ff5fa8', s = 0.22) {
  const g = emblemGeo('heart', s, s * 0.5); g.center();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.5, roughness: 0.4 }));
}
export function makePowerShot(h, s = 0.28) {
  const g = emblemGeo(h.power, s, s * 0.4); g.center();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: h.glow, emissive: h.glow, emissiveIntensity: 3, roughness: 0.4 }));
}
// 머리 위 표시판(관문 알림, 느낌표)
export function makeSign(kind, col) {
  const tex = canvasTex(128, 128, (x) => {
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 58, 0, PI * 2); x.fill();
    x.fillStyle = col; x.beginPath(); x.arc(64, 64, 50, 0, PI * 2); x.fill();
    x.fillStyle = '#ffffff'; x.strokeStyle = '#ffffff';
    if (kind === '!') { x.font = "900 84px 'Apple SD Gothic Neo', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 64, 70); }
    else if (kind === 'bolt') { x.beginPath(); [[70, 18], [38, 70], [60, 70], [50, 110], [90, 52], [66, 52], [80, 18]].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.fill(); }
    else if (kind === 'wind') { x.beginPath(); x.ellipse(64, 60, 18, 42, 0.5, 0, PI * 2); x.fill(); x.lineWidth = 5; x.beginPath(); x.moveTo(40, 100); x.lineTo(84, 24); x.strokeStyle = col; x.stroke(); }
    else if (kind === 'punch') { x.beginPath(); x.ellipse(64, 76, 26, 20, 0, 0, PI * 2); x.fill(); [[36, 50], [52, 36], [76, 36], [92, 50]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 11, 0, PI * 2); x.fill(); }); }
    else { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 18 : 42; x.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } x.fill(); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.renderOrder = 10; s.scale.setScalar(0.9);
  return s;
}

/* ==================================================================== */
/* r12 추가: 움직이는 자동차, 내 길 띠, 점프 신호                              */
/* ==================================================================== */
export function makeToyCar(col) {
  const g = new THREE.Group();
  const body = toy(col, { rough: 0.25, coat: 1 }), glass = toy('#2f4466', { rough: 0.1, coat: 1 });
  const tire = toy('#2a2a33', { rough: 0.7, coat: 0 }), hub = new THREE.MeshStandardMaterial({ color: '#d0d4dc', metalness: 0.7, roughness: 0.3 });
  g.add(mesh(rbox(2.4, 0.7, 1.25, 0.28), body, V(0, 0.62, 0)));
  g.add(mesh(rbox(1.35, 0.55, 1.1, 0.22), body, V(-0.1, 1.1, 0)));
  g.add(mesh(rbox(1.25, 0.4, 1.14, 0.12), glass, V(-0.1, 1.12, 0)));
  for (const s of [-1, 1]) g.add(mesh(sphere(0.09, 10, 8), glowMat('#fff4c4', 2), V(1.2, 0.7, s * 0.4), null, null, false));
  const wheels = [];
  for (const sx of [-0.75, 0.75]) for (const sz of [-0.58, 0.58]) {
    const w = new THREE.Group(); w.position.set(sx, 0.3, sz);
    w.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 18), tire, null, [PI / 2, 0, 0]));
    w.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12), hub, null, [PI / 2, 0, 0]));
    g.add(w); wheels.push(w);
  }
  g.userData.wheels = wheels;
  return g;
}
// 바닥에 까는 내 길 띠(아이 옷 색, 앞으로 흐르는 화살 무늬)
export function makeLaneStrip(col, len = 90) {
  const tex = canvasTex(256, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = col; x.globalAlpha = 0.5; x.fillRect(0, 8, w, h - 16);
    x.globalAlpha = 0.9; x.fillStyle = '#ffffff';
    for (const cx of [64, 192]) { x.beginPath(); x.moveTo(cx - 22, 14); x.lineTo(cx + 6, 32); x.lineTo(cx - 22, 50); x.lineTo(cx - 10, 50); x.lineTo(cx + 18, 32); x.lineTo(cx - 10, 14); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = col; x.fillRect(0, 4, w, 5); x.fillRect(0, h - 9, w, 5);
  });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(len / 4, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 }));
  m.rotation.x = -PI / 2; m.position.y = 0.015; m.renderOrder = 1;
  m.userData.period = 4;
  return m;
}
export function makeJumpCue(col) {
  const tex = canvasTex(128, 128, (x) => {
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 60, 0, PI * 2); x.fill();
    x.fillStyle = col; x.beginPath(); x.arc(64, 64, 52, 0, PI * 2); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath();
    x.moveTo(64, 20); x.lineTo(100, 62); x.lineTo(78, 62); x.lineTo(78, 104); x.lineTo(50, 104); x.lineTo(50, 62); x.lineTo(28, 62); x.closePath(); x.fill();
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.renderOrder = 10; s.scale.setScalar(0.001);
  return s;
}


/* ==================================================================== */
/* r15 추가: 먼 관람차·열기구·새, 트램펄린·대시 발판, 마법진, 풍선 아기          */
/* ==================================================================== */
export function makeFerris() {
  const g = new THREE.Group(), wheel = new THREE.Group();
  const white = toy('#ffffff', { rough: 0.4 }), pink = toy('#ff8ac8', { rough: 0.4 });
  const Rr = 13;
  wheel.add(mesh(new THREE.TorusGeometry(Rr, 0.35, 8, 64), white, null, null, null, false));
  wheel.add(mesh(new THREE.TorusGeometry(Rr * 0.92, 0.2, 8, 64), pink, null, null, null, false));
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * PI * 2;
    const sp = mesh(new THREE.CylinderGeometry(0.12, 0.12, Rr * 2, 6), white, null, [0, 0, a], null, false);
    if (k < 6) wheel.add(sp);
  }
  const gondolas = [];
  const cols = ['#ff5b7f', '#ffd23b', '#4fa3ff', '#58c472', '#b07cff', '#ff9e3b'];
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * PI * 2, gp = new THREE.Group();
    gp.position.set(Math.cos(a) * Rr, Math.sin(a) * Rr, 0);
    const cab = mesh(rbox(1.6, 1.4, 1.4, 0.4), toy(cols[k % 6], { rough: 0.3 }), V(0, -1.0, 0), null, null, false);
    gp.add(cab); wheel.add(gp); gondolas.push(gp);
  }
  wheel.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 16), white, null, [PI / 2, 0, 0], null, false));
  wheel.position.y = Rr + 3;
  g.add(wheel);
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.35, 0.5, Rr + 4.5, 8), white, V(s * 4.5, (Rr + 3) / 2, 0), [0, 0, -s * 0.33], null, false));
  g.userData.spin = t => { wheel.rotation.z = t * 0.12; gondolas.forEach(gp => { gp.rotation.z = -t * 0.12; }); };
  return g;
}
export function makeHotAirBalloon(col, col2) {
  const g = new THREE.Group();
  const pts = [];
  for (let k = 0; k <= 16; k++) { const t = k / 16, a = t * PI; pts.push(new THREE.Vector2(Math.max(0.01, Math.sin(a) * (1 - t * 0.35) * 2.4), -Math.cos(a) * 2.6 + (t > 0.85 ? (t - 0.85) * -3 : 0))); }
  const env = new THREE.LatheGeometry(pts, 24);
  const cnt = env.attributes.position.count, colors = new Float32Array(cnt * 3), c1 = new THREE.Color(col), c2 = new THREE.Color(col2);
  for (let k = 0; k < cnt; k++) { const seg = Math.floor(Math.atan2(env.attributes.position.getZ(k), env.attributes.position.getX(k)) / (PI / 6) + 6) % 2; const c = seg ? c1 : c2; colors.set([c.r, c.g, c.b], k * 3); }
  env.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.add(new THREE.Mesh(env, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })));
  g.add(mesh(rbox(0.8, 0.6, 0.8, 0.1), toy('#a8743f', { rough: 0.7 }), V(0, -3.9, 0), null, null, false));
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 3), toy('#6a5a4a'), V(x, -3.1, z), null, null, false));
  return g;
}
export function makeBirdFlock(n = 5) {
  const g = new THREE.Group(), birds = [];
  const m = toy('#3d4660', { rough: 0.6, coat: 0 });
  for (let k = 0; k < n; k++) {
    const b = new THREE.Group();
    const wl = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.18), m, V(-0.3, 0, 0), null, null, false), wr = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.18), m, V(0.3, 0, 0), null, null, false);
    const L = new THREE.Group(), Rg = new THREE.Group(); L.add(wl); Rg.add(wr); b.add(L, Rg);
    b.position.set(-k * 1.1, (k % 2) * 0.5, k * 0.6); b.rotation.y = PI / 2;
    g.add(b); birds.push({ L, Rg, ph: k * 0.7 });
  }
  g.userData.flap = t => birds.forEach(b => { const a = Math.sin(t * 9 + b.ph) * 0.6; b.L.rotation.z = a; b.Rg.rotation.z = -a; });
  return g;
}
export function makeTrampoline() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 32), toy('#4fa3ff', { rough: 0.3 }), V(0, 0.32, 0), [PI / 2, 0, 0]));
  const pad = mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 32), toy('#ff5f9e', { rough: 0.5, coat: 0.2 }), V(0, 0.32, 0));
  g.add(pad);
  for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4; g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 6), toy('#3d4660'), V(Math.cos(a) * 0.55, 0.16, Math.sin(a) * 0.55))); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; g.add(mesh(sphere(0.05, 8, 6), toy('#ffd23b'), V(Math.cos(a) * 0.62, 0.42, Math.sin(a) * 0.62))); }
  g.userData.pad = pad;
  g.userData.h = 0.35; g.userData.w = 0.6;
  return g;
}
export function makeDashPad(col = '#3fe0ff') {
  const tex = canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#163a6e'; x.fillRect(0, 0, w, h);
    x.fillStyle = col;
    for (let k = 0; k < 3; k++) { const y0 = 20 + k * 80; x.beginPath(); x.moveTo(14, y0 + 50); x.lineTo(64, y0); x.lineTo(114, y0 + 50); x.lineTo(94, y0 + 50); x.lineTo(64, y0 + 22); x.lineTo(34, y0 + 50); x.fill(); }
  });
  tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.4 }));
  m.rotation.x = -PI / 2; m.rotation.z = -PI / 2; m.position.y = 0.02; m.receiveShadow = true;
  m.userData.tex = tex;
  return m;
}
export function makeMagicCircle(col = '#b06cff') {
  const tex = canvasTex(512, 512, (x, w) => {
    x.clearRect(0, 0, w, w); x.translate(w / 2, w / 2); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 10;
    x.beginPath(); x.arc(0, 0, 240, 0, PI * 2); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 200, 0, PI * 2); x.stroke();
    x.beginPath(); x.arc(0, 0, 110, 0, PI * 2); x.stroke();
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 200, Math.sin(a) * 200); x.lineTo(Math.cos(a + PI * 2 / 3) * 200, Math.sin(a + PI * 2 / 3) * 200); x.stroke(); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * PI * 2; x.save(); x.rotate(a); x.fillRect(-6, -232, 12, 22); x.restore(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(2.2, 2.2, 2.2) }));
  m.rotation.x = -PI / 2; m.position.y = 0.03; m.renderOrder = 2;
  return m;
}
export function makeSkyBaby(kind) {
  const g = new THREE.Group();
  const b = makeBaby(kind); g.add(b);
  const cols = ['#ff5b7f', '#ffd23b', '#4fa3ff'];
  for (let k = 0; k < 3; k++) {
    const bx = (k - 1) * 0.28, by = 1.05 + (k % 2) * 0.22;
    g.add(mesh(sphere(1, 16, 12), toy(cols[k], { rough: 0.2, coat: 1 }), V(bx, by, 0), null, [0.22, 0.27, 0.22], false));
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, by - 0.3, 3), toy('#ffffff'), V(bx / 2, (by + 0.3) / 2 - 0.1, 0), [0, 0, -bx * 0.4], null, false));
  }
  g.userData.baby = b;
  return g;
}
