/* =========================================================
   v1.0 画面重制：墨线国风卡通（Toon 三阶 + 墨线描边 + 天空三段渐变 + 镜头拉近）
   - 只换「皮」，不动时间/天色/灯笼/玩法逻辑
   - 出问题可在控制台 __game.art.toggle(false) 关掉（恢复原材质需刷新生效）
   ========================================================= */
const V10_ART = { on: true, edges: 0, toon: 0 };

function v10MakeRamp(steps){
  const data = new Uint8Array(steps.length * 4);
  steps.forEach(function(v, i){ data[i*4] = data[i*4+1] = data[i*4+2] = v; data[i*4+3] = 255; });
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const V10_TOON_RAMP = v10MakeRamp([132, 194, 255]);
const V10_TOON_CACHE = new Map();

function v10ToToon(m){
  if (!m || !m.isMeshStandardMaterial) return m;
  if (V10_TOON_CACHE.has(m)) return V10_TOON_CACHE.get(m);
  const t = new THREE.MeshToonMaterial({
    color: m.color ? m.color.getHex() : 0xffffff,
    map: m.map || null,
    gradientMap: V10_TOON_RAMP,
    transparent: !!m.transparent,
    opacity: m.opacity,
    side: m.side,
    alphaTest: m.alphaTest || 0,
    emissive: m.emissive ? m.emissive.getHex() : 0x000000,
    emissiveIntensity: m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity
  });
  t.name = (m.name || '') + '_toon';
  t.depthWrite = m.depthWrite;
  V10_TOON_CACHE.set(m, t);
  return t;
}

function v10ToonifyScene(){
  let n = 0;
  if (typeof MAT === 'object'){
    Object.keys(MAT).forEach(function(k){
      const m = MAT[k];
      if (m && m.isMeshStandardMaterial){ MAT[k] = v10ToToon(m); n++; }
    });
  }
  scene.traverse(function(o){
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial){
      o.material = v10ToToon(o.material); n++;
    }
  });
  V10_ART.toon = n;
  return n;
}

const V10_INK_LINE = new THREE.LineBasicMaterial({ color: 0x14120f, transparent: true, opacity: 0.72, depthWrite: false });

function v10AddInkEdges(){
  let n = 0;
  ['gate', 'market', 'ravine'].forEach(function(k){
    const sc = (typeof SCENES !== 'undefined') ? SCENES[k] : null;
    if (!sc || !sc.group) return;
    const list = [];
    sc.group.traverse(function(o){
      if (!o.isMesh || o.userData.v10Edge) return;
      const m = o.material;
      if (!m) return;
      if (m.transparent || m.isMeshBasicMaterial || m.isSpriteMaterial) return;   // 水/光晕/贴片不描
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count > 3500) return;                    // 地形大网格不描
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius < 1.05) return;
      list.push(o);
    });
    list.forEach(function(o){
      try {
        const eg = new THREE.EdgesGeometry(o.geometry, 28);
        if (!eg.attributes.position || eg.attributes.position.count === 0) return;
        const line = new THREE.LineSegments(eg, V10_INK_LINE);
        line.renderOrder = 2;
        line.userData.v10EdgeLine = true;
        o.add(line);
        o.userData.v10Edge = true;
        n++;
      } catch (e) {}
    });
  });
  V10_ART.edges = n;
  return n;
}

/* 人物：补一张脚下的接触影 */
let V10_BLOB_TEX = null;
function v10BlobShadow(group, rx, rz){
  try {
    if (!V10_BLOB_TEX){
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.6, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
      V10_BLOB_TEX = new THREE.CanvasTexture(c);
      V10_BLOB_TEX.colorSpace = THREE.SRGBColorSpace;
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rx || 1.15, rz || 0.78),
      new THREE.MeshBasicMaterial({ map: V10_BLOB_TEX, transparent: true, opacity: 0.55, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = 1; m.userData.noEdge = true;
    group.add(m);
  } catch (e) {}
}

/* Toon 材质对强直射光的响应比 PBR 暗一档：这里补一点主光/环境光，保持原版亮度（仅 3D 场景） */
const _v10ApplyLighting = applyLighting;
applyLighting = function(){
  _v10ApplyLighting();
  try {
    if (V10_ART.on && state.mode !== 'map'){
      dirLight.intensity *= 1.32;
      hemi.intensity *= 1.28;
      ambient.intensity *= 1.15;
    }
  } catch (e) {}
};

/* 之后新建的人物也走同一套皮 */
const _v10CreatePerson = createPerson;
createPerson = function(opts){
  const g = _v10CreatePerson(opts);
  try {
    if (V10_ART.on){
      g.traverse(function(o){ if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material = v10ToToon(o.material); });
      v10BlobShadow(g, 1.15, 0.78);
    }
  } catch (e) {}
  return g;
};

function v10ApplyArt(){
  if (!V10_ART.on) return;
  try {
    v10ToonifyScene();
    v10AddInkEdges();
    // 人物接触影：给场景里已建好的人物补上
    ['gate', 'market', 'ravine'].forEach(function(k){
      const sc = SCENES[k]; if (!sc || !sc.group) return;
      sc.group.children.forEach(function(ch){ if (ch && ch.userData && ch.userData.rig) v10BlobShadow(ch); });
    });
    // 镜头拉近
    camera.fov = 40; camera.updateProjectionMatrix();
  } catch (e) { console.warn('v10 art', e); }
  try { if (typeof applyLighting === 'function') applyLighting(); } catch (e) {}
}

/* 挂接口 + 初始化 */
const _v10ArtPrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v10ArtPrevInitMainline();
  v10ApplyArt();
  if (window.__game){
    window.__game.art = {
      info: function(){ return { on: V10_ART.on, toon: V10_ART.toon, edges: V10_ART.edges, fov: camera.fov }; },
      toggle: function(v){ V10_ART.on = (v === undefined) ? !V10_ART.on : !!v; return V10_ART.on; }
    };
  }
};
