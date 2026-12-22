// WebGL-сцена. Все объекты смоделированы в Blender (blender/build.py); гибкие вещи (этикетка, крышка, молоко) считаются здесь.
import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
const { sin, cos, PI, max, min, pow, abs, hypot, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
export const S = { // состояние, которым управляет таймлайн
  pitch: 14, dist: 8.2, tx: 0, ty: 0, roll: 0,
  can: 1, canX: 0, canY: -.52, canYaw: 0, canTilt: 0, canS: 1, swirl: 1,
  unroll: 0, labelY: 0, naked: 0, lid: 0,
  pour: 0, slide: 0, head: [0, 0, 0], tail: [0, 0, 0], amt: [0, 0, 0],
  spoon: 0, spX: 0, cook: 0, nuts: 0, stack: 0, fall: 0, labelX: 0, top: 4.3
};
export async function init(canvas, onProgress, M = false) {
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.6, .05, 80);
  // студийный свет: софтбоксы, из которых собирается карта окружения для жести
  { const e = new T.Scene(), box = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) };
    e.background = new T.Color('#93a1b0');
    box('#fff', 5, 7, 4, 0, 9, 1); box('#fff', 5, 2.2, 9, -8, 2, 4); box('#e8f2ff', 3.2, 1.6, 9, 8, 2, 2.5); box('#fff', 2.2, 3, 5, 3.5, 3, 9);
    box('#10151d', 1, 3, 9, -5, 1, 8); box('#10151d', 1, 3, 9, 7, 0, 6.5); box('#3a4450', 1, 18, 18, 0, -8, 0); box('#bcd8f5', 1.4, 14, 6, 0, 1, -10);
    const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(e, .025).texture; }
  const key = new T.DirectionalLight('#fff', 1.5); key.position.set(-4, 6, 6); scene.add(key);
  // загрузка
  const names = ['can', 'pancake', 'glass', 'bread', 'spoon', 'nut'], G = {}; let done = 0; const step = () => onProgress(++done / 7), L = new GLTFLoader();
  const [tex] = await Promise.all([import('./assets/label.js').then(m => new T.TextureLoader().loadAsync('data:image/jpeg;base64,' + m.default)).then(t => (step(), t)), ...names.map(n => import(`./assets/${n}.js`).then(m => L.parseAsync(Uint8Array.from(atob(m.default), c => c.charCodeAt(0)).buffer, '')).then(g => { G[n] = g.scene; step() }))]);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = R.capabilities.getMaxAnisotropy();
  const part = (n, k) => { let r; G[n].traverse(o => { if (!r && o.name === k) r = o }); return r }, mesh = (n, k) => { const o = part(n, k); if (o.isMesh) return o; let r; o.traverse(c => { if (c.isMesh) r ||= c }); return r };
  const root = new T.Group(); scene.add(root);
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(12,10,50,.62)'); g.addColorStop(.45, 'rgba(12,10,50,.30)'); g.addColorStop(1, 'rgba(12,10,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c) })();
  const shadow = (w, d = w) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = -1; return m };

  // этикетка: лист, кривизна которого уходит от 1/R к нулю
  const LR = 1.004, LH = 1.885, LW = 2 * PI * LR, uB = { value: 0 }, uT = { value: 0 }, uM = { value: new T.Vector2(9, 9) }, uW = { value: 0 };
  const paper = new T.MeshPhysicalMaterial({ map: tex, roughness: .46, clearcoat: .35, clearcoatRoughness: .3, side: T.DoubleSide, envMapIntensity: .75 });
  const BEND = `uniform float uB,uT,uW;uniform vec2 uM;
  vec3 bendP(vec2 q){float s=q.x*${LW.toFixed(5)};float e=1.-uB;float loc=clamp(e*1.0,0.0,1.);float k=max(loc,.0004)/${LR};
   float z=(cos(s*k)-1.)/k+${LR};float x=sin(s*k)/k;float d=distance(vec2(x,q.y),uM);
   z+=uW*(.07*sin(s*2.1+uT*1.3)+.03*sin(s*4.7-uT*1.9+q.y*2.)+.16*exp(-d*d*3.5));return vec3(x,q.y,z);}`;
  paper.onBeforeCompile = s => { Object.assign(s.uniforms, { uB, uT, uM, uW });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND)
      .replace('#include <beginnormal_vertex>', `vec2 lq=vec2(uv.x-.5,position.y);vec3 p0=bendP(lq),px=bendP(lq+vec2(.002,0.)),py=bendP(lq+vec2(0.,.01));vec3 objectNormal=normalize(cross(px-p0,py-p0));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=p0;') };
  const label = new T.Mesh(new T.PlaneGeometry(LW, LH, 220, 24), paper); label.frustumCulled = false; label.position.y = 1.09;

  // банка
  const can = new T.Group(), tilt = new T.Group(), canIn = new T.Group(); root.add(can); can.add(tilt); tilt.add(canIn); canIn.position.y = -1.09;
  const metal = new T.MeshStandardMaterial({ color: '#d9dcdf', metalness: 1, roughness: .23, envMapIntensity: 1.15 }), inn = new T.MeshStandardMaterial({ color: '#c9c3b4', metalness: .9, roughness: .4 });
  const nk = new T.Group(); canIn.add(nk);
  const body = mesh('can', 'Body'), inner = mesh('can', 'Inner'), lid = mesh('can', 'Lid'); body.material = metal; inner.material = inn; inn.side = 2; nk.add(body, inner);
  const lidM = new T.MeshStandardMaterial({ color: '#dfe2e5', metalness: 1, roughness: .19, side: 2, envMapIntensity: 1.1 }), uL = { value: 0 };
  lidM.onBeforeCompile = s => { s.uniforms.uL = uL; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    uniform float uL;const float HR=.965;`).replace('#include <beginnormal_vertex>', `float ld=position.z+HR;float a0=uL*1.0,lk=uL*.62+.0001;float la=a0+lk*ld;
    vec3 objectNormal=vec3(normal.x,normal.y*cos(la)+normal.z*sin(la),normal.z*cos(la)-normal.y*sin(la));`)
    .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.x,(cos(a0)-cos(la))/lk+position.y*cos(la),(sin(la)-sin(a0))/lk-HR-position.y*sin(la));`) };
  const lidMesh = new T.Mesh(lid.geometry, lidM); lidMesh.frustumCulled = false; lidMesh.position.set(0, 2.085, 0); nk.add(lidMesh);
  const labelG = new T.Group(); canIn.add(labelG); labelG.add(label);

  // молоко
  const cMilk = new T.Color('#fff8ea'), cCar = new T.Color('#a34d10'), mk = () => new T.MeshPhysicalMaterial({ color: cMilk, roughness: .24, clearcoat: 1, clearcoatRoughness: .08, emissive: '#fff0d6', emissiveIntensity: .26, envMapIntensity: .7 });
  const milk = mk(), milkC = mk();
  const surf = (() => { const g = new T.RingGeometry(.0001, .968, 160, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = hypot(x, y); p.setZ(i, .016 * sin(d * 21 - Math.atan2(y, x)) * ss(.02, .2, d) * ss(.95, .6, d)) } g.computeVertexNormals(); return new T.Mesh(g, milk) })(); surf.rotation.x = -PI / 2; surf.position.y = 1.97; nk.add(surf);
  class Rope { // сечение-трубка вдоль произвольной кривой, пересчитывается каждый кадр
    constructor(n, m, mat) { this.n = n; this.m = m; const g = this.g = new T.BufferGeometry(); this.p = new Float32Array((n + 1) * m * 3); this.no = new Float32Array((n + 1) * m * 3); const ix = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; ix.push(a, b, a + m, b, b + m, a + m) }
      g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(this.no, 3)); this.o = new T.Mesh(g, mat); this.o.frustumCulled = false; this.c = Array.from({ length: n + 1 }, () => new T.Vector3()); this.t = new T.Vector3(); this.u = new T.Vector3(); this.v = new T.Vector3() }
    set(pos, rad) { const { n, m, c, t, u, v, p, no } = this; for (let i = 0; i <= n; i++) pos(i / n, c[i]); u.set(.31, .12, .94);
      for (let i = 0; i <= n; i++) { t.subVectors(c[min(n, i + 1)], c[max(0, i - 1)]); if (t.lengthSq() < 1e-12) t.set(0, -1, 0); t.normalize(); u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(t, -t.x); u.normalize(); v.crossVectors(t, u); const r = rad(i / n);
        for (let j = 0; j < m; j++) { const a = j / m * 2 * PI, k = (i * m + j) * 3, x = u.x * cos(a) + v.x * sin(a), y = u.y * cos(a) + v.y * sin(a), z = u.z * cos(a) + v.z * sin(a); no[k] = x; no[k + 1] = y; no[k + 2] = z; p[k] = c[i].x + x * r; p[k + 1] = c[i].y + y * r; p[k + 2] = c[i].z + z * r } }
      this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true } }
  // лента молока вокруг банки на первом экране
  const swirl = new Rope(260, 16, milk); can.add(swirl.o);
  const drops = Array.from({ length: 9 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.05 + .06 * ((i * 37) % 10) / 10, 24, 18), milk); m.userData.i = i; can.add(m); return m });

  // еда под струёй
  const pourG = new T.Group(); root.add(pourG); const foods = names.slice(1, 4).map((n, i) => { const g = new T.Group(); g.add(G[n]); G[n].traverse(o => { if (o.isMesh) o.material.envMapIntensity = .8 }); const sh = shadow([4.6, 3.6, 4][i]); sh.position.y = [-.17, -.13, .0][i]; g.add(sh); pourG.add(g); return g });
  foods[0].scale.setScalar(1.12); foods[1].scale.setScalar(1.18); foods[2].scale.setScalar(1.2);
  const gm = new T.MeshPhysicalMaterial({ color: '#eaf5ff', roughness: .03, transparent: true, opacity: .2, depthWrite: false, clearcoat: 1, envMapIntensity: 1.7, specularIntensity: 1 });
  for (const k of ['GlassOut', 'GlassIn', 'GlassBase']) { const m = mesh('glass', k); m.material = gm; m.renderOrder = 3 }
  const coffee = part('glass', 'Coffee'), layer = part('glass', 'MilkLayer'); mesh('glass', 'MilkLayer').material = milk;
  // лужа, которая облегает край: точка на расстоянии d от центра переламывается через кромку вниз
  const drape = (edge, top, drip, Rm, th, hy = () => 0) => { const nA = 144, nR = 34, g = new T.BufferGeometry(), p = new Float32Array(nA * (nR + 1) * 3), ix = [];
    for (let i = 0; i < nA; i++) for (let j = 0; j < nR; j++) { const a = i * (nR + 1) + j, b = ((i + 1) % nA) * (nR + 1) + j; ix.push(a, b, a + 1, b, b + 1, a + 1) }
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Mesh(g, milk); m.frustumCulled = false; let last = -1;
    m.userData.set = amt => { if (abs(amt - last) < .002) return; last = amt; m.visible = amt > .01;
      for (let i = 0; i < nA; i++) { const a = i / nA * 2 * PI, E = edge(a), base = Rm(a) * pow(min(1, amt * 1.5), .55), D = base + drip(a) * ss(.45, 1, amt);
        for (let j = 0; j <= nR; j++) { const f = pow(j / nR, .8), d = f * D, r0 = .09; let r, y, nr, ny;
          const over = d - (E - r0); if (over <= 0) { r = d; y = 0; nr = 0; ny = 1 } else { const q = over / r0; if (q < PI / 2) { r = E - r0 + r0 * sin(q); y = -r0 + r0 * cos(q); nr = sin(q); ny = cos(q) } else { r = E; y = -r0 - (over - r0 * PI / 2); nr = 1; ny = 0 } }
          const h = (th * (1 + .5 * (1 - f)) * sqrt(max(0, 1 - pow(f, 7))) + (over > 0 ? .035 * ss(.75, .93, f) * sqrt(max(0, 1 - pow(f, 12))) : 0)) - .012 * (f > .995), k = (i * (nR + 1) + j) * 3; r += nr * h; y += ny * h;
          p[k] = cos(a) * r; p[k + 1] = top + y + hy(a, min(r, E)); p[k + 2] = sin(a) * r } }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals() }; return m };
  const peaks = (list) => a => { let s = 0; for (const [c, w, h] of list) { const d = Math.atan2(sin(a - c), cos(a - c)); s = max(s, h * Math.exp(-pow(d / w, 4))) } return s };
  // рельеф верхнего блина: высоты и край снимаем лучами, чтобы молоко легло по поверхности
  const NA = 72, NR = 16, RM = 1.3, HT = [], ED = []; { const rc = new T.Raycaster(), m = mesh('pancake', 'Pancakes'); m.updateWorldMatrix(true, false); const inv = m.matrixWorld.clone().invert(), dn = new T.Vector3(0, -1, 0), o = new T.Vector3(), mm = new T.Mesh(m.geometry, m.material);
    for (let i = 0; i < NA; i++) { const a = i / NA * 2 * PI; let last = .72; ED[i] = 1.0; for (let j = 0; j <= NR; j++) { const d = j / NR * RM; rc.set(o.set(cos(a) * d, 3, sin(a) * d), dn); const h = rc.intersectObject(mm)[0]; if (h && h.point.y > last - .09) { last = h.point.y; ED[i] = d + .05 } HT[i * (NR + 1) + j] = last } } }
  const ang = a => ((a / (2 * PI)) % 1 + 1) % 1 * NA, hAt = (a, d) => { const x = ang(a), i = x | 0, f = x - i, y = min(NR - .001, d / RM * NR), j = y | 0, g = y - j, q = (ii, jj) => HT[(ii % NA) * (NR + 1) + jj]; return lerp(lerp(q(i, j), q(i, j + 1), g), lerp(q(i + 1, j), q(i + 1, j + 1), g), f) };
  const eAt = a => { const x = ang(a), i = x | 0; let s = 0; for (let k = -2; k <= 3; k++) s += ED[(i + k + NA) % NA]; return s / 6 };
  const pud0 = drape(eAt, .012, peaks([[1.2, .1, .62], [1.75, .13, .42], [2.35, .09, .7], [.45, .11, .5], [3.1, .1, .4], [5, .12, .4]]), a => 1.03 + .1 * sin(a * 3 + 1) + .06 * sin(a * 5), .055, hAt); foods[0].add(pud0);
  const bE = a => 1 / pow(pow(abs(cos(a)) / 1.5, 2.6) + pow(abs(sin(a)) / 1.02, 2.6), 1 / 2.6), pud2 = drape(a => bE(a) * 1.0, .36, peaks([[1.35, .12, .36], [2.0, .1, .2], [.6, .09, .3]]), a => bE(a) * .93 + .03 * sin(a * 6), .06);
  const br = foods[2]; br.rotation.x = .30; br.position.y = .15; br.add(pud2);
  const stream = new Rope(320, 14, milk); pourG.add(stream.o);
  const hit = [.8 * 1.12, 1.2 * 1.18, .44 * 1.2 + .15];

  // ложка с варёнкой
  const spG = new T.Group(), sp = new T.Group(); root.add(spG); spG.add(sp); const steel = mesh('spoon', 'Spoon'); steel.material = new T.MeshStandardMaterial({ color: '#e3e6ea', metalness: 1, roughness: .1, side: 2, envMapIntensity: 1.2 }); sp.add(G.spoon);
  const heap = new T.Mesh(new T.SphereGeometry(1, 64, 40), milkC); heap.scale.set(.80, .24, .52); heap.position.set(.83, -.03, 0); sp.add(heap);
  const st2 = new Rope(260, 16, milkC); spG.add(st2.o); const coil2 = new Rope(200, 14, milkC); sp.add(coil2.o);
  const nutM = mesh('nut', 'Nut'), nuts = (M ? [[1.12, -.22, .3, .25], [-1.33, -.85, .2, .19], [1.25, 1.75, -1, .26], [-1.3, -1.95, -.2, .21]] : [[.15, -1.12, .5, .55], [2.62, -.42, -.3, .46], [1.25, -.62, -1.2, .36], [-2.95, -.35, -1, .36]]).map(([x, y, z, s], i) => { const g = new T.Group(); const a = nutM.clone(), b = nutM.clone(); b.rotation.x = PI; a.position.y = .05; b.position.y = -.05; const f = new T.Mesh(new T.SphereGeometry(1, 40, 24), milkC); f.scale.set(.86, .13, .74); g.add(a, b, f); g.scale.setScalar(s); g.userData = { x, y, z, i }; spG.add(g); return g });

  // шкаф: инстансы
  const stackG = new T.Group(); scene.add(stackG); stackG.position.x = M ? 0 : -.9; const MAX = M ? 12 : 18, lg = new T.CylinderGeometry(LR, LR, LH, 72, 1, true); lg.rotateY(PI); lg.translate(0, 1.09, 0); const lidG = lid.geometry.clone().translate(0, 2.085, 0);
  const pap2 = new T.MeshPhysicalMaterial({ map: tex, roughness: .46, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .75 }), inst = [[body.geometry, metal], [lg, pap2], [lidG, new T.MeshStandardMaterial({ color: '#dfe2e5', metalness: 1, roughness: .2 })]].map(([g, m]) => { const o = new T.InstancedMesh(g, m, MAX); o.frustumCulled = false; stackG.add(o); return o });
  const slots = []; for (let r = 0, c = M ? 4 : 7; r < 3; r++, c -= M ? 0 : 1) for (let i = 0; i < c; i++) slots.push({ x: (i - (c - 1) / 2) * 2.09, y: r * 2.19, h: 0, yaw: ((i * 53 + r * 31) % 17 / 17 - .5) * 1.3, r, i }); for (let i = 0; i < (M ? 4 : 7); i++) { const s = shadow(3.2, 2.4); s.position.set(slots[i].x, .01, .3); stackG.add(s) }
  const N0 = M ? 8 : 13, Mx = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), U = new T.Vector3(1, 1, 1), Eu = new T.Euler();
  const api = { n0: N0, max: MAX, slots, extra: [], spin: 0, vel: 0, mx: 0, my: 0, cam, R, project(x, y, out) { V.set(x, y, LR); label.localToWorld(V); V.project(cam); out[0] = (V.x + 1) * 756; out[1] = (1 - V.y) * 472.5 } };
  let W = 0, HH = 0; api.size = (w, h, pr) => { W = w; HH = h; R.setPixelRatio(pr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const tmpC = new T.Color(); let mx = 0, my = 0;
  api.render = (time, dt) => {
    const t = time; mx += (api.mx - mx) * min(1, dt * 5); my += (api.my - my) * min(1, dt * 5);
    api.spin += api.vel * dt; api.vel *= Math.exp(-dt * 2.2); if (!api.drag) api.spin += (Math.round(api.spin / (2 * PI)) * 2 * PI - api.spin) * min(1, dt * 1.1) * (abs(api.vel) < .6 ? 1 : 0);
    const pi = S.pitch * PI / 180; cam.position.set(S.tx + sin(mx * .05) * S.dist * .6, S.ty + sin(pi) * S.dist + my * .12, cos(pi) * S.dist); cam.up.set(0, 1, 0); cam.lookAt(S.tx, S.ty, 0); cam.rotateZ(S.roll);
    can.visible = S.can > .5;
    if (can.visible) { can.position.set(S.canX, S.canY, 0); can.scale.setScalar(S.canS); const flat = 1 - S.unroll; tilt.rotation.set(my * .10 * flat, 0, (S.canTilt + sin(t * .9) * .012) * flat); canIn.rotation.y = 0;
      const yaw = S.canYaw + (api.spin + mx * .28) * flat; labelG.rotation.y = yaw; nk.rotation.y = S.lid > 0 ? 0 : yaw; labelG.position.set(S.labelX, S.labelY, 0); const n2 = S.naked ** 2.2; nk.position.set(n2 * 1.2, -S.naked * 5.2, -.16 * ss(0, .01, S.naked) - n2 * 1.5); nk.rotation.z = -n2 * .7; nk.visible = S.naked < .98;
      uB.value = S.unroll; uT.value = t; uW.value = ss(.5, 1, S.unroll); uM.value.set(mx * 3, -my * 1.6); uL.value = S.lid; surf.visible = S.lid > 0; surf.rotation.z = t * .25;
      swirl.o.visible = S.swirl > .01; if (swirl.o.visible) { const o = 1 - S.swirl; swirl.set((u, v) => { const a = (M ? 2.75 + u * 5.35 : 1.75 + u * 6.35) + .08 * sin(t * .5) + o * 5, r = 1.5 + .10 * sin(u * 9 + t * .8) + o * 4 * u - .8 * ss(.72, 1, u) + (M ? 1.3 : .1) * ss(.2, 0, u); v.set(cos(a) * r, lerp(M ? -.9 : -2.3, 1.62, pow(u, .72)) + .07 * sin(u * 9 - t * 1.1) + o * (u - .2) * 5, sin(a) * r) }, u => S.swirl * (.155 * (1 + .28 * sin(u * 17 - t * 1.5) * sin(u * 8))) * sqrt(max(0, 1 - pow(u, 5)))) }
      for (const d of drops) { const i = d.userData.i, a = i * 2.4 + t * .16, r = 1.95 + .5 * ((i * 7) % 5) / 5 + (1 - S.swirl) * 6; d.visible = swirl.o.visible; d.position.set(cos(a) * r * 1.2, -.45 + i * .23 + .09 * sin(t + i), sin(a) * r - 1.9); d.scale.set(1, 1 + .12 * sin(t * 2 + i), 1) } }
    pourG.visible = S.pour > .5;
    if (pourG.visible) { foods.forEach((f, i) => { f.position.x = (i - S.slide) * 6.2; f.visible = abs(f.position.x) < 6; f.rotation.y = (i - S.slide) * 1.1 + mx * .25 });
      pud0.userData.set(S.amt[0]); pud2.userData.set(S.amt[2]); const gA = S.amt[1]; layer.scale.set(1, max(.001, gA), 1); layer.position.y = .16 * (1 - gA); coffee.position.y = -.44 * (1 - gA); const cs = lerp(.93, 1, gA); coffee.scale.set(cs, 1, cs);
      const k = clamp(Math.round(S.slide), 0, 2), hd = S.head[k], tl = S.tail[k], am = S.amt[k], fx = foods[k].position.x; stream.o.visible = hd > .001 && tl < .999;
      if (stream.o.visible) { const top = S.top, hy = k === 1 ? lerp(.35, .82, gA) : hit[k], coil = k !== 1 && hd > .99 ? ss(0, .22, am) : 0, om = t * 5.2, y0 = lerp(top, hy, tl), y1 = lerp(top, hy, hd), pile = .3 * coil * (1 - .75 * ss(.4, 1, tl)), rc = q => (.10 + .27 * pow(q, .8)) * coil;
        stream.set((u, v) => { if (u < .42) { const q = u / .42, l = pow(q, 5) * coil; v.set(fx + cos(om) * rc(0) * l + .025 * sin(q * 7 + t * 2) * (1 - l), lerp(y0, y1 + pile, q), sin(om) * rc(0) * l) } else { const q = (u - .42) / .58, a = om - q * PI * 2 * 4.2; v.set(fx + cos(a) * rc(q), y1 + pile * (1 - pow(q, 1.4)) - .01, sin(a) * rc(q)) } },
          u => u < .42 ? lerp(.125, .068, pow(u / .42, .6)) * (1 + .06 * sin(u * 40 - t * 9)) * ss(0, .01, u) : coil ? lerp(.068, .085, (u - .42) / .58) * ss(1, .97, u) : .068 * (1 - ss(.42, .47, u))) } }
    spG.visible = S.spoon > .5;
    if (spG.visible) { tmpC.copy(cMilk).lerpHSL(cCar, S.cook); milkC.color.copy(tmpC); milkC.emissive.set('#ffe6bd').lerp(new T.Color('#7a2c00'), S.cook); milkC.emissiveIntensity = lerp(.26, .22, S.cook);
      sp.position.set(S.spX - .75, .62 + .04 * sin(t), 0); sp.rotation.set(.10 + my * .06, -.12 + mx * .10, .13 + .012 * sin(t * .8)); sp.scale.setScalar(1.22); sp.updateMatrixWorld();
      coil2.set((u, v) => { const a = t * .9 - u * PI * 7; v.set(.86 + cos(a) * .52 * pow(u, .75) * 1.15, .27 - .19 * pow(u, 1.5), sin(a) * .36 * pow(u, .75)) }, u => .055 + .035 * u - .06 * ss(.93, 1, u));
      V.set(.16, .015, .0); sp.localToWorld(V); spG.worldToLocal(V); const ax = V.x, ay = V.y, az = V.z;
      st2.set((u, v) => { const q = pow(u, 1.35), w = ss(.12, 1, u); v.set(ax + .34 * 1.22 * (1 - ss(0, .10, u)) - .20 * ss(.04, .16, u) + w * .10 * sin(u * 6 - t * 1.4), ay + .05 * (1 - ss(0, .1, u)) - ss(.06, .1, u) * .02 - max(0, u - .07) * 5, az + w * .06 * cos(u * 5 - t)) }, u => lerp(.27, .085, pow(ss(.02, .55, u), .55)) * ss(-.01, .03, u) * (1 + .07 * sin(u * 24 - t * 4)));
      nuts.forEach(g => { const d = g.userData; g.visible = S.nuts > .01; const e = clamp(S.nuts * 1.6 - d.i * .15); const b = 1 - pow(1 - e, 3); g.position.set(d.x * lerp(2.1, 1, b), lerp(d.y - 3, d.y, b) + .08 * sin(t * .8 + d.i * 2), d.z); g.rotation.set(.35 + t * .22 + d.i, t * .3 + d.i * 2, .5 * d.i) }) }
    stackG.visible = S.stack > .5;
    if (stackG.visible) { let n = 0; slots.forEach((s, i) => { let y, tw = 0; if (i < N0) { const e = clamp(S.fall * (N0 + 2.5) - i, 0, 2.2) / 2.2, q = e; y = e <= 0 ? 99 : bounce(q); y = (1 - y) * 9; tw = (1 - q) * 1.5; if (e <= 0) return } else { const x = api.extra[i - N0]; if (!x) return; y = x.y; tw = x.t }
      Eu.set(0, s.yaw + tw + mx * .15, tw * .12); Q.setFromEuler(Eu); V.set(s.x, s.y + y, s.r * -.0); Mx.compose(V, Q, U); for (const o of inst) o.setMatrixAt(n, Mx); n++ }); for (const o of inst) { o.count = n; o.instanceMatrix.needsUpdate = true } }
    R.render(scene, cam);
  };
  const bounce = x => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375 };
  api.warm = () => { for (const g of [can, pourG, spG, stackG]) g.visible = true; R.compile(scene, cam); };
  return api;
}
