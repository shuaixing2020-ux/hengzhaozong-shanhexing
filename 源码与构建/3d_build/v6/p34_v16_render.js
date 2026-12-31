/* =========================================================
   v1.6 · 模块 A：渲染减负 + 静态模型合并（p34_v16_render.js）
   来源：用户实测模块 p27_render.js（行为原样并入）＋ 本轮新增「静态模型合并」
   1) 渲染减负（同 p27_render）
      - 阴影贴图不再每帧重算：默认每 4 帧刷新一次（可调：__game.renderOpt.setShadowEvery(2)）
      - 像素比上限 1.5（此前 2）
      - 细小物件（包围球半径×最大缩放 < 0.22）不再投射阴影
      - 每场景点光源超过 4 盏时，只亮离主角最近的 4 盏
      - 断魂涧补一盏半球环境光
      - 挡住主角的屋顶 / 柱子 / 小屋整组变半透明（200ms 节流）
   2) 静态模型合并（v1.6 新增，三级）
      - 只合并「静态 & 非交互 & 非动态 & 不透明 & 受光」的网格（MeshToonMaterial / Standard 等）
      - g 级：可整体淡出的小建筑组（网格数 < 60 且占地 < 9×9）内部按材质合并，合并件放回同一父组，
        遮挡淡出仍按「整组淡出」生效
      - f 级：不碰「主角视线走廊」（可行走范围外扩 4m、高 0.25~4.6m）的静态件 —— 地面板、低矮小件、
        走廊外的远山石块 —— 全场景按材质合并挂到场景根，永远不会挡镜头，标记 v16SkipFade 不参与淡出
      - c 级：其余可能挡视线的散件按「同父组 + 材质 + 7m 网格」分块合并，挡镜头时只淡出所在那一小块
      - 交互件（userData.interact）、NPC 骨架（userData.rig）、热区柱、标记、地面圈、河面泡沫、
        正午光柱、粒子精灵等动态对象全部排除；点击拾取不受影响
      - URL 加 ?nomerge=1 可关闭合并（用于 A/B 实测对比）
   ========================================================= */
const V16_RO = {
  shadowEvery: 4, maxPixelRatio: 1.5, shadowTick: 0, lastKey: '',
  calls: 0, tris: 0, frameMs: 0, _lastT: 0,
  fadeCount: 0, lastFade: [], merged: {}
};

/* ---------------- 1. 渲染器包裹：阴影节流 + 像素比 + 绘制调用统计 ---------------- */
const _v16RenderRaw = renderer.render.bind(renderer);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, V16_RO.maxPixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.autoUpdate = false;
renderer.render = function(s, c){
  const k = state.mode + '|' + state.currentNode;
  if (k !== V16_RO.lastKey || (V16_RO.shadowTick++ % Math.max(1, V16_RO.shadowEvery)) === 0){
    renderer.shadowMap.needsUpdate = true; V16_RO.lastKey = k;
  }
  _v16RenderRaw(s, c);
  const now = performance.now();
  if (V16_RO._lastT){
    const d = now - V16_RO._lastT;
    V16_RO.frameMs = V16_RO.frameMs ? V16_RO.frameMs * 0.9 + d * 0.1 : d;
  }
  V16_RO._lastT = now;
  V16_RO.calls = renderer.info.render.calls;
  V16_RO.tris = renderer.info.render.triangles;
};

/* ---------------- 2. 细小物件不投影 + 各场景点光源表 + 断魂涧环境光 ---------------- */
const V16_LIGHTS = {};
(function(){
  for (const key in SCENES){
    const g = SCENES[key].group; V16_LIGHTS[key] = [];
    g.traverse(function(o){
      if (o.isPointLight) V16_LIGHTS[key].push(o);
      if (o.isMesh && o.castShadow && o.geometry && o.geometry.attributes && o.geometry.attributes.position){
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const s = o.scale, bs = o.geometry.boundingSphere;
        if (bs && bs.radius * Math.max(s.x, s.y, s.z) < 0.22) o.castShadow = false;
      }
    });
  }
  if (SCENES.ravine) SCENES.ravine.group.add(new THREE.HemisphereLight(0xbfd8e8, 0x4a4030, 0.8));
})();

/* ---------------- 3. 遮挡淡出（同 p27_render 规则，补统计 & 跳过标记） ---------------- */
const V16_RAY = new THREE.Raycaster();
const V16_P = new THREE.Vector3(), V16_Q = new THREE.Vector3();
const V16_FADED = new Set();
function v16Ghost(m){
  const c = m.clone(); c.transparent = true; c.opacity = 0.2; c.depthWrite = false; return c;
}
function v16Fade(o){
  if (V16_FADED.has(o) || !o.isMesh) return;
  const m = o.material; if ((Array.isArray(m) ? m[0] : m).opacity < 0.3) return;
  o.userData.solid = m;
  o.userData.ghost = o.userData.ghost || (Array.isArray(m) ? m.map(v16Ghost) : v16Ghost(m));
  o.material = o.userData.ghost;
  o.children.forEach(function(c){ if (c.isLineSegments) c.visible = false; });
  if (!o.userData.v16Name){
    const w = new THREE.Vector3(); o.getWorldPosition(w);
    o.userData.v16Name = (o.name || 'mesh') + '@' + w.x.toFixed(1) + ',' + w.z.toFixed(1);
  }
  V16_FADED.add(o);
}
function v16Restore(o){
  o.material = o.userData.solid; o.userData.ghost = null;
  o.children.forEach(function(c){ if (c.isLineSegments) c.visible = true; });
  V16_FADED.delete(o);
}
function v16Inside(o, g){ for (; o; o = o.parent) if (o === g) return true; return false; }

function v16FadeTick(){
  const sc = (state.mode === 'scene') ? SCENES[state.currentNode] : null;
  const want = new Set();
  if (sc){
    playerGroup.getWorldPosition(V16_P);
    // 点光源固定只亮离主角最近的 4 盏
    const L = V16_LIGHTS[state.currentNode];
    if (L && L.length > 4){
      L.map(function(l){ return [l.getWorldPosition(V16_Q).distanceTo(V16_P), l]; })
        .sort(function(a, b){ return a[0] - b[0]; })
        .forEach(function(x, i){ x[1].visible = i < 4; });
    }
    // 挡住主角的屋顶、柱子、小屋变半透明
    const offs = [[0, 1], [0, 2], [-0.6, 1.4], [0.6, 1.4]];
    for (let i = 0; i < offs.length; i++){
      V16_Q.set(V16_P.x + offs[i][0], V16_P.y + offs[i][1], V16_P.z);
      const d = camera.position.distanceTo(V16_Q);
      V16_Q.sub(camera.position).normalize();
      V16_RAY.set(camera.position, V16_Q); V16_RAY.camera = camera;
      const hits = V16_RAY.intersectObject(sc.group, true);
      for (let h = 0; h < hits.length; h++){
        const hit = hits[h];
        if (hit.distance > d - 0.9) break;
        const o = hit.object;
        if (!o.isMesh || v16Inside(o, playerGroup)) continue;
        if (o.userData && o.userData.v16SkipFade) continue;
        const g = o.parent;
        if (g && g !== sc.group && g.children.length < 60){
          const b = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
          if (Math.max(b.x, b.z) < 9){
            g.traverse(function(m){ if (m.isMesh && !(m.userData && m.userData.v16SkipFade)) want.add(m); });
            continue;
          }
        }
        want.add(o);
      }
    }
  }
  V16_FADED.forEach(function(o){ if (!want.has(o)) v16Restore(o); });
  want.forEach(v16Fade);
  V16_RO.fadeCount = V16_FADED.size;
  const names = [];
  V16_FADED.forEach(function(o){ names.push((o.userData && o.userData.v16Name) || 'mesh'); });
  V16_RO.lastFade = names;
}
setInterval(v16FadeTick, 200);

/* ---------------- 4. 静态模型合并 ---------------- */
function v16MatEligible(m){
  if (!m || Array.isArray(m)) return false;
  if (!(m.isMeshToonMaterial || m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return false;
  if (m.transparent || m.opacity < 0.999) return false;
  if (m.vertexColors) return false;
  return true;
}

function v16MergeMeshes(meshes, mat, parent, tag){
  parent.updateWorldMatrix(true, false);
  const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
  const recs = []; let totalV = 0, totalI = 0;
  let cast = false, recv = false;
  for (let i = 0; i < meshes.length; i++){
    const m = meshes[i], G = m.geometry;
    m.updateWorldMatrix(true, false);
    const pos = G.attributes.position, nor = G.attributes.normal, uv = G.attributes.uv;
    const vc = pos.count;
    const idx = G.index ? G.index.array : null;
    const ic = idx ? idx.length : vc;
    const rel = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    recs.push({ pos: pos, nor: nor, uv: uv, idx: idx, vc: vc, ic: ic, rel: rel });
    totalV += vc; totalI += ic;
    if (m.castShadow) cast = true;
    if (m.receiveShadow) recv = true;
  }
  const P = new Float32Array(totalV * 3);
  const N = new Float32Array(totalV * 3);
  const U = new Float32Array(totalV * 2);
  const I = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (let r = 0; r < recs.length; r++){
    const it = recs[r];
    nm.getNormalMatrix(it.rel);
    for (let i = 0; i < it.vc; i++){
      v.fromBufferAttribute(it.pos, i).applyMatrix4(it.rel);
      const o3 = (vo + i) * 3;
      P[o3] = v.x; P[o3 + 1] = v.y; P[o3 + 2] = v.z;
      v.fromBufferAttribute(it.nor, i).applyMatrix3(nm).normalize();
      N[o3] = v.x; N[o3 + 1] = v.y; N[o3 + 2] = v.z;
      if (it.uv){
        const o2 = (vo + i) * 2;
        U[o2] = it.uv.getX(i); U[o2 + 1] = it.uv.getY(i);
      }
    }
    if (it.idx){ for (let i = 0; i < it.ic; i++) I[io + i] = it.idx[i] + vo; }
    else { for (let i = 0; i < it.ic; i++) I[io + i] = i + vo; }
    vo += it.vc; io += it.ic;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mm = new THREE.Mesh(geo, mat);
  mm.castShadow = cast; mm.receiveShadow = recv;
  mm.name = 'v16merged:' + tag;
  mm.userData.v16Merged = meshes.length;
  mm.userData.v16Name = tag + ' ' + meshes.length + '→1';
  parent.add(mm);
  return mm;
}

function v16MergeScene(key){
  const S = SCENES[key];
  if (!S || !S.group) return null;
  const g = S.group; g.updateMatrixWorld(true);
  const dyn = new Set();
  ['interactables', 'markers', 'hitMeshes'].forEach(function(f){
    (S[f] || []).forEach(function(o){ dyn.add(o); });
  });
  poiRings.forEach(function(o){ dyn.add(o); });
  riverFoams.forEach(function(x){ if (x && x.m) dyn.add(x.m); });
  if (noonBeam && noonBeam.group) dyn.add(noonBeam.group);
  function inDyn(o){ for (let p = o; p && p !== g; p = p.parent){ if (dyn.has(p)) return true; } return false; }
  function flagged(o){
    for (let p = o; p; p = p.parent){
      const u = p.userData; if (u && (u.interact || u.rig || u.isProxyHit)) return true;
    }
    return false;
  }

  // 顶层子节点快照：可整体淡出的小建筑组（与淡出规则一致：网格数 < 60 且占地 < 9×9）
  const topInfo = new Map();
  const box = new THREE.Box3(), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  g.children.forEach(function(top){
    if (top.isMesh || top.isSprite || top.isPoints || top.isLight){ topInfo.set(top, { ok: false, idx: g.children.indexOf(top) }); return; }
    let cnt = 0, bad = false;
    top.traverse(function(o){
      if (o.isMesh) cnt++;
      const u = o.userData; if (u && (u.interact || u.rig || u.isProxyHit)) bad = true;
      if (dyn.has(o)) bad = true;
    });
    box.setFromObject(top);
    const idx = g.children.indexOf(top);
    if (box.isEmpty()){ topInfo.set(top, { ok: false, idx: idx }); return; }
    box.getSize(size);
    topInfo.set(top, { ok: !bad && cnt < 60 && Math.max(size.x, size.z) < 9, idx: idx });
  });
  // 主角视线走廊：可行走范围外扩 4m、高 0.25~4.6 —— 不碰走廊的静态件永远不会挡住镜头看主角
  const B = S.bounds || { minX: -8, maxX: 8, minZ: -8, maxZ: 8 };
  const corridor = new THREE.Box3(
    new THREE.Vector3(B.minX - 4, 0.25, B.minZ - 4),
    new THREE.Vector3(B.maxX + 4, 4.6, B.maxZ + 4)
  );
  const CELL = 7;

  let before = 0;
  g.traverse(function(o){ if (o.isMesh) before++; });

  // 三级分桶：
  //   g = 小建筑组内按材质合并（整组淡出）  f = 非遮挡件全场景按材质合并（不参与淡出）
  //   c = 可能挡视线的散件按「同父组 + 材质 + 7m 网格」合并（只淡出这一小块）
  const buckets = new Map();
  g.traverse(function(o){
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.visible === false) return;
    if (!v16MatEligible(o.material)) return;
    const G = o.geometry;
    if (!G || !G.attributes || !G.attributes.position || !G.attributes.normal) return;
    if (G.morphAttributes && G.morphAttributes.position) return;
    if (inDyn(o) || flagged(o)) return;
    let top = o; while (top.parent && top.parent !== g) top = top.parent;
    const ti = topInfo.get(top) || { ok: false, idx: -1 };
    const mat = o.material, hex = mat.color.getHexString();
    let tier, unit, bkey, tag;
    if (ti.ok){
      tier = 'g'; unit = top; bkey = 'g|' + ti.idx + '|' + mat.uuid; tag = 'g' + ti.idx + '-' + hex;
    } else {
      box.setFromObject(o); box.getSize(size); box.getCenter(ctr);
      const nonOcc = (box.max.y <= 0.3) || (size.y <= 1.6 && box.max.y <= 2.4) || !box.intersectsBox(corridor);
      if (nonOcc){
        tier = 'f'; unit = g; bkey = 'f|' + mat.uuid; tag = 'flat-' + hex;
      } else {
        const cx = Math.floor((ctr.x + 100) / CELL), cz = Math.floor((ctr.z + 100) / CELL);
        tier = 'c'; unit = top; bkey = 'c|' + ti.idx + '|' + mat.uuid + '|' + cx + '_' + cz;
        tag = 'c' + ti.idx + '-' + hex + '-' + cx + '_' + cz;
      }
    }
    let b = buckets.get(bkey);
    if (!b){ b = { unit: unit, mat: mat, list: [], tier: tier, tag: tag }; buckets.set(bkey, b); }
    b.list.push(o);
  });

  const st = { g: 0, f: 0, c: 0 };
  let mergedBuckets = 0, mergedMeshes = 0;
  buckets.forEach(function(b){
    if (b.list.length < 2) return;
    const mm = v16MergeMeshes(b.list, b.mat, b.unit, b.tag);
    mm.userData.v16Tier = b.tier;
    if (b.tier === 'f') mm.userData.v16SkipFade = true;   // 非遮挡件永不参与淡出；g 级整组淡出；c 级只淡这一小块
    for (let i = 0; i < b.list.length; i++){ const m = b.list[i]; if (m.parent) m.parent.remove(m); }
    mergedBuckets++; mergedMeshes += b.list.length; st[b.tier]++;
  });
  let after = 0;
  g.traverse(function(o){ if (o.isMesh) after++; });
  return { before: before, after: after, saved: before - after, mergedBuckets: mergedBuckets, mergedMeshes: mergedMeshes, tiers: st };
}

function v16MergeAllScenes(){
  const noMerge = /(?:^|[?&])nomerge=1(?:&|$)/.test(location.search || '');
  if (noMerge){ V16_RO.mergeDisabled = true; return; }
  for (const key in SCENES){
    try { V16_RO.merged[key] = v16MergeScene(key); } catch (e) { V16_RO.merged[key] = { error: String(e && e.message || e) }; }
  }
}

/* ---------------- 5. 初始化挂载 + __game.renderOpt ---------------- */
const _v16PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v16PrevInitMainline();
  try { v16MergeAllScenes(); } catch (e) {}
  if (window.__game){
    window.__game.renderOpt = {
      state: function(){
        return {
          shadowEvery: V16_RO.shadowEvery, maxPixelRatio: V16_RO.maxPixelRatio,
          calls: V16_RO.calls, tris: V16_RO.tris, frameMs: +V16_RO.frameMs.toFixed(2),
          fadeCount: V16_RO.fadeCount, lastFade: V16_RO.lastFade.slice(),
          merged: V16_RO.merged, mergeDisabled: !!V16_RO.mergeDisabled
        };
      },
      merged: function(){ return V16_RO.merged; },
      calls: function(){ return V16_RO.calls; },
      tris: function(){ return V16_RO.tris; },
      frameMs: function(){ return V16_RO.frameMs; },
      tickFade: function(){ v16FadeTick(); return { fadeCount: V16_RO.fadeCount, lastFade: V16_RO.lastFade.slice() }; },
      fadeInfo: function(){ return { fadeCount: V16_RO.fadeCount, lastFade: V16_RO.lastFade.slice() }; },
      setShadowEvery: function(n){ V16_RO.shadowEvery = Math.max(1, Math.round(n || 1)); return V16_RO.shadowEvery; },
      shadowEvery: function(){ return V16_RO.shadowEvery; },
      setMaxPixelRatio: function(n){
        V16_RO.maxPixelRatio = Math.max(0.5, Math.min(3, +n || 1.5));
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, V16_RO.maxPixelRatio));
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        return V16_RO.maxPixelRatio;
      },
      mergeScene: v16MergeScene
    };
  }
};
