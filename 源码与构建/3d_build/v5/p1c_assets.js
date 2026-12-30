/* =========================================================
   4.5 v0.4 资产与光影模块：AI 生图材质 + Sculta 精模 + 十二时辰天色
   （在 p1_core.js 之后、p2_map.js 之前拼接；对同名函数重新赋值实现增强）
   ========================================================= */
const GEN_TEX = {};
(function loadGenTextures(){
  const loader = new THREE.TextureLoader();
  const tileKeys = { tex_stone: [5, 3], tex_wood: [1, 2], tex_rock: [2, 3], tex_roof: [2, 2] };
  Object.keys(GEN_IMG).forEach(function(k){
    const t = loader.load(GEN_IMG[k]);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);
    if (tileKeys[k]){
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.repeat.set(tileKeys[k][0], tileKeys[k][1]);
    } else {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
    GEN_TEX[k] = t;
  });
})();

/* 补充小图标（Canvas 绘制，无外链）：黄表符纸、干柴捆 */
const EXTRA_ICONS = (function(){
  function mk(draw){
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const x = c.getContext('2d'); draw(x, 256, 256);
    return c.toDataURL('image/png');
  }
  return {
    paper: mk(function(x){
      x.fillStyle = '#231b14'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(217,181,108,.55)'; x.lineWidth = 5; x.strokeRect(10, 10, 236, 236);
      x.save(); x.translate(128, 128); x.rotate(-0.08);
      x.fillStyle = '#d9b45a'; x.fillRect(-58, -82, 116, 164);
      x.fillStyle = '#e8ca75'; x.fillRect(-52, -78, 104, 156);
      x.strokeStyle = '#a5281c'; x.lineWidth = 5;
      x.strokeRect(-34, -60, 68, 120);
      x.beginPath(); x.moveTo(-22, -40); x.lineTo(20, -40); x.moveTo(-16, -22); x.lineTo(14, 10); x.lineTo(-18, 34); x.moveTo(-24, 12); x.lineTo(22, 26); x.stroke();
      x.restore();
    }),
    wood: mk(function(x){
      x.fillStyle = '#1e1914'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(217,181,108,.55)'; x.lineWidth = 5; x.strokeRect(10, 10, 236, 236);
      const logs = [[0, 48, -0.3], [-24, -20, -0.55], [26, -10, 0.05], [4, 16, -0.2]];
      logs.forEach(function(L){
        x.save(); x.translate(128 + L[0], 136 + L[1]); x.rotate(L[2]);
        x.fillStyle = '#6a4528'; x.fillRect(-66, -20, 132, 40);
        x.fillStyle = '#b98952'; x.beginPath(); x.ellipse(64, 0, 10, 20, 0, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#3e2716'; x.lineWidth = 3; x.stroke();
        x.restore();
      });
      x.strokeStyle = '#c8a86a'; x.lineWidth = 7; x.beginPath(); x.moveTo(98, 70); x.lineTo(120, 196); x.moveTo(148, 66); x.lineTo(166, 190); x.stroke();
    }),
    note: mk(function(x){
      x.fillStyle = '#231b14'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(217,181,108,.55)'; x.lineWidth = 5; x.strokeRect(10, 10, 236, 236);
      x.fillStyle = '#efe3c4'; x.fillRect(56, 42, 144, 172);
      x.strokeStyle = '#7a5a34'; x.lineWidth = 3; x.strokeRect(56, 42, 144, 172);
      x.fillStyle = '#7a2b1f'; x.fillRect(74, 60, 40, 14);
      x.strokeStyle = '#4a3a28'; x.lineWidth = 5;
      for (let i = 0; i < 4; i++){ x.beginPath(); x.moveTo(78, 102 + i * 24); x.lineTo(178, 102 + i * 24); x.stroke(); }
      x.fillStyle = '#a5281c'; x.beginPath(); x.arc(164, 186, 16, 0, Math.PI * 2); x.fill();
    })
  };
})();
const ICON_ALIAS = { paper: 'ico_paper', note: 'ico_paper', wood: 'ico_wood', ico_paper: 'ico_paper' };
function iconUrl(key){ return GEN_IMG[key] || GEN_IMG[ICON_ALIAS[key]] || EXTRA_ICONS[key] || EXTRA_ICONS.note; }

/* ---------------- 环境反射贴图（让金属与釉面不发黑） ---------------- */
let ENV_MAP = null;
const sculEnvMats = [];
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const geoSky = new THREE.SphereGeometry(50, 32, 16);
  const matSky = new THREE.MeshBasicMaterial({ color: 0x9ab8c8, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(geoSky, matSky));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: 0x2b3436, side: THREE.DoubleSide }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -6; envScene.add(ground);
  const sunBox = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 1), new THREE.MeshBasicMaterial({ color: 0xfff1d4 }));
  sunBox.position.set(-14, 24, -18); sunBox.lookAt(0, 0, 0); envScene.add(sunBox);
  const fillBox = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 1), new THREE.MeshBasicMaterial({ color: 0xffd29a }));
  fillBox.position.set(20, 14, 12); fillBox.lookAt(0, 0, 0); envScene.add(fillBox);
  ENV_MAP = pmrem.fromScene(envScene, 0.05).texture;
  scene.environment = ENV_MAP;
  Object.keys(MAT).forEach(function(k){
    const m = MAT[k];
    if (m && m.isMeshStandardMaterial){
      m.envMapIntensity = (m.metalness || 0) >= 0.45 ? 0.75 : 0.24;
    }
  });
  pmrem.dispose();
} catch (e) { console.warn('ENV_MAP fallback', e); }

/* ---------------- 共享增强材质 ---------------- */
MAT.stonePave = new THREE.MeshStandardMaterial({
  color: 0xc8d4d0, map: GEN_TEX.tex_stone, bumpMap: GEN_TEX.tex_stone, bumpScale: 0.04,
  roughness: 0.78, metalness: 0.04, envMapIntensity: 0.22
});
/* 灯笼纸罩：白天为暗红纸色不发光，夜间透出暖橙光（emissiveIntensity 由昼夜统一驱动） */
MAT.lantern = new THREE.MeshStandardMaterial({
  color: 0xa82218, emissive: 0xff3818, emissiveIntensity: 0.0, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.2
});
/* 石宫灯灯芯：白天米白纸色，夜晚暖光 */
MAT.lanternCore = new THREE.MeshStandardMaterial({
  color: 0xece0c6, emissive: 0xffa03d, emissiveIntensity: 2.0, roughness: 0.55
});
/* 烛火 / 丹炉明火（常亮，不受灯笼昼夜控制） */
MAT.fireGlow = new THREE.MeshStandardMaterial({ color: 0xff9a45, emissive: 0xff5a14, emissiveIntensity: 2.4, roughness: 0.4 });
MAT.coalGlow = new THREE.MeshStandardMaterial({ color: 0x52180a, emissive: 0xff4b14, emissiveIntensity: 1.8, roughness: 0.8 });

(function enhanceBaseMaterials(){
  // 木纹凹凸赋予朱漆与木柱细节，不改变原有色调
  [MAT.stone, MAT.stoneDark, MAT.stoneLight].forEach(function(m){ m.bumpMap = GEN_TEX.tex_stone; m.bumpScale = 0.014; m.needsUpdate = true; });
  [MAT.red, MAT.redDark].forEach(function(m){ m.bumpMap = GEN_TEX.tex_wood; m.bumpScale = 0.012; m.needsUpdate = true; });
  [MAT.wood, MAT.woodDark, MAT.woodMid].forEach(function(m){ m.bumpMap = GEN_TEX.tex_wood; m.bumpScale = 0.022; m.needsUpdate = true; });
  // 岩石贴青黑岩壁肌理
  MAT.rock.map = GEN_TEX.tex_rock; MAT.rock.bumpMap = GEN_TEX.tex_rock; MAT.rock.bumpScale = 0.035; MAT.rock.color.setHex(0x768c96);
  MAT.rockDark.map = GEN_TEX.tex_rock; MAT.rockDark.bumpMap = GEN_TEX.tex_rock; MAT.rockDark.bumpScale = 0.03; MAT.rockDark.color.setHex(0x627782);
  MAT.ravineRock.map = GEN_TEX.tex_rock; MAT.ravineRock.bumpMap = GEN_TEX.tex_rock; MAT.ravineRock.bumpScale = 0.05; MAT.ravineRock.color.setHex(0x95aeb8);
  [MAT.rock, MAT.rockDark, MAT.ravineRock].forEach(function(m){ m.needsUpdate = true; });
  // 青琉璃瓦贴生图瓦片（createHipRoof 已自动补 UV）
  MAT.roof.map = GEN_TEX.tex_roof; MAT.roof.bumpMap = GEN_TEX.tex_roof; MAT.roof.bumpScale = 0.05; MAT.roof.color.setHex(0x8ecdd2); MAT.roof.needsUpdate = true;
  MAT.roofGrey.map = GEN_TEX.tex_roof; MAT.roofGrey.bumpMap = GEN_TEX.tex_roof; MAT.roofGrey.bumpScale = 0.05; MAT.roofGrey.color.setHex(0xb2c6ca); MAT.roofGrey.needsUpdate = true;
  MAT.roofDark.bumpMap = GEN_TEX.tex_roof; MAT.roofDark.bumpScale = 0.03; MAT.roofDark.needsUpdate = true;
})();

/* 包装 createHipRoof：为手写坡面几何自动补 UV，确保青瓦贴图正常映射 */
const _origCreateHipRoof = createHipRoof;
createHipRoof = function(W, D, H, R, roofMat){
  const g = _origCreateHipRoof(W, D, H, R, roofMat);
  g.traverse(function(o){
    if (o.isMesh && o.material === (roofMat || MAT.roof) && !o.geometry.attributes.uv){
      const p = o.geometry.attributes.position, uvs = [];
      for (let i = 0; i < p.count; i++) uvs.push(p.getX(i) * 0.3, (p.getZ(i) + p.getY(i) * 0.8) * 0.3);
      o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    }
  });
  return g;
};

/* ---------------- Sculta 精模解码与材质工厂 ---------------- */
const SCUL_MATS = {
  roofGlaze: new THREE.MeshStandardMaterial({
    color: 0x8fcdd2, map: GEN_TEX.tex_roof, bumpMap: GEN_TEX.tex_roof, bumpScale: 0.035,
    metalness: 0.22, roughness: 0.38, envMapIntensity: 0.55
  }),
  lacquer: new THREE.MeshStandardMaterial({
    color: 0xa92e23, roughness: 0.45, metalness: 0.06,
    bumpMap: GEN_TEX.tex_wood, bumpScale: 0.008, envMapIntensity: 0.3
  }),
  woodRed: new THREE.MeshStandardMaterial({
    color: 0x96271e, roughness: 0.52, metalness: 0.05,
    bumpMap: GEN_TEX.tex_wood, bumpScale: 0.01, envMapIntensity: 0.28
  })
};

function b64ToBytes(b64){
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
function applyBoxUV(geo, uvScale){
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz){ u = x; v = z + y * 0.35; }
    else if (nx >= nz){ u = z; v = y; }
    else { u = x; v = y; }
    uvs[i * 2] = u * (uvScale || 0.3); uvs[i * 2 + 1] = v * (uvScale || 0.3);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

const _sculGeoCache = {}, _sculMatCache = {};
function sculPartMaterial(key, part){
  const mn = part.mat.name || '';
  const ck = key + ':' + mn;
  if (mn === 'lantern_glow') return { mat: MAT.lanternCore, uv: 0 };
  if (mn === 'coal_glow') return { mat: MAT.coalGlow, uv: 0 };
  if (_sculMatCache[ck]) return { mat: _sculMatCache[ck], uv: _sculMatCache[ck + ':uv'] || 0 };
  let mat = null, uvScale = 0;
  if (mn === 'roof_glaze'){
    mat = SCUL_MATS.roofGlaze; uvScale = 0.34;
  } else if (mn === 'dg_lacquer_red'){
    mat = SCUL_MATS.lacquer; uvScale = 0.6;
  } else if (mn === 'lacquer_red'){
    mat = SCUL_MATS.woodRed; uvScale = 0.6;
  } else {
    const c = part.mat.color || [0.5, 0.5, 0.5];
    const col = new THREE.Color().setRGB(c[0], c[1], c[2]);
    let metal = part.mat.metal !== undefined ? part.mat.metal : 0;
    let rough = part.mat.rough !== undefined ? part.mat.rough : 0.6;
    metal = Math.min(metal, 0.72);
    // 轻微提亮青铜与铜锈，避免背光死黑
    col.multiplyScalar(metal > 0.3 ? 1.22 : 1.05);
    mat = new THREE.MeshStandardMaterial({
      color: col, metalness: metal, roughness: rough, envMapIntensity: metal > 0.3 ? 0.9 : 0.26
    });
    if (metal > 0.3) sculEnvMats.push(mat);
    // 石质部件附上石材肌理（石灯须弥座/灯室/攒尖顶、铜鹤石莲座）
    if (mn.indexOf('stone') >= 0){
      mat.bumpMap = GEN_TEX.tex_stone; mat.bumpScale = 0.018;
      mat.color.multiplyScalar(1.25);
      uvScale = 1.2;
    }
  }
  _sculMatCache[ck] = mat; _sculMatCache[ck + ':uv'] = uvScale;
  return { mat: mat, uv: uvScale };
}

function buildScultaModel(key){
  const parts = SCULTA_MODELS[key];
  const root = new THREE.Group();
  if (!parts) return root;
  root.userData.scultaKey = key;
  parts.forEach(function(part){
    const gk = key + ':' + part.name;
    let geo = _sculGeoCache[gk];
    if (!geo){
      const raw = b64ToBytes(part.pos);
      const u16 = new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
      const positions = new Float32Array(u16.length);
      const span = part.ps * 65535;
      const mx = part.pc[0] - span / 2, my = part.pc[1] - span / 2, mz = part.pc[2] - span / 2;
      for (let i = 0; i < part.nv; i++){
        positions[i * 3] = mx + u16[i * 3] * part.ps;
        positions[i * 3 + 1] = my + u16[i * 3 + 1] * part.ps;
        positions[i * 3 + 2] = mz + u16[i * 3 + 2] * part.ps;
      }
      const rawN = b64ToBytes(part.norm);
      const i16 = new Int16Array(rawN.buffer, rawN.byteOffset, rawN.byteLength / 2);
      const normals = new Float32Array(i16.length);
      for (let i = 0; i < i16.length; i++) normals[i] = i16[i] / 32767.0;
      const rawI = b64ToBytes(part.idx);
      const idxArr = part.u16 ? new Uint16Array(rawI.buffer, rawI.byteOffset, rawI.byteLength / 2) : new Uint32Array(rawI.buffer, rawI.byteOffset, rawI.byteLength / 4);
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mInfo = sculPartMaterial(key, part);
      if (mInfo.uv > 0) applyBoxUV(geo, mInfo.uv);
      _sculGeoCache[gk] = geo;
    }
    const mInfo = sculPartMaterial(key, part);
    const m = new THREE.Mesh(geo, mInfo.mat);
    m.name = part.name;
    const isGlow = (part.mat.name === 'lantern_glow' || part.mat.name === 'coal_glow');
    m.castShadow = !isGlow; m.receiveShadow = true;
    root.add(m);
  });
  return root;
}

/* 重写石宫灯：采用 Sculta 六角石灯精模（保留原签名 createStoneLantern(scale, lightInt, withLight)） */
createStoneLantern = function(scale, lightInt, withLight){
  const g = new THREE.Group();
  const mdl = buildScultaModel('stone_lantern');
  mdl.scale.setScalar(0.96);
  g.add(mdl);
  const halo = makeGlowSprite(0xffa25a, 2.4, 0.45); halo.position.set(0, 2.0, 0); g.add(halo);
  let light = null;
  if (withLight !== false){
    light = new THREE.PointLight(0xffa24a, lightInt || 7, 12, 2);
    light.position.set(0, 2.0, 0); g.add(light);
  }
  lanternRecords.push({ light: light, base: lightInt || 7, halo: halo, phase: rnd() * 10 });
  g.scale.setScalar(scale || 1);
  return g;
};

/* 重写山门建筑升级：Sculta 重檐歇山飞檐屋顶 + 撑拱挑檐木构 + 双铜鹤镇门 */
function addTimberStrut(parent, x0, y0, z0, x1, y1, z1){
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, dir.length() + 0.06, 8), MAT.red);
  m.position.copy(mid);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
}
function upgradeGateArchitecture(g, gate){
  // Sculta 重檐歇山顶（斗拱底对齐横梁顶 4.66m，宽进深比例贴合山门开间）
  const roofG = buildScultaModel('gate_roof');
  roofG.scale.set(0.68, 0.60, 0.50);
  roofG.position.set(0, 4.66, 0);
  gate.add(roofG);
  // 斗拱下承托挑檐木构（让四角出跳有梁可托，不悬空）
  box(9.15, 0.28, 0.34, MAT.wood, 0, 4.46, 1.78, gate);
  box(9.15, 0.28, 0.34, MAT.wood, 0, 4.46, -1.78, gate);
  box(0.34, 0.28, 3.9, MAT.wood, 4.2, 4.46, 0, gate);
  box(0.34, 0.28, 3.9, MAT.wood, -4.2, 4.46, 0, gate);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(s){
    addTimberStrut(gate, s[0] * 3.25, 3.25, s[1] * 1.05, s[0] * 4.05, 4.42, s[1] * 1.78);
  });
  // 双铜鹤香炉（放在场景根 g 坐标 ±7.3, -1.2，头朝场内对称拱卫中门）
  const c1 = buildScultaModel('crane'); c1.position.set(-7.3, 0.06, -1.2); c1.rotation.y = 0; c1.scale.setScalar(1.02); g.add(c1);
  const c2 = buildScultaModel('crane'); c2.position.set(7.3, 0.06, -1.2); c2.rotation.y = Math.PI; c2.scale.setScalar(1.02); g.add(c2);
  addCollider('gate', -7.3, -1.2, 0.72);
  addCollider('gate', 7.3, -1.2, 0.72);
}

/* 市场丹炉升级：Sculta 三足双耳青铜丹炉 + 炭火塘（保留 danG 世界位置与拾取交互） */
function buildMarketDanlu(danG){
  while (danG.children.length) danG.remove(danG.children[0]);
  // 石台
  box(3.2, 0.24, 3.2, MAT.stoneDark, 0, 0.12, 0, danG);
  box(3.32, 0.06, 3.32, MAT.stoneLight, 0, 0.03, 0, danG);
  // 三足之间地面炭火塘
  mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.12, 16), MAT.ironRust, 0, 0.30, 0, danG);
  mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 16), MAT.coalGlow, 0, 0.35, 0, danG, false, false);
  // Sculta 丹炉主体
  const dl = buildScultaModel('danlu');
  dl.scale.setScalar(0.86);
  dl.position.set(0, 0.24, 0);
  danG.add(dl);
  // 炉火点光源（暖色常亮，独立于灯笼昼夜开关，主循环做轻微炉火呼吸）
  const fireLight = new THREE.PointLight(0xff7b2d, 5.2, 10, 2);
  fireLight.position.set(0, 0.72, 0);
  danG.add(fireLight);
  danG.userData.fireLight = fireLight;
  danFireLightRef = fireLight;
  // 炉边柴火与蒲扇细节
  for (let i = 0; i < 4; i++){
    const lg = mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.05, 7), MAT.woodMid, -1.55, 0.32 + (i % 2) * 0.1, -0.5 + i * 0.26, danG);
    lg.rotation.z = Math.PI / 2 - 0.18; lg.rotation.y = 0.3;
  }
}

/* ---------------- 远景透明底水墨远山环（宣纸底已抠除，只留黛色山形） ---------------- */
const inkMtnGroup = new THREE.Group();
scene.add(inkMtnGroup);
const inkMtnMats = [];
(function buildInkMountains(){
  const img = new Image();
  img.onload = function(){
    try {
      const w = img.width, h = img.height;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, w, h), d = id.data;
      // 逐像素估计宣纸亮底：越暗的笔墨 alpha 越高
      for (let i = 0; i < d.length; i += 4){
        const lum = d[i] * 0.32 + d[i + 1] * 0.5 + d[i + 2] * 0.18;
        let a = (198 - lum) / 95;
        a = a < 0 ? 0 : (a > 0.9 ? 0.9 : a);
        const py = Math.floor((i / 4) / w) / h;
        const fadeY = Math.min(1, py / 0.2, (1 - py) / 0.2);
        const fy = fadeY < 0 ? 0 : fadeY;
        d[i + 3] = Math.round(a * fy * fy * 255);
      }
      ctx.putImageData(id, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
      const layers = [
        { r: 275, h: 90, y: 20, rep: 3, op: 0.5, rot: 0.3 },
        { r: 225, h: 72, y: 14, rep: 4, op: 0.34, rot: 1.4 }
      ];
      layers.forEach(function(L){
        const t = tex.clone(); t.needsUpdate = true; t.repeat.set(L.rep, 1);
        const m = new THREE.MeshBasicMaterial({
          map: t, color: 0x4b6874, transparent: true, opacity: L.op,
          side: THREE.DoubleSide, depthWrite: false, fog: false
        });
        m.userData.baseOp = L.op;
        inkMtnMats.push(m);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(L.r, L.r, L.h, 64, 1, true), m);
        cyl.position.y = L.y; cyl.rotation.y = L.rot; cyl.renderOrder = -5;
        inkMtnGroup.add(cyl);
      });
      inkMtnGroup.visible = (state.mode !== 'map');
    } catch (e) { console.warn('ink mountains', e); }
  };
  img.src = GEN_IMG.bg_mountains;
})();

/* ---------------- 十二时辰天色与天气光影系统 ---------------- */
/* 关键帧：分钟(0~1440) → 天空顶/底、雾色、天光、日光颜色与强度、灯笼亮度 */
const SKY_KEYS = [
  { m: 0,    top: 0x07111f, bot: 0x1a2e44, fog: 0x0d1c2c, hs: 0x4e7194, hg: 0x18222c, hi: 0.68, dir: 0xa8c8ea, di: 0.99, amb: 0x2c3444, ai: 0.42, lan: 1.0, star: 0.9,  exp: 1.22, label: '子时 · 夜半' },
  { m: 210,  top: 0x0b1a30, bot: 0x273f57, fog: 0x14263a, hs: 0x557899, hg: 0x1a2630, hi: 0.72, dir: 0xaccdec, di: 1.056,  amb: 0x303848, ai: 0.44, lan: 1.0, star: 0.75, exp: 1.22, label: '寅时 · 平旦' },
  { m: 330,  top: 0x1f3d5c, bot: 0x7c7e86, fog: 0x4c5866, hs: 0x7c94ad, hg: 0x2e3034, hi: 0.9,  dir: 0xd9b29c, di: 1.1,  amb: 0x3c3c40, ai: 0.45, lan: 0.7, star: 0.25, exp: 1.18, label: '寅卯 · 破晓' },
  { m: 380,  top: 0x3a6d99, bot: 0xeab18a, fog: 0x9c887c, hs: 0xb5c4cf, hg: 0x4b3d34, hi: 1.08, dir: 0xffb578, di: 2.2,  amb: 0x4a3d34, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.12, label: '卯时 · 日出' },
  { m: 480,  top: 0x3b80b8, bot: 0xbcdde8, fog: 0x9dbbc4, hs: 0xc6deec, hg: 0x4b4f44, hi: 1.18, dir: 0xffe4b8, di: 2.85, amb: 0x5a564c, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.08, label: '辰时 · 晨光' },
  { m: 600,  top: 0x2f7bc4, bot: 0xc8e6f2, fog: 0xb4d0da, hs: 0xd4ebf7, hg: 0x53594c, hi: 1.22, dir: 0xfff2d6, di: 3.25, amb: 0x625e54, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.05, label: '巳时 · 日升' },
  { m: 720,  top: 0x2470c2, bot: 0xd0ecf6, fog: 0xc0dae2, hs: 0xdcf0fc, hg: 0x585e50, hi: 1.28, dir: 0xfff6e2, di: 3.55, amb: 0x6a665a, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.04, label: '午时 · 日正' },
  { m: 840,  top: 0x3378b6, bot: 0xcbe3ee, fog: 0xb8d0d6, hs: 0xd2e6f2, hg: 0x565448, hi: 1.2,  dir: 0xffeac2, di: 3.15, amb: 0x5e584c, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.06, label: '未时 · 日昳' },
  { m: 960,  top: 0x3d6f9c, bot: 0xe8cfa8, fog: 0xc2ac92, hs: 0xd8c8ae, hg: 0x504438, hi: 1.12, dir: 0xffd08a, di: 2.7,  amb: 0x584a3c, ai: 0.46, lan: 0.0, star: 0.0,  exp: 1.08, label: '申时 · 晡时' },
  { m: 1065, top: 0x2e446c, bot: 0xe88f58, fog: 0x8f6452, hs: 0xc49a86, hg: 0x3c2c28, hi: 0.98, dir: 0xff9250, di: 1.9,  amb: 0x4a3630, ai: 0.46, lan: 0.4, star: 0.05, exp: 1.14, label: '酉时 · 日落' },
  { m: 1140, top: 0x122344, bot: 0x4b4b6e, fog: 0x2c3148, hs: 0x7482a8, hg: 0x20222e, hi: 0.8,  dir: 0xa4a8d4, di: 1.254, amb: 0x343248, ai: 0.44, lan: 1.0, star: 0.45, exp: 1.22, label: '戌时 · 黄昏' },
  { m: 1230, top: 0x0a172c, bot: 0x263c56, fog: 0x142338, hs: 0x5c7c9e, hg: 0x18222c, hi: 0.72, dir: 0xa4c4e8, di: 1.056,  amb: 0x2c3444, ai: 0.42, lan: 1.0, star: 0.82, exp: 1.22, label: '亥时 · 人定' },
  { m: 1440, top: 0x07111f, bot: 0x1a2e44, fog: 0x0d1c2c, hs: 0x4e7194, hg: 0x18222c, hi: 0.68, dir: 0xa8c8ea, di: 0.99, amb: 0x2c3444, ai: 0.42, lan: 1.0, star: 0.9,  exp: 1.22, label: '子时 · 夜半' }
];
let lanternFactorCur = 1.0;   // 当前灯笼实际开关系数 0..1（平滑过渡）
let danFireLightRef = null;
let lanternFactorTarget = 1.0;
let envNightScale = 1.0;      // 环境反射昼夜缩放
const _cA = new THREE.Color(), _cB = new THREE.Color();
function lerpHex(a, b, t){ _cA.setHex(a); _cB.setHex(b); return _cA.lerp(_cB, t).getHex(); }

function shichenName(min){
  const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const idx = Math.floor(((m + 60) % 1440) / 120);
  return branches[idx] + '时';
}

function applyLighting(){
  const mins = (typeof state !== 'undefined' ? state.totalMinutes : 600);
  const w = (typeof state !== 'undefined' ? state.weather : 'clear');
  const isMap = (typeof state !== 'undefined' && state.mode === 'map');

  if (isMap){
    const p = PALETTES.ink;
    currentPalette = p;
    scene.fog.color.setHex(p.fog); scene.fog.density = (w === 'fog' ? 0.011 : p.fogDensity);
    skyMat.uniforms.topColor.value.setHex(p.top); skyMat.uniforms.bottomColor.value.setHex(p.bottom);
    hemi.color.setHex(p.hemiSky); hemi.groundColor.setHex(p.hemiGround); hemi.intensity = p.hemiInt;
    dirLight.color.setHex(p.dir); dirLight.intensity = p.dirInt;
    dirLight.position.set(-18, 34, 22);
    ambient.color.setHex(p.ambient); ambient.intensity = p.ambInt;
    frontFill.color.setHex(p.fill); frontFill.intensity = p.fillInt;
    lanternFactorTarget = 0; currentLanternFactor = 0; lanternFactorCur = 0;
    starMat.opacity = 0; moon.visible = false; moonGlow.visible = false;
    renderer.toneMappingExposure = p.exposure;
    rain.visible = false;
    inkMtnGroup.visible = false;
    updateLanternVisuals(0);
    return;
  }

  // 找时辰插值区间
  const m = ((mins % 1440) + 1440) % 1440;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && m >= SKY_KEYS[i + 1].m) i++;
  const A = SKY_KEYS[i], B = SKY_KEYS[i + 1];
  const t = clamp((m - A.m) / Math.max(1, B.m - A.m), 0, 1);
  // 平滑步进，时辰交替不生硬
  const ts = t * t * (3 - 2 * t);

  let top = lerpHex(A.top, B.top, ts), bot = lerpHex(A.bot, B.bot, ts), fogC = lerpHex(A.fog, B.fog, ts);
  let hs = lerpHex(A.hs, B.hs, ts), hg = lerpHex(A.hg, B.hg, ts), hi = A.hi + (B.hi - A.hi) * ts;
  let dirC = lerpHex(A.dir, B.dir, ts), di = A.di + (B.di - A.di) * ts;
  let ambC = lerpHex(A.amb, B.amb, ts), ai = A.ai + (B.ai - A.ai) * ts;
  let lan = A.lan + (B.lan - A.lan) * ts;
  let starOp = A.star + (B.star - A.star) * ts;
  let expV = A.exp + (B.exp - A.exp) * ts;
  let fd = 0.0042; // 晴天通透低雾，确保远处建筑与影子清晰

  // 太阳/月亮方位：卯初(06:20)东升 → 午正(12:00)南中高悬 → 酉初(18:00)西沉
  const dayFrac = (m - 380) / (1080 - 380); // 06:20..18:00 映射到 0..1
  const sunAngle = clamp(dayFrac, -0.1, 1.1) * Math.PI;
  const isDay = (di > 1.2);
  if (isDay){
    const sx = -Math.cos(sunAngle) * 34; // 东(+X?)：太阳东升西落——相机朝南看北，东在左(-X)或右？保持视觉斜射好看即可：从东(-X)升到西(+X)
    dirLight.position.set(Math.cos(sunAngle) * 36, 10 + Math.sin(sunAngle) * 38, 16);
  } else {
    // 夜晚月光斜照，仍保留柔和月影
    dirLight.position.set(-20, 32, 14);
  }

  if (w === 'rain'){
    // 雨天天光压暗偏冷青灰，但白天保留柔和漫射，灯笼在天色昏暗时自动亮起
    const darkMix = di < 1.5 ? 0.35 : 0.48;
    top = lerpHex(top, 0x3a5260, darkMix);
    bot = lerpHex(bot, 0x5f7a86, darkMix);
    fogC = lerpHex(fogC, 0x47616c, 0.55);
    dirC = lerpHex(dirC, 0xa8c8d8, 0.5);
    di = isDay ? Math.max(1.15, di * 0.42) : di * 1.1;
    hs = lerpHex(hs, 0x6f8fa2, 0.5); hi = hi * 0.95;
    fd = isDay ? 0.0115 : 0.0145;
    // 雨天白日云层遮蔽，灯笼点起微光（雨天黄昏与夜为 1.0）；晴天白天严格 0
    if (isDay && lan < 0.55) lan = 0.55;
    starOp *= 0.15;
    expV = Math.max(expV, 1.12);
  } else if (w === 'fog'){
    const dayFog = isDay ? 0xaebcbe : 0x223340;
    top = lerpHex(top, dayFog, 0.65);
    bot = lerpHex(bot, dayFog, 0.7);
    fogC = lerpHex(fogC, dayFog, 0.82);
    di *= isDay ? 0.42 : 0.75;
    fd = isDay ? 0.023 : 0.025;
    // 浓雾弥漫视线昏暗，提灯穿透迷雾
    lan = Math.max(lan, 0.85);
    starOp *= 0.05;
  } else {
    // 晴天：明亮通透、低雾清晰，灯笼严格按日照曲线（白日 0，黄昏渐亮，夜晚全亮）
    fd = 0.0042;
  }

  scene.fog.color.setHex(fogC); scene.fog.density = fd;
  skyMat.uniforms.topColor.value.setHex(top);
  skyMat.uniforms.bottomColor.value.setHex(bot);
  hemi.color.setHex(hs); hemi.groundColor.setHex(hg); hemi.intensity = hi;
  dirLight.color.setHex(dirC); dirLight.intensity = di;
  dirLight.castShadow = true;
  ambient.color.setHex(ambC); ambient.intensity = ai;
  frontFill.color.setHex(0xffd2a8); frontFill.intensity = isDay ? 0.28 : 0.45;
  currentLanternFactor = lan; lanternFactorTarget = lan; lanternFactorCur = lan;
  updateLanternVisuals(lan, performance.now() / 1000);
  starMat.opacity = starOp;
  stars.visible = starOp > 0.02;
  const showMoon = !isDay && w === 'clear' && starOp > 0.2;
  moon.visible = showMoon; moonGlow.visible = showMoon;
  if (showMoon){
    const mProg = (((m - 1080 + 1440) % 1440) / 560); // 18:00 → 03:20 月轨迹
    const ang = clamp(mProg, 0, 1) * Math.PI;
    moon.position.set(Math.cos(ang) * 120 - 20, 36 + Math.sin(ang) * 95, -180);
    moonGlow.position.copy(moon.position);
  }
  renderer.toneMappingExposure = expV;
  rain.visible = (w === 'rain');

  // 水墨远山颜色与浓淡随时辰变化
  inkMtnGroup.visible = true;
  const mtnCol = isDay ? lerpHex(0x3d5c6a, fogC, w === 'clear' ? 0.25 : 0.6) : lerpHex(0x16293c, fogC, 0.4);
  inkMtnMats.forEach(function(m){
    m.color.setHex(mtnCol);
    m.opacity = m.userData.baseOp * (w === 'fog' ? 0.25 : (w === 'rain' ? 0.55 : 1.0));
  });
  envNightScale = clamp(di / 3.2, 0.22, 1.0);
  sculEnvMats.forEach(function(m){ m.envMapIntensity = 0.9 * envNightScale; });
}

/* 灯笼发光统一驱动：白天 emissive=0、点光源 intensity=0、光晕关闭（不切 light.visible 避免重编译） */
function updateLanterns(t, dt){
  lanternFactorCur += (lanternFactorTarget - lanternFactorCur) * (1 - Math.exp(-dt * 5));
  if (Math.abs(lanternFactorTarget - lanternFactorCur) < 0.002) lanternFactorCur = lanternFactorTarget;
  const f = lanternFactorCur;
  updateLanternVisuals(f, t);
}
function updateLanternVisuals(f, t){
  const tt = (typeof t === 'number') ? t : 0;
  MAT.lantern.emissiveIntensity = 1.45 * f;
  MAT.lanternCore.emissiveIntensity = 1.85 * f;
  MAT.lantern.color.setHex(f > 0.25 ? 0xa82218 : 0xb2261a);
  for (let i = 0; i < lanternRecords.length; i++){
    const L = lanternRecords[i];
    if (L.light) L.light.intensity = L.base * f * (0.93 + 0.07 * Math.sin(tt * 9 + L.phase));
    if (L.halo){
      L.halo.material.opacity = (0.34 + 0.05 * Math.sin(tt * 6 + L.phase)) * f;
      L.halo.visible = (f > 0.02);
    }
  }
}

/* ---------------- 丝滑步态骨骼动画（帧率无关指数阻尼 + 交错摆臂 + 呼吸回正） ---------------- */
animateRig = function(rig, moving, phase, t, holdPose, dt, blend){
  const d = (typeof dt === 'number' && dt > 0) ? dt : 1 / 60;
  const k = 1 - Math.exp(-d * 14);
  let bl = (typeof blend === 'number') ? blend : (moving ? 1 : 0);
  bl = clamp(bl, 0, 1);
  const s = Math.sin(phase), c = Math.cos(phase);
  const amp = (typeof blend === 'number') ? clamp(bl, 0.25, 1.15) : 1;
  const tlL = s * 0.62 * amp * bl, tlR = -s * 0.62 * amp * bl;
  // 交错摆臂（修正顺拐），持物手微曲不碰腿
  const rHold = rig.holdItem ? -0.42 : 0;
  const tlAL = -s * 0.44 * amp * bl + (rig.holdItem ? 0 : 0);
  const tlAR = s * 0.44 * amp * bl * (rig.holdItem ? 0.35 : 1) + rHold * (1 - bl * 0.3);
  const tY = Math.abs(c) * 0.055 * bl + Math.sin(t * 2.2) * 0.012 * (1 - bl);
  const tTY = s * 0.07 * bl;
  const tTX = bl * 0.055;
  if (!moving && holdPose){
    rig.lLeg.rotation.x += (0 - rig.lLeg.rotation.x) * k;
    rig.rLeg.rotation.x += (0 - rig.rLeg.rotation.x) * k;
    rig.lArm.rotation.x += (-0.35 + Math.sin(t * 1.4) * 0.03 - rig.lArm.rotation.x) * k;
    rig.rArm.rotation.x += (-0.55 - rig.rArm.rotation.x) * k;
    rig.inner.position.y += (0 - rig.inner.position.y) * k;
    return;
  }
  rig.lLeg.rotation.x += (tlL - rig.lLeg.rotation.x) * k;
  rig.rLeg.rotation.x += (tlR - rig.rLeg.rotation.x) * k;
  rig.lArm.rotation.x += (tlAL - rig.lArm.rotation.x) * k;
  rig.rArm.rotation.x += (tlAR - rig.rArm.rotation.x) * k;
  rig.inner.position.y += (tY - rig.inner.position.y) * k;
  if (rig.torso){
    rig.torso.rotation.y = (rig.torso.rotation.y || 0) + (tTY - (rig.torso.rotation.y || 0)) * k;
  }
};


/* 地面缝隙青石衬底：让坊市/山门的石板拼缝露出青石底色而非深黑缝 */
(function subfloorSeal(){
  try {
    const mMat = new THREE.MeshStandardMaterial({ map: GEN_TEX.tex_stone, color: 0x7a8882, roughness: 0.9, metalness: 0.0 });
    if (SCENES.gate && SCENES.gate.group){
      const c = new THREE.Mesh(new THREE.CircleGeometry(13.4, 48), mMat);
      c.rotation.x = -Math.PI / 2; c.position.y = -0.06; c.receiveShadow = true;
      SCENES.gate.group.add(c);
    }
    if (SCENES.market && SCENES.market.group){
      const p = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), mMat);
      p.rotation.x = -Math.PI / 2; p.position.set(0, -0.06, 0); p.receiveShadow = true;
      SCENES.market.group.add(p);
    }
  } catch (e) { console.warn('subfloorSeal', e); }
})();
