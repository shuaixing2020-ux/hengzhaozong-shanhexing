
(function(){
'use strict';

/* =========================================================
   0. 渲染器 / 场景 / 相机
   ========================================================= */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a161e, 0.018);
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 700);

/* =========================================================
   1. 调色板（夜 / 暮色）
   ========================================================= */
const PALETTES = {
  night: {
    fog: 0x0a161e, fogDensity: 0.018,
    top: 0x040b12, bottom: 0x19333d,
    hemiSky: 0x3a586a, hemiGround: 0x0a1116, hemiInt: 0.72,
    dir: 0xa9c4d8, dirInt: 1.55, dirPos: [-14, 24, 12],
    ambient: 0x2a221a, ambInt: 0.28,
    lanternFactor: 1.45, exposure: 1.06,
    celestial: 0xdfe9e3, starsOpacity: 0.85
  },
  dusk: {
    fog: 0x2c2621, fogDensity: 0.0115,
    top: 0x1d3346, bottom: 0xd99a63,
    hemiSky: 0xb68c6c, hemiGround: 0x1b1512, hemiInt: 0.9,
    dir: 0xffb36b, dirInt: 1.75, dirPos: [-18, 12, 8],
    ambient: 0x3a2a20, ambInt: 0.36,
    lanternFactor: 0.85, exposure: 1.0,
    celestial: 0xffdfa6, starsOpacity: 0.18
  }
};
let currentPaletteKey = 'night';
let currentPalette = PALETTES.night;

/* =========================================================
   2. 灯光
   ========================================================= */
const hemi = new THREE.HemisphereLight(0x3a586a, 0x0a1116, 0.72);
scene.add(hemi);

const ambient = new THREE.AmbientLight(0x2a221a, 0.28);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0xa9c4d8, 1.55);
moonLight.position.set(-14, 24, 12);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 90;
moonLight.shadow.camera.left = -24;
moonLight.shadow.camera.right = 24;
moonLight.shadow.camera.top = 24;
moonLight.shadow.camera.bottom = -24;
moonLight.shadow.bias = -0.0006;
moonLight.shadow.normalBias = 0.02;
scene.add(moonLight);
scene.add(moonLight.target);

/* =========================================================
   3. 材质
   ========================================================= */
const MAT = {
  stone:      new THREE.MeshStandardMaterial({ color: 0x59626a, roughness: 0.95, metalness: 0.02, flatShading: true }),
  stoneDark:  new THREE.MeshStandardMaterial({ color: 0x394247, roughness: 0.98, flatShading: true }),
  stoneLight: new THREE.MeshStandardMaterial({ color: 0x7b8382, roughness: 0.9, flatShading: true }),
  red:        new THREE.MeshStandardMaterial({ color: 0x7e241d, roughness: 0.55, metalness: 0.05 }),
  redDark:    new THREE.MeshStandardMaterial({ color: 0x521612, roughness: 0.6 }),
  wood:       new THREE.MeshStandardMaterial({ color: 0x2c1d16, roughness: 0.82 }),
  roof:       new THREE.MeshStandardMaterial({ color: 0x1d3a42, roughness: 0.66, metalness: 0.2, flatShading: true, side: THREE.DoubleSide }),
  roofDark:   new THREE.MeshStandardMaterial({ color: 0x142a30, roughness: 0.78, flatShading: true, side: THREE.DoubleSide }),
  gold:       new THREE.MeshStandardMaterial({ color: 0xc79a45, roughness: 0.35, metalness: 0.85, emissive: 0x2a1a05, emissiveIntensity: 0.4 }),
  bronze:     new THREE.MeshStandardMaterial({ color: 0x6e5a33, roughness: 0.5, metalness: 0.7 }),
  lantern:    new THREE.MeshStandardMaterial({ color: 0xffa24a, emissive: 0xff7b25, emissiveIntensity: 1.8, roughness: 0.6 }),
  lanternCore:new THREE.MeshBasicMaterial({ color: 0xffd08a }),
  pine:       new THREE.MeshStandardMaterial({ color: 0x1c3b2e, roughness: 0.95, flatShading: true }),
  pineDark:   new THREE.MeshStandardMaterial({ color: 0x142c22, roughness: 0.98, flatShading: true }),
  trunk:      new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95, flatShading: true }),
  rock:       new THREE.MeshStandardMaterial({ color: 0x33424a, roughness: 0.98, flatShading: true }),
  rockDark:   new THREE.MeshStandardMaterial({ color: 0x222e35, roughness: 1.0, flatShading: true })
};

/* =========================================================
   4. 工具函数
   ========================================================= */
function mesh(geo, mat, x, y, z, parent, cast, recv){
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.castShadow = (cast !== false);
  m.receiveShadow = (recv !== false);
  if (parent) parent.add(m);
  return m;
}
function box(w, h, d, mat, x, y, z, parent, cast, recv){
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast, recv);
}
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

/* 伪随机（固定种子，保证每次打开场景一样） */
let seed = 20261230;
function rnd(){
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

/* 离散抖动：让岩石边缘不规则，同时共点位移一致，不裂缝 */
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

/* =========================================================
   5. 天空 / 月亮 / 星 / 远山
   ========================================================= */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x040b12) },
    bottomColor: { value: new THREE.Color(0x19333d) },
    exponent: { value: 0.8 }
  },
  vertexShader: [
    'varying vec3 vWorldPosition;',
    'void main(){',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPosition = wp.xyz;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join('\n'),
  fragmentShader: [
    'uniform vec3 topColor;',
    'uniform vec3 bottomColor;',
    'uniform float exponent;',
    'varying vec3 vWorldPosition;',
    'void main(){',
    '  float h = normalize(vWorldPosition).y;',
    '  gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);',
    '}'
  ].join('\n')
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 16), skyMat);
sky.frustumCulled = false;
scene.add(sky);

/* 星 */
const starGeo = new THREE.BufferGeometry();
{
  const cnt = 700, arr = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++){
    const th = rnd() * Math.PI * 2;
    const ph = Math.acos(rnd() * 0.95 + 0.02); // 偏上半球
    const r = 320;
    arr[i*3]   = r * Math.sin(ph) * Math.cos(th);
    arr[i*3+1] = r * Math.cos(ph) + 10;
    arr[i*3+2] = r * Math.sin(ph) * Math.sin(th);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xc3d7e4, size: 1.15, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

/* 月亮 */
const moonMat = new THREE.MeshBasicMaterial({ color: 0xdfe9e3, fog: false });
const moon = new THREE.Mesh(new THREE.SphereGeometry(6.2, 24, 16), moonMat);
moon.position.set(-46, 40, -120);
scene.add(moon);
const moonGlowMat = new THREE.MeshBasicMaterial({ color: 0x9fc8da, transparent: true, opacity: 0.11, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
const moonGlow = new THREE.Mesh(new THREE.SphereGeometry(10.5, 20, 12), moonGlowMat);
moonGlow.position.copy(moon.position);
scene.add(moonGlow);

/* 远山剪影 */
function makePeak(x, z, r, h, mat){
  const g = new THREE.ConeGeometry(r, h, 7, 3);
  displace(g, r * 0.1);
  const m = mesh(g, mat, x, -18 + h / 2, z, scene, false, false);
  m.rotation.y = rnd() * Math.PI;
  return m;
}
makePeak(-34, -58, 22, 46, MAT.rockDark);
makePeak(36, -72, 26, 54, MAT.rockDark);
makePeak(4, -104, 30, 52, MAT.rockDark);
makePeak(-58, -100, 32, 52, MAT.rockDark);
makePeak(62, -112, 30, 48, MAT.rockDark);

/* =========================================================
   6. 悬崖台地与石台
   ========================================================= */
const world = new THREE.Group();
scene.add(world);

/* 台地下的山体 */
const mesaGeo = new THREE.CylinderGeometry(17, 25, 44, 12, 6, false);
displace(mesaGeo, 1.5);
const mesa = mesh(mesaGeo, MAT.rock, 0, -25, -2, world, false, true);

/* 近处侧崖 */
function sideCliff(x, z, r, h, mat){
  const g = new THREE.CylinderGeometry(r * 0.55, r, h, 9, 4);
  displace(g, r * 0.16);
  const m = mesh(g, mat, x, -16 + h / 2, z, world, true, true);
  return m;
}
sideCliff(-17, -7, 9, 26, MAT.rockDark);
sideCliff(18, -9, 9.5, 28, MAT.rockDark);

/* 宗门石台（顶面 y = 0） */
const platGeo = new THREE.BoxGeometry(25, 4.4, 16, 10, 3, 7);
/* 局部坐标 top = +2.2，位移时跳过顶面 */
displace(platGeo, 0.55, 2.15);
const plat = mesh(platGeo, MAT.stone, 0, -2.2, -1.5, world, false, true);

/* 台面石板 */
box(22.6, 0.14, 13.4, MAT.stoneLight, 0, 0.02, -1.6, world, false, true);

/* 下平台（石阶底） */
box(13.8, 2.2, 4.4, MAT.stone, 0, -3.76, 11.8, world, false, true);
box(13.8, 0.12, 4.4, MAT.stoneLight, 0, -2.64, 11.8, world, false, true);
/* 下平台两侧的小石堆 */
const rockGeo = new THREE.IcosahedronGeometry(1, 1);
for (let i = 0; i < 6; i++){
  const r = 0.6 + rnd() * 0.9;
  const m = mesh(rockGeo, MAT.rockDark, (i % 2 ? 1 : -1) * (5.4 + rnd() * 1.6), -2.5 + r * 0.35, 9.8 + rnd() * 3.2, world, false, true);
  m.scale.set(r, r * 0.75, r);
  m.rotation.set(rnd() * 2, rnd() * 3, rnd() * 2);
}

/* =========================================================
   7. 石阶
   ========================================================= */
const stairs = new THREE.Group();
world.add(stairs);
const STEP_N = 7, STEP_H = 0.38, STEP_D = 0.62, STEP_W = 6.4;
const STAIR_TOP_Z = 5.5;
for (let i = 0; i < STEP_N; i++){
  const topY = -(i + 1) * STEP_H;
  const cz = STAIR_TOP_Z + i * STEP_D + STEP_D / 2;
  box(STEP_W, 0.42, STEP_D + 0.04, MAT.stoneLight, 0, topY - 0.21, cz, stairs, true, true);
  /* 台阶两侧的实心侧墙 */
  const wallH = topY + 2.66;
  if (wallH > 0.05){
    box(0.34, wallH, STEP_D + 0.04, MAT.stoneDark, -(STEP_W / 2 + 0.17), (-2.66 + topY) / 2, cz, stairs, true, true);
    box(0.34, wallH, STEP_D + 0.04, MAT.stoneDark,  (STEP_W / 2 + 0.17), (-2.66 + topY) / 2, cz, stairs, true, true);
  }
}
/* 台阶扶手顶端的石球柱 */
[-1, 1].forEach(function(s){
  mesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), MAT.stone, s * (STEP_W / 2 + 0.17), 0.45, 5.35, stairs, true, true);
  mesh(new THREE.SphereGeometry(0.24, 10, 8), MAT.stoneLight, s * (STEP_W / 2 + 0.17), 1.06, 5.35, stairs, true, true);
});

/* =========================================================
   8. 山门（歇山顶门楼）
   ========================================================= */
const gate = new THREE.Group();
gate.position.set(0, 0, -0.2);
world.add(gate);

/* 柱 + 柱础 + 简化斗拱 */
const COL_X = 3.3, COL_Z = 1.05, COL_H = 4.5;
[-1, 1].forEach(function(sx){
  [-1, 1].forEach(function(sz){
    const x = sx * COL_X, z = sz * COL_Z;
    mesh(new THREE.BoxGeometry(0.72, 0.34, 0.72), MAT.stoneLight, x, 0.17, z, gate, true, true);
    mesh(new THREE.CylinderGeometry(0.25, 0.31, COL_H, 12), MAT.red, x, COL_H / 2 + 0.3, z, gate, true, true);
    /* 简化斗拱 */
    box(0.95, 0.16, 0.95, MAT.gold, x, COL_H + 0.42, z, gate, true, true);
    box(0.6, 0.16, 0.6, MAT.redDark, x, COL_H + 0.58, z, gate, true, true);
    box(0.38, 0.18, 0.38, MAT.gold, x, COL_H + 0.74, z, gate, true, true);
  });
});

/* 额枋、横梁 */
box(8.7, 0.42, 0.48, MAT.wood, 0, 4.42,  COL_Z, gate, true, true);
box(8.7, 0.42, 0.48, MAT.wood, 0, 4.42, -COL_Z, gate, true, true);
box(0.48, 0.42, 2.55, MAT.wood,  COL_X, 4.42, 0, gate, true, true);
box(0.48, 0.42, 2.55, MAT.wood, -COL_X, 4.42, 0, gate, true, true);
box(8.0, 0.26, 0.32, MAT.redDark, 0, 3.02, COL_Z, gate, true, true);
box(8.0, 0.26, 0.32, MAT.redDark, 0, 3.02, -COL_Z, gate, true, true);
/* 额枋两端的小兽/雀替 */
[-1, 1].forEach(function(s){
  box(0.5, 0.35, 0.34, MAT.gold, s * 3.3, 3.34, COL_Z, gate, true, true);
  box(0.5, 0.35, 0.34, MAT.gold, s * 3.3, 3.34, -COL_Z, gate, true, true);
});

/* 匾额（Canvas 文字） */
function makePlaqueTexture(text){
  const c = document.createElement('canvas');
  c.width = 768; c.height = 340;
  const ctx = c.getContext('2d');
  const grd = ctx.createLinearGradient(0, 0, 0, 340);
  grd.addColorStop(0, '#0c1620');
  grd.addColorStop(1, '#070d13');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 768, 340);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 12;
  ctx.strokeRect(16, 16, 736, 308);
  ctx.strokeStyle = '#6b5325';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 696, 268);
  ctx.fillStyle = '#e2b95b';
  ctx.font = '700 152px "Songti SC","STSong","Noto Serif SC","SimSun",serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,190,90,0.35)';
  ctx.shadowBlur = 22;
  ctx.fillText(text, 384, 178);
  ctx.shadowBlur = 0;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
box(2.55, 1.22, 0.12, MAT.wood, 0, 3.8, 1.26, gate, true, true);
const plaqueMat = new THREE.MeshBasicMaterial({ map: makePlaqueTexture('衡照宗') });
const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.04), plaqueMat);
plaque.position.set(0, 3.8, 1.33);
gate.add(plaque);

/* 红绸/帷幔 两条，增加山门仪式感 */
[-1, 1].forEach(function(s){
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.3), new THREE.MeshStandardMaterial({ color: 0x6f1b17, roughness: 0.8, side: THREE.DoubleSide }));
  banner.position.set(s * 2.55, 2.35, 1.08);
  banner.castShadow = true;
  gate.add(banner);
  box(0.54, 0.12, 0.06, MAT.gold, s * 2.55, 3.48, 1.1, gate, false, false);
});

/* 屋顶：歇山式（四坡 + 起翘檐角） */
function createHipRoof(W, D, H, R){
  const g = new THREE.Group();
  const segs = 5;
  const positions = [];
  const indices = [];
  const rings = [];
  for (let i = 0; i <= segs; i++){
    const t = i / segs;
    const y = H * Math.pow(t, 1.55);
    const hw = (W / 2) * (1 - t) + R * t;
    const hd = (D / 2) * (1 - t);
    rings.push({ hw: hw, hd: hd, y: y });
  }
  rings.forEach(function(r){
    positions.push(-r.hw, r.y, -r.hd);
    positions.push( r.hw, r.y, -r.hd);
    positions.push( r.hw, r.y,  r.hd);
    positions.push(-r.hw, r.y,  r.hd);
  });
  for (let i = 0; i < segs; i++){
    const a = i * 4, b = (i + 1) * 4;
    /* 后坡 */
    indices.push(a, a + 1, b + 1, a, b + 1, b);
    /* 前坡 */
    indices.push(a + 3, a + 2, b + 2, a + 3, b + 2, b + 3);
    /* 左坡 */
    indices.push(a, a + 3, b + 3, a, b + 3, b);
    /* 右坡 */
    indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(geo, MAT.roof);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  /* 檐口封边 + 底面 */
  box(W + 0.08, 0.14, 0.22, MAT.wood, 0, -0.02, D / 2, g, true, true);
  box(W + 0.08, 0.14, 0.22, MAT.wood, 0, -0.02, -D / 2, g, true, true);
  box(0.22, 0.14, D + 0.08, MAT.wood, W / 2, -0.02, 0, g, true, true);
  box(0.22, 0.14, D + 0.08, MAT.wood, -W / 2, -0.02, 0, g, true, true);
  box(W - 0.3, 0.1, D - 0.3, MAT.wood, 0, -0.08, 0, g, false, false);

  /* 正脊 + 吻兽 */
  box(R * 2 + 0.55, 0.26, 0.36, MAT.roofDark, 0, H + 0.1, 0, g, true, true);
  [-1, 1].forEach(function(s){
    mesh(new THREE.SphereGeometry(0.17, 10, 8), MAT.gold, s * (R + 0.2), H + 0.32, 0, g, true, true);
    const horn = mesh(new THREE.ConeGeometry(0.1, 0.42, 6), MAT.gold, s * (R + 0.2), H + 0.58, 0, g, true, true);
    horn.rotation.z = s * -0.25;
  });

  /* 四角起翘 */
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function(c){
    const sx = c[0], sz = c[1];
    const p0 = new THREE.Vector3(sx * W / 2, 0.04, sz * D / 2);
    const p1 = new THREE.Vector3(sx * (W / 2 + 0.55), 0.34, sz * (D / 2 + 0.55));
    const p2 = new THREE.Vector3(sx * (W / 2 + 1.2), 0.82, sz * (D / 2 + 1.2));
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.085, 6, false), MAT.roofDark);
    tube.castShadow = true;
    g.add(tube);
    mesh(new THREE.SphereGeometry(0.12, 8, 6), MAT.gold, p2.x, p2.y + 0.06, p2.z, g, true, true);
  });

  /* 前坡瓦垄（细线，增加屋顶质感） */
  for (let k = -4; k <= 4; k++){
    const x0 = k * (W / 10.4);
    const t = 0.02;
    const x1 = x0 * 0.32 + 0.0;
    const pts = [
      new THREE.Vector3(x0, 0.05, D / 2 - 0.02),
      new THREE.Vector3(x0 * 0.8, H * 0.35, D * 0.34),
      new THREE.Vector3(x0 * 0.55, H * 0.68, D * 0.2),
      new THREE.Vector3(x1, H + 0.04, 0.02)
    ];
    const c = new THREE.CatmullRomCurve3(pts);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.028, 4, false), MAT.roofDark);
    g.add(rib);
  }
  return g;
}
const roof = createHipRoof(11.5, 6.5, 2.35, 2.5);
roof.position.set(0, 4.78, 0);
gate.add(roof);

/* 檐下小铜铃 */
[-1, 1].forEach(function(s){
  const bell = new THREE.Group();
  bell.position.set(s * 5.9, 4.4, 2.9);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 5), MAT.bronze, 0, 0.2, 0, bell, false, false);
  const b = mesh(new THREE.ConeGeometry(0.11, 0.22, 8), MAT.bronze, 0, -0.05, 0, bell, false, false);
  mesh(new THREE.SphereGeometry(0.035, 6, 5), MAT.gold, 0, -0.19, 0, bell, false, false);
  gate.add(bell);
});

/* =========================================================
   9. 灯笼（挂灯 / 石灯）
   ========================================================= */
const lanternLights = [];
function createHangingLantern(x, y, z, scale){
  const g = new THREE.Group();
  g.position.set(x, y, z);
  mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 5), MAT.wood, 0, 0.78, 0, g, false, false);
  const body = mesh(new THREE.SphereGeometry(0.42, 16, 12), MAT.lantern, 0, 0, 0, g, false, false);
  body.scale.set(0.85, 1.14, 0.85);
  mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 10), MAT.gold, 0, 0.49, 0, g, false, false);
  mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.12, 10), MAT.gold, 0, -0.49, 0, g, false, false);
  mesh(new THREE.CylinderGeometry(0.028, 0.05, 0.55, 5), MAT.redDark, 0, -0.83, 0, g, false, false);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9b4a, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  );
  g.add(halo);
  const light = new THREE.PointLight(0xff9a4a, 1.6, 14, 2);
  light.position.set(0, 0, 0);
  g.add(light);
  lanternLights.push({ light: light, base: 1.6, halo: halo, phase: rnd() * 10, body: body });
  g.scale.setScalar(scale || 1);
  return g;
}
const hlL = createHangingLantern(-3.55, 2.95, 2.65, 1.0); gate.add(hlL);
const hlR = createHangingLantern( 3.55, 2.95, 2.65, 1.0); gate.add(hlR);

function createStoneLantern(scale, intensity){
  const g = new THREE.Group();
  /* 底座 */
  mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.32, 6), MAT.stone, 0, 0.16, 0, g, true, true);
  mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 6), MAT.stoneDark, 0, 0.42, 0, g, true, true);
  /* 柱 */
  mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.25, 8), MAT.stone, 0, 1.15, 0, g, true, true);
  /* 灯室 */
  box(0.82, 0.74, 0.82, MAT.stoneDark, 0, 1.98, 0, g, true, true);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffc26a });
  [[0, 0, 0.415, 0], [0, 0, -0.415, Math.PI], [0.415, 0, 0, Math.PI / 2], [-0.415, 0, 0, -Math.PI / 2]].forEach(function(p){
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), coreMat);
    pane.position.set(p[0], 1.98, p[2]);
    pane.rotation.y = p[3];
    g.add(pane);
  });
  /* 四角小柱 */
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){
    box(0.1, 0.78, 0.1, MAT.stone, c[0] * 0.39, 1.98, c[1] * 0.39, g, true, true);
  });
  /* 顶盖 */
  const cap = mesh(new THREE.ConeGeometry(0.78, 0.55, 4), MAT.roofDark, 0, 2.62, 0, g, true, true);
  cap.rotation.y = Math.PI / 4;
  mesh(new THREE.SphereGeometry(0.12, 8, 6), MAT.gold, 0, 2.95, 0, g, true, true);
  /* 光 */
  const light = new THREE.PointLight(0xffa24a, intensity || 1.2, 12, 2);
  light.position.set(0, 2.0, 0);
  g.add(light);
  lanternLights.push({ light: light, base: intensity || 1.2, halo: null, phase: rnd() * 10, body: null });
  g.scale.setScalar(scale || 1);
  return g;
}
const sl1 = createStoneLantern(1.0, 1.3); sl1.position.set(-4.35, -2.66, 11.4); world.add(sl1);
const sl2 = createStoneLantern(1.0, 1.3); sl2.position.set( 4.35, -2.66, 11.4); world.add(sl2);
const sl3 = createStoneLantern(0.72, 0.9); sl3.position.set(-6.3, 0, 4.5); world.add(sl3);
const sl4 = createStoneLantern(0.72, 0.9); sl4.position.set( 6.3, 0, 4.5); world.add(sl4);

/* =========================================================
   10. 石狮
   ========================================================= */
function createLion(scale, flip){
  const g = new THREE.Group();
  /* 须弥座 */
  box(1.05, 0.58, 1.2, MAT.stoneDark, 0, 0.29, 0, g, true, true);
  box(1.22, 0.12, 1.38, MAT.stone, 0, 0.64, 0, g, true, true);
  box(1.1, 0.1, 1.25, MAT.stoneLight, 0, 0.75, 0, g, true, true);
  /* 身 */
  const body = mesh(new THREE.SphereGeometry(0.52, 12, 10), MAT.stone, 0, 1.22, -0.08, g, true, true);
  body.scale.set(0.78, 1.05, 0.95);
  /* 胸 */
  const chest = mesh(new THREE.SphereGeometry(0.43, 12, 10), MAT.stone, 0, 1.52, 0.22, g, true, true);
  chest.scale.set(0.88, 1.0, 0.9);
  /* 头 */
  mesh(new THREE.SphereGeometry(0.42, 12, 10), MAT.stoneLight, 0, 1.96, 0.33, g, true, true);
  /* 鬃毛一圈 */
  for (let i = 0; i < 9; i++){
    const a = -Math.PI * 0.95 + i * (Math.PI * 1.9 / 8);
    mesh(new THREE.SphereGeometry(0.15 + (i % 2) * 0.03, 8, 6), MAT.stoneDark, Math.sin(a) * 0.4, 2.02 + Math.cos(a) * 0.12, 0.05 - Math.abs(Math.cos(a)) * 0.05, g, true, true);
  }
  /* 耳朵 */
  [-1, 1].forEach(function(s){
    const ear = mesh(new THREE.ConeGeometry(0.08, 0.18, 6), MAT.stoneDark, s * 0.27, 2.33, 0.28, g, true, true);
    ear.rotation.z = s * 0.4;
  });
  /* 吻部 + 眼 */
  box(0.26, 0.16, 0.2, MAT.stoneLight, 0, 1.84, 0.68, g, true, true);
  [-1, 1].forEach(function(s){
    mesh(new THREE.SphereGeometry(0.045, 6, 5), MAT.stoneDark, s * 0.15, 2.04, 0.68, g, false, false);
  });
  /* 前腿 */
  [-1, 1].forEach(function(s){
    const leg = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.78, 8), MAT.stone, s * 0.26, 0.96, 0.38, g, true, true);
    leg.rotation.x = -0.1;
    mesh(new THREE.SphereGeometry(0.17, 8, 6), MAT.stoneLight, s * 0.26, 0.86, 0.6, g, true, true);
  });
  /* 尾巴 */
  const tail = mesh(new THREE.SphereGeometry(0.16, 8, 6), MAT.stoneDark, 0, 1.15, -0.62, g, true, true);
  tail.scale.set(0.8, 1.2, 0.8);
  g.scale.setScalar(scale || 1);
  if (flip) g.rotation.y = flip;
  return g;
}
const lionL = createLion(1.0, 0.12); lionL.position.set(-4.9, 0, 4.5); world.add(lionL);
const lionR = createLion(1.0, -0.12); lionR.position.set( 4.9, 0, 4.5); world.add(lionR);

/* =========================================================
   11. 古松
   ========================================================= */
const swayObjects = [];
function createPine(x, z, scale, seedOffset){
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale || 1);
  /* 弯曲主干 */
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 1.4, 0.08),
    new THREE.Vector3(-0.25, 2.9, -0.05),
    new THREE.Vector3(0.25, 4.2, 0.12),
    new THREE.Vector3(-0.05, 5.4, 0.02)
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.24, 7, false), MAT.trunk);
  trunk.castShadow = true;
  g.add(trunk);
  /* 根部 */
  [[-0.3, 0.1], [0.32, -0.08], [0.05, 0.3]].forEach(function(p, i){
    const root = mesh(new THREE.ConeGeometry(0.2, 0.6, 6), MAT.trunk, p[0], 0.15, p[1], g, true, true);
    root.rotation.z = i === 0 ? 0.6 : (i === 1 ? -0.6 : 0.1);
    root.rotation.x = i === 2 ? 0.7 : 0.1;
  });
  /* 层叠松冠 */
  const clusters = [
    [ 1.15, 3.55,  0.15, 1.85, 0.32, 1.15,  0.18],
    [-1.35, 4.15, -0.10, 1.65, 0.30, 1.05, -0.10],
    [ 0.25, 5.05,  0.10, 1.75, 0.30, 1.10,  0.05],
    [ 1.55, 5.45, -0.15, 1.25, 0.26, 0.85,  0.30],
    [-0.95, 5.85,  0.20, 1.20, 0.26, 0.80, -0.25],
    [ 0.15, 6.55,  0.00, 1.15, 0.28, 0.80,  0.10]
  ];
  clusters.forEach(function(c, i){
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const m = new THREE.Mesh(geo, i % 2 ? MAT.pine : MAT.pineDark);
    m.position.set(c[0], c[1], c[2]);
    m.scale.set(c[3], c[4], c[5]);
    m.rotation.y = c[6] + i;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  swayObjects.push({ obj: g, base: 0 });
  return g;
}
const pine1 = createPine(-8.6, -2.2, 1.05);
const pine2 = createPine(9.2, -4.2, 0.78);
world.add(pine1); world.add(pine2);

/* 台面上的几块石头 */
for (let i = 0; i < 5; i++){
  const r = 0.35 + rnd() * 0.6;
  const m = mesh(rockGeo, MAT.rockDark, (rnd() > 0.5 ? 1 : -1) * (9 + rnd() * 2), r * 0.4, -6 + rnd() * 9, world, true, true);
  m.scale.set(r, r * 0.7, r);
  m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
}

/* =========================================================
   12. 交互信息（悬停/点击）
   ========================================================= */
function tagGroup(obj, info, focusKey){
  obj.traverse(function(o){
    if (o.isMesh){
      o.userData.info = info;
      o.userData.focusKey = focusKey;
    }
  });
  pickables.push(obj);
}
const pickables = [];
function infoOf(title, desc){ return { title: title, desc: desc }; }

tagGroup(gate, infoOf('山门 · 衡照宗', '七级石阶上的青瓦歇山门楼：朱红立柱、简化斗拱、鎏金匾额与檐下铜铃。玩家每次出入宗门都会经过的“仪式感”建筑，也是外门弟子被验明身份的地方。'), 'gate');
tagGroup(stairs, infoOf('七级青石阶', '下接山脚坊市方向的石台。雨夜湿滑，是《断魂涧》出发前的必经之路；台阶的宽窄与磨损可以藏线索。'), 'stairs');
tagGroup(sl1, infoOf('石灯 · 长明灯', '石座长明灯，暖光在雨雾里照出十步。灯下是玩家与 NPC 相遇的高频点位，也是“谁最后一个经过”的时间锚点。'), 'lantern');
tagGroup(sl2, infoOf('石灯 · 长明灯', '山门台阶右侧的长明灯，灯油与灯芯的余量本身就是一条时间线索。'), 'lantern');
tagGroup(sl3, infoOf('石灯 · 长明灯', '台面上的矮石灯，日常照路；雨夜里它的光晕能被对面山坡看到。'), 'lantern');
tagGroup(sl4, infoOf('石灯 · 长明灯', '台面上的矮石灯，日常照路；雨夜里它的光晕能被对面山坡看到。'), 'lantern');
tagGroup(lionL, infoOf('石狮 · 镇山兽', '山门镇兽，旧石风化。底座刻痕与凹槽可以藏物件，是搜证场景里常用的“可交互点”。'), 'lion');
tagGroup(lionR, infoOf('石狮 · 镇山兽', '山门镇兽，旧石风化。底座刻痕与凹槽可以藏物件，是搜证场景里常用的“可交互点”。'), 'lion');
tagGroup(pine1, infoOf('古松', '崖边老松，枝干横斜如伞。用来做构图前景框；树干可以挂“许愿红绳”，也是藏纸条的地方。'), 'pine');
tagGroup(pine2, infoOf('古松', '台地另一侧的小松，和左侧老松形成呼应，雨夜里只剩墨色剪影。'), 'pine');
tagGroup(mesa, infoOf('悬崖台地', '悬在云海上的宗门台地，下方是深谷。雾、雨与远处的山影把视线压在山门一带。'), 'cliff');
tagGroup(plat, infoOf('宗门石台', '台面由青石板铺成，边缘是雨水冲出的乱石；台面之下是看不到底的断崖。'), 'cliff');

/* =========================================================
   13. 相机控制（旋转 / 缩放 / 平移）
   ========================================================= */
const state = {
  theta: 0.0, phi: 1.24, radius: 22,
  target: new THREE.Vector3(0, 2.6, 0),
  goal: { theta: 0.0, phi: 1.24, radius: 22, target: new THREE.Vector3(0, 2.6, 0) },
  autoRotate: true, rain: true, dragging: false
};

const VIEWS = {
  front:  { theta: 0.00, phi: 1.24, radius: 22, target: [0, 2.6, 0] },
  stairs: { theta: 0.30, phi: 1.34, radius: 13, target: [0, 0.6, 6.5] },
  top:    { theta: 0.55, phi: 0.74, radius: 30, target: [0, 1.4, 1] },
  reset:  { theta: 0.00, phi: 1.24, radius: 22, target: [0, 2.6, 0] }
};
const FOCUS = {
  gate:    { theta: 0.08, phi: 1.30, radius: 13.5, target: [0, 3.0, 0.2] },
  stairs:  { theta: 0.35, phi: 1.36, radius: 11,   target: [0, 0.2, 7.0] },
  lantern: { theta: 0.62, phi: 1.37, radius: 8.5,  target: [-4.3, 0.1, 11.3] },
  lion:    { theta: 0.35, phi: 1.34, radius: 8.5,  target: [4.9, 1.3, 4.4] },
  pine:    { theta: -0.55, phi: 1.26, radius: 13,  target: [-8.5, 3.2, -2.1] },
  cliff:   { theta: 0.00, phi: 1.18, radius: 31,  target: [0, 1.0, 0] }
};
function setGoal(v){
  state.goal.theta = v.theta;
  state.goal.phi = v.phi;
  state.goal.radius = v.radius;
  state.goal.target.set(v.target[0], v.target[1], v.target[2]);
}

let drag = null;
let lastPointer = { x: 0, y: 0 };

canvas.addEventListener('contextmenu', function(e){ e.preventDefault(); });

canvas.addEventListener('pointerdown', function(e){
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, button: e.button, pan: (e.button === 2 || e.shiftKey), moved: false };
  canvas.classList.add('dragging');
  hideTooltip();
});

canvas.addEventListener('pointermove', function(e){
  if (drag){
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (drag.pan){
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      const k = state.radius * 0.0011;
      state.goal.target.addScaledVector(right, -dx * k);
      state.goal.target.addScaledVector(up, dy * k);
      state.goal.target.x = clamp(state.goal.target.x, -12, 12);
      state.goal.target.y = clamp(state.goal.target.y, -2, 10);
      state.goal.target.z = clamp(state.goal.target.z, -8, 10);
    } else {
      state.goal.theta -= dx * 0.005;
      state.goal.phi = clamp(state.goal.phi - dy * 0.004, 0.34, 1.52);
    }
    drag.x = e.clientX; drag.y = e.clientY;
  } else {
    hoverTest(e);
  }
});

canvas.addEventListener('pointerup', function(e){
  if (drag){
    canvas.classList.remove('dragging');
    if (!drag.moved) clickTest(e);
    drag = null;
  }
});
canvas.addEventListener('pointercancel', function(){ drag = null; canvas.classList.remove('dragging'); });

canvas.addEventListener('wheel', function(e){
  e.preventDefault();
  state.goal.radius = clamp(state.goal.radius * (1 + e.deltaY * 0.0011), 7.5, 55);
}, { passive: false });

/* =========================================================
   14. 拾取 / tooltip / info card
   ========================================================= */
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');
const infoCard = document.getElementById('infoCard');
const infoTitle = document.getElementById('infoTitle');
const infoDesc = document.getElementById('infoDesc');

function pickAt(e){
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(pickables, true);
  for (let i = 0; i < hits.length; i++){
    if (hits[i].object.userData && hits[i].object.userData.info) return hits[i].object.userData.info;
  }
  return null;
}
function hoverTest(e){
  const info = pickAt(e);
  if (info){
    tooltip.style.display = 'block';
    tooltip.textContent = '点击查看 · ' + info.title;
    tooltip.style.left = Math.min(e.clientX + 16, window.innerWidth - 200) + 'px';
    tooltip.style.top  = Math.max(e.clientY - 34, 8) + 'px';
    canvas.classList.add('pointing');
  } else {
    hideTooltip();
    canvas.classList.remove('pointing');
  }
}
function hideTooltip(){ tooltip.style.display = 'none'; }

function showInfo(info){
  infoTitle.textContent = info.title;
  infoDesc.textContent = info.desc;
  infoCard.classList.remove('hidden');
}
function clickTest(e){
  const info = pickAt(e);
  if (info) showInfo(info);
}
document.getElementById('infoClose').addEventListener('click', function(){
  infoCard.classList.add('hidden');
});

/* =========================================================
   15. UI 按钮
   ========================================================= */
const btnAuto = document.getElementById('btnAuto');
const btnRain = document.getElementById('btnRain');
const btnPalette = document.getElementById('btnPalette');

btnAuto.addEventListener('click', function(){
  state.autoRotate = !state.autoRotate;
  btnAuto.classList.toggle('active', state.autoRotate);
});
btnRain.addEventListener('click', function(){
  state.rain = !state.rain;
  rain.visible = state.rain;
  btnRain.classList.toggle('active', state.rain);
});
btnPalette.addEventListener('click', function(){
  currentPaletteKey = currentPaletteKey === 'night' ? 'dusk' : 'night';
  applyPalette(currentPaletteKey);
  btnPalette.textContent = currentPaletteKey === 'night' ? '暮色' : '夜色';
  btnPalette.classList.toggle('active', currentPaletteKey === 'dusk');
});

document.querySelectorAll('[data-view]').forEach(function(b){
  b.addEventListener('click', function(){
    const v = b.getAttribute('data-view');
    setGoal(VIEWS[v]);
    state.autoRotate = false;
    btnAuto.classList.remove('active');
  });
});

document.querySelectorAll('[data-focus]').forEach(function(b){
  b.addEventListener('click', function(){
    const key = b.getAttribute('data-focus');
    if (FOCUS[key]){
      setGoal(FOCUS[key]);
      state.autoRotate = false;
      btnAuto.classList.remove('active');
      document.querySelectorAll('.tag').forEach(function(t){ t.classList.toggle('on', t === b); });
      /* 聚焦时同时显示说明 */
      const mapping = {
        gate: infoOf('山门 · 衡照宗', '七级石阶上的青瓦歇山门楼：朱红立柱、简化斗拱、鎏金匾额与檐下铜铃。玩家每次出入宗门都会经过的“仪式感”建筑，也是外门弟子被验明身份的地方。'),
        stairs: infoOf('七级青石阶', '下接山脚坊市方向的石台。雨夜湿滑，是《断魂涧》出发前的必经之路；台阶的宽窄与磨损可以藏线索。'),
        lantern: infoOf('石灯 · 长明灯', '石座长明灯，暖光在雨雾里照出十步。灯下是玩家与 NPC 相遇的高频点位，也是“谁最后一个经过”的时间锚点。'),
        lion: infoOf('石狮 · 镇山兽', '山门镇兽，旧石风化。底座刻痕与凹槽可以藏物件，是搜证场景里常用的“可交互点”。'),
        pine: infoOf('古松', '崖边老松，枝干横斜如伞。用来做构图前景框；树干可以挂“许愿红绳”，也是藏纸条的地方。'),
        cliff: infoOf('悬崖台地', '悬在云海上的宗门台地，下方是深谷。雾、雨与远处的山影把视线压在山门一带。')
      };
      if (mapping[key]) showInfo(mapping[key]);
    }
  });
});

/* =========================================================
   16. 雨
   ========================================================= */
const RAIN_COUNT = 900;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainGeo = new THREE.BufferGeometry();
const rainDrops = [];
for (let i = 0; i < RAIN_COUNT; i++){
  const x = (rnd() - 0.5) * 60;
  const y = rnd() * 36 - 4;
  const z = (rnd() - 0.5) * 60;
  const len = 0.55 + rnd() * 0.75;
  const speed = 20 + rnd() * 16;
  rainDrops.push({ x: x, y: y, z: z, len: len, speed: speed });
  setRainVertex(i);
}
function setRainVertex(i){
  const d = rainDrops[i];
  rainPositions[i * 6 + 0] = d.x;
  rainPositions[i * 6 + 1] = d.y;
  rainPositions[i * 6 + 2] = d.z;
  rainPositions[i * 6 + 3] = d.x;
  rainPositions[i * 6 + 4] = d.y + d.len;
  rainPositions[i * 6 + 5] = d.z;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xaac8de, transparent: true, opacity: 0.34, depthWrite: false });
const rain = new THREE.LineSegments(rainGeo, rainMat);
rain.frustumCulled = false;
scene.add(rain);

function updateRain(dt){
  for (let i = 0; i < RAIN_COUNT; i++){
    const d = rainDrops[i];
    d.y -= d.speed * dt;
    if (d.y < -6){ d.y = 30 + rnd() * 6; }
    setRainVertex(i);
  }
  rainGeo.attributes.position.needsUpdate = true;
  rain.position.x = camera.position.x;
  rain.position.z = camera.position.z;
}

/* =========================================================
   17. 调色板应用
   ========================================================= */
function applyPalette(key){
  const p = PALETTES[key];
  currentPalette = p;
  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.fogDensity;
  skyMat.uniforms.topColor.value.setHex(p.top);
  skyMat.uniforms.bottomColor.value.setHex(p.bottom);
  hemi.color.setHex(p.hemiSky);
  hemi.groundColor.setHex(p.hemiGround);
  hemi.intensity = p.hemiInt;
  moonLight.color.setHex(p.dir);
  moonLight.intensity = p.dirInt;
  moonLight.position.set(p.dirPos[0], p.dirPos[1], p.dirPos[2]);
  ambient.color.setHex(p.ambient);
  ambient.intensity = p.ambInt;
  moonMat.color.setHex(p.celestial);
  moonGlowMat.color.setHex(p.celestial);
  starMat.opacity = p.starsOpacity;
  renderer.toneMappingExposure = p.exposure;
}
applyPalette('night');

/* =========================================================
   18. 主循环
   ========================================================= */
const clock = new THREE.Clock();
let elapsed = 0;

function animate(){
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  /* 相机自动旋转/平滑过渡 */
  if (state.autoRotate && !drag){
    state.goal.theta += dt * 0.032;
  }
  const k = Math.min(1, dt * 6);
  state.theta += (state.goal.theta - state.theta) * k;
  state.phi   += (state.goal.phi - state.phi) * k;
  state.radius += (state.goal.radius - state.radius) * k;
  state.target.lerp(state.goal.target, k);

  const sp = Math.sin(state.phi), cp = Math.cos(state.phi);
  camera.position.set(
    state.target.x + state.radius * sp * Math.sin(state.theta),
    state.target.y + state.radius * cp,
    state.target.z + state.radius * sp * Math.cos(state.theta)
  );
  camera.lookAt(state.target);

  /* 灯笼呼吸/闪烁 */
  for (let i = 0; i < lanternLights.length; i++){
    const L = lanternLights[i];
    const f = 0.88 + 0.08 * Math.sin(elapsed * 6.3 + L.phase) + 0.04 * Math.sin(elapsed * 13.7 + L.phase * 1.7);
    L.light.intensity = L.base * currentPalette.lanternFactor * f;
    if (L.halo) L.halo.material.opacity = 0.10 + 0.05 * f;
    if (L.body) L.body.material.emissiveIntensity = 1.5 + 0.5 * f;
  }
  /* 松枝轻摆 */
  for (let i = 0; i < swayObjects.length; i++){
    swayObjects[i].obj.rotation.z = Math.sin(elapsed * 0.7 + i * 1.3) * 0.006;
  }
  /* 星星微闪 */
  starMat.size = 1.1 + Math.sin(elapsed * 0.8) * 0.12;

  /* 雨 */
  if (state.rain) updateRain(dt);

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

/* 隐藏 loading */
requestAnimationFrame(function(){
  setTimeout(function(){
    document.getElementById('loading').classList.add('gone');
  }, 250);
});

/* 窗口自适应 */
window.addEventListener('resize', function(){
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

})();
