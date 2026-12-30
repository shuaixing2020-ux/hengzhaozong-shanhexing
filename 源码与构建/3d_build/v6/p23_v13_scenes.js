/* =========================================================
   v1.3 野境 · 人物志 · 七处镇眼 · 模块 B：新场景（5）+ 沙盘节点与路线（5 节点 / 14 路）+ 野地玩法 + 勘验特写（12 处）
   ========================================================= */

/* ---------------- 1. 新路线曲线（14 条） ---------------- */
const V13_ROUTE_KEYS = {};
['gate-dizi', 'market-dizi', 'ravine-dizi', 'library-dizi', 'gate-heisong', 'ravine-heisong', 'danxia-heisong', 'gate-luoyan', 'ravine-luoyan', 'library-luoyan', 'market-hantan', 'ravine-hantan', 'danxia-feidan', 'gate-feidan'].forEach(function(k){ V13_ROUTE_KEYS[k] = 1; V13_ROUTE_KEYS[ROUTES[k].b + '-' + ROUTES[k].a] = 1; });

const _v13BaseGetRouteCurve = getRouteCurve;
getRouteCurve = function(routeKey){
  if (!V13_ROUTE_KEYS[routeKey]) return _v13BaseGetRouteCurve(routeKey);
  const r = ROUTES[routeKey] || ROUTES[getRouteKey.apply(null, routeKey.split('-'))];
  const pA = NODE_MAP_POS[r.a].clone(), pB = NODE_MAP_POS[r.b].clone();
  pA.y = Math.max(pA.y, 0.32); pB.y = Math.max(pB.y, 0.32);
  const dir = pB.clone().sub(pA); dir.y = 0;
  const len = Math.max(0.001, dir.length());
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  const mid0 = pA.clone().add(pB).multiplyScalar(0.5);
  const outSign = (mid0.x * perp.x + mid0.z * perp.z) > 0 ? 1 : -1;
  const bulge = perp.multiplyScalar(outSign * len * 0.14);
  const pts = [
    pA.clone(),
    pA.clone().lerp(pB, 0.30).add(bulge.clone().multiplyScalar(0.85)),
    pA.clone().lerp(pB, 0.50).add(bulge),
    pA.clone().lerp(pB, 0.72).add(bulge.clone().multiplyScalar(0.85)),
    pB.clone()
  ];
  const c = new THREE.CatmullRomCurve3(pts);
  c.userData = { startPt: pts[0].clone(), endPt: pts[pts.length - 1].clone() };
  return c;
};

/* ---------------- 2. 沙盘新增五个节点 ---------------- */
NODE_MAP_POS.dizi = new THREE.Vector3(-6.2, 0.32, -4.6);
NODE_MAP_POS.heisong = new THREE.Vector3(-18.6, 0.32, -12.4);
NODE_MAP_POS.luoyan = new THREE.Vector3(18.8, 0.32, 1.6);
NODE_MAP_POS.hantan = new THREE.Vector3(0.6, 0.32, 13.2);
NODE_MAP_POS.feidan = new THREE.Vector3(-18.6, 0.32, 10.6);

function v13MapNodeBase(g, r1, r2, col){
  mesh(new THREE.CylinderGeometry(r1, r2, 1.0, 10, 2), col || MAT.terrainTeal, 0, 0.5, 0, g);
  mesh(new THREE.CylinderGeometry(r1 * 0.9, r1 * 0.96, 0.16, 12), MAT.terrainLight, 0, 1.08, 0, g);
}
function v13MapNodeHit(g, key, text){
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 6.4, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 3.2; g.add(hit);
  const lab = makeLabel(text, { color: '#233b3a', bg: 'rgba(246,240,222,0.95)', border: '#3f6f73', scale: 0.0112 });
  lab.position.set(0, 5.7, 0); g.add(lab);
  tagMapNode(g, key);
  mapNodeGroups[key] = g;
}

function v13AddMapNodeDizi(){
  const p = NODE_MAP_POS.dizi;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  v13MapNodeBase(g, 3.2, 4.0);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x9c8c70, roughness: 0.92 });
  box(2.5, 0.95, 1.3, wallMat, 0, 1.62, -1.25, g);
  const r1 = createHipRoof(3.1, 1.9, 0.45, 0.5, MAT.roofGrey); r1.position.set(0, 2.1, -1.25); g.add(r1);
  box(2.5, 0.95, 1.1, wallMat, 0, 1.62, 0.95, g);
  const r2 = createHipRoof(3.1, 1.7, 0.42, 0.48, MAT.roofGrey); r2.position.set(0, 2.05, 0.95); g.add(r2);
  // 院中水井 mini
  mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.42, 10), MAT.stoneDark, 1.55, 1.35, 0, g);
  mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 10), MAT.stone, 1.55, 1.58, 0, g);
  g.add(createPine(-2.1, 1.15, 1.4, 0.36, 0.06));
  v13MapNodeHit(g, 'dizi', '外门弟子院');
}
function v13AddMapNodeHeisong(){
  const p = NODE_MAP_POS.heisong;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  v13MapNodeBase(g, 3.2, 4.0, MAT.terrainTeal);
  for (let i = 0; i < 7; i++){
    const a = i / 7 * 6.28, r = 1.0 + (i % 3) * 0.55;
    g.add(createPine(Math.cos(a) * r, 1.12, Math.sin(a) * r * 0.8, 0.55 + (i % 3) * 0.14, (i % 2 ? 1 : -1) * 0.05));
  }
  const mist = makeGlowSprite(0xcfe4e0, 3.2, 0.28); mist.position.set(0, 2.1, 0.4); g.add(mist);
  v13MapNodeHit(g, 'heisong', '黑松林');
}
function v13AddMapNodeLuoyan(){
  const p = NODE_MAP_POS.luoyan;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  v13MapNodeBase(g, 3.0, 3.8, MAT.terrainGreen);
  // 草坡 + 落雁石
  const slope = mesh(new THREE.ConeGeometry(2.3, 1.0, 9), MAT.terrainGreen, 0, 1.45, 0, g);
  slope.rotation.y = 0.4;
  box(1.0, 1.35, 0.6, MAT.rock, 0.5, 2.45, 0.2, g);
  box(0.7, 0.9, 0.5, MAT.rockDark, -0.5, 2.2, -0.1, g);
  // 雁阵
  for (let i = 0; i < 3; i++){
    const b = box(0.34, 0.05, 0.1, MAT.woodDark, -1.4 + i * 0.6, 4.6 + (i % 2) * 0.25, -0.6 + i * 0.2, g); b.rotation.z = 0.3; b.rotation.y = 0.4;
  }
  v13MapNodeHit(g, 'luoyan', '落雁坡');
}
function v13AddMapNodeHantan(){
  const p = NODE_MAP_POS.hantan;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  v13MapNodeBase(g, 3.2, 4.0, MAT.terrainTeal);
  mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.2, 14), MAT.water, 0, 1.2, 0, g);
  // 乌篷船 mini
  const boat = new THREE.Group(); boat.position.set(-0.4, 1.34, 0.2); boat.rotation.y = 0.5; g.add(boat);
  box(1.5, 0.22, 0.5, MAT.woodDark, 0, 0, 0, boat);
  const cab = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.9, 8, 1, false, 0, Math.PI), MAT.woodMid, 0.15, 0.1, 0, boat); cab.rotation.z = Math.PI / 2; cab.rotation.y = Math.PI / 2;
  // 沉钟 mini
  mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.6, 10), MAT.bronze, 1.05, 1.45, -0.5, g);
  const fire = makeGlowSprite(0xffb45a, 1.1, 0.5); fire.position.set(-1.2, 1.6, -0.6); g.add(fire);
  v13MapNodeHit(g, 'hantan', '寒潭渡');
}
function v13AddMapNodeFeidan(){
  const p = NODE_MAP_POS.feidan;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  v13MapNodeBase(g, 3.0, 3.8, MAT.terrainTeal);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6e6658, roughness: 0.95 });
  box(2.4, 1.2, 0.3, wallMat, -0.3, 1.75, -1.0, g);
  box(0.3, 1.2, 1.8, wallMat, -1.45, 1.75, -0.2, g);
  // 塌了半边的屋顶
  const r1 = box(1.5, 0.14, 1.5, MAT.roofGrey, -0.7, 2.6, -0.4, g); r1.rotation.z = 0.28;
  // 残炉 + 余烬
  mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.95, 10), MAT.stoneDark, 0.95, 1.62, 0.2, g);
  const ember = makeGlowSprite(0xff8a3a, 1.8, 0.55); ember.position.set(0.95, 2.15, 0.2); g.add(ember);
  g.add(createPine(-2.0, 1.15, 1.2, 0.32, 0.05));
  v13MapNodeHit(g, 'feidan', '后山废丹房');
}

const _v13BaseBuildMapRoot = buildMapRoot;
buildMapRoot = function(){
  _v13BaseBuildMapRoot();
  if (!mapNodeGroups.dizi) v13AddMapNodeDizi();
  if (!mapNodeGroups.heisong) v13AddMapNodeHeisong();
  if (!mapNodeGroups.luoyan) v13AddMapNodeLuoyan();
  if (!mapNodeGroups.hantan) v13AddMapNodeHantan();
  if (!mapNodeGroups.feidan) v13AddMapNodeFeidan();
  v13EnsureIndirectRoutes();
};

/* 1b. 补齐「转道」虚拟路线：十节点中凡无直达者，按最短两跳合成一条合并路线，避免选到远点时报错 */
function v13EnsureIndirectRoutes(){
  if (window.__v13IndirectDone) return;
  window.__v13IndirectDone = true;
  const keys = Object.keys(NODES);
  function direct(a, b){
    if (ROUTES[a + '-' + b]) return { key: a + '-' + b, r: ROUTES[a + '-' + b], flip: false };
    if (ROUTES[b + '-' + a]) return { key: b + '-' + a, r: ROUTES[b + '-' + a], flip: true };
    return null;
  }
  keys.forEach(function(a){
    keys.forEach(function(b){
      if (a === b || direct(a, b)) return;
      const dist = {}, prev = {}, done = {};
      keys.forEach(function(k){ dist[k] = Infinity; });
      dist[a] = 0;
      for (;;){
        let u = null, best = Infinity;
        keys.forEach(function(k){ if (!done[k] && dist[k] < best){ best = dist[k]; u = k; } });
        if (u === null || u === b) break;
        done[u] = true;
        keys.forEach(function(v){
          if (v === u || done[v]) return;
          const d = direct(u, v); if (!d) return;
          const nd = dist[u] + d.r.dist;
          if (nd < dist[v]){ dist[v] = nd; prev[v] = { u: u, r: d.r }; }
        });
      }
      const hops = []; let cur = b;
      while (cur !== a && prev[cur]){ hops.unshift({ r: prev[cur].r, from: prev[cur].u }); cur = prev[cur].u; }
      if (!hops.length || cur !== a) return;
      let dsum = 0, wmod = 0; const via = [a];
      hops.forEach(function(h){ dsum += h.r.dist; wmod += h.r.terrainMod * h.r.dist; via.push(h.r.a === cur ? h.r.b : h.r.a); cur = via[via.length - 1]; });
      ROUTES[a + '-' + b] = {
        key: a + '-' + b, a: a, b: b, dist: dsum, terrainType: '转道', terrainMod: Math.min(wmod / dsum, -0.15),
        desc: '无直达路，需经' + via.slice(1, -1).map(function(n){ return NODES[n].name; }).join('、') + '中转（合并计程）',
        via: via, indirect: true
      };
    });
  });
}

/* ---------------- 3. 五个新场景 ---------------- */
const V13_SCENES = { dizi: 1, heisong: 1, luoyan: 1, hantan: 1, feidan: 1 };

/* 新 NPC 按行踪登记：id -> [{node, objs, ik, info, pos}] */
const V13_NPC_SPAWNS = {};
function v13RegNpc(node, id, x, z, personOpts, labelTxt, rotY){
  const sc = SCENES[node];
  const p = createPerson(personOpts);
  p.position.set(x, 0, z); p.rotation.y = rotY || 0; sc.group.add(p);
  const h0 = sc.hitMeshes.length, m0 = sc.markers.length, r0 = poiRings.length, i0 = sc.interactables.length;
  registerInteract(node, p, [x, 0, z], [x, 2.55, z], { kind: 'npc', id: id, label: labelTxt, scene: node });
  addCollider(node, x, z, 0.5);
  const objs = [p].concat(sc.hitMeshes.slice(h0)).concat(sc.markers.slice(m0)).concat(sc.interactables.slice(i0)).concat(poiRings.slice(r0));
  const rec = sc.interactById['npc:' + id];
  (V13_NPC_SPAWNS[id] = V13_NPC_SPAWNS[id] || []).push({ node: node, objs: objs, ik: 'npc:' + id, info: rec.info, pos: rec.pos });
}

function buildDiziScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.dizi = { key: 'dizi', group: g, bounds: { minX: -9.5, maxX: 9.5, minZ: -6.4, maxZ: 5.8 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 4.2] };
  const mesa = new THREE.CylinderGeometry(12.6, 16.5, 22, 12, 3); displace(mesa, 0.7);
  mesh(mesa, MAT.terrainTeal, 0, -11.2, -0.4, g, false, true);
  const plat = new THREE.BoxGeometry(20.4, 2.6, 12.6, 8, 2, 5); displace(plat, 0.3, 1.3);
  mesh(plat, MAT.stoneLight, 0, -1.3, -0.3, g, false, true);
  box(18.6, 0.12, 11.0, MAT.stonePave, 0, 0.02, -0.2, g, false, true);
  // 南侧石阶
  for (let i = 0; i < 7; i++) box(4.6, 0.36, 0.62, MAT.stoneLight, 0, -(i + 1) * 0.34, 6.3 + i * 0.6, g);
  // 两排弟子厢房
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x9c8c70, roughness: 0.92 });
  const h1 = createHouse(4.4, 2.3, 2.8, { wallMat: wallMat, roofMat: MAT.roofGrey, plaque: '丙字厢' });
  h1.position.set(-5.2, 0, -3.6); g.add(h1); addCollider('dizi', -5.2, -3.6, 2.7);
  const h2 = createHouse(4.4, 2.3, 2.8, { wallMat: wallMat, roofMat: MAT.roofGrey, plaque: '丁字厢' });
  h2.position.set(5.2, 0, -3.6); g.add(h2); addCollider('dizi', 5.2, -3.6, 2.7);
  // 晾衣绳与旧青袍
  [-3.2, -0.4].forEach(function(x){ box(0.1, 1.9, 0.1, MAT.woodDark, x, 0.95, 3.9, g); addCollider('dizi', x, 3.9, 0.3); });
  box(3.0, 0.04, 0.04, MAT.woodMid, -1.8, 1.85, 3.9, g);
  [0, 1, 2].forEach(function(i){
    const cloth = box(0.52, 0.8, 0.05, i === 1 ? MAT.paper : new THREE.MeshStandardMaterial({ color: 0x51707a, roughness: 0.9 }), -2.7 + i * 0.82, 1.42, 3.9, g);
    cloth.rotation.z = (i - 1) * 0.06;
  });
  // 水井（七眼线索）
  const wellG = new THREE.Group(); wellG.position.set(3.4, 0, 1.0); g.add(wellG);
  mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.72, 12), MAT.stoneDark, 0, 0.36, 0, wellG);
  mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.1, 12), MAT.stone, 0, 0.76, 0, wellG);
  mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 12), MAT.water, 0, 0.62, 0, wellG);
  box(0.1, 1.6, 0.1, MAT.woodDark, -0.95, 0.8, 0, wellG); box(0.1, 1.6, 0.1, MAT.woodDark, 0.95, 0.8, 0, wellG);
  box(2.1, 0.1, 0.1, MAT.woodDark, 0, 1.58, 0, wellG);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), MAT.woodMid, 0.1, 1.1, 0, wellG);
  registerInteract('dizi', wellG, [3.4, 0, 1.0], [3.4, 2.7, 1.0], { kind: 'poi', id: 'dizi_well', label: '院中水井', scene: 'dizi' });
  addCollider('dizi', 3.4, 1.0, 1.15);
  // 演武木桩
  [[-1.6, -1.4], [-0.6, -1.9]].forEach(function(p){
    mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8), MAT.woodMid, p[0], 0.75, p[1], g);
    box(0.7, 0.1, 0.1, MAT.woodDark, p[0], 1.05, p[1], g);
    addCollider('dizi', p[0], p[1], 0.3);
  });
  // 灶棚（邋遢张）
  box(2.2, 0.14, 1.5, MAT.roofGrey, 6.6, 1.9, 2.8, g).rotation.z = -0.06;
  [-2.9, -4.1].forEach(function(dx){ box(0.1, 1.9, 0.1, MAT.woodDark, 6.6 + dx + 3.5, 0.95, 2.1, g); });
  mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.4, 10), MAT.ironRust, 6.9, 0.22, 3.1, g);
  addCollider('dizi', 6.9, 3.1, 0.6);
  // 石灯与树
  const sl1 = createStoneLantern(0.8, 4, true); sl1.position.set(-8.0, 0, 4.4); g.add(sl1); addCollider('dizi', -8.0, 4.4, 0.5);
  g.add(createPine(8.2, 0, 4.2, 0.62, -0.05)); addCollider('dizi', 8.2, 4.2, 0.5);
  g.add(createPine(-8.4, 0, 0.8, 0.68, 0.06)); addCollider('dizi', -8.4, 0.8, 0.5);
  // NPC
  v13RegNpc('dizi', 'azhi', -3.6, 1.6, { robe: 0x3f6b5a, trim: 0xd8b15c, hat: 'none', pack: true, scale: 0.94 }, '采药弟子·阿芷', 0.5);
  v13RegNpc('dizi', 'lazhiang', 5.2, 2.6, { robe: 0x7a6a4c, trim: 0x9c7b45, hat: 'none', pack: false, scale: 1.0 }, '厨下杂役·邋遢张', -0.4);
  v13RegNpc('dizi', 'hantieyi', -0.9, -0.9, { robe: 0x3a4a52, trim: 0xb9b3a0, hat: 'none', pack: false, scale: 1.1 }, '武执事·韩铁衣', 0.2);
  v13RegNpc('dizi', 'wuer', 1.4, 3.3, { robe: 0x5c4a6a, trim: 0xc9a45c, hat: 'none', pack: true, scale: 0.96 }, '包打听·吴二', -0.5);
  // 小满夜里回院
  v13RegNpc('dizi', 'xiaoman', -7.2, 2.6, { robe: 0x55606a, trim: 0x9aa0a6, hat: 'none', pack: false, scale: 0.86 }, '药童·小满', 0.6);
  buildWalkPlane('dizi', 18.6, 11.0);
}

function buildHeisongScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.heisong = { key: 'heisong', group: g, bounds: { minX: -9.2, maxX: 9.2, minZ: -6.8, maxZ: 6.4 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 4.8] };
  const mesa = new THREE.CylinderGeometry(13.4, 18, 26, 12, 3); displace(mesa, 0.9);
  mesh(mesa, MAT.terrainTeal, 0, -13.2, -0.4, g, false, true);
  const plat = new THREE.BoxGeometry(20.6, 3.2, 14.2, 8, 2, 5); displace(plat, 0.42, 1.6);
  mesh(plat, new THREE.MeshStandardMaterial({ color: 0x33544a, roughness: 0.98, flatShading: true }), 0, -1.62, -0.3, g, false, true);
  box(17.6, 0.1, 11.4, new THREE.MeshStandardMaterial({ color: 0x3d5c4a, roughness: 0.98 }), 0, 0.02, -0.2, g, false, true);
  // 黑松群（两排 + 后景）
  const pinePos = [[-7.4, -4.6, 1.5], [-4.2, -5.2, 1.7], [0.8, -5.4, 1.5], [4.8, -5.0, 1.8], [8.0, -3.6, 1.3], [-7.8, 1.6, 1.2], [7.8, 2.6, 1.4], [4.6, 4.6, 1.0], [-4.4, 4.2, 1.05]];
  pinePos.forEach(function(p){ g.add(createPine(p[0], 0, p[1], p[2], (p[0] < 0 ? 1 : -1) * 0.04)); addCollider('heisong', p[0], p[1], 0.55 + p[2] * 0.2); });
  // 老松钉（七眼线索）
  const pineG = new THREE.Group(); pineG.position.set(-2.2, 0, -2.4); g.add(pineG);
  const trunk = mesh(new THREE.CylinderGeometry(0.62, 0.86, 5.2, 9, 3), MAT.trunk, 0, 2.6, 0, pineG); displace(trunk.geometry, 0.12);
  mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.6, 6), MAT.trunk, 0.9, 3.6, 0.2, pineG).rotation.z = -0.9;
  [[0, 5.4, 2.6], [-1.3, 4.9, 1.6], [1.2, 4.5, 1.4]].forEach(function(c){ mesh(new THREE.SphereGeometry(c[2], 9, 6), MAT.pineDark, c[0], c[1], 0, pineG).scale.set(1, 0.55, 1); });
  // 老松钉：树干上打入的一枚旧铁钉 + 一截油绳
  const nail = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6), MAT.ironRust, 0, 1.9, 0.66, pineG); nail.rotation.x = Math.PI / 2;
  box(0.16, 0.1, 0.3, MAT.woodDark, 0, 1.92, 0.9, pineG);
  const rope = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 }), 0, 1.55, 0.86, pineG); rope.rotation.z = 0.35;
  registerInteract('heisong', pineG, [-2.2, 0, -2.4], [-2.2, 4.9, -2.4], { kind: 'poi', id: 'heisong_pine', label: '老松钉', scene: 'heisong' });
  addCollider('heisong', -2.2, -2.4, 1.0);
  // 茯苓坡（采集点 1）
  const fulG = new THREE.Group(); fulG.position.set(4.2, 0, -1.2); g.add(fulG);
  for (let i = 0; i < 3; i++){
    const root = mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.5, 7), MAT.trunk, -0.7 + i * 0.7, 0.24, (i % 2) * 0.4, fulG); root.rotation.z = 0.5 - i * 0.4;
  }
  const fglow = makeGlowSprite(0xd8c48a, 1.6, 0.32); fglow.position.set(0, 0.55, 0); fulG.add(fglow);
  registerInteract('heisong', fulG, [4.2, 0, -1.2], [4.2, 2.2, -1.2], { kind: 'poi', id: 'heisong_fuling', label: '茯苓坡', scene: 'heisong' });
  addCollider('heisong', 4.2, -1.2, 0.9);
  // 松针药丛（采集点 2）
  const herbG = new THREE.Group(); herbG.position.set(-4.8, 0, 1.8); g.add(herbG);
  for (let i = 0; i < 6; i++){
    const a = i * 1.05, r = 0.3 + (i % 3) * 0.16;
    mesh(new THREE.ConeGeometry(0.14, 0.5, 5), MAT.herb, Math.cos(a) * r, 0.25, Math.sin(a) * r, herbG).rotation.z = Math.cos(a) * 0.3;
  }
  registerInteract('heisong', herbG, [-4.8, 0, 1.8], [-4.8, 1.9, 1.8], { kind: 'poi', id: 'heisong_pineherb', label: '松针药丛', scene: 'heisong' });
  // 雾带贴片（静景）
  [[-6.4, 0.9, -1.0], [1.2, 0.7, 2.6], [6.0, 1.1, -3.4]].forEach(function(p){ const m = makeGlowSprite(0xcfe4e0, 4.2, 0.22); m.position.set(p[0], p[1], p[2]); g.add(m); });
  // NPC：哑婆 + 午后的阿芷
  v13RegNpc('heisong', 'yapo', 1.6, 2.0, { robe: 0x6f6a5c, trim: 0x8a6f3c, hat: 'jin', pack: false, scale: 0.95 }, '守林哑婆', 0.3);
  v13RegNpc('heisong', 'azhi', 3.6, 2.6, { robe: 0x3f6b5a, trim: 0xd8b15c, hat: 'none', pack: true, scale: 0.94 }, '采药弟子·阿芷', -0.4);
  buildWalkPlane('heisong', 17.6, 11.4);
}

function buildLuoyanScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.luoyan = { key: 'luoyan', group: g, bounds: { minX: -8.8, maxX: 8.8, minZ: -6.0, maxZ: 5.8 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 4.6] };
  const mesa = new THREE.CylinderGeometry(12.4, 17, 24, 12, 3); displace(mesa, 0.8);
  mesh(mesa, MAT.terrainTeal, 0, -12.2, -0.4, g, false, true);
  // 草坡：两层平台
  const plat = new THREE.BoxGeometry(19.6, 2.8, 12.4, 8, 2, 5); displace(plat, 0.36, 1.4);
  mesh(plat, MAT.terrainGreen, 0, -1.4, -0.2, g, false, true);
  const upper = new THREE.CylinderGeometry(5.6, 7.4, 1.1, 10, 2); displace(upper, 0.22);
  mesh(upper, MAT.terrainLight, -0.4, 0.55, -3.6, g, false, true);
  box(17.4, 0.1, 10.6, new THREE.MeshStandardMaterial({ color: 0x6f8f6a, roughness: 0.98 }), 0, 0.02, -0.1, g, false, true);
  // 落雁石（七眼线索）
  const stoneG = new THREE.Group(); stoneG.position.set(-2.0, 0, -2.6); g.add(stoneG);
  const st1 = box(2.4, 3.4, 1.3, MAT.rock, 0, 1.7, 0, stoneG); st1.rotation.y = 0.25; st1.rotation.z = 0.05;
  const st2 = box(1.3, 1.9, 1.0, MAT.rockDark, 1.4, 0.95, 0.4, stoneG); st2.rotation.y = -0.2;
  // 石上的箭孔（三支断箭）
  [-0.6, 0, 0.5].forEach(function(dx, i){ const arrow = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5), MAT.woodMid, dx, 2.1 + (i % 2) * 0.5, 0.62, stoneG); arrow.rotation.x = 1.1; arrow.rotation.z = dx * 0.4; });
  const eyeMark = mesh(new THREE.RingGeometry(0.2, 0.3, 14), new THREE.MeshBasicMaterial({ color: 0x2a231a, side: THREE.DoubleSide }), -0.75, 1.2, 0.68, stoneG);
  registerInteract('luoyan', stoneG, [-2.0, 0, -2.6], [-2.0, 4.4, -2.6], { kind: 'poi', id: 'luoyan_stone', label: '落雁石', scene: 'luoyan' });
  addCollider('luoyan', -2.0, -2.6, 2.1);
  // 坡上药畦（采集点 1）
  const herbG = new THREE.Group(); herbG.position.set(3.8, 0, -1.6); g.add(herbG);
  for (let i = 0; i < 5; i++){
    const a = i * 1.25;
    const blade = mesh(new THREE.ConeGeometry(0.07, 0.72, 4), new THREE.MeshStandardMaterial({ color: 0x8a9a52, roughness: 0.9 }), Math.cos(a) * 0.42, 0.36, Math.sin(a) * 0.42, herbG);
    blade.rotation.z = Math.cos(a) * 0.5; blade.rotation.x = Math.sin(a) * 0.5;
  }
  registerInteract('luoyan', herbG, [3.8, 0, -1.6], [3.8, 1.9, -1.6], { kind: 'poi', id: 'luoyan_herb', label: '坡上药畦', scene: 'luoyan' });
  // 雁栖灌木（采集点 2）
  const bushG = new THREE.Group(); bushG.position.set(-4.6, 0, 2.0); g.add(bushG);
  [[0, 0.5, 0, 0.7], [0.68, 0.42, 0.2, 0.55], [-0.6, 0.4, -0.2, 0.52]].forEach(function(s){ mesh(new THREE.SphereGeometry(s[3], 8, 6), MAT.grass, s[0], s[1], s[2], bushG).scale.set(1, 0.8, 1); });
  registerInteract('luoyan', bushG, [-4.6, 0, 2.0], [-4.6, 1.9, 2.0], { kind: 'poi', id: 'luoyan_bush', label: '雁栖灌木', scene: 'luoyan' });
  // 猎户箭棚
  box(2.0, 0.1, 1.4, MAT.roofGrey, 5.8, 1.8, 2.4, g).rotation.z = 0.08;
  [-1, 1].forEach(function(s){ box(0.1, 1.8, 0.1, MAT.woodDark, 5.8 + s * 0.85, 0.9, 2.0, g); box(0.1, 1.7, 0.1, MAT.woodDark, 5.8 + s * 0.85, 0.85, 2.8, g); });
  addCollider('luoyan', 5.8, 2.4, 1.1);
  // 风旗
  box(0.08, 3.0, 0.08, MAT.woodDark, -7.4, 1.5, 3.4, g);
  const flag = box(0.9, 0.5, 0.04, MAT.red, -6.9, 2.7, 3.4, g); flag.rotation.z = -0.1;
  g.add(createPine(7.6, 0, -0.8, 0.66, -0.06)); addCollider('luoyan', 7.6, -0.8, 0.5);
  g.add(createPine(-7.6, 0, -0.4, 0.6, 0.05)); addCollider('luoyan', -7.6, -0.4, 0.5);
  v13RegNpc('luoyan', 'laonie', 1.4, 1.6, { robe: 0x9a7b55, trim: 0x6b4a2a, hat: 'douli', pack: true, scale: 0.98 }, '猎户·老聂', -0.3);
  buildWalkPlane('luoyan', 17.4, 10.6);
}

function buildHantanScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.hantan = { key: 'hantan', group: g, bounds: { minX: -8.8, maxX: 8.8, minZ: -5.8, maxZ: 5.6 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 4.0] };
  const mesa = new THREE.CylinderGeometry(12.6, 17, 26, 12, 3); displace(mesa, 0.8);
  mesh(mesa, MAT.terrainTeal, 0, -13.2, -0.4, g, false, true);
  const plat = new THREE.BoxGeometry(20.2, 2.6, 13.4, 8, 2, 5); displace(plat, 0.32, 1.3);
  mesh(plat, MAT.stone, 0, -1.3, -0.4, g, false, true);
  // 石岸与水面（北半为水）
  box(18.8, 0.12, 5.0, MAT.stonePave, 0, 0.03, 2.9, g, false, true);
  box(18.8, 0.1, 6.8, new THREE.MeshStandardMaterial({ color: 0x24444e, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.92 }), 0, 0.02, -2.3, g, false, true);
  const ripple = makeGlowSprite(0x7ab8c0, 5.2, 0.16); ripple.position.set(-1.2, 0.35, -2.6); g.add(ripple);
  // 白石岸沿
  for (let i = 0; i < 7; i++) box(2.3, 0.5, 0.5, MAT.stoneLight, -8.0 + i * 2.7, 0.25, 1.15, g);
  // 木栈桥
  const bridge = new THREE.Group(); bridge.position.set(0.2, 0, 1.0); g.add(bridge);
  [0, 1, 2, 3].forEach(function(i){ box(2.2, 0.12, 0.62, MAT.woodMid, 0, 0.16, -i * 0.72, bridge); });
  [[-1.0, 0.4, -2.2], [1.0, 0.4, -2.2], [-1.0, 0.4, -0.4], [1.0, 0.4, -0.4]].forEach(function(p){ box(0.12, 1.2, 0.12, MAT.woodDark, p[0], p[1] - 0.3, p[2], bridge); });
  // 乌篷船
  const boat = new THREE.Group(); boat.position.set(3.8, 0.06, -1.4); boat.rotation.y = 0.5; g.add(boat);
  box(3.0, 0.44, 1.0, MAT.woodDark, 0, 0.22, 0, boat);
  const cab = mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.7, 10, 1, false, 0, Math.PI), MAT.roofGrey, 0.1, 0.44, 0, boat); cab.rotation.z = Math.PI / 2; cab.rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 5), MAT.woodMid, -1.75, 0.9, 0.1, boat).rotation.z = 0.3;
  // 沉钟（七眼线索）
  const bellG = new THREE.Group(); bellG.position.set(-2.4, 0, -2.4); g.add(bellG);
  mesh(new THREE.CylinderGeometry(0.78, 1.0, 1.5, 12, 1, true), MAT.bronze, 0, 0.72, 0, bellG);
  mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.16, 12), MAT.bronze, 0, 1.5, 0, bellG);
  mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 12), MAT.bronze, 0, 1.78, 0, bellG).rotation.x = Math.PI / 2;
  const bellRope = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), new THREE.MeshStandardMaterial({ color: 0x2f5d7a, roughness: 0.9 }), 0.25, 1.9, 0.1, bellG); bellRope.rotation.z = -0.5;
  const bglow = makeGlowSprite(0x6fc0c8, 2.2, 0.24); bglow.position.set(0, 1.2, 0); bellG.add(bglow);
  registerInteract('hantan', bellG, [-2.4, 0, -2.4], [-2.4, 3.2, -2.4], { kind: 'poi', id: 'hantan_bell', label: '潭心沉钟', scene: 'hantan' });
  // 寒潭藕（采集点 1）
  const lotusG = new THREE.Group(); lotusG.position.set(-5.4, 0, -0.7); g.add(lotusG);
  for (let i = 0; i < 5; i++){
    const a = i * 1.26;
    mesh(new THREE.CircleGeometry(0.35, 10), MAT.grass, Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.35, lotusG).rotation.x = -Math.PI / 2;
  }
  mesh(new THREE.ConeGeometry(0.13, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xd8a8b8, roughness: 0.8 }), 0.2, 0.28, 0, lotusG);
  registerInteract('hantan', lotusG, [-5.4, 0, -0.7], [-5.4, 1.8, -0.7], { kind: 'poi', id: 'hantan_lotus', label: '潭边寒藕', scene: 'hantan' });
  // 浮萍药丛（采集点 2）
  const weedG = new THREE.Group(); weedG.position.set(5.6, 0, 0.5); g.add(weedG);
  for (let i = 0; i < 6; i++){
    const a = i * 1.0;
    mesh(new THREE.SphereGeometry(0.16, 6, 5), MAT.herb, Math.cos(a) * 0.42, 0.16, Math.sin(a) * 0.28, weedG).scale.set(1, 0.5, 1);
  }
  registerInteract('hantan', weedG, [5.6, 0, 0.5], [5.6, 1.7, 0.5], { kind: 'poi', id: 'hantan_weed', label: '浮萍药丛', scene: 'hantan' });
  // 渡口灯柱 ×2（灯笼）
  g.add(createHangingLantern(-3.6, 2.3, 2.4, true, 0.9));
  box(0.12, 2.6, 0.12, MAT.woodDark, -3.9, 1.3, 2.4, g); addCollider('hantan', -3.9, 2.4, 0.3);
  g.add(createHangingLantern(3.2, 2.3, 2.3, true, 0.9));
  box(0.12, 2.6, 0.12, MAT.woodDark, 3.5, 1.3, 2.3, g); addCollider('hantan', 3.5, 2.3, 0.3);
  addCollider('hantan', -2.4, -2.4, 1.15);
  g.add(createPine(-7.8, 0, 3.6, 0.68, 0.05)); addCollider('hantan', -7.8, 3.6, 0.5);
  g.add(createPine(7.9, 0, 3.2, 0.6, -0.05)); addCollider('hantan', 7.9, 3.2, 0.5);
  v13RegNpc('hantan', 'amei', 0.9, 1.7, { robe: 0x35577a, trim: 0x9fb7c9, hat: 'none', pack: false, scale: 0.96 }, '船娘·阿湄', -0.2);
  buildWalkPlane('hantan', 18.8, 10.6);
}

function buildFeidanScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.feidan = { key: 'feidan', group: g, bounds: { minX: -9.2, maxX: 9.2, minZ: -6.2, maxZ: 5.6 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 4.4] };
  const mesa = new THREE.CylinderGeometry(13.0, 17.5, 26, 12, 3); displace(mesa, 0.9);
  mesh(mesa, MAT.terrainTeal, 0, -13.2, -0.4, g, false, true);
  const plat = new THREE.BoxGeometry(20.4, 3.0, 13.2, 8, 2, 5); displace(plat, 0.4, 1.5);
  mesh(plat, new THREE.MeshStandardMaterial({ color: 0x5c5850, roughness: 0.98, flatShading: true }), 0, -1.5, -0.3, g, false, true);
  box(18.4, 0.1, 11.0, new THREE.MeshStandardMaterial({ color: 0x4a4740, roughness: 0.98 }), 0, 0.02, -0.2, g, false, true);
  // 废丹房残墙：断壁三四截
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x6e6658, roughness: 0.95 });
  const brickDark = new THREE.MeshStandardMaterial({ color: 0x4f4a40, roughness: 0.98 });
  box(6.4, 3.2, 0.5, brickMat, -3.4, 1.6, -4.6, g); addCollider('feidan', -3.4, -4.6, 0.9);
  box(0.5, 3.0, 4.6, brickMat, -6.6, 1.5, -2.4, g); addCollider('feidan', -6.6, -2.4, 2.4);
  box(2.2, 1.6, 0.5, brickDark, -0.4, 0.8, -4.6, g).rotation.z = 0.12;
  // 塌了半边的屋顶斜搭在墙上
  const roofSlab = box(5.4, 0.16, 3.4, MAT.roofGrey, -4.4, 3.1, -3.0, g); roofSlab.rotation.x = 0.42; roofSlab.rotation.z = -0.08;
  box(0.24, 2.2, 0.24, MAT.woodDark, -1.8, 1.1, -3.2, g); addCollider('feidan', -1.8, -3.2, 0.4);
  // 残炉（七眼线索）
  const stoveG = new THREE.Group(); stoveG.position.set(-1.6, 0, -1.6); g.add(stoveG);
  mesh(new THREE.CylinderGeometry(1.0, 1.32, 1.55, 12), MAT.stoneDark, 0, 0.78, 0, stoveG);
  mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.16, 12), MAT.stone, 0, 1.62, 0, stoveG);
  // 炉口缺口（露赤光）
  const glow = makeGlowSprite(0xff8535, 2.4, 0.5); glow.position.set(0.2, 1.0, 1.12); stoveG.add(glow);
  mesh(new THREE.BoxGeometry(0.8, 0.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xff7a2a }), 0.2, 0.8, 1.16, stoveG);
  const emberLight = new THREE.PointLight(0xff7a35, 5, 11, 2); emberLight.position.set(0.2, 1.2, 1.4); stoveG.add(emberLight);
  // 炉台与暗格
  box(1.6, 0.5, 1.1, MAT.stoneDark, 1.9, 0.25, 1.2, stoveG);
  box(0.5, 0.3, 0.06, MAT.woodDark, 1.9, 0.3, 1.78, stoveG);
  // 炉脚三个矮支墩
  [0, 2.1, 4.2].forEach(function(a){ box(0.24, 0.3, 0.24, MAT.stone, Math.cos(a) * 1.2, 0.15, Math.sin(a) * 1.2, stoveG); });
  registerInteract('feidan', stoveG, [-1.6, 0, -1.6], [-1.6, 3.3, -1.6], { kind: 'poi', id: 'feidan_stove', label: '废丹房残炉', scene: 'feidan' });
  addCollider('feidan', -1.6, -1.6, 2.0);
  // 火丹渣堆（采集点 1）
  const slagG = new THREE.Group(); slagG.position.set(3.9, 0, -1.8); g.add(slagG);
  [[0, 0.22, 0, 0.62], [0.55, 0.16, 0.25, 0.42], [-0.5, 0.15, -0.2, 0.4]].forEach(function(s){ mesh(new THREE.SphereGeometry(s[3], 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a322c, roughness: 1 }), s[0], s[1], s[2], slagG).scale.set(1, 0.55, 1); });
  const slagGlow = makeGlowSprite(0xff9a4a, 1.2, 0.3); slagGlow.position.set(0, 0.4, 0); slagG.add(slagGlow);
  registerInteract('feidan', slagG, [3.9, 0, -1.8], [3.9, 1.9, -1.8], { kind: 'poi', id: 'feidan_slag', label: '火丹渣堆', scene: 'feidan' });
  // 墙根药圃（采集点 2）
  const herbG = new THREE.Group(); herbG.position.set(-6.6, 0, 1.8); g.add(herbG);
  for (let i = 0; i < 5; i++){
    mesh(new THREE.ConeGeometry(0.1, 0.46, 5), MAT.herb, -0.4 + i * 0.2, 0.23, (i % 2) * 0.2 - 0.1, herbG);
  }
  registerInteract('feidan', herbG, [-6.6, 0, 1.8], [-6.6, 1.7, 1.8], { kind: 'poi', id: 'feidan_herb', label: '墙根药圃', scene: 'feidan' });
  // 碎瓦堆
  for (let i = 0; i < 5; i++){ const t = box(0.6, 0.1, 0.4, i % 2 ? brickMat : brickDark, 2.6 + i * 0.4, 0.08 + (i % 2) * 0.06, 2.9 - i * 0.2, g); t.rotation.y = i * 0.7; }
  g.add(createPine(7.4, 0, 2.2, 0.7, -0.06)); addCollider('feidan', 7.4, 2.2, 0.5);
  g.add(createPine(-8.0, 0, -0.6, 0.62, 0.05)); addCollider('feidan', -8.0, -0.6, 0.5);
  v13RegNpc('feidan', 'banlong', 1.8, 1.4, { robe: 0x5a4a3c, trim: 0x3a2e24, hat: 'none', pack: false, beard: true, scale: 0.92 }, '守炉人·半聋老头', -0.3);
  v13RegNpc('feidan', 'xiaoman', 3.4, 2.4, { robe: 0x55606a, trim: 0x9aa0a6, hat: 'none', pack: false, scale: 0.86 }, '药童·小满', 0.5);
  buildWalkPlane('feidan', 18.4, 11.0);
}

const _v13BaseBuildRavineScenes = buildRavineScene;
buildRavineScene = function(){
  _v13BaseBuildRavineScenes();
  buildDiziScene();
  buildHeisongScene();
  buildLuoyanScene();
  buildHantanScene();
  buildFeidanScene();
};

/* ---------------- 4. 人物按时辰行踪 ---------------- */
const V13_SCHED = { lastMin: -1, lastWhere: {} };
function v13MinOfDay(min){
  const t = (min === undefined) ? state.totalMinutes : min;
  return ((t % 1440) + 1440) % 1440;
}
function v13NpcNode(id, min){
  const n = V13_NPCS[id]; if (!n) return null;
  const m = v13MinOfDay(min);
  if (n.away){
    for (let i = 0; i < n.away.length; i++){
      const a = n.away[i];
      if (m >= a.from && m < a.to) return a.node;
    }
  }
  return n.place;
}
function v13ApplySchedule(force){
  if (!V13_NPC_SPAWNS.azhi) return;
  let changed = false;
  Object.keys(V13_NPC_SPAWNS).forEach(function(id){
    const where = v13NpcNode(id);
    if (!force && V13_SCHED.lastWhere[id] === where) return;
    V13_SCHED.lastWhere[id] = where; changed = true;
    V13_NPC_SPAWNS[id].forEach(function(sp){
      const on = (sp.node === where);
      sp.objs.forEach(function(o){ o.visible = on; });
      if (on) SCENES[sp.node].interactById[sp.ik] = { info: sp.info, pos: sp.pos };
      else delete SCENES[sp.node].interactById[sp.ik];
    });
  });
  if (changed && typeof state !== 'undefined' && state.mode === 'scene'){
    try { renderRightPanel(); } catch (e) {}
  }
}
/* 时辰行踪表（给人物志与“打听”用） */
function v13WhereText(id){
  const n = V13_NPCS[id]; if (!n) return '';
  const w = v13NpcNode(id);
  return (NODES[w] ? NODES[w].name : w) + '（' + v13ShiftText(id) + '）';
}
function v13ShiftText(id){
  const n = V13_NPCS[id];
  if (!n.away || !n.away.length) return '终日在此';
  return n.away.map(function(a){ return '每日 ' + String(Math.floor(a.from / 60)).padStart(2, '0') + ':00–' + String(Math.floor(a.to / 60)).padStart(2, '0') + ':00 在' + NODES[a.node].name; }).join('；') + '；其余时辰在' + NODES[n.place].name;
}

/* ---------------- 5. 野地玩法：采集 / 时辰天象加成 / 迷路 / 途中事件 ---------------- */
function v13WildBonusActive(node){
  const w = V13_WILD_NODES[node]; if (!w || !w.bonus) return null;
  const m = v13MinOfDay();
  const b = w.bonus;
  if (m >= b.from && m < b.to && (b.weather === 'any' || state.weather === b.weather)) return b;
  return null;
}

const V13_GATHER_DEF = {
  heisong_fuling:   { node: 'heisong', label: '茯苓坡', item: 'item_fuling', intro: '老松根下的土松而油润，鼓起一个个小包——底下埋着的茯苓少说长了百年。' },
  heisong_pineherb: { node: 'heisong', label: '松针药丛', item: 'herb_sanyin', intro: '松针底下压着一丛三阴草，叶背泛着银灰，正是采的时候。' },
  luoyan_herb:      { node: 'luoyan', label: '坡上药畦', item: 'item_luoyan_grass', intro: '风口上的细叶草贴着地皮长，一丛丛像被风梳过。' },
  luoyan_bush:      { node: 'luoyan', label: '雁栖灌木', item: 'herb_sanyin', intro: '灌木枝桠间挂着几簇嫩叶，虫眼少，掐下来汁水足。' },
  hantan_lotus:     { node: 'hantan', label: '潭边寒藕', item: 'item_lotus', intro: '浅水边的荷叶底下，淤泥里拱起一截截白胖的藕节。' },
  hantan_weed:      { node: 'hantan', label: '浮萍药丛', item: 'herb_chen', intro: '浮萍间缠着几缕药草，漂在水面上随波打转，闻着有股苦香。' },
  feidan_slag:      { node: 'feidan', label: '火丹渣堆', item: 'item_huodan_zha', intro: '炉渣堆成个小包，扒开表层，里头还红着，余温烫手。' },
  feidan_herb:      { node: 'feidan', label: '墙根药圃', item: 'herb_sanyin', intro: '断墙根下的药苗没人管，倒长得比别处壮。' }
};

function v13GatherInteract(info){
  const id = info.id, d = V13_GATHER_DEF[id];
  if (!d) return;
  const today = Math.floor(state.totalMinutes / 1440);
  const key = id;
  const bonus = v13WildBonusActive(d.node);
  const actions = [{
    label: '动手采（20 分钟）', min: 20,
    run: function(){
      if (state.v13.gathered[key] === today) return '<p>这一处今日已经采过了，药苗也要喘口气——明日再来。</p>';
      state.v13.gathered[key] = today;
      let n = 1;
      let extraTxt = '';
      if (bonus && Math.random() < 0.15){ n = 2; extraTxt = '　<b style="color:#8fd0a5;">[' + bonus.txt + ' · 多得一份]</b>'; }
      bagAdd(d.item, n);
      return '<p>采得 <b style="color:#f0cd7d;">' + ITEMS[d.item].name + ' ×' + n + '</b>。' + extraTxt + '</p>';
    }
  }];
  openTalk(d.label, NODES[d.node].name + ' · 野地采集点' + (bonus ? '　' + bonus.txt : ''), '<p>' + d.intro + '</p>', actions);
}

/* 途中事件（4 条野地专属） */
Object.assign(TRAVEL_EVENTS, {
  v13_mist: {
    title: '途中 · 林间起雾',
    text: '脚下的路忽然埋进一片白雾里，三步外就看不清树影。雾里隐约有松枝被风拨动的声音，分不清是风，还是有人。',
    options: [
      { label: '停下辨认方向，等雾薄些再走（+20 分钟）', min: 20, act: function(){ return '你在雾里站定了，等了一刻多钟，雾终于薄了些；再走时脚下踏实多了。'; } },
      { label: '硬着头皮照原路走（不加时，湿了衣袍）', min: 0, act: function(){ state.stats.hp = clamp(state.stats.hp - 2, 1, 100); return '你穿雾而行，袍角被露水打得透湿，脚下还滑了一跤（气血 −2）。'; } }
    ]
  },
  v13_herb_find: {
    title: '途中 · 路旁药苗',
    text: '路边石缝里探出一株带着露水的药苗，叶色青翠，一看就是刚冒头没几日。',
    options: [
      { label: '停下细采（+10 分钟，得一株三阴草）', min: 10, act: function(){ bagAdd('herb_sanyin', 1); return '你小心拨开碎石，把药苗连根带土起出来（得鲜采三阴草 ×1）。'; } },
      { label: '赶路要紧，不采', min: 0, act: function(){ return '你瞥了一眼，脚下没停——山里的药苗年年都有。'; } }
    ]
  },
  v13_trader: {
    title: '途中 · 游方货郎',
    text: '一个挑着担子的游方货郎从对面过来，担头挂着各色符纸与丹瓶：“客官，新到的黄表符纸，两文一张！”',
    options: [
      { label: '买两张符纸（−4 灵钱，得黄表符纸 ×2）', min: 5, act: function(){ if ((state.money || 0) < 4) return '你把衣袋摸了个遍，灵钱不够，只好讪讪把手收回来。'; state.money -= 4; bagAdd('mat_paper', 2); return '你挑了四张成色不错的符纸（灵钱 −4，黄表符纸 ×2）。'; } },
      { label: '摆手不要，继续赶路', min: 0, act: function(){ return '你摆摆手，货郎也不纠缠，挑着担子晃晃悠悠走远了。'; } }
    ]
  },
  v13_raven: {
    title: '途中 · 老鸦绕树',
    text: '一群老鸦绕着路旁一棵老树盘旋，叫声嘈杂，像是树下有什么东西惊着了它们。',
    options: [
      { label: '拨开草丛看一眼（+10 分钟）', min: 10, act: function(){ state.stats.sp = clamp(state.stats.sp + 5, 0, 100); return '草丛里只有几根山鸡毛与一枚磨圆的石头——不过这么一停一看，心神反倒清明了些（神识 +5）。'; } },
      { label: '不理会，加快脚步', min: 0, act: function(){ return '你抬头看了一眼，老鸦还在绕树飞，脚下没停。'; } }
    ]
  }
});

const _v13BaseStartTravel = startTravel;
startTravel = function(to, immediate){
  const r = _v13BaseStartTravel.apply(this, arguments);
  if (state.travel && state.travel.running && V13_WILD_NODES[to]){
    const keys = ['v13_mist', 'v13_herb_find', 'v13_trader', 'v13_raven'];
    const pick = keys[Math.floor(Math.random() * keys.length)];
    state.travel.events[1].id = pick;
    state.travel.events[1].at = 0.74;
  }
  return r;
};

/* 迷路：野地节点 30% 多绕 1 时辰（向本地人打听到「路引」后不迷路） */
function v13WillGetLost(node){
  if (!V13_LOST_NODES[node]) return false;
  if (state.v13 && state.v13.routeKnown && state.v13.routeKnown[node]) return false;
  return Math.random() < 0.30;
}
const _v13BaseCompleteArrival = completeArrival;
completeArrival = function(notes){
  const tr = state.travel;
  if (tr && tr.to && !tr._v13LostDone){
    tr._v13LostDone = true;
    if (v13WillGetLost(tr.to)){
      tr.extraMinutes = (tr.extraMinutes || 0) + 60;
      state.totalMinutes += 60;
      tr.notes = (tr.notes || []).concat(['林深岔路多，绕了一时辰才摸对方向（迷路 +60 分钟）——向本地人打听「路引」可免。']);
      try { toast('林深路杂，多绕了一时辰（+60 分钟）', true); } catch (e) {}
    }
  }
  return _v13BaseCompleteArrival(notes);
};

/* ---------------- 6. 新场景交互（人物 / POI / 采集） ---------------- */
const V13_POI_TALK = {
  heisong_pine: { sub: '黑松林 · 最老的那棵黑松', intro: '这棵老松的树干要两人合抱，树皮裂得像老龙鳞。树身一人高处钉着一枚锈铁钉，钉上还缠着一截油绳。', long: '你围着老松慢慢转了一圈：铁钉入木三分，钉帽被人摸得发亮；树根底下，隐约刻着一只半阖的「眼」。' },
  luoyan_stone: { sub: '落雁坡 · 坡顶巨石', intro: '一块被山风磨得圆滑的巨石斜卧坡顶，石面上密密麻麻都是箭孔。', long: '你伸手摩过石面：箭孔深浅不一，最深处像被什么凿出了一圈纹——细看竟像一只眯着的眼睛。' },
  hantan_bell: { sub: '寒潭渡 · 潭心', intro: '一口半人高的青铜古钟半沉在潭水里，钟口没入水面，只留钟顶一截乌篷绳随水轻晃。', long: '你蹲在船头细看：钟身锈色里浮出一圈眼睛似的刻纹，钟顶的乌篷绳打了个旧船客才打的结。' },
  feidan_stove: { sub: '后山废丹房 · 塌了半边的丹炉', intro: '丹炉塌了半边，炉口豁开一道大口子，里头赤光一明一暗，像还没凉透。炉台边还有两只空瓷碗。', long: '你拿树枝拨开炉台边的灰：台面下藏着一道暗格的缝，缝沿刻着一只独眼；炉膛深处的赤光随着你的呼吸一明一暗。' },
  dizi_well: { sub: '外门弟子院 · 院中水井', intro: '一口青石井栏的老井，井水清得能照见人影。井绳磨得发亮，辘轳上换了新麻绳。', long: '你探头往井里看：井壁半腰嵌着一块刻了「眼」的青砖，像是有人故意嵌进去的。' }
};
function v13PoiInteract(info){
  const d = V13_POI_TALK[info.id];
  let intro = '<p>' + d.intro + '</p>';
  const actions = [{
    label: '细看查探（15 分钟）', min: 15,
    run: function(){
      const r = v13OnVisitInteract(info, true);
      return '<p>' + d.long + '</p>' + (r ? '<p>' + r + '</p>' : '');
    }
  }];
  openTalk(info.label, d.sub, intro, actions);
  try { if (typeof v11InspectAttach === 'function') v11InspectAttach(info); } catch (e) {}
}

/* 交互路由：新场景 -> v13 处理；旧场景 -> 记线索 / 七眼后交回原处理 */
const _v13BaseOpenInteraction = openInteraction;
openInteraction = function(info){
  if (info && info.scene && V13_SCENES[info.scene]){
    if (V13_NPCS[info.id]) return v13TalkNpc(info);
    if (V13_GATHER_DEF[info.id]) return v13GatherInteract(info);
    if (V13_POI_TALK[info.id]) return v13PoiInteract(info);
  }
  try { if (info && info.id && info.scene && typeof v13OnVisitInteract === 'function') v13OnVisitInteract(info, false); } catch (e) { window.__v13VisitErr = String(e && e.stack || e); }
  return _v13BaseOpenInteraction.apply(this, arguments);
};

/* 机位 */
const _v13BaseResetCam = resetCamForMode;
resetCamForMode = function(){
  _v13BaseResetCam();
  if (state.mode === 'scene'){
    if (state.currentNode === 'dizi') camState.theta = 0.06;
    else if (state.currentNode === 'heisong') camState.theta = -0.12;
    else if (state.currentNode === 'luoyan') camState.theta = 0.14;
    else if (state.currentNode === 'hantan') camState.theta = 0.04;
    else if (state.currentNode === 'feidan') camState.theta = -0.16;
  }
};

/* ---------------- 7. 新勘验特写（12 处：9 人 + 3 物） ---------------- */
const V13_INSPECT = {
  'npc:azhi': {
    title: '阿芷 · 近身特写', subtitle: '外门弟子院 · 药篓、袖口、发间白花',
    spots: [
      { id: 'basket', name: '背后的药篓', x: 232, y: 300, r: 38, any: { insight: '阿芷的药篓里一半是三阴草、一半是茯苓皮——她常去黑松林，跟守林哑婆很熟。', text: '竹篓编得细密，筐底垫着新摘的草叶，篓里还沾着黑松林的湿泥。' } },
      { id: 'cuff', name: '袖口草汁', x: 312, y: 336, r: 30, any: { text: '青布袖口沾着几抹深绿草汁，洗不掉的那几道已经发黑——是常年采药留下的。' } },
      { id: 'flower', name: '发间白花', x: 442, y: 86, r: 22, any: { text: '乌发间别着一朵小小的白花，花瓣边缘还带着露水。' } }
    ]
  },
  'npc:yapo': {
    title: '守林哑婆 · 近身特写', subtitle: '黑松林 · 包头巾、松木杖、酒葫芦',
    spots: [
      { id: 'jin', name: '灰布包头', x: 400, y: 84, r: 30, any: { text: '灰布包头洗得发白，边角缝了一块黑松皮似的补丁。' } },
      { id: 'staff', name: '松木杖', x: 596, y: 302, r: 30, any: { insight: '哑婆的松木杖头刻着三道痕——每刻一道，便是林子里被她赶走的一个贪心人。', text: '松木杖磨得油亮，杖头歪歪扭扭刻着三道旧痕。' } },
      { id: 'gourd', name: '腰间酒葫芦', x: 506, y: 344, r: 26, any: { text: '一只缺了口的空酒葫芦，塞子用红绳系着——她只认陈根三阴草泡的酒。' } }
    ]
  },
  'npc:lazhiang': {
    title: '邋遢张 · 近身特写', subtitle: '外门弟子院 · 油围裙、勺柄、发髻',
    spots: [
      { id: 'apron', name: '油渍围裙', x: 400, y: 330, r: 44, any: { text: '围裙上的油渍一圈叠一圈，倒像年轮——灶上的事，他门儿清。' } },
      { id: 'ladle', name: '勺柄', x: 566, y: 256, r: 28, any: { insight: '勺柄上刻着几道小口子：一道记一桩院里传过的闲话，他靠这个记性吃饭。', text: '铜勺柄被手汗磨得锃亮，柄尾刻着密密的细口子。' } },
      { id: 'hair', name: '歪发髻', x: 424, y: 78, r: 24, any: { text: '发髻歪在耳后，一根草绳胡乱扎着。' } }
    ]
  },
  'npc:laonie': {
    title: '老聂 · 近身特写', subtitle: '落雁坡 · 猎鹰、缺指左手、肩上弓',
    spots: [
      { id: 'hawk', name: '肩头猎鹰', x: 262, y: 196, r: 34, any: { text: '独眼猎鹰蹲在他肩头，羽色油亮——只有老猎户才养得熟。' } },
      { id: 'hand', name: '缺指左手', x: 248, y: 334, r: 28, any: { insight: '老聂左手缺半截小指——是年轻时在落雁坡起套索被咬断的，他说那套索「不是他下的」。', text: '左手小指只剩半截，断口圆滑，是几十年的旧伤。' } },
      { id: 'bow', name: '牛角弓', x: 590, y: 282, r: 32, any: { text: '弓身缠着旧羊皮带，弓弦是新换的——他每天都要拉两回。' } }
    ]
  },
  'npc:amei': {
    title: '阿湄 · 近身特写', subtitle: '寒潭渡 · 竹篙、脚踝乌篷绳、蓑衣',
    spots: [
      { id: 'pole', name: '竹篙', x: 604, y: 280, r: 28, any: { text: '竹篙尾部磨出一道浅槽，是她日日在船尾撑出来的。' } },
      { id: 'rope', name: '脚踝乌篷绳', x: 438, y: 400, r: 26, any: { insight: '阿湄脚踝的乌篷绳打的是旧船客一脉的结法——沉钟上系着的那条，也是这个结。', text: '脚踝上系着一根靛蓝的乌篷绳，打着一个少见的双环结。' } },
      { id: 'cape', name: '蓑衣', x: 270, y: 300, r: 34, any: { text: '蓑衣边角沾着竹叶上的白霜——不是渡口的水汽结的。' } }
    ]
  },
  'npc:hantieyi': {
    title: '韩铁衣 · 近身特写', subtitle: '外门弟子院 · 直刀、护腕、旧伤',
    spots: [
      { id: 'blade', name: '腰间直刀', x: 560, y: 300, r: 28, any: { text: '刀鞘漆面磕了不少口子，出鞘一点寒光——是一把真上过阵的刀。' } },
      { id: 'bracer', name: '牛皮护腕', x: 306, y: 324, r: 28, any: { text: '护腕边沿磨得发白，针脚却缝得一丝不苟。' } },
      { id: 'scar', name: '眉骨旧疤', x: 400, y: 110, r: 22, any: { text: '眉骨上一道浅疤，把眉毛截成两段。' } }
    ]
  },
  'npc:wuer': {
    title: '吴二 · 近身特写', subtitle: '外门弟子院 · 靴底、长袖、钱袋',
    spots: [
      { id: 'boot', name: '靴底', x: 424, y: 424, r: 30, any: { insight: '吴二靴底沾着藏经阁三层才铺的凉玉粉——不常往阁楼上跑的人，鞋底沾不到这层白。', text: '靴底磨得偏了，鞋边沾着一层细细的白粉，不像是院里的黄土。' } },
      { id: 'sleeve', name: '过长袖子', x: 272, y: 340, r: 30, any: { text: '袖子长出一截，抬手时总能把东西藏进去。' } },
      { id: 'pouch', name: '腰间钱袋', x: 500, y: 340, r: 26, any: { text: '钱袋鼓鼓囊囊，压着好几枚灵钱——一个外门弟子哪来这么多？' } }
    ]
  },
  'npc:banlong': {
    title: '半聋老头 · 近身特写', subtitle: '废丹房 · 右耳棉絮、围裙补丁、手里丹渣',
    spots: [
      { id: 'ear', name: '右耳棉絮', x: 446, y: 142, r: 24, any: { insight: '老头右耳被炉祸震聋了——他听不见，可看得比谁都清。跟他说话要吼，还要站到他左耳那侧。', text: '右耳里塞着一团旧棉絮，边沿焦黄。' } },
      { id: 'patch', name: '围裙补丁', x: 396, y: 350, r: 40, any: { text: '围裙补丁摞补丁，针脚粗大，是他自己缝的。' } },
      { id: 'slag', name: '手里的火丹渣', x: 560, y: 330, r: 28, any: { text: '他手里捏着一块火丹渣，凑在鼻子底下闻，像在闻一味旧年的药。' } }
    ]
  },
  'npc:xiaoman': {
    title: '小满 · 近身特写', subtitle: '废丹房 · 鞋帮、手、眼神',
    spots: [
      { id: 'shoe', name: '鞋帮', x: 424, y: 424, r: 28, any: { insight: '小满鞋帮沾着丹房库房才有的银朱粉——外门弟子不该进库房，更沾不上这种颜色。', text: '布鞋帮子上沾着一抹暗红细粉，不是炉灰的颜色。' } },
      { id: 'hand', name: '手', x: 280, y: 332, r: 28, any: { text: '两只手全是炉灰洗不净的黑，指甲缝里却有一点没擦净的朱红。' } },
      { id: 'eyes', name: '眼神', x: 400, y: 136, r: 24, any: { insight: '小满说话时眼睛总往炉台暗格那边瞟——那里藏着东西，或者藏着秘密。', text: '他看人时眼睛先躲，落在你脸上只停一瞬。' } }
    ]
  },
  'poi:heisong_pine': {
    title: '老松钉 · 近景特写', subtitle: '黑松林 · 旧铁钉、油绳、树根刻痕',
    spots: [
      { id: 'nail', name: '旧铁钉', x: 420, y: 230, r: 34, any: { text: '铁钉入木三分，钉帽被人摸得发亮——常有人在这儿歇脚、摸钉。' } },
      { id: 'rope', name: '钉上的油绳', x: 504, y: 300, r: 30, any: { insight: '油绳的结是丹房捆炉钩的扣法——有人拿这棵老松系过不该系的东西。', text: '一截浸过火油的麻绳，绳结打得很怪，不是猎户的结。' } },
      { id: 'eye', name: '树根刻痕', x: 300, y: 380, r: 34, any: { insight: '松根上刻着一只半阖的「眼」——七处镇眼线索之一。', text: '树根上刻着一道浅痕，弯弯的，像一只半阖着的眼睛。' } }
    ]
  },
  'poi:hantan_bell': {
    title: '潭心沉钟 · 近景特写', subtitle: '寒潭渡 · 钟身刻纹、乌篷绳、水面倒影',
    spots: [
      { id: 'carve', name: '钟身刻纹', x: 400, y: 250, r: 56, any: { insight: '钟身锈色里浮着一圈「眼」形刻纹——七处镇眼线索之一。', text: '钟身锈得发乌，锈色里隐约浮出一圈弯弯的纹路，像一只眯起的眼睛。' } },
      { id: 'rope', name: '钟顶乌篷绳', x: 470, y: 160, r: 30, any: { insight: '乌篷绳打的是旧船客才打的结——阿湄脚踝上也是这个结。', text: '一条靛蓝的乌篷绳系在钟顶，打了个少见的双环结。' } },
      { id: 'reflection', name: '水面倒影', x: 300, y: 384, r: 34, any: { text: '水面晃动的倒影里，沉钟的影子不像钟，倒像个立着的人。' } }
    ]
  },
  'poi:feidan_stove': {
    title: '废丹房残炉 · 近景特写', subtitle: '后山废丹房 · 炉膛赤光、炉台暗格、粗瓷碗',
    spots: [
      { id: 'glow', name: '炉膛赤光', x: 384, y: 276, r: 52, any: { insight: '余烬一明一暗，是丹在退火——开炉须等它自己收火，急不得。', text: '炉膛深处赤光一明一暗，像有东西在里面慢慢呼吸。' } },
      { id: 'vent', name: '炉台暗格', x: 560, y: 326, r: 34, any: { insight: '暗格缝沿刻着一只独眼——七处镇眼线索之一；缝隙有新撬的痕迹。', text: '炉台侧面有一道细缝，缝沿刻着一只独眼，缝口还留着新撬的划痕。' } },
      { id: 'bowl', name: '两只粗瓷碗', x: 250, y: 360, r: 30, any: { text: '两只粗瓷碗并排摆在炉边，碗底各压着一张字条：「儿一半，客一半」。' } }
    ]
  }
};
Object.assign(V11_INSPECT, V13_INSPECT);

/* ---------------- 8. 新勘验特写墨线图（9 人 + 3 物） ---------------- */
function v13InkPerson(o){
  o = o || {};
  const robe = o.robe || '#3f6b5a', trim = o.trim || '#c9a45a', skin = '#e2c9a2', hair = o.hair || '#231a12';
  const sL = o.sL || 336, sR = o.sR || 464, hL = o.hL || 254, hR = o.hR || 546;
  const hx = o.hx || 400, hy = o.hy || 132, hr = o.hr || 46;
  let s = '<ellipse cx="400" cy="440" rx="200" ry="13" fill="#2b2016" opacity=".16"/>';
  s += '<path d="M' + sL + ' 196 L' + sR + ' 196 L' + hR + ' 448 L' + hL + ' 448 Z" fill="' + robe + '" stroke="#1f1a14" stroke-width="3.2"/>';
  s += '<path d="M' + sL + ' 196 L400 258 L' + sR + ' 196" fill="none" stroke="#1f1a14" stroke-width="3"/>';
  s += '<path d="M' + (sL + 10) + ' 222 L' + (sL - 108) + ' ' + (o.armY || 320) + ' L' + (sL - 84) + ' ' + ((o.armY || 320) + 36) + ' L' + (sL + 20) + ' 284" fill="' + robe + '" stroke="#1f1a14" stroke-width="3.2"/>';
  s += '<path d="M' + (sR - 10) + ' 222 L' + (sR + 108) + ' ' + (o.armY || 320) + ' L' + (sR + 84) + ' ' + ((o.armY || 320) + 36) + ' L' + (sR - 20) + ' 284" fill="' + robe + '" stroke="#1f1a14" stroke-width="3.2"/>';
  if (o.hat === 'jin'){
    s += '<path d="M' + (hx - hr - 4) + ' ' + (hy - 4) + ' Q' + hx + ' ' + (hy - hr - 36) + ' ' + (hx + hr + 4) + ' ' + (hy - 4) + ' Q' + (hx + hr - 6) + ' ' + (hy - 28) + ' ' + hx + ' ' + (hy - 24) + ' Q' + (hx - hr + 6) + ' ' + (hy - 28) + ' ' + (hx - hr - 4) + ' ' + (hy - 4) + 'Z" fill="' + (o.hatColor || '#8a8375') + '" stroke="#1f1a14" stroke-width="2.6"/>';
  }
  s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="' + skin + '" stroke="#1f1a14" stroke-width="3.2"/>';
  if (o.hat === 'douli'){
    s += '<path d="M' + (hx - hr - 16) + ' ' + (hy - hr + 18) + ' L' + hx + ' ' + (hy - hr - 30) + ' L' + (hx + hr + 16) + ' ' + (hy - hr + 18) + ' Q' + hx + ' ' + (hy - hr + 30) + ' ' + (hx - hr - 16) + ' ' + (hy - hr + 18) + 'Z" fill="#9d8452" stroke="#1f1a14" stroke-width="2.8"/>';
  } else if (o.hat !== 'jin'){
    s += '<path d="M' + (hx - hr) + ' ' + (hy - 18) + ' Q' + hx + ' ' + (hy - hr - 26) + ' ' + (hx + hr) + ' ' + (hy - 18) + ' Q' + (hx + hr * 0.5) + ' ' + (hy - 40) + ' ' + hx + ' ' + (hy - 36) + ' Q' + (hx - hr * 0.5) + ' ' + (hy - 40) + ' ' + (hx - hr) + ' ' + (hy - 18) + 'Z" fill="' + hair + '"/>';
    if (o.bun !== false) s += '<ellipse cx="' + hx + '" cy="' + (hy - hr - 6) + '" rx="16" ry="12" fill="' + hair + '" stroke="#1f1a14" stroke-width="2"/><line x1="' + (hx - 14) + '" y1="' + (hy - hr - 8) + '" x2="' + (hx + 14) + '" y2="' + (hy - hr - 8) + '" stroke="' + trim + '" stroke-width="3.4"/>';
  }
  s += '<path d="M' + (hx - 20) + ' ' + (hy + 6) + ' Q' + (hx - 12) + ' ' + hy + ' ' + (hx - 4) + ' ' + (hy + 6) + ' M' + (hx + 4) + ' ' + (hy + 6) + ' Q' + (hx + 12) + ' ' + hy + ' ' + (hx + 20) + ' ' + (hy + 6) + '" fill="none" stroke="#1f1a14" stroke-width="2.8"/>';
  if (o.beard) s += '<path d="M' + (hx - 18) + ' ' + (hy + 30) + ' Q' + hx + ' ' + (hy + 34) + ' ' + (hx + 18) + ' ' + (hy + 30) + '" fill="none" stroke="#1f1a14" stroke-width="2.6"/><path d="M' + (hx - 12) + ' ' + (hy + 24) + ' Q' + hx + ' ' + (hy + 64) + ' ' + (hx + 12) + ' ' + (hy + 24) + '" fill="none" stroke="' + (o.beardColor || '#c8c4b8') + '" stroke-width="5"/>';
  else if (o.smile) s += '<path d="M' + (hx - 16) + ' ' + (hy + 32) + ' Q' + hx + ' ' + (hy + 44) + ' ' + (hx + 16) + ' ' + (hy + 32) + '" fill="none" stroke="#1f1a14" stroke-width="2.8"/>';
  else s += '<path d="M' + (hx - 12) + ' ' + (hy + 34) + ' Q' + hx + ' ' + (hy + 38) + ' ' + (hx + 12) + ' ' + (hy + 34) + '" fill="none" stroke="#1f1a14" stroke-width="2.8"/>';
  return s;
}

const V13_INSPECT_ART = {
  'npc:azhi': v13InkPerson({ robe: '#3f6b5a', trim: '#d8b15c', smile: true }) +
    // 药篓（背在身侧）
    '<g transform="rotate(-8 232 300)"><path d="M188 262 L276 262 L262 344 L202 344 Z" fill="#b28d46" stroke="#1f1a14" stroke-width="2.8"/><path d="M196 286 h72 M200 308 h64 M192 262 q40 -34 80 0" fill="none" stroke="#6b4a2a" stroke-width="2.4"/><path d="M210 272 q10 -18 22 -6 M240 272 q10 -20 22 -4" fill="none" stroke="#3f6b3a" stroke-width="3.4"/></g>' +
    // 发间白花
    '<g transform="translate(442 84)"><circle r="9" fill="#f6f1e2" stroke="#1f1a14" stroke-width="2"/><circle cx="11" cy="4" r="7" fill="#f6f1e2" stroke="#1f1a14" stroke-width="1.8"/><circle cx="4" cy="-9" r="7" fill="#f6f1e2" stroke="#1f1a14" stroke-width="1.8"/><circle cx="1" cy="1" r="4" fill="#d8b15c"/></g>' +
    // 袖口草汁
    '<circle cx="300" cy="330" r="3" fill="#2f5d3a" opacity=".8"/><circle cx="314" cy="340" r="4" fill="#2f5d3a" opacity=".75"/><circle cx="288" cy="342" r="2.6" fill="#2f5d3a" opacity=".7"/>',
  'npc:yapo': v13InkPerson({ robe: '#6f6a5c', trim: '#8a6f3c', hat: 'jin', hatColor: '#8a8375', hr: 44 }) +
    '<line x1="612" y1="140" x2="580" y2="444" stroke="#5b4630" stroke-width="9" stroke-linecap="round"/><path d="M600 156 q14 -22 26 0" fill="none" stroke="#3a2c1a" stroke-width="4"/>' +
    '<g transform="translate(506 344)"><circle r="20" fill="#c9a45a" stroke="#1f1a14" stroke-width="2.6"/><circle r="8" cy="-20" fill="#8a6a3a" stroke="#1f1a14" stroke-width="2"/><path d="M0 20 q6 14 -4 22" fill="none" stroke="#b8392b" stroke-width="3.4"/></g>',
  'npc:lazhiang': v13InkPerson({ robe: '#7a6a4c', trim: '#9c7b45', smile: true }) +
    '<path d="M330 240 L470 240 L486 430 L314 430 Z" fill="#b7a37a" stroke="#1f1a14" stroke-width="2.6"/>' +
    '<circle cx="392" cy="330" r="9" fill="#8a744a" opacity=".7"/><circle cx="418" cy="352" r="7" fill="#8a744a" opacity=".65"/><circle cx="376" cy="366" r="6" fill="#8a744a" opacity=".6"/>' +
    '<line x1="540" y1="230" x2="604" y2="286" stroke="#9c7b45" stroke-width="7" stroke-linecap="round"/><circle cx="606" cy="288" r="10" fill="#c9a45a" stroke="#1f1a14" stroke-width="2.4"/>' +
    '<circle cx="420" cy="76" r="10" fill="#231a12" stroke="#1f1a14" stroke-width="2"/><line x1="428" y1="70" x2="444" y2="60" stroke="#8a6a3a" stroke-width="3.4"/>',
  'npc:laonie': v13InkPerson({ robe: '#9a7b55', trim: '#6b4a2a', hat: 'douli', beard: true, beardColor: '#8e8a7e' }) +
    // 肩头猎鹰
    '<g transform="translate(262 196)"><ellipse rx="26" ry="17" fill="#5b4630" stroke="#1f1a14" stroke-width="2.6"/><circle cx="-20" cy="-14" r="11" fill="#6b5336" stroke="#1f1a14" stroke-width="2.4"/><path d="M-30 -14 l-10 4 l10 3Z" fill="#c9a45a" stroke="#1f1a14" stroke-width="1.6"/><circle cx="-22" cy="-16" r="2.4" fill="#1f1a14"/><path d="M4 14 q10 22 0 30 M-8 14 q-6 20 4 30" fill="none" stroke="#1f1a14" stroke-width="2.4"/></g>' +
    // 缺指左手
    '<g transform="translate(246 336)"><circle r="13" fill="#e2c9a2" stroke="#1f1a14" stroke-width="2.6"/><path d="M-10 8 l-8 12 M-2 12 l-2 14 M6 12 l2 13" stroke="#e2c9a2" stroke-width="6" stroke-linecap="round"/><path d="M12 10 l4 8" stroke="#e2c9a2" stroke-width="6" stroke-linecap="round"/></g>' +
    // 牛角弓
    '<path d="M560 210 Q650 290 566 380" fill="none" stroke="#6b4a2a" stroke-width="8"/><line x1="560" y1="210" x2="566" y2="380" stroke="#d8c8a0" stroke-width="2.4"/>',
  'npc:amei': v13InkPerson({ robe: '#35577a', trim: '#9fb7c9' }) +
    // 竹篙
    '<line x1="588" y1="140" x2="640" y2="430" stroke="#7a8a4a" stroke-width="8" stroke-linecap="round"/><line x1="594" y1="150" x2="640" y2="410" stroke="#5a6a34" stroke-width="2.4"/>' +
    // 脚踝乌篷绳
    '<g transform="translate(438 398)"><path d="M-18 -8 q18 12 36 0 q-18 20 -36 0Z" fill="#2f5d7a" stroke="#1f1a14" stroke-width="2.2"/><path d="M-6 4 q6 14 14 2" fill="none" stroke="#2f5d7a" stroke-width="4"/></g>' +
    // 蓑衣
    '<path d="M258 284 l14 40 M276 276 l12 44 M292 268 l10 46" stroke="#8a7a4a" stroke-width="3" opacity=".8"/>',
  'npc:hantieyi': v13InkPerson({ robe: '#3a4a52', trim: '#b9b3a0', hL: 268, hR: 534 }) +
    // 直刀
    '<g transform="rotate(14 560 300)"><rect x="552" y="236" width="16" height="140" rx="4" fill="#2b2f36" stroke="#1f1a14" stroke-width="2.6"/><rect x="544" y="232" width="32" height="10" fill="#c9a45a" stroke="#1f1a14" stroke-width="2"/><rect x="554" y="374" width="12" height="30" fill="#5b3e2a" stroke="#1f1a14" stroke-width="2"/></g>' +
    // 护腕
    '<rect x="278" y="314" width="50" height="24" rx="6" fill="#8a6a3a" stroke="#1f1a14" stroke-width="2.6"/><path d="M288 316 v20 M300 316 v20 M312 316 v20" stroke="#5b4630" stroke-width="2"/>' +
    // 眉骨旧疤
    '<line x1="382" y1="100" x2="394" y2="124" stroke="#8a3a2a" stroke-width="3"/>',
  'npc:wuer': v13InkPerson({ robe: '#5c4a6a', trim: '#c9a45c' }) +
    // 过长袖
    '<path d="M224 340 L182 408 L222 424 L260 356 Z" fill="#5c4a6a" stroke="#1f1a14" stroke-width="2.8"/>' +
    // 腰钱袋
    '<g transform="translate(500 342)"><path d="M-22 -10 q22 -16 44 0 q6 26 -22 32 q-28 -6 -22 -32Z" fill="#b28d46" stroke="#1f1a14" stroke-width="2.6"/><path d="M-10 -14 q10 8 20 0" fill="none" stroke="#6b4a2a" stroke-width="3"/><circle cx="4" cy="8" r="4" fill="#d9ac55"/></g>' +
    // 靴底白粉
    '<ellipse cx="424" cy="428" rx="40" ry="12" fill="#f2efe4" opacity=".85"/><ellipse cx="424" cy="428" rx="40" ry="12" fill="none" stroke="#1f1a14" stroke-width="2"/>',
  'npc:banlong': v13InkPerson({ robe: '#5a4a3c', trim: '#3a2e24', beard: true, sL: 326, sR: 468, hx: 394, hy: 146 }) +
    // 右耳棉絮
    '<circle cx="446" cy="142" r="10" fill="#efe8d6" stroke="#1f1a14" stroke-width="2.2"/><circle cx="451" cy="138" r="6" fill="#d8cfb4"/>' +
    // 围裙补丁
    '<rect x="364" y="330" width="64" height="44" fill="#6f6552" stroke="#1f1a14" stroke-width="2.2" stroke-dasharray="5 3"/>' +
    // 手里火丹渣
    '<g transform="translate(562 330)"><path d="M-16 4 q6 -22 22 -18 q14 6 10 24 q-16 10 -32 -6Z" fill="#3a322c" stroke="#1f1a14" stroke-width="2.4"/><circle cx="0" cy="-2" r="4" fill="#ff8a3a"/></g>',
  'npc:xiaoman': v13InkPerson({ robe: '#55606a', trim: '#9aa0a6', hr: 42, sL: 344, sR: 456, hL: 286, hR: 514 }) +
    // 手
    '<circle cx="278" cy="334" r="12" fill="#e2c9a2" stroke="#1f1a14" stroke-width="2.6"/><circle cx="270" cy="340" r="2.4" fill="#b8392b"/>' +
    // 鞋帮银朱粉
    '<ellipse cx="424" cy="426" rx="36" ry="11" fill="#b8392b" opacity=".5"/><ellipse cx="424" cy="426" rx="36" ry="11" fill="none" stroke="#1f1a14" stroke-width="2"/>' +
    // 眼神躲闪（斜视的瞳）
    '<circle cx="392" cy="136" r="3" fill="#1f1a14"/><circle cx="410" cy="136" r="3" fill="#1f1a14"/>',
  'poi:heisong_pine':
    '<rect width="800" height="450" fill="#e9dfc8"/>' +
    '<path d="M330 450 L328 180 Q360 90 420 74 Q480 88 482 190 L486 450 Z" fill="#4b3729" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<path d="M352 250 Q368 210 380 250 M400 210 Q418 170 438 210 M420 300 Q440 268 460 300" fill="none" stroke="#2a1c12" stroke-width="3" opacity=".7"/>' +
    // 铁钉与底座
    '<g transform="translate(420 230)"><rect x="-6" y="-8" width="60" height="9" fill="#6b3d26" stroke="#1f1a14" stroke-width="2.2"/><circle cx="-4" cy="-3" r="9" fill="#8a5a3a" stroke="#1f1a14" stroke-width="2.4"/></g>' +
    // 油绳
    '<path d="M470 236 q28 26 34 66 q4 24 0 44" fill="none" stroke="#8a6a3a" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M486 300 q18 12 30 4" fill="none" stroke="#8a6a3a" stroke-width="6"/>' +
    // 树根与刻痕（眼）
    '<path d="M300 420 Q340 372 380 420 Q400 448 420 428" fill="none" stroke="#2a1c12" stroke-width="8"/>' +
    '<path d="M276 372 Q300 350 326 372 Q300 386 276 372Z" fill="none" stroke="#1f1a14" stroke-width="3.4"/><circle cx="301" cy="369" r="4" fill="#1f1a14"/>' +
    // 松针
    '<g stroke="#2c5847" stroke-width="3"><line x1="250" y1="90" x2="310" y2="140"/><line x1="280" y1="60" x2="330" y2="132"/><line x1="520" y1="80" x2="490" y2="140"/><line x1="560" y1="110" x2="500" y2="152"/></g>',
  'poi:hantan_bell':
    '<path d="M0 300 Q200 280 400 298 Q600 282 800 300 L800 450 L0 450 Z" fill="#6f97a0" opacity=".75"/>' +
    '<path d="M0 300 Q200 280 400 298 Q600 282 800 300" fill="none" stroke="#1f1a14" stroke-width="3"/>' +
    // 沉钟
    '<path d="M300 300 Q300 190 400 160 Q500 190 500 300 Q500 332 470 340 L330 340 Q300 332 300 300Z" fill="#8e7747" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<ellipse cx="400" cy="160" rx="36" ry="12" fill="#a89058" stroke="#1f1a14" stroke-width="2.6"/>' +
    // 钟身刻纹（眼）
    '<path d="M352 250 Q400 218 448 250 Q400 278 352 250Z" fill="none" stroke="#1f1a14" stroke-width="3.2"/><circle cx="400" cy="250" r="9" fill="#1f1a14"/>' +
    '<path d="M340 284 h120 M346 306 h108" stroke="#5a4a2a" stroke-width="2.6" opacity=".8"/>' +
    // 钟顶乌篷绳
    '<path d="M412 152 q34 -30 60 4 q-8 26 -34 30 q-26 -4 -26 -34Z" fill="none" stroke="#2f5d7a" stroke-width="6"/>' +
    // 水面波纹与倒影
    '<g stroke="#d8eef0" stroke-width="2.4" opacity=".8"><path d="M250 344 q40 12 80 0"/><path d="M470 344 q40 12 80 0"/><path d="M360 356 q40 12 80 0"/></g>' +
    '<path d="M384 366 Q372 410 380 440 L420 440 Q428 410 416 366Z" fill="#5a7a80" opacity=".55"/>',
  'poi:feidan_stove':
    '<rect width="800" height="450" fill="#e9dfc8"/>' +
    // 残炉
    '<path d="M260 440 L250 250 Q270 170 400 150 Q520 170 530 250 L544 440 Z" fill="#6d777f" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<ellipse cx="395" cy="160" rx="120" ry="24" fill="#47525b" stroke="#1f1a14" stroke-width="3"/>' +
    // 炉口豁口与赤光
    '<path d="M330 300 Q380 262 440 296 Q452 340 420 372 Q372 388 338 364 Q320 332 330 300Z" fill="#ff7a2a" stroke="#1f1a14" stroke-width="3"/>' +
    '<path d="M350 318 Q392 294 428 318 Q420 350 392 360 Q360 352 350 318Z" fill="#ffd07a" opacity=".8"/>' +
    // 炉台与暗格
    '<rect x="470" y="340" width="150" height="90" fill="#47525b" stroke="#1f1a14" stroke-width="3"/>' +
    '<rect x="500" y="360" width="86" height="48" fill="#2c3439" stroke="#1f1a14" stroke-width="2.6"/>' +
    '<path d="M520 384 Q543 366 566 384 Q543 400 520 384Z" fill="none" stroke="#f0c860" stroke-width="3"/><circle cx="543" cy="384" r="4" fill="#f0c860"/>' +
    // 粗瓷碗 ×2
    '<g transform="translate(250 366)"><path d="M-34 0 Q0 34 34 0 Z" fill="#e9e2d0" stroke="#1f1a14" stroke-width="2.6"/><ellipse rx="34" ry="7" fill="#f4efe0" stroke="#1f1a14" stroke-width="2.4"/></g>' +
    '<g transform="translate(176 380)"><path d="M-26 0 Q0 26 26 0 Z" fill="#e9e2d0" stroke="#1f1a14" stroke-width="2.6"/><ellipse rx="26" ry="6" fill="#f4efe0" stroke="#1f1a14" stroke-width="2.4"/><rect x="-14" y="-2" width="26" height="5" fill="#b8392b" opacity=".7"/></g>'
};
V13_INSPECT_ART['poi:heisong_pine'] = '<rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".55"/>' + V13_INSPECT_ART['poi:heisong_pine'];
V13_INSPECT_ART['poi:feidan_stove'] = '<rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".55"/>' + V13_INSPECT_ART['poi:feidan_stove'];

const _v13BaseInspectArt = v11InspectArt;
v11InspectArt = function(key){
  if (V13_INSPECT_ART[key]){
    const bg = '<rect width="800" height="450" fill="#e9dfc8"/><rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".55"/>';
    const seal = '<g transform="translate(742,398)" opacity=".8"><rect width="36" height="36" rx="3" fill="#8d3324"/><text x="18" y="16" font-size="11" fill="#f6ecd4" text-anchor="middle">衡照</text><text x="18" y="30" font-size="11" fill="#f6ecd4" text-anchor="middle">勘验</text></g>';
    return bg + V13_INSPECT_ART[key] + seal;
  }
  return _v13BaseInspectArt(key);
};
