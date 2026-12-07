// Vista 3D del 208: girar el auto y probar colores de luces
import * as THREE from './vendor/three.module.js';

const canvas = document.getElementById('car3d');
const box = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07070b);
scene.fog = new THREE.Fog(0x07070b, 9, 18);
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);

// ---------- Luz ambiente (de noche, para que se luzcan los LED) ----------
scene.add(new THREE.HemisphereLight(0x9aa2c8, 0x18181e, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 3); scene.add(key);
const rim = new THREE.DirectionalLight(0x6677aa, 0.6); rim.position.set(-5, 3, -4); scene.add(rim);

// ---------- Piso ----------
const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0x101016, roughness: 0.55, metalness: 0.2 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.8), new THREE.MeshBasicMaterial({ map: radialTex('rgba(0,0,0,.85)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; scene.add(shadow);

// ---------- Carrocería (perfil de un 208 de 5 puertas, en metros) ----------
const car = new THREE.Group(); scene.add(car);
const W = 1.62;                                  // ancho de la carrocería sin el redondeo
const paint = new THREE.MeshPhysicalMaterial({ color: 0x9a9ca6, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
const black = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.6 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3da, metalness: 1, roughness: 0.25 });

function extrude(shape, depth, bevel, mat){
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, mat);
}
const ARCH = [[-1.27, 0.31], [1.27, 0.31]], AR = 0.37;
const side = new THREE.Shape();
side.moveTo(-1.86, 0.27);
side.lineTo(ARCH[0][0] - AR, 0.27); side.lineTo(ARCH[0][0] - AR, ARCH[0][1]);
side.absarc(ARCH[0][0], ARCH[0][1], AR, Math.PI, 0, true);
side.lineTo(ARCH[0][0] + AR, 0.27);
side.lineTo(ARCH[1][0] - AR, 0.27); side.lineTo(ARCH[1][0] - AR, ARCH[1][1]);
side.absarc(ARCH[1][0], ARCH[1][1], AR, Math.PI, 0, true);
side.lineTo(ARCH[1][0] + AR, 0.27);
side.lineTo(1.84, 0.27);
side.quadraticCurveTo(1.97, 0.30, 1.97, 0.46);   // paragolpes delantero
side.lineTo(1.95, 0.63);
side.quadraticCurveTo(1.90, 0.76, 1.70, 0.82);   // trompa
side.quadraticCurveTo(1.20, 0.90, 0.80, 0.98);   // capot
side.lineTo(-1.62, 1.03);                        // línea de cintura
side.quadraticCurveTo(-1.86, 1.02, -1.90, 0.86); // portón
side.lineTo(-1.95, 0.50);
side.quadraticCurveTo(-1.95, 0.29, -1.86, 0.27);
const body = extrude(side, W, 0.06, paint); car.add(body);

// habitáculo: vidrios (se ve el interior) + techo del color del auto
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x3a4a60, metalness: 0.5, roughness: 0.08, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
const gh = new THREE.Shape();
gh.moveTo(0.82, 0.98);
gh.quadraticCurveTo(0.35, 1.22, -0.05, 1.39);    // parabrisas
gh.quadraticCurveTo(-0.70, 1.46, -1.38, 1.41);   // techo
gh.quadraticCurveTo(-1.70, 1.30, -1.80, 1.02);   // luneta
gh.lineTo(0.82, 0.98);
const glass = extrude(gh, 1.34, 0.05, glassMat); car.add(glass);
const roofShape = new THREE.Shape();
roofShape.moveTo(-0.12, 1.40); roofShape.quadraticCurveTo(-0.70, 1.47, -1.36, 1.42);
roofShape.lineTo(-1.36, 1.38); roofShape.quadraticCurveTo(-0.70, 1.43, -0.12, 1.36); roofShape.lineTo(-0.12, 1.40);
const roof = extrude(roofShape, 1.30, 0.035, paint); car.add(roof);
// parantes
for (const z of [-0.69, 0.69]){
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.05), black); a.position.set(0.40, 1.18, z); a.rotation.z = 0.95; car.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.40, 0.05), black); b.position.set(-0.45, 1.20, z); car.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.05), paint); c.position.set(-1.55, 1.20, z); c.rotation.z = -0.55; car.add(c);
}
// espejos y manijas
for (const s of [-1, 1]){
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), paint); m.position.set(0.66, 1.06, s * 0.92); car.add(m);
  for (const x of [0.15, -0.75]){ const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.02), chrome); h.position.set(x, 0.92, s * 0.875); car.add(h); }
}
// parrilla
const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.95), black); grille.position.set(1.955, 0.40, 0); car.add(grille);
const grilleTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.55), chrome); grilleTop.position.set(1.93, 0.64, 0); car.add(grilleTop);

// ruedas
const tire = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.9 });
for (const [x] of ARCH) for (const s of [-1, 1]){
  const w = new THREE.Group(); w.position.set(x, 0.31, s * 0.78);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 40), tire); t.rotation.x = Math.PI / 2; w.add(t);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.21, 10), chrome); r.rotation.x = Math.PI / 2; w.add(r);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16), black); hub.rotation.x = Math.PI / 2; w.add(hub);
  car.add(w);
}

// ---------- Luces del auto ----------
const glowTex = radialTex();
function glow(size){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}
const ledMat = () => new THREE.MeshBasicMaterial({ color: 0x000000 });
const LIGHT_PARTS = { ojos: [], drl: [], int: [] };   // { mat, glows:[], lights:[] }

// ópticas: carcasa oscura barrida hacia atrás + ojo de demonio + tira DRL
for (const s of [-1, 1]){
  const g = new THREE.Group(); g.position.set(1.83, 0.73, s * 0.60); g.rotation.y = s * 0.55;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.36), new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: 0.8, roughness: 0.2 }));
  g.add(housing);
  const ringMat = ledMat();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 10, 40), ringMat); ring.rotation.y = Math.PI / 2; ring.position.set(0.035, 0.015, s * 0.07); g.add(ring);
  const ojoGlow = glow(0.45); ojoGlow.position.copy(ring.position).add(new THREE.Vector3(0.04, 0, 0)); g.add(ojoGlow);
  LIGHT_PARTS.ojos.push({ mat: ringMat, glows: [ojoGlow] });
  const stripMat = ledMat();
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.34), stripMat); strip.position.set(0.035, -0.06, 0); g.add(strip);
  const dg = [-0.12, 0, 0.12].map(z => { const q = glow(0.28); q.position.set(0.06, -0.06, z); g.add(q); return q; });
  LIGHT_PARTS.drl.push({ mat: stripMat, glows: dg });
  car.add(g);
}
// luz que proyectan adelante (reflejo en el piso)
const frontLight = new THREE.PointLight(0xffffff, 0, 4.5, 1.6); frontLight.position.set(2.9, 0.15, 0); car.add(frontLight);
LIGHT_PARTS.drl.push({ light: frontLight, power: 2.5 });
const eyesLight = new THREE.PointLight(0xffffff, 0, 3.5, 1.6); eyesLight.position.set(2.7, 0.35, 0); car.add(eyesLight);
LIGHT_PARTS.ojos.push({ light: eyesLight, power: 1.5 });

// interiores: tira del tablero, de las puertas y de los pies
const intStrips = [
  [0.03, 0.03, 1.24, 0.62, 1.06, 0],                    // tablero (se ve por el parabrisas)
  [1.55, 0.03, 0.03, -0.45, 1.07, 0.63], [1.55, 0.03, 0.03, -0.45, 1.07, -0.63], // puertas, a la altura de la ventanilla
];
for (const [w, h, d, x, y, z] of intStrips){
  const m = ledMat(); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); car.add(b);
  LIGHT_PARTS.int.push({ mat: m, glows: [] });
}
const cabinGlow = glow(2.6); cabinGlow.position.set(-0.2, 1.0, 0); cabinGlow.material.opacity = 0.5; car.add(cabinGlow);
const cabinLight = new THREE.PointLight(0xffffff, 0, 2.4, 1.5); cabinLight.position.set(-0.2, 1.0, 0); car.add(cabinLight);
LIGHT_PARTS.int.push({ glows: [cabinGlow], light: cabinLight, power: 2.5 });
// asientos (para que la luz interior tenga algo que iluminar)
const seatMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.8 });
for (const z of [-0.36, 0.36]){
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.46), seatMat); base.position.set(-0.15, 0.62, z); car.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.46), seatMat); back.position.set(-0.42, 0.95, z); back.rotation.z = 0.18; car.add(back);
}
const rear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.2), seatMat); rear.position.set(-1.05, 0.78, 0); car.add(rear);
const dash = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 1.40), black); dash.position.set(0.62, 0.90, 0); car.add(dash);
const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 30), black); wheel.position.set(0.38, 1.0, 0.36); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.3; car.add(wheel);

// faros traseros (fijos, rojos)
for (const s of [-1, 1]){
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.26), new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1010, emissiveIntensity: 0.6 }));
  t.position.set(-1.96, 0.86, s * 0.66); t.rotation.y = -s * 0.35; car.add(t);
  const tg = glow(0.5); tg.material.color.set(0xff2020); tg.material.opacity = 0.6; tg.position.set(-2.0, 0.86, s * 0.66); car.add(tg);
}

// ---------- Estado de cada luz según la app ----------
// estado de cada luz según los controles de la página
function stateOf(id){
  const on = document.getElementById('on-' + id), col = document.getElementById('col-' + id);
  if (!on || !on.checked) return null;
  let k = 1;
  const lv = document.getElementById('lv-' + id);
  if (lv) k = lv.value >= 100 ? 1 : 0.08 + 0.92 * Math.pow(lv.value / 100, 2);
  return new THREE.Color(col.value).multiplyScalar(k);
}
const OFF = new THREE.Color(0x0a0a0c);
function updateLights(){
  for (const id of Object.keys(LIGHT_PARTS)){
    const c = stateOf(id);
    for (const p of LIGHT_PARTS[id]){
      if (p.mat) p.mat.color.copy(c || OFF);
      for (const g of p.glows || []){ g.visible = !!c; if (c) g.material.color.copy(c); }
      if (p.light){ p.light.intensity = c ? p.power : 0; if (c) p.light.color.copy(c); }
    }
  }
}

// ---------- Cámara: girar con el dedo, pellizcar para zoom ----------
let theta = 0.75, phi = 1.18, dist = 7.2, auto = true, idleT = 0;
const target = new THREE.Vector3(0, 0.7, 0);
const VIEWS = { frente: [0.05, 1.32], costado: [Math.PI / 2, 1.3], atras: [Math.PI, 1.25], interior: [Math.PI / 2 + 0.35, 0.95] };
let anim = null;
function placeCam(){
  camera.position.set(target.x + dist * Math.sin(phi) * Math.cos(theta), target.y + dist * Math.cos(phi), target.z + dist * Math.sin(phi) * Math.sin(theta));
  camera.lookAt(target);
}
const ptrs = new Map(); let pinch0 = 0, dist0 = dist;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); auto = false; anim = null;
  if (ptrs.size === 2){ const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = dist; } });
canvas.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 1){
    theta += (e.clientX - prev[0]) * 0.008;
    phi = Math.min(1.5, Math.max(0.35, phi - (e.clientY - prev[1]) * 0.006));
  } else if (ptrs.size === 2){
    const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch0) dist = Math.min(12, Math.max(3.2, dist0 * pinch0 / d));
  }
  idleT = 0;
});
const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(12, Math.max(3.2, dist * (1 + e.deltaY * 0.001))); }, { passive: false });
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
  const v = VIEWS[b.dataset.view]; auto = false;
  let dt = ((v[0] - theta) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;   // camino más corto
  anim = { t0: theta, dt, p0: phi, dp: v[1] - phi, d0: dist, dd: (b.dataset.view === 'interior' ? 3.9 : 7.2) - dist, k: 0 };
});
document.getElementById('car3dAuto').onclick = () => { auto = true; anim = null; };
const colorIn = document.getElementById('car3dColor');
try { const saved = localStorage.getItem('auto3d-car-color'); if (saved) colorIn.value = saved; } catch {}
paint.color.set(colorIn.value);
colorIn.oninput = () => { paint.color.set(colorIn.value); try { localStorage.setItem('auto3d-car-color', colorIn.value); } catch {} };

// los colores de las luces se recuerdan
document.querySelectorAll('.luz input').forEach(inp => {
  const k = 'auto3d-' + inp.id;
  try { const v = localStorage.getItem(k); if (v !== null){ if (inp.type === 'checkbox') inp.checked = v === '1'; else inp.value = v; } } catch {}
  inp.addEventListener('input', () => { try { localStorage.setItem(k, inp.type === 'checkbox' ? (inp.checked ? '1' : '0') : inp.value); } catch {} });
});

// ---------- Bucle (solo dibuja si la tarjeta está a la vista) ----------
let visible = true;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
function resize(){
  const w = box.clientWidth, h = Math.round(Math.min(420, Math.max(260, w * 0.72)));
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())){
    renderer.setSize(w, h, false); canvas.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}
let last = performance.now();
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!visible || document.hidden) return;
  resize();
  if (anim){
    anim.k = Math.min(1, anim.k + dt * 1.6); const e = 1 - Math.pow(1 - anim.k, 3);
    theta = anim.t0 + anim.dt * e; phi = anim.p0 + anim.dp * e; dist = anim.d0 + anim.dd * e;
    if (anim.k >= 1) anim = null;
  } else if (auto) theta += dt * 0.25;
  updateLights(); placeCam(); renderer.render(scene, camera);
}
requestAnimationFrame(frame);
window.car3d = { scene, camera, renderer };
