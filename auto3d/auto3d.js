// Vista 3D del 208: girar el auto y probar colores de luces
import * as THREE from './vendor/three.module.js';

const canvas = document.getElementById('car3d');
const box = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101018);
scene.fog = new THREE.Fog(0x101018, 9, 18);
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);

// ---------- Luz ambiente + reflejos (para que el negro brille) ----------
scene.add(new THREE.HemisphereLight(0xa0a8d0, 0x18181e, 1.3));
const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 3); scene.add(key);
const rim = new THREE.DirectionalLight(0x8899cc, 0.8); rim.position.set(-5, 3, -4); scene.add(rim);
{ // "estudio" invisible con paneles de luz que se reflejan en la pintura
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x0c0c12);
  const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  for (const [x, y, z, w, h, ry] of [[0, 6, 0, 10, 3, 0], [8, 3, 0, 6, 2, Math.PI / 2], [-8, 3, 2, 6, 2, Math.PI / 2], [0, 3, 8, 8, 1.5, 0], [0, 3, -8, 8, 1.5, 0]]){
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); p.position.set(x, y, z); p.rotation.y = ry;
    if (y > 5) p.rotation.x = Math.PI / 2;
    env.add(p);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  scene.environmentIntensity = 1.0;
}

// ---------- Piso ----------
const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0x2a2a33, roughness: 0.6, metalness: 0.1 }));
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

const glowTex = radialTex();

// ---------- Materiales ----------
// ejes: x hacia adelante, y hacia arriba, z hacia la derecha del auto. Medidas en metros (208 5 puertas).
const car = new THREE.Group(); scene.add(car);
const paint = new THREE.MeshPhysicalMaterial({ color: 0x0d0d12, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
const black = new THREE.MeshStandardMaterial({ color: 0x0a0a0d, roughness: 0.55 });
const gloss = new THREE.MeshStandardMaterial({ color: 0x050507, metalness: 0.3, roughness: 0.15 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 1, roughness: 0.12 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1c2430, metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x3a3f4a, metalness: 0.9, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.9 });
const redLens = new THREE.MeshStandardMaterial({ color: 0x8a0008, emissive: 0xff1010, emissiveIntensity: 0.55, roughness: 0.2 });
const whiteLens = new THREE.MeshStandardMaterial({ color: 0xd8d8de, roughness: 0.2, metalness: 0.4 });

function extrude(shape, depth, bevel, mat, z = 0){
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, bevelOffset: -bevel, curveSegments: 24 });
  g.translate(0, 0, -depth / 2 + z);
  return new THREE.Mesh(g, mat);
}
function shapeOf(pts){ const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? s.quadraticCurveTo(...p) : s.lineTo(...p); return s; }
function tube(points, r, mat, closed = false){
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed);
  return new THREE.Mesh(new THREE.TubeGeometry(c, 64, r, 8, closed), mat);
}

// ---------- Carrocería (perfil lateral) ----------
const FX = 1.18, RX = -1.36, AR = 0.36, WR = 0.315;     // ejes delantero/trasero, pasarrueda, radio de rueda
const side = new THREE.Shape();
side.moveTo(-1.90, 0.29);
side.lineTo(RX - AR, 0.29); side.lineTo(RX - AR, 0.33); side.absarc(RX, 0.33, AR, Math.PI, 0, true); side.lineTo(RX + AR, 0.29);
side.lineTo(FX - AR, 0.29); side.lineTo(FX - AR, 0.33); side.absarc(FX, 0.33, AR, Math.PI, 0, true); side.lineTo(FX + AR, 0.29);
side.lineTo(1.84, 0.29);
side.quadraticCurveTo(1.99, 0.30, 2.00, 0.42);   // labio del paragolpes
side.quadraticCurveTo(2.00, 0.58, 1.95, 0.66);   // frente
side.quadraticCurveTo(1.86, 0.76, 1.62, 0.82);   // trompa
side.quadraticCurveTo(1.25, 0.90, 0.98, 0.95);   // capot
side.quadraticCurveTo(-0.40, 1.00, -1.50, 1.08); // línea de cintura que sube hacia atrás
side.quadraticCurveTo(-1.78, 1.10, -1.90, 1.00); // hombro del portón
side.quadraticCurveTo(-1.98, 0.86, -1.98, 0.62);
side.quadraticCurveTo(-2.00, 0.34, -1.90, 0.29);
car.add(extrude(side, 1.58, 0.07, paint));

// habitáculo de vidrio + techo y parantes negros (techo flotante como el real)
const gh = shapeOf([[0.98, 0.95], [0.40, 1.22, 0.02, 1.39], [-0.55, 1.47, -1.22, 1.40], [-1.55, 1.30, -1.74, 1.10], [-1.50, 1.08], [-0.40, 1.00, 0.98, 0.95]]);
car.add(extrude(gh, 1.30, 0.05, glassMat));
const roof = shapeOf([[0.02, 1.41], [-0.55, 1.49, -1.26, 1.42], [-1.26, 1.38], [-0.55, 1.45, 0.02, 1.37], [0.02, 1.41]]);
car.add(extrude(roof, 1.28, 0.04, paint));
// alerón con tercer stop
const spoiler = shapeOf([[-1.16, 1.43], [-1.45, 1.43, -1.62, 1.33], [-1.58, 1.31], [-1.42, 1.38, -1.16, 1.39]]);
car.add(extrude(spoiler, 1.14, 0.02, paint));
const stop3 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.28), redLens); stop3.position.set(-1.61, 1.32, 0); stop3.rotation.z = 0.5; car.add(stop3);
const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.16, 8), black); antenna.position.set(-1.10, 1.50, 0); antenna.rotation.z = 0.6; car.add(antenna);

for (const s of [-1, 1]){
  const z = s * 0.665;
  // parante A, B (negro brillante) y C (del color del auto)
  car.add(tube([[0.96, 0.98, z * 0.99], [0.50, 1.18, z * 0.97], [0.02, 1.39, z * 0.95]], 0.035, gloss));
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.40, 0.03), gloss); b.position.set(-0.45, 1.22, z * 1.0); b.rotation.z = -0.08; car.add(b);
  const c = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf([[-1.20, 1.06], [-1.58, 1.08], [-1.70, 1.12], [-1.40, 1.37], [-1.20, 1.41], [-1.30, 1.20], [-1.20, 1.06]]), { depth: 0.03, bevelEnabled: false }), paint);
  c.position.z = z - 0.015; car.add(c);
  // ventanita triangular delantera (marco)
  car.add(tube([[0.98, 0.97, z * 1.02], [0.80, 1.06, z * 1.02], [0.80, 0.98, z * 1.02]], 0.012, chrome, true));
  // cromado de la línea de ventanillas, que sube en la ventanilla trasera
  car.add(tube([[0.80, 0.985, s * 0.70], [-0.40, 1.03, s * 0.69], [-1.15, 1.07, s * 0.68], [-1.30, 1.16, s * 0.67], [-1.28, 1.32, s * 0.665], [-1.20, 1.40, s * 0.66]], 0.009, chrome));
  // espejo negro brillante
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), gloss); m.scale.set(0.9, 0.7, 0.75); m.position.set(0.74, 1.04, s * 0.93); car.add(m);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 0.12), gloss); arm.position.set(0.76, 1.0, s * 0.86); car.add(arm);
  // manijas del color del auto
  for (const x of [0.18, -0.85]){ const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 4, 8), paint); h.rotation.z = Math.PI / 2; h.position.set(x, 0.93, s * 0.865); car.add(h); }
  // línea de puertas
  for (const pts of [[[0.86, 0.96], [0.86, 0.38], [0.70, 0.30]], [[-0.28, 1.01], [-0.30, 0.31]], [[-1.18, 1.06], [-1.05, 0.75], [-0.98, 0.45]]])
    car.add(tube(pts.map(([x, y]) => [x, y, s * 0.868]), 0.003, black));
}
// tapa de nafta (lado izquierdo)
const fuel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 32), paint); fuel.rotation.x = Math.PI / 2; fuel.position.set(-1.55, 0.88, -0.866); car.add(fuel);
car.add(tube(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2; return [-1.55 + Math.cos(a) * 0.088, 0.88 + Math.sin(a) * 0.088, -0.868]; }), 0.003, black));

// ---------- Frente ----------
// parrilla flotante con marco cromado en U y barra "PEUGEOT"
const grille = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.86), black); grille.position.set(1.975, 0.50, 0); car.add(grille);
for (let i = 0; i < 3; i++){ const sl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.80), gloss); sl.position.set(2.0, 0.44 + i * 0.06, 0); car.add(sl); }
car.add(tube([[1.97, 0.62, -0.46], [1.99, 0.52, -0.46], [2.01, 0.40, -0.36], [2.02, 0.37, 0], [2.01, 0.40, 0.36], [1.99, 0.52, 0.46], [1.97, 0.62, 0.46]], 0.014, chrome));
const badge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.22), chrome); badge.position.set(1.975, 0.645, 0); car.add(badge);
const lion = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.06), chrome); lion.position.set(1.83, 0.79, 0); lion.rotation.z = -0.5; car.add(lion);
// toma inferior en panal y labio
const intake = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.05), black); intake.position.set(1.985, 0.35, 0); car.add(intake);
// patente
const plate = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.40), whiteLens); plate.position.set(2.03, 0.47, 0.12); car.add(plate);
// antinieblas redondos con aro cromado que sigue hacia afuera
for (const s of [-1, 1]){
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 10, 32), chrome); ring.rotation.y = Math.PI / 2 + s * 0.35; ring.position.set(1.93, 0.36, s * 0.66); car.add(ring);
  const fog = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), lensMat); fog.rotation.y = Math.PI / 2 + s * 0.35; fog.position.set(1.925, 0.36, s * 0.66); car.add(fog);
  car.add(tube([[1.90, 0.32, s * 0.72], [1.78, 0.31, s * 0.80], [1.66, 0.33, s * 0.84]], 0.008, chrome));
}

// ---------- Ruedas: llanta gris oscuro de 5 rayos dobles con león ----------
const tireMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.92 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x5c6068, metalness: 0.85, roughness: 0.35 });
for (const x of [FX, RX]) for (const s of [-1, 1]){
  const w = new THREE.Group(); w.position.set(x, WR, s * 0.76); w.rotation.y = s > 0 ? 0 : Math.PI;
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.065, 14, 40), tireMat); t.scale.z = 1.5; w.add(t);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 40), rimMat); lip.position.z = 0.06; w.add(lip);
  const barrel = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), black); barrel.position.z = 0.0; w.add(barrel);
  for (let i = 0; i < 5; i++){
    const a = i / 5 * Math.PI * 2;
    for (const d of [-0.13, 0.13]){
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.025, 0.02), rimMat);
      sp.position.set(Math.cos(a + d) * 0.11, Math.sin(a + d) * 0.11, 0.05); sp.rotation.z = a + d * 0.6; w.add(sp);
    }
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 20), chrome); cap.rotation.x = Math.PI / 2; cap.position.z = 0.06; w.add(cap);
  car.add(w);
}

// ---------- Cola ----------
const rChrome = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.46), chrome); rChrome.position.set(-1.985, 0.96, 0); car.add(rChrome);
const rLion = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.06), chrome); rLion.position.set(-1.99, 0.86, 0); car.add(rLion);
const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.38), whiteLens); rPlate.position.set(-2.0, 0.70, 0); car.add(rPlate);
const refl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.42), redLens); refl.position.set(-2.0, 0.40, 0); car.add(refl);
const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 16), chrome); exhaust.rotation.z = Math.PI / 2; exhaust.position.set(-1.95, 0.24, 0.42); car.add(exhaust);
const rWiper = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.36), black); rWiper.position.set(-1.78, 1.13, 0.05); rWiper.rotation.x = 0.25; car.add(rWiper);
// faros traseros tipo garra, que envuelven la esquina
const claw = shapeOf([[-1.99, 1.00], [-1.80, 1.06, -1.62, 1.00], [-1.70, 0.98], [-1.82, 0.94, -1.96, 0.86], [-1.99, 1.00]]);
for (const s of [-1, 1]){
  const t = extrude(claw, 0.30, 0.02, redLens, s * 0.66); car.add(t);
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.16), whiteLens); w.position.set(-2.0, 0.94, s * 0.68); car.add(w);
  const tg = glow(0.6); tg.material.color.set(0xff2020); tg.material.opacity = 0.55; tg.position.set(-2.03, 0.95, s * 0.66); car.add(tg);
}

// ---------- Luces que maneja la app ----------
function glow(size){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}
const ledMat = () => new THREE.MeshBasicMaterial({ color: 0x000000 });
const LIGHT_PARTS = { ojos: [], drl: [], int: [] };

// ópticas rasgadas que suben por el guardabarros hasta el parabrisas
const lampShape = shapeOf([[1.975, 0.69], [1.88, 0.79, 1.62, 0.845], [1.32, 0.915], [1.24, 0.92], [1.30, 0.895], [1.60, 0.82, 1.86, 0.71], [1.94, 0.63], [1.975, 0.69]]);
for (const s of [-1, 1]){
  car.add(extrude(lampShape, 0.20, 0.01, lensMat, s * 0.69));
  // ojo de demonio dentro de la óptica, mirando hacia adelante
  const g = new THREE.Group(); g.position.set(1.93, 0.71, s * 0.62); g.rotation.y = s * 0.45;
  const ringMat = ledMat();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 10, 40), ringMat); ring.rotation.y = Math.PI / 2; ring.position.x = 0.03; g.add(ring);
  const proj = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), chrome); proj.position.x = 0.02; g.add(proj);
  const og = glow(0.42); og.position.x = 0.08; g.add(og);
  LIGHT_PARTS.ojos.push({ mat: ringMat, glows: [og] });
  car.add(g);
  // tira DRL por el borde inferior de la óptica, siguiendo su curva
  const drlMat = ledMat();
  const pts = [[1.965, 0.665, s * 0.50], [1.93, 0.69, s * 0.64], [1.80, 0.75, s * 0.74], [1.55, 0.83, s * 0.79], [1.32, 0.89, s * 0.80]];
  car.add(Object.assign(tube(pts, 0.009, drlMat), {}));
  const dg = pts.slice(0, 4).map(p => { const q = glow(0.26); q.position.set(p[0] + 0.04, p[1], p[2] * 1.03); car.add(q); return q; });
  LIGHT_PARTS.drl.push({ mat: drlMat, glows: dg });
}
const frontLight = new THREE.PointLight(0xffffff, 0, 4.5, 1.6); frontLight.position.set(2.9, 0.15, 0); car.add(frontLight);
LIGHT_PARTS.drl.push({ light: frontLight, power: 2.5 });
const eyesLight = new THREE.PointLight(0xffffff, 0, 3.5, 1.6); eyesLight.position.set(2.7, 0.35, 0); car.add(eyesLight);
LIGHT_PARTS.ojos.push({ light: eyesLight, power: 1.5 });

// interior: tablero con pantalla, butacas, volante y las tiras de colores
const seatMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.8 });
for (const z of [-0.36, 0.36]){
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.46), seatMat); base.position.set(-0.15, 0.62, z); car.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.46), seatMat); back.position.set(-0.42, 0.96, z); back.rotation.z = 0.18; car.add(back);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.26), seatMat); head.position.set(-0.50, 1.33, z); car.add(head);
}
const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.2), seatMat); rearSeat.position.set(-1.05, 0.80, 0); car.add(rearSeat);
const dash = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.22, 1.40), black); dash.position.set(0.66, 0.92, 0); car.add(dash);
const screen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.20), new THREE.MeshBasicMaterial({ color: 0x223040 })); screen.position.set(0.50, 1.10, 0); screen.rotation.z = 0.2; car.add(screen);
const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 30), black); wheel.position.set(0.32, 1.02, -0.36); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.3; wheel.scale.y = 0.85; car.add(wheel);
const intStrips = [
  [0.03, 0.03, 1.24, 0.47, 1.04, 0],                                             // tablero
  [1.55, 0.03, 0.03, -0.45, 1.06, 0.63], [1.55, 0.03, 0.03, -0.45, 1.06, -0.63],  // puertas
];
for (const [w, h, d, x, y, z] of intStrips){
  const m = ledMat(); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); car.add(b);
  LIGHT_PARTS.int.push({ mat: m, glows: [] });
}
const cabinGlow = glow(2.6); cabinGlow.position.set(-0.2, 1.0, 0); cabinGlow.material.opacity = 0.5; car.add(cabinGlow);
const cabinLight = new THREE.PointLight(0xffffff, 0, 2.4, 1.5); cabinLight.position.set(-0.2, 1.0, 0); car.add(cabinLight);
LIGHT_PARTS.int.push({ glows: [cabinGlow], light: cabinLight, power: 2.5 });

// estado de cada luz según los controles de la página
function stateOf(id){
  const on = document.getElementById('on-' + id), col = document.getElementById('col-' + id);
  if (!on || !on.checked) return null;
  let k = 1;
  const lv = document.getElementById('lv-' + id);
  if (lv) k = lv.value >= 100 ? 1 : 0.08 + 0.92 * Math.pow(lv.value / 100, 2);
  return new THREE.Color(col.value).multiplyScalar(k);
}
const OFF = new THREE.Color(0x15161a);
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
try { const saved = localStorage.getItem('auto3d-color-auto'); if (saved) colorIn.value = saved; } catch {}
paint.color.set(colorIn.value);
colorIn.oninput = () => { paint.color.set(colorIn.value); try { localStorage.setItem('auto3d-color-auto', colorIn.value); } catch {} };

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
window.car3d = { scene, camera, renderer, set(t, p, d){ theta = t; phi = p; dist = d; auto = false; anim = null; } };
