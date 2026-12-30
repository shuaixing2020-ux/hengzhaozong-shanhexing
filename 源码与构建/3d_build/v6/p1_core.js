(function(){
'use strict';

/* =========================================================
   1. 渲染器 / 场景 / 相机 / 灯光
   ========================================================= */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x162933, 0.012);
const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 800);

const hemi = new THREE.HemisphereLight(0x5f8298, 0x141d22, 1.0);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0x3d3328, 0.45);
scene.add(ambient);
const dirLight = new THREE.DirectionalLight(0xb9d3e6, 2.0);
dirLight.position.set(-14, 26, 14);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1; dirLight.shadow.camera.far = 120;
dirLight.shadow.camera.left = -30; dirLight.shadow.camera.right = 30;
dirLight.shadow.camera.top = 30; dirLight.shadow.camera.bottom = -30;
dirLight.shadow.bias = -0.0005; dirLight.shadow.normalBias = 0.025;
scene.add(dirLight); scene.add(dirLight.target);
const frontFill = new THREE.DirectionalLight(0xffc59a, 0.5);
frontFill.position.set(4, 9, 20);
scene.add(frontFill);

/* =========================================================
   2. 基础工具 & 材质
   ========================================================= */
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
let seed = 20261230;
function rnd(){
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function displace(geo, amp, skipTopY){
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (skipTopY !== undefined && y >= skipTopY) continue;
    const n1 = Math.sin(x * 1.31 + y * 1.73 + z * 0.91);
    const n2 = Math.cos(z * 1.57 + y * 0.83 - x * 0.67);
    const n3 = Math.sin((x + z) * 2.3 + y * 2.1) * 0.5;
    pos.setXYZ(i, x + n1 * amp, y + n3 * amp * 0.35, z + n2 * amp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}
function mesh(geo, mat, x, y, z, parent, cast, recv){
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = (cast !== false); m.receiveShadow = (recv !== false);
  if (parent) parent.add(m);
  return m;
}
function box(w, h, d, mat, x, y, z, parent, cast, recv){
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast, recv);
}

const MAT = {
  stone:      new THREE.MeshStandardMaterial({ color: 0x6d777f, roughness: 0.95, metalness: 0.02, flatShading: true }),
  stoneDark:  new THREE.MeshStandardMaterial({ color: 0x47525b, roughness: 0.98, flatShading: true }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0x8e9695, roughness: 0.9, flatShading: true }),
  wetStone:   new THREE.MeshStandardMaterial({ color: 0x52616c, roughness: 0.42, metalness: 0.12, flatShading: true }),
  red:        new THREE.MeshStandardMaterial({ color: 0x9a2e23, roughness: 0.55, metalness: 0.05 }),
  redDark:    new THREE.MeshStandardMaterial({ color: 0x631c16, roughness: 0.62 }),
  wood:       new THREE.MeshStandardMaterial({ color: 0x3e2a1f, roughness: 0.85 }),
  woodDark:   new THREE.MeshStandardMaterial({ color: 0x271b14, roughness: 0.88 }),
  woodMid:    new THREE.MeshStandardMaterial({ color: 0x5b3e2a, roughness: 0.8 }),
  roof:       new THREE.MeshStandardMaterial({ color: 0x2d5d68, roughness: 0.62, metalness: 0.2, flatShading: true, side: THREE.DoubleSide }),
  roofDark:   new THREE.MeshStandardMaterial({ color: 0x1f454f, roughness: 0.76, flatShading: true, side: THREE.DoubleSide }),
  roofGrey:   new THREE.MeshStandardMaterial({ color: 0x465b60, roughness: 0.7, flatShading: true, side: THREE.DoubleSide }),
  gold:       new THREE.MeshStandardMaterial({ color: 0xd9ac55, roughness: 0.32, metalness: 0.8, emissive: 0x3a2508, emissiveIntensity: 0.55 }),
  bronze:     new THREE.MeshStandardMaterial({ color: 0x8e7747, roughness: 0.45, metalness: 0.7 }),
  ironRust:   new THREE.MeshStandardMaterial({ color: 0x6b3d26, roughness: 0.95, metalness: 0.25, flatShading: true }),
  cinnabar:   new THREE.MeshStandardMaterial({ color: 0xb52b20, emissive: 0x4a0b06, emissiveIntensity: 0.45, roughness: 0.6 }),
  lantern:    new THREE.MeshStandardMaterial({ color: 0xffa24a, emissive: 0xff7b25, emissiveIntensity: 1.8, roughness: 0.6 }),
  paper:      new THREE.MeshStandardMaterial({ color: 0xe9ddbe, roughness: 0.92, side: THREE.DoubleSide }),
  herb:       new THREE.MeshStandardMaterial({ color: 0x52704b, roughness: 0.9 }),
  pine:       new THREE.MeshStandardMaterial({ color: 0x2c5847, roughness: 0.95, flatShading: true }),
  pineDark:   new THREE.MeshStandardMaterial({ color: 0x1f4538, roughness: 0.98, flatShading: true }),
  trunk:      new THREE.MeshStandardMaterial({ color: 0x4b3729, roughness: 0.95, flatShading: true }),
  rock:       new THREE.MeshStandardMaterial({ color: 0x42535d, roughness: 0.98, flatShading: true }),
  rockDark:   new THREE.MeshStandardMaterial({ color: 0x283640, roughness: 1.0, flatShading: true }),
  ravineRock: new THREE.MeshStandardMaterial({ color: 0x1f2c35, roughness: 0.72, metalness: 0.08, flatShading: true }),
  water:      new THREE.MeshStandardMaterial({ color: 0x2f6b78, roughness: 0.22, metalness: 0.25, transparent: true, opacity: 0.88 }),
  foam:       new THREE.MeshBasicMaterial({ color: 0xbfe3ea, transparent: true, opacity: 0.5 }),
  grass:      new THREE.MeshStandardMaterial({ color: 0x2f4b3b, roughness: 0.98, flatShading: true }),
  auraGrass:  new THREE.MeshStandardMaterial({ color: 0x6fd8ff, emissive: 0x35b6ff, emissiveIntensity: 1.9, roughness: 0.3 }),
  terrainGreen: new THREE.MeshStandardMaterial({ color: 0x6f9485, roughness: 0.95, flatShading: true }),
  terrainTeal:  new THREE.MeshStandardMaterial({ color: 0x527b72, roughness: 0.95, flatShading: true }),
  terrainLight: new THREE.MeshStandardMaterial({ color: 0x93afa0, roughness: 0.95, flatShading: true }),
  inkRock:    new THREE.MeshStandardMaterial({ color: 0x3c5450, roughness: 0.95, flatShading: true })
};

/* 柔光贴图 */
function makeGlowTexture(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GLOW_TEX = makeGlowTexture();
function makeGlowSprite(color, size, opacity){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GLOW_TEX, color: color, transparent: true, opacity: (opacity !== undefined ? opacity : 0.5),
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  s.scale.set(size, size, 1);
  return s;
}

/* 文字精灵（支持 .userData.setText 动态改字） */
function makeLabel(text, opts){
  opts = opts || {};
  const fs = opts.fontSize || 34;
  const padX = opts.padX || 22, padY = opts.padY || 12;
  const bg = opts.bg || 'rgba(8,16,22,0.82)';
  const fg = opts.color || '#f3e2b8';
  const border = opts.border !== undefined ? opts.border : 'rgba(217,181,108,0.7)';
  const scale = opts.scale || 0.012;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  let sprite = null;
  function draw(t){
    ctx.font = '700 ' + fs + 'px "Songti SC","STSong","Noto Serif SC",serif';
    const w = Math.ceil(ctx.measureText(t).width) + padX * 2;
    const h = fs + padY * 2;
    c.width = w; c.height = h;
    ctx.font = '700 ' + fs + 'px "Songti SC","STSong","Noto Serif SC",serif';
    if (bg){ ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 8); ctx.fill(); }
    if (border){ ctx.strokeStyle = border; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(2, 2, w - 4, h - 4, 8); ctx.stroke(); }
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t, w / 2, h / 2 + 1);
    if (tex) tex.needsUpdate = true;
    if (sprite) sprite.scale.set(w * scale, h * scale, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  draw(text);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  sprite = new THREE.Sprite(mat);
  sprite.scale.set(c.width * scale, c.height * scale, 1);
  draw(text);
  sprite.userData.setText = function(t){ draw(t); };
  return sprite;
}

function makePlaqueTexture(text){
  const c = document.createElement('canvas'); c.width = 768; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0b141c'; ctx.fillRect(0, 0, 768, 320);
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 12; ctx.strokeRect(16, 16, 736, 288);
  ctx.strokeStyle = '#6b5325'; ctx.lineWidth = 4; ctx.strokeRect(36, 36, 696, 248);
  ctx.fillStyle = '#e8c163';
  ctx.font = '700 148px "Songti SC","STSong",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 384, 164);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeBookPageTexture(){
  const c = document.createElement('canvas'); c.width = 512; c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e9dbb8'; ctx.fillRect(0, 0, 512, 360);
  ctx.strokeStyle = '#b59d70'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, 484, 332);
  ctx.beginPath(); ctx.moveTo(256, 14); ctx.lineTo(256, 346); ctx.stroke();
  ctx.fillStyle = '#3b2b1b'; ctx.font = '18px "Songti SC","STSong",serif';
  const lines = ['百草堂流水账', '三月初七  周姓', '订引气散三服', '收银  九两', '三月初九  外门', '朱砂  半斤整', '三月十一  散客', '雄黄  二两'];
  lines.forEach(function(s, i){
    const col = i < 4 ? 225 - i * 46 : 480 - (i - 4) * 46;
    ctx.save(); ctx.translate(col, 44); ctx.rotate(Math.PI / 2); ctx.fillText(s, 0, 0); ctx.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* =========================================================
   3. 天空 / 星月 / 雨
   ========================================================= */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { topColor: { value: new THREE.Color(0x10222d) }, bottomColor: { value: new THREE.Color(0x2c4f5e) }, exponent: { value: 0.8 } },
  vertexShader: 'varying vec3 vWorldPosition; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWorldPosition = wp.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 topColor; uniform vec3 bottomColor; uniform float exponent; varying vec3 vWorldPosition; void main(){ float h = normalize(vWorldPosition).y; float t = max(pow(max(h,0.0), exponent), 0.0); vec3 mid = mix(bottomColor, topColor, 0.42) * 1.12; vec3 c = mix(bottomColor, mid, smoothstep(0.0, 0.22, t)); c = mix(c, topColor, smoothstep(0.22, 0.85, t)); gl_FragColor = vec4(c, 1.0); }'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat);
sky.frustumCulled = false; scene.add(sky);

const starGeo = new THREE.BufferGeometry();
{
  const cnt = 500, arr = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++){
    const th = rnd() * Math.PI * 2, ph = Math.acos(rnd() * 0.95 + 0.02), r = 350;
    arr[i*3] = r * Math.sin(ph) * Math.cos(th); arr[i*3+1] = r * Math.cos(ph) + 10; arr[i*3+2] = r * Math.sin(ph) * Math.sin(th);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xc3d7e4, size: 1.15, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
const moonMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ea, fog: false });
const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), moonMat);
moon.position.set(46, 16, -140); scene.add(moon);
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x9fc8da, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
moonGlow.scale.set(36, 36, 1); moonGlow.position.copy(moon.position); scene.add(moonGlow);

const RAIN_COUNT = 1200;
const rainPos = new Float32Array(RAIN_COUNT * 6);
const rainGeo = new THREE.BufferGeometry();
const rainDrops = [];
for (let i = 0; i < RAIN_COUNT; i++){
  const d = { x: (rnd() - 0.5) * 64, y: rnd() * 36 - 4, z: (rnd() - 0.5) * 64, len: 0.55 + rnd() * 0.7, speed: 20 + rnd() * 14 };
  rainDrops.push(d);
  rainPos[i*6] = d.x; rainPos[i*6+1] = d.y; rainPos[i*6+2] = d.z; rainPos[i*6+3] = d.x; rainPos[i*6+4] = d.y + d.len; rainPos[i*6+5] = d.z;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xaac8de, transparent: true, opacity: 0.3, depthWrite: false });
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
function updateRain(dt){
  for (let i = 0; i < RAIN_COUNT; i++){
    const d = rainDrops[i]; d.y -= d.speed * dt;
    if (d.y < -6) d.y = 30 + rnd() * 6;
    rainPos[i*6] = d.x; rainPos[i*6+1] = d.y; rainPos[i*6+2] = d.z; rainPos[i*6+3] = d.x; rainPos[i*6+4] = d.y + d.len; rainPos[i*6+5] = d.z;
  }
  rainGeo.attributes.position.needsUpdate = true;
  rain.position.set(camera.position.x, 0, camera.position.z);
}

const PALETTES = {
  rain:  { fog: 0x1d323d, fogDensity: 0.014, top: 0x0b1a24, bottom: 0x355d6b, hemiSky: 0x6f95a8, hemiGround: 0x1a242b, hemiInt: 1.1, dir: 0xbcd6e8, dirInt: 2.0, ambient: 0x3d362e, ambInt: 0.5, fill: 0xffc396, fillInt: 0.55, lantern: 1.2, exposure: 1.24, stars: 0.15, moon: 0x9ab8c4 },
  night: { fog: 0x0c1b25, fogDensity: 0.016, top: 0x040b12, bottom: 0x234957, hemiSky: 0x5c8098, hemiGround: 0x111b21, hemiInt: 0.95, dir: 0xb4d0e6, dirInt: 1.8, ambient: 0x3a3028, ambInt: 0.45, fill: 0xffb27a, fillInt: 0.5, lantern: 1.45, exposure: 1.24, stars: 0.85, moon: 0xe6f0ea },
  dusk:  { fog: 0x3d322b, fogDensity: 0.012, top: 0x263d56, bottom: 0xd19c74, hemiSky: 0xc6a284, hemiGround: 0x1d1612, hemiInt: 1.0, dir: 0xffc08c, dirInt: 2.1, ambient: 0x4a382c, ambInt: 0.45, fill: 0xffd0a8, fillInt: 0.4, lantern: 0.9, exposure: 1.12, stars: 0.1, moon: 0xffe3b8 },
  ink:   { fog: 0xe4e2d6, fogDensity: 0.0055, top: 0xd8e0da, bottom: 0xefe8d8, hemiSky: 0xf3f0e6, hemiGround: 0x8ea397, hemiInt: 1.35, dir: 0xfff3da, dirInt: 2.0, ambient: 0xd8d2c0, ambInt: 0.45, fill: 0xffffff, fillInt: 0.35, lantern: 0.7, exposure: 1.05, stars: 0.0, moon: 0xffffff }
};
let currentPalette = PALETTES.rain;
let currentLanternFactor = 1.2;

function applyLighting(){
  let key = (typeof state !== 'undefined' && state.mode === 'map') ? 'ink' : ((typeof state !== 'undefined') ? state.lightPreset : 'rain');
  const p = PALETTES[key] || PALETTES.rain;
  currentPalette = p;
  scene.fog.color.setHex(p.fog);
  let fd = p.fogDensity;
  const w = (typeof state !== 'undefined') ? state.weather : 'rain';
  if (key !== 'ink') fd *= (w === 'fog' ? 2.3 : (w === 'rain' ? 1.25 : 0.7));
  else if (w === 'fog') fd = 0.011;
  scene.fog.density = fd;
  skyMat.uniforms.topColor.value.setHex(p.top);
  skyMat.uniforms.bottomColor.value.setHex(p.bottom);
  hemi.color.setHex(p.hemiSky); hemi.groundColor.setHex(p.hemiGround); hemi.intensity = p.hemiInt;
  dirLight.color.setHex(p.dir); dirLight.intensity = p.dirInt;
  ambient.color.setHex(p.ambient); ambient.intensity = p.ambInt;
  frontFill.color.setHex(p.fill); frontFill.intensity = p.fillInt;
  currentLanternFactor = p.lantern;
  starMat.opacity = p.stars;
  moon.visible = (key !== 'ink'); moonGlow.visible = (key !== 'ink' && key !== 'rain');
  moonMat.color.setHex(p.moon);
  renderer.toneMappingExposure = p.exposure;
  rain.visible = (w === 'rain');
}

/* =========================================================
   4. 可复用建筑 / 道具模型
   ========================================================= */
const lanternRecords = [];
function createHipRoof(W, D, H, R, roofMat){
  const g = new THREE.Group();
  const segs = 5, positions = [], indices = [], rings = [];
  for (let i = 0; i <= segs; i++){
    const t = i / segs;
    rings.push({ hw: (W/2)*(1-t) + R*t, hd: (D/2)*(1-t), y: H*Math.pow(t, 1.55) });
  }
  rings.forEach(function(r){ positions.push(-r.hw, r.y, -r.hd, r.hw, r.y, -r.hd, r.hw, r.y, r.hd, -r.hw, r.y, r.hd); });
  for (let i = 0; i < segs; i++){
    const a = i*4, b = (i+1)*4;
    indices.push(a, a+1, b+1, a, b+1, b, a+3, a+2, b+2, a+3, b+2, b+3, a, a+3, b+3, a, b+3, b, a+1, a+2, b+2, a+1, b+2, b+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const rm = new THREE.Mesh(geo, roofMat || MAT.roof);
  rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
  box(W + 0.08, 0.14, 0.22, MAT.woodDark, 0, -0.02, D/2, g);
  box(W + 0.08, 0.14, 0.22, MAT.woodDark, 0, -0.02, -D/2, g);
  box(0.22, 0.14, D + 0.08, MAT.woodDark, W/2, -0.02, 0, g);
  box(0.22, 0.14, D/2*2, MAT.woodDark, -W/2, -0.02, 0, g);
  box(W - 0.3, 0.1, D - 0.3, MAT.woodDark, 0, -0.08, 0, g, false, false);
  box(R*2 + 0.55, 0.24, 0.34, MAT.roofDark, 0, H + 0.1, 0, g);
  [-1, 1].forEach(function(s){
    mesh(new THREE.SphereGeometry(0.16, 10, 8), MAT.gold, s*(R + 0.2), H + 0.3, 0, g);
    const horn = mesh(new THREE.ConeGeometry(0.09, 0.4, 6), MAT.gold, s*(R + 0.2), H + 0.54, 0, g);
    horn.rotation.z = s * -0.25;
  });
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){
    const sx = c[0], sz = c[1];
    const p0 = new THREE.Vector3(sx*W/2, 0.04, sz*D/2);
    const p1 = new THREE.Vector3(sx*(W/2 + 0.5), 0.3, sz*(D/2 + 0.5));
    const p2 = new THREE.Vector3(sx*(W/2 + 1.1), 0.75, sz*(D/2 + 1.1));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 10, 0.08, 6, false), MAT.roofDark);
    tube.castShadow = true; g.add(tube);
    mesh(new THREE.SphereGeometry(0.11, 8, 6), MAT.gold, p2.x, p2.y + 0.05, p2.z, g);
  });
  return g;
}

/* 双坡悬山顶小屋（坊市用） */
function createHouse(w, h, d, opts){
  opts = opts || {};
  const g = new THREE.Group();
  const wallMat = opts.wallMat || new THREE.MeshStandardMaterial({ color: 0x9c8c70, roughness: 0.92 });
  box(w + 0.4, 0.3, d + 0.4, MAT.stoneDark, 0, 0.15, 0, g);
  box(w, h, d, wallMat, 0, 0.3 + h/2, 0, g);
  // 木柱与门框
  [-1, 1].forEach(function(sx){
    [-1, 1].forEach(function(sz){
      box(0.22, h, 0.22, MAT.woodDark, sx*(w/2 - 0.08), 0.3 + h/2, sz*(d/2 - 0.08), g);
    });
  });
  box(w, 0.22, d + 0.06, MAT.woodDark, 0, 0.3 + h - 0.1, 0, g);
  // 门窗（正面 +z）
  box(w*0.28, h*0.62, 0.06, MAT.wood, -w*0.2, 0.3 + h*0.31, d/2 + 0.02, g);
  const winMat = new THREE.MeshStandardMaterial({ color: 0xf3c675, emissive: 0xd98b2b, emissiveIntensity: 0.65, roughness: 0.7 });
  box(w*0.26, h*0.32, 0.06, winMat, w*0.22, 0.3 + h*0.55, d/2 + 0.02, g);
  // 屋顶：坡面片
  const rw = w + 1.2, rd = d + 1.3, rh = Math.min(2.1, h * 0.45);
  const slopeLen = Math.sqrt((rd/2)*(rd/2) + rh*rh);
  const tilt = Math.atan2(rh, rd/2);
  [-1, 1].forEach(function(sz){
    const p = box(rw, 0.14, slopeLen, opts.roofMat || MAT.roofGrey, 0, 0.3 + h + rh/2, sz*rd/4, g);
    p.rotation.x = sz * tilt;
  });
  box(rw + 0.1, 0.24, 0.32, MAT.roofDark, 0, 0.3 + h + rh + 0.05, 0, g);
  if (opts.plaque){
    const pm = new THREE.MeshBasicMaterial({ map: makePlaqueTexture(opts.plaque) });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w*0.52, w*0.21), pm);
    pl.position.set(0, 0.3 + h - 0.42, d/2 + 0.1);
    g.add(pl);
  }
  return g;
}

function createStoneLantern(scale, lightInt, withLight){
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.32, 6), MAT.stone, 0, 0.16, 0, g);
  mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 6), MAT.stoneDark, 0, 0.42, 0, g);
  mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.25, 8), MAT.stone, 0, 1.15, 0, g);
  box(0.82, 0.74, 0.82, MAT.stoneDark, 0, 1.98, 0, g);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffc26a });
  [[0,0.415,0],[0,-0.415,Math.PI],[0.415,0,Math.PI/2],[-0.415,0,-Math.PI/2]].forEach(function(p){
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), coreMat);
    pane.position.set(p[0], 1.98, p[1]); pane.rotation.y = p[2]; g.add(pane);
  });
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){ box(0.1, 0.78, 0.1, MAT.stone, c[0]*0.39, 1.98, c[1]*0.39, g); });
  const cap = mesh(new THREE.ConeGeometry(0.78, 0.55, 4), MAT.roofDark, 0, 2.62, 0, g); cap.rotation.y = Math.PI / 4;
  mesh(new THREE.SphereGeometry(0.12, 8, 6), MAT.gold, 0, 2.95, 0, g);
  const halo = makeGlowSprite(0xffa25a, 2.3, 0.45); halo.position.set(0, 2.0, 0); g.add(halo);
  let light = null;
  if (withLight !== false){
    light = new THREE.PointLight(0xffa24a, lightInt || 7, 12, 2);
    light.position.set(0, 2.0, 0); g.add(light);
  }
  lanternRecords.push({ light: light, base: lightInt || 7, halo: halo, phase: rnd() * 10 });
  g.scale.setScalar(scale || 1);
  return g;
}

function createHangingLantern(x, y, z, withLight, scale){
  const g = new THREE.Group(); g.position.set(x, y, z);
  mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 5), MAT.woodDark, 0, 0.58, 0, g, false, false);
  const body = mesh(new THREE.SphereGeometry(0.4, 14, 10), MAT.lantern, 0, 0, 0, g, false, false);
  body.scale.set(0.85, 1.15, 0.85);
  mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.11, 10), MAT.gold, 0, 0.46, 0, g, false, false);
  mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.11, 10), MAT.gold, 0, -0.46, 0, g, false, false);
  mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.48, 5), MAT.redDark, 0, -0.76, 0, g, false, false);
  const halo = makeGlowSprite(0xffa25a, 3.2, 0.5); g.add(halo);
  let light = null;
  if (withLight){
    light = new THREE.PointLight(0xff9a4a, 8, 14, 2); g.add(light);
  }
  lanternRecords.push({ light: light, base: 8, halo: halo, phase: rnd() * 10, body: body });
  g.scale.setScalar(scale || 1);
  return g;
}

function createLion(scale){
  const g = new THREE.Group();
  box(1.05, 0.58, 1.2, MAT.stoneDark, 0, 0.29, 0, g);
  box(1.22, 0.12, 1.38, MAT.stone, 0, 0.64, 0, g);
  box(1.1, 0.1, 1.25, MAT.stoneLight, 0, 0.75, 0, g);
  const body = mesh(new THREE.SphereGeometry(0.52, 12, 10), MAT.stone, 0, 1.22, -0.08, g); body.scale.set(0.78, 1.05, 0.95);
  const chest = mesh(new THREE.SphereGeometry(0.43, 12, 10), MAT.stone, 0, 1.52, 0.22, g); chest.scale.set(0.88, 1.0, 0.9);
  mesh(new THREE.SphereGeometry(0.42, 12, 10), MAT.stoneLight, 0, 1.96, 0.33, g);
  for (let i = 0; i < 9; i++){
    const a = -Math.PI * 0.95 + i * (Math.PI * 1.9 / 8);
    mesh(new THREE.SphereGeometry(0.15 + (i % 2) * 0.03, 8, 6), MAT.stoneDark, Math.sin(a) * 0.4, 2.02 + Math.cos(a) * 0.12, 0.05 - Math.abs(Math.cos(a)) * 0.05, g);
  }
  [-1, 1].forEach(function(s){
    const ear = mesh(new THREE.ConeGeometry(0.08, 0.18, 6), MAT.stoneDark, s*0.27, 2.33, 0.28, g); ear.rotation.z = s*0.4;
    mesh(new THREE.SphereGeometry(0.045, 6, 5), MAT.stoneDark, s*0.15, 2.04, 0.68, g, false, false);
    const leg = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.78, 8), MAT.stone, s*0.26, 0.96, 0.38, g); leg.rotation.x = -0.1;
    mesh(new THREE.SphereGeometry(0.17, 8, 6), MAT.stoneLight, s*0.26, 0.86, 0.6, g);
  });
  box(0.26, 0.16, 0.2, MAT.stoneLight, 0, 1.84, 0.68, g);
  mesh(new THREE.SphereGeometry(0.16, 8, 6), MAT.stoneDark, 0, 1.15, -0.62, g);
  g.scale.setScalar(scale || 1);
  return g;
}

const swayTrees = [];
function createPine(x, y, z, scale, tiltZ){
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale || 1);
  if (tiltZ) g.rotation.z = tiltZ;
  const pts = [new THREE.Vector3(0,0,0), new THREE.Vector3(0.18,1.4,0.08), new THREE.Vector3(-0.25,2.9,-0.05), new THREE.Vector3(0.25,4.2,0.12), new THREE.Vector3(-0.05,5.4,0.02)];
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.24, 7, false), MAT.trunk);
  trunk.castShadow = true; g.add(trunk);
  const clusters = [[1.15,3.55,0.15,1.85,0.44,1.15],[-1.35,4.15,-0.1,1.65,0.4,1.05],[0.25,5.05,0.1,1.75,0.4,1.1],[1.55,5.45,-0.15,1.25,0.34,0.85],[-0.95,5.85,0.2,1.2,0.34,0.8],[0.15,6.55,0,1.15,0.36,0.8]];
  const crownMats = [];
  clusters.forEach(function(c, i){
    const cm = (i % 2 ? MAT.pine : MAT.pineDark).clone();
    crownMats.push(cm);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cm);
    m.position.set(c[0], c[1], c[2]); m.scale.set(c[3], c[4], c[5]); m.rotation.y = i * 1.2;
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  });
  g.userData.crownMats = crownMats;
  swayTrees.push({ obj: g, phase: rnd() * 6 });
  return g;
}

/* 石拱桥（断魂涧标志建筑） */
function createArchBridge(span, width, rise, pos, rotY){
  const g = new THREE.Group();
  const N = 13;
  for (let i = 0; i < N; i++){
    const t = i / (N - 1);
    const x = (t - 0.5) * span;
    const y = Math.sin(t * Math.PI) * rise;
    const slope = Math.cos(t * Math.PI) * rise * Math.PI / span;
    const segW = span / N + 0.08;
    const deck = box(segW, 0.32, width, MAT.stone, x, y, 0, g);
    deck.rotation.z = Math.atan(slope);
    const archUnder = box(segW, 0.55 + (1 - Math.sin(t*Math.PI)) * 1.4, width * 0.86, MAT.stoneDark, x, y - 0.4, 0, g);
    archUnder.rotation.z = Math.atan(slope);
    [-1, 1].forEach(function(s){
      const rail = box(segW, 0.42, 0.18, MAT.stoneLight, x, y + 0.32, s*(width/2 - 0.12), g);
      rail.rotation.z = Math.atan(slope);
      if (i % 3 === 0) box(0.22, 0.7, 0.22, MAT.stone, x, y + 0.38, s*(width/2 - 0.12), g);
    });
  }
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  if (rotY) g.rotation.y = rotY;
  return g;
}

/* 人物棋子（外门弟子 / NPC） */
function createPerson(opts){
  opts = opts || {};
  const g = new THREE.Group();
  const robe = new THREE.MeshStandardMaterial({ color: opts.robe || 0x2f646b, roughness: 0.78, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: opts.trim || 0xc9a45c, roughness: 0.5, metalness: 0.4 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9b796, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1816, roughness: 0.9 });
  const pants = new THREE.MeshStandardMaterial({ color: opts.pants || 0x222b30, roughness: 0.9 });

  const inner = new THREE.Group(); g.add(inner); // 用于走路颠簸
  const mkLeg = function(side){
    const p = new THREE.Group(); p.position.set(side * 0.12, 0.78, 0); inner.add(p);
    mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.68, 8), pants, 0, -0.34, 0, p);
    box(0.15, 0.11, 0.26, MAT.woodDark, 0, -0.7, 0.04, p);
    return p;
  };
  const lLeg = mkLeg(-1), rLeg = mkLeg(1);
  const skirt = mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.46, 10), robe, 0, 0.96, 0, inner);
  const torso = mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.5, 10), robe, 0, 1.38, 0, inner);
  mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.08, 10), trim, 0, 1.16, 0, inner);
  // 交领
  const lapel = box(0.06, 0.36, 0.05, trim, 0.06, 1.42, 0.2, inner); lapel.rotation.z = 0.45;
  const mkArm = function(side){
    const p = new THREE.Group(); p.position.set(side * 0.29, 1.56, 0); inner.add(p);
    mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.54, 8), robe, 0, -0.26, 0, p);
    mesh(new THREE.SphereGeometry(0.065, 8, 6), skin, 0, -0.55, 0, p);
    return p;
  };
  const lArm = mkArm(-1), rArm = mkArm(1);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), skin, 0, 1.66, 0, inner);
  const head = mesh(new THREE.SphereGeometry(0.18, 12, 10), skin, 0, 1.83, 0, inner);
  const hair = mesh(new THREE.SphereGeometry(0.185, 12, 10), hairMat, 0, 1.87, -0.025, inner); hair.scale.set(1, 0.92, 1);
  mesh(new THREE.SphereGeometry(0.09, 8, 6), hairMat, 0, 2.06, -0.01, inner);
  box(0.08, 0.07, 0.12, trim, 0, 2.1, 0, inner);
  // 背包袱
  if (opts.pack !== false){
    box(0.34, 0.4, 0.18, new THREE.MeshStandardMaterial({ color: 0x6e5638, roughness: 0.9 }), 0, 1.34, -0.23, inner);
  }
  if (opts.hat === 'douli'){
    mesh(new THREE.ConeGeometry(0.4, 0.22, 14), new THREE.MeshStandardMaterial({ color: 0x9d8452, roughness: 0.9, flatShading: true }), 0, 2.05, 0.02, inner);
  } else if (opts.hat === 'fu'){
    box(0.3, 0.22, 0.3, MAT.woodDark, 0, 2.08, 0, inner);
  }
  if (opts.beard){
    mesh(new THREE.ConeGeometry(0.09, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0xc8c4b8, roughness: 0.9 }), 0, 1.66, 0.15, inner).rotation.x = Math.PI;
  }
  if (opts.lantern){
    const lp = new THREE.Group(); lp.position.set(0.32, 1.15, 0.42); inner.add(lp);
    mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 5), MAT.woodDark, 0, 0.22, -0.16, lp).rotation.x = 0.9;
    mesh(new THREE.SphereGeometry(0.19, 10, 8), MAT.lantern, 0, 0, 0, lp, false, false);
    const halo = makeGlowSprite(0xffa25a, 1.8, 0.45); lp.add(halo);
    lanternRecords.push({ light: null, base: 0, halo: halo, phase: rnd() * 10 });
  }
  if (opts.axe){
    const ax = new THREE.Group(); ax.position.set(0.33, 1.15, 0.25); inner.add(ax);
    box(0.05, 0.7, 0.05, MAT.woodMid, 0, 0, 0, ax);
    box(0.26, 0.18, 0.04, MAT.ironRust, 0.1, 0.28, 0, ax);
  }
  const scale = opts.scale || 1;
  g.scale.setScalar(scale);
  g.userData.rig = { inner: inner, lLeg: lLeg, rLeg: rLeg, lArm: lArm, rArm: rArm, torso: torso, skirt: skirt, head: head };
  return g;
}

function animateRig(rig, moving, phase, t, holdPose){
  if (moving){
    const s = Math.sin(phase);
    rig.lLeg.rotation.x = s * 0.65; rig.rLeg.rotation.x = -s * 0.65;
    rig.lArm.rotation.x = -s * 0.5; rig.rArm.rotation.x = s * 0.5;
    rig.inner.position.y = Math.abs(Math.cos(phase)) * 0.06;
  } else {
    rig.lLeg.rotation.x *= 0.8; rig.rLeg.rotation.x *= 0.8;
    rig.lArm.rotation.x = holdPose ? -0.35 + Math.sin(t * 1.4) * 0.03 : rig.lArm.rotation.x * 0.8;
    rig.rArm.rotation.x = holdPose ? -0.55 : rig.rArm.rotation.x * 0.8;
    rig.inner.position.y = Math.sin(t * 2) * 0.008;
  }
}

/* 观察点 / 交互点 标记 */
const poiMarkers = [];
function createInteractMarker(kind){
  const g = new THREE.Group();
  const color = kind === 'npc' ? 0x7fd8e6 : (kind === 'boss' ? 0xef6b57 : 0xf0c86a);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: color }));
  gem.position.y = 0; g.add(gem);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.58, 24), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -1.4; g.add(ring);
  const halo = makeGlowSprite(color, 1.4, 0.32); g.add(halo);
  poiMarkers.push({ group: g, gem: gem, baseY: 0, phase: rnd() * 6 });
  return g;
}
