/* =========================================================
   v1.2 筑基 · 紫府 · 金丹 扩容 · 模块 C：新场景（藏经阁 / 丹霞峰）+ 地图节点与路线 + 勘验特写
   ========================================================= */

/* ---------------- 1. 地图坐标与新路线曲线 ---------------- */
NODE_MAP_POS.library = new THREE.Vector3(13.8, 0.35, -8.2);
NODE_MAP_POS.danxia  = new THREE.Vector3(-15.2, 0.35, 0.2);
const V12_ROUTE_KEYS = {
  'gate-library': 1, 'market-library': 1, 'ravine-library': 1,
  'gate-danxia': 1, 'market-danxia': 1, 'ravine-danxia': 1, 'library-danxia': 1
};

const _v12BaseGetRouteCurve = getRouteCurve;
getRouteCurve = function(routeKey){
  if (!V12_ROUTE_KEYS[routeKey]) return _v12BaseGetRouteCurve(routeKey);
  const r = ROUTES[routeKey];
  const pA = NODE_MAP_POS[r.a].clone(), pB = NODE_MAP_POS[r.b].clone();
  pA.y = Math.max(pA.y, 0.32); pB.y = Math.max(pB.y, 0.32);
  const dir = pB.clone().sub(pA); dir.y = 0;
  const len = Math.max(0.001, dir.length());
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  const mid0 = pA.clone().add(pB).multiplyScalar(0.5);
  const outSign = (mid0.x * perp.x + mid0.z * perp.z) > 0 ? 1 : -1;   // 弧线朝沙盘外侧鼓，少压别的节点
  const bulge = perp.multiplyScalar(outSign * len * 0.16);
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

/* ---------------- 2. 沙盘新增两个节点 ---------------- */
function v12AddMapNodeLibrary(){
  const p = NODE_MAP_POS.library;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  mesh(new THREE.CylinderGeometry(3.4, 4.4, 1.0, 10, 2), MAT.terrainTeal, 0, 0.5, 0, g);
  mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.16, 12), MAT.terrainLight, 0, 1.08, 0, g);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b7758, roughness: 0.9 });
  box(2.6, 1.15, 1.8, wallMat, 0, 1.72, -0.2, g);
  const r1 = createHipRoof(3.4, 2.5, 0.55, 0.6, MAT.roof); r1.position.set(0, 2.3, -0.2); g.add(r1);
  box(1.75, 0.85, 1.25, wallMat, 0, 3.0, -0.2, g);
  const r2 = createHipRoof(2.4, 1.8, 0.45, 0.5, MAT.roofDark); r2.position.set(0, 3.42, -0.2); g.add(r2);
  box(1.0, 0.7, 0.8, wallMat, 0, 4.0, -0.2, g);
  const r3 = createHipRoof(1.55, 1.2, 0.4, 0.45, MAT.roof); r3.position.set(0, 4.35, -0.2); g.add(r3);
  mesh(new THREE.SphereGeometry(0.12, 8, 6), MAT.gold, 0, 4.92, -0.2, g);
  // 照心壁 mini
  box(0.86, 1.15, 0.22, new THREE.MeshStandardMaterial({ color: 0x6f9a8a, roughness: 0.4, emissive: 0x1f4a44, emissiveIntensity: 0.35 }), 2.2, 1.82, 1.1, g);
  // 松
  g.add(createPine(-2.4, 1.1, 0.9, 0.42, 0.08));
  g.add(createPine(2.5, 1.1, -1.0, 0.36, -0.06));
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 6.4, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 3.2; g.add(hit);
  const lab = makeLabel('藏经阁 · 照心壁', { color: '#233b3a', bg: 'rgba(246,240,222,0.95)', border: '#3f6f73', scale: 0.0115 });
  lab.position.set(0, 5.8, -0.2); g.add(lab);
  tagMapNode(g, 'library');
  mapNodeGroups.library = g;
}

function v12AddMapNodeDanxia(){
  const p = NODE_MAP_POS.danxia;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
  const redA = new THREE.MeshStandardMaterial({ color: 0xa2543a, roughness: 0.95, flatShading: true });
  const redB = new THREE.MeshStandardMaterial({ color: 0x7c3d2c, roughness: 0.97, flatShading: true });
  mesh(new THREE.CylinderGeometry(3.4, 4.3, 1.0, 9, 2), redB, 0, 0.5, 0, g);
  [[-2.2, -0.8, 4.4, 1.45], [0.3, -1.4, 3.2, 1.25], [2.4, -0.6, 2.3, 1.0]].forEach(function(c, i){
    const cg = new THREE.CylinderGeometry(c[3] * 0.55, c[3], c[2], 6, 2);
    displace(cg, c[3] * 0.14);
    mesh(cg, i % 2 ? redA : redB, c[0], c[2] / 2 + 0.9, c[1], g);
  });
  box(1.5, 0.8, 1.1, new THREE.MeshStandardMaterial({ color: 0x8d6a52, roughness: 0.9 }), 1.6, 1.5, 1.3, g);
  const rr = createHipRoof(2.1, 1.6, 0.45, 0.42, MAT.roofGrey); rr.position.set(1.6, 1.9, 1.3); g.add(rr);
  mesh(new THREE.CylinderGeometry(0.55, 0.66, 0.34, 10), MAT.stoneDark, -1.5, 1.17, 1.4, g);
  mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 10), new THREE.MeshBasicMaterial({ color: 0xff7b2f }), -1.5, 1.36, 1.4, g);
  const fl = makeGlowSprite(0xff8036, 2.6, 0.6); fl.position.set(-1.5, 1.62, 1.4); g.add(fl);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 6.6, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 3.3; g.add(hit);
  const lab = makeLabel('丹霞峰 · 地火丹房', { color: '#4b1f18', bg: 'rgba(246,240,222,0.95)', border: '#9c4a24', scale: 0.0115 });
  lab.position.set(0, 5.8, 0); g.add(lab);
  tagMapNode(g, 'danxia');
  mapNodeGroups.danxia = g;
}

const _v12BaseBuildMapRoot = buildMapRoot;
buildMapRoot = function(){
  _v12BaseBuildMapRoot();
  if (!mapNodeGroups.library) v12AddMapNodeLibrary();
  if (!mapNodeGroups.danxia) v12AddMapNodeDanxia();
};

/* ---------------- 3. 场景一：藏经阁 ---------------- */
function buildLibraryScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.library = { key: 'library', group: g, bounds: { minX: -9.6, maxX: 9.6, minZ: -6.6, maxZ: 5.6 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 3.5] };

  // 台地与青石铺地
  const mesa = new THREE.CylinderGeometry(13.5, 20, 32, 12, 4); displace(mesa, 0.8);
  mesh(mesa, MAT.rock, 0, -16.2, -0.8, g, false, true);
  const platGeo = new THREE.BoxGeometry(21.5, 3.6, 13.4, 9, 2, 6); displace(platGeo, 0.35, 1.75);
  mesh(platGeo, MAT.stone, 0, -1.8, -0.5, g, false, true);
  box(19.2, 0.12, 10.8, MAT.stonePave, 0, 0.02, -0.4, g, false, true);
  // 下坡石阶（边界外装饰）
  for (let i = 0; i < 8; i++){
    const topY = -(i + 1) * 0.36;
    box(5.8, 0.4, 0.64, MAT.stoneLight, 0, topY - 0.2, 6.2 + i * 0.62, g);
  }

  // 主楼：三层书楼（重檐）
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x8b7758, roughness: 0.9 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xf3c675, emissive: 0xd98b2b, emissiveIntensity: 0.62, roughness: 0.7 });
  box(9.2, 0.5, 5.8, MAT.stoneDark, 0, 0.25, -3.4, g);
  box(7.6, 2.9, 4.6, wallMat, 0, 1.95, -3.4, g);
  // 前廊红柱
  [-3.5, -1.2, 1.2, 3.5].forEach(function(cx){
    mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.1, 10), MAT.red, cx, 2.05, -1.05, g);
    addCollider('library', cx, -1.05, 0.32);
  });
  // 一层窗格
  [-2.3, 2.3].forEach(function(wx){ box(1.3, 1.3, 0.08, winMat, wx, 2.0, -1.08, g); });
  box(1.5, 2.0, 0.1, MAT.wood, 0, 1.5, -1.08, g);
  // 匾额
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.08), new THREE.MeshBasicMaterial({ map: makePlaqueTexture('藏经阁') }));
  pl.position.set(0, 3.05, -1.0); g.add(pl);
  const r1 = createHipRoof(9.5, 6.1, 1.25, 1.35, MAT.roof); r1.position.set(0, 3.45, -3.4); g.add(r1);
  // 二层
  box(5.8, 2.2, 3.6, wallMat, 0, 4.55, -3.4, g);
  [-2.6, 2.6].forEach(function(sx){ box(0.14, 0.55, 3.6, MAT.redDark, sx, 3.85, -3.4, g); });
  [-1.9, 1.9].forEach(function(wx){ box(1.1, 1.05, 0.08, winMat, wx, 4.7, -1.58, g); });
  const r2 = createHipRoof(7.6, 5.4, 1.1, 1.25, MAT.roofDark); r2.position.set(0, 5.7, -3.4); g.add(r2);
  // 三层
  box(4.0, 1.9, 2.7, wallMat, 0, 6.95, -3.4, g);
  [-1.2, 1.2].forEach(function(wx){ box(0.9, 0.85, 0.08, winMat, wx, 7.05, -2.02, g); });
  const r3 = createHipRoof(5.6, 4.2, 1.3, 1.45, MAT.roof); r3.position.set(0, 7.9, -3.4); g.add(r3);
  mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.7, 8), MAT.gold, 0, 9.5, -3.4, g);
  mesh(new THREE.SphereGeometry(0.24, 10, 8), MAT.gold, 0, 9.95, -3.4, g);
  // 檐下悬灯
  g.add(createHangingLantern(-3.2, 2.75, -1.0, true, 0.95));
  g.add(createHangingLantern( 3.2, 2.75, -1.0, true, 0.95));
  addCollider('library', 0, -3.4, 4.5);

  // 照心壁（左前方）
  const steleG = new THREE.Group(); steleG.position.set(-6.0, 0, 1.3); g.add(steleG);
  box(3.0, 0.55, 1.1, MAT.stoneDark, 0, 0.28, 0, steleG);
  const jadeMat = new THREE.MeshStandardMaterial({ color: 0x6f9a8a, roughness: 0.35, metalness: 0.2, emissive: 0x1f4a44, emissiveIntensity: 0.35 });
  box(2.3, 2.9, 0.42, jadeMat, 0, 2.0, 0, steleG);
  [-1.32, 1.32].forEach(function(sx){ box(0.26, 3.0, 0.6, MAT.stone, sx, 1.85, 0, steleG); });
  box(3.1, 0.22, 0.8, MAT.stoneLight, 0, 3.46, 0, steleG);
  const sr = createHipRoof(3.9, 1.7, 0.55, 0.6, MAT.roofGrey); sr.position.set(0, 3.56, 0); steleG.add(sr);
  // 壁面玉光
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.3), new THREE.MeshBasicMaterial({ color: 0xbfeee0, transparent: true, opacity: 0.22 }));
  sheen.position.set(0, 2.05, 0.23); steleG.add(sheen);
  const sglow = makeGlowSprite(0x8fe0cf, 2.6, 0.3); sglow.position.set(0, 2.2, 0.4); steleG.add(sglow);
  registerInteract('library', steleG, [-6.0, 0, 1.3], [-6.0, 4.6, 1.3], { kind: 'poi', id: 'library_stele', label: '照心壁', scene: 'library' });
  addCollider('library', -6.0, 1.3, 1.7);

  // 借阅登记案（右前方）
  const deskG = new THREE.Group(); deskG.position.set(4.8, 0, 1.7); g.add(deskG);
  box(2.2, 0.14, 0.92, MAT.woodMid, 0, 0.98, 0, deskG);
  [[-0.95, -0.34], [0.95, -0.34], [-0.95, 0.34], [0.95, 0.34]].forEach(function(lp){ box(0.14, 0.98, 0.14, MAT.woodDark, lp[0], 0.49, lp[1], deskG); });
  box(2.0, 0.62, 0.7, MAT.wood, 0, 0.58, 0, deskG);
  // 摊开的登记簿
  box(0.9, 0.05, 0.62, MAT.paper, -0.35, 1.07, 0.04, deskG);
  box(0.04, 0.06, 0.64, MAT.redDark, -0.35, 1.08, 0.04, deskG);
  // 还回来的书摞
  box(0.62, 0.1, 0.44, new THREE.MeshStandardMaterial({ color: 0x4f6b7a, roughness: 0.8 }), 0.62, 1.1, -0.12, deskG);
  box(0.58, 0.09, 0.42, new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.85 }), 0.6, 1.19, -0.1, deskG);
  box(0.5, 0.08, 0.38, MAT.paper, 0.64, 1.27, -0.14, deskG);
  // 笔架与砚
  box(0.3, 0.08, 0.2, MAT.stoneDark, 0.02, 1.06, -0.2, deskG);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), MAT.woodDark, -0.04, 1.2, -0.2, deskG).rotation.z = 0.5;
  registerInteract('library', deskG, [4.8, 0, 1.7], [4.8, 2.5, 1.7], { kind: 'poi', id: 'library_desk', label: '借阅登记案', scene: 'library' });
  addCollider('library', 4.8, 1.7, 1.2);

  // 两侧书架
  function bookcase(x, z, rotY){
    const bg = new THREE.Group(); bg.position.set(x, 0, z); bg.rotation.y = rotY || 0; g.add(bg);
    box(2.4, 2.7, 0.7, MAT.wood, 0, 1.35, 0, bg);
    for (let s = 0; s < 3; s++){
      box(2.24, 0.08, 0.74, MAT.woodDark, 0, 0.72 + s * 0.78, 0, bg);
      for (let b = 0; b < 8; b++){
        const bm = new THREE.MeshStandardMaterial({ color: [0x4f6b7a, 0x7a5a3a, 0x5f7a55, 0x8a3a2e, 0x6a5f7a][(b + s) % 5], roughness: 0.85 });
        box(0.17, 0.52 + ((b * 7 + s) % 3) * 0.04, 0.5, bm, -0.98 + b * 0.28, 1.04 + s * 0.78, 0.05, bg);
      }
    }
    addCollider('library', x, z, 1.35);
  }
  bookcase(-8.2, -1.6, 0.35);
  bookcase(8.4, -2.0, -0.3);

  // 青铜香炉
  mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.5, 10), MAT.bronze, 0, 0.55, 0.7, g);
  mesh(new THREE.CylinderGeometry(0.5, 0.46, 0.12, 10), MAT.bronze, 0, 0.84, 0.7, g);
  [-1, 1].forEach(function(s){ mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), MAT.bronze, s * 0.3, 0.21, 0.7, g); });
  addCollider('library', 0, 0.7, 0.55);

  // 石灯与松
  const sl1 = createStoneLantern(0.85, 5, true); sl1.position.set(-6.4, 0, 3.9); g.add(sl1); addCollider('library', -6.4, 3.9, 0.5);
  const sl2 = createStoneLantern(0.85, 5, true); sl2.position.set(6.6, 0, 3.7); g.add(sl2); addCollider('library', 6.6, 3.7, 0.5);
  g.add(createPine(-8.4, 0, 3.6, 0.85, 0.08)); addCollider('library', -8.4, 3.6, 0.5);
  g.add(createPine(8.6, 0, 0.7, 0.78, -0.06)); addCollider('library', 8.6, 0.7, 0.5);
  g.add(createPine(-8.8, 0, -4.2, 0.7, 0.05));
  g.add(createPine(8.8, 0, -4.6, 0.72, -0.04));

  // NPC：藏经阁执事 · 柳执事
  const liu = createPerson({ robe: 0x2f4a5f, trim: 0xc9a45c, hat: 'fu', pack: false, beard: true, scale: 1.02 });
  liu.position.set(1.8, 0, 2.4); liu.rotation.y = 0.15; g.add(liu);
  registerInteract('library', liu, [1.8, 0, 2.4], [1.8, 2.85, 2.4], { kind: 'npc', id: 'liu', label: '藏经阁执事·柳执事', scene: 'library' });
  addCollider('library', 1.8, 2.4, 0.55);

  buildWalkPlane('library', 19.2, 11.2);
}

/* ---------------- 4. 场景二：丹霞峰 ---------------- */
function buildDanxiaScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.danxia = { key: 'danxia', group: g, bounds: { minX: -9.6, maxX: 9.6, minZ: -6.6, maxZ: 5.6 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 3.6] };

  const redRock = new THREE.MeshStandardMaterial({ color: 0x8a4a38, roughness: 0.96, flatShading: true });
  const redDark = new THREE.MeshStandardMaterial({ color: 0x5f3226, roughness: 0.98, flatShading: true });
  const redLight = new THREE.MeshStandardMaterial({ color: 0xb0704e, roughness: 0.92, flatShading: true });

  // 台地与赤石铺地
  const mesa = new THREE.CylinderGeometry(13.5, 20, 32, 12, 4); displace(mesa, 0.9);
  mesh(mesa, redDark, 0, -16.2, -0.8, g, false, true);
  const platGeo = new THREE.BoxGeometry(21.5, 3.6, 13.4, 9, 2, 6); displace(platGeo, 0.4, 1.75);
  mesh(platGeo, redLight, 0, -1.8, -0.5, g, false, true);
  box(19.2, 0.12, 10.8, MAT.stone, 0, 0.02, -0.4, g, false, true);
  // 丹房前青砖场院（压住裸石台面，与山门/坊市同一套铺装语汇）
  box(14.6, 0.14, 7.4, MAT.stonePave, 0.2, 0.06, 0.7, g, false, true);
  box(14.6, 0.1, 0.5, MAT.stoneDark, 0.2, 0.07, 4.35, g, false, true);
  box(14.6, 0.1, 0.5, MAT.stoneDark, 0.2, 0.07, -2.95, g, false, true);
  for (let i = 0; i < 8; i++){
    const topY = -(i + 1) * 0.36;
    box(5.8, 0.4, 0.64, redLight, 0, topY - 0.2, 6.2 + i * 0.62, g);
  }

  // 丹霞赤壁（背景三层崖）
  function cliff(x, z, rBot, rTop, h, mat, rotY){
    const cg = new THREE.CylinderGeometry(rTop, rBot, h, 7, 3);
    displace(cg, rTop * 0.16);
    const m = mesh(cg, mat, x, h / 2 - 0.2, z, g);
    if (rotY) m.rotation.y = rotY;
    return m;
  }
  cliff(-6.2, -7.2, 4.6, 2.6, 10.2, redRock, 0.3);
  cliff(-0.8, -7.8, 5.4, 3.0, 12.0, redDark, 0.9);
  cliff(4.6, -7.2, 4.6, 2.4, 9.2, redRock, 0.1);
  cliff(8.6, -6.4, 3.2, 1.8, 9.8, redDark, 0.5);
  // 崖壁丹霞层理（浅色横带）
  [[-6.2, -5.2, 3.2, 2.6], [-0.8, -5.0, 3.8, 3.1], [4.6, -5.1, 3.2, 2.4]].forEach(function(b){
    box(b[2], 0.3, 0.6, redLight, b[0], b[3], b[1], g, false, true);
    box(b[2] * 0.9, 0.24, 0.6, redLight, b[0] + 0.2, b[3] + 1.7, b[1], g, false, true);
  });

  // 丹房
  const house = createHouse(4.2, 2.6, 3.2, { wallMat: new THREE.MeshStandardMaterial({ color: 0x8d6a52, roughness: 0.92 }), roofMat: MAT.roofGrey, plaque: '丹房' });
  house.position.set(-4.8, 0, -2.6); g.add(house);
  addCollider('danxia', -4.8, -2.6, 2.9);
  // 丹房烟囱
  mesh(new THREE.BoxGeometry(0.5, 1.8, 0.5), MAT.stoneDark, -6.2, 3.6, -3.4, g);

  // 地火井（中心偏左）
  const wellG = new THREE.Group(); wellG.position.set(1.6, 0, -0.8); g.add(wellG);
  mesh(new THREE.CylinderGeometry(1.56, 1.78, 0.86, 12), MAT.stoneDark, 0, 0.43, 0, wellG);
  mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.12, 12), MAT.stone, 0, 0.92, 0, wellG);
  const lava = mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.72, 12), new THREE.MeshBasicMaterial({ color: 0xff7a2a }), 0, 0.36, 0, wellG);
  const core = makeGlowSprite(0xff8a36, 2.6, 0.34); core.position.set(0, 1.05, 0); wellG.add(core);
  // 井口一圈赤金火纹（贴面，替代原先糊成一团的大光斑）
  for (let i = 0; i < 6; i++){
    const a = i / 6 * Math.PI * 2;
    const fl = makeGlowSprite(0xffb04a, 1.1, 0.5); fl.position.set(Math.cos(a) * 1.05, 1.02, Math.sin(a) * 1.05); wellG.add(fl);
  }
  const fireLight = new THREE.PointLight(0xff7a35, 9, 15, 2); fireLight.position.set(0, 1.5, 0); wellG.add(fireLight);
  // 井口木架与铁链
  [[-1.35, -1.0], [1.35, -1.0]].forEach(function(p){ box(0.16, 2.2, 0.16, MAT.woodDark, p[0], 1.1, p[1], wellG); });
  box(2.9, 0.14, 0.16, MAT.woodDark, 0, 2.2, -1.0, wellG);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), MAT.ironRust, 0.5, 1.55, -0.9, wellG).rotation.z = 0.5;
  // 赤铜丹炉（井旁）
  const furnace = new THREE.Group(); furnace.position.set(3.6, 0, -2.4); g.add(furnace);
  mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.95, 12), MAT.bronze, 0, 0.5, 0, furnace);
  mesh(new THREE.CylinderGeometry(0.68, 0.6, 0.2, 12), MAT.bronze, 0, 1.02, 0, furnace);
  mesh(new THREE.ConeGeometry(0.42, 0.4, 10), MAT.gold, 0, 1.32, 0, furnace);
  [0, 2.1, 4.2].forEach(function(a){ box(0.1, 0.34, 0.1, MAT.ironRust, Math.cos(a) * 0.42, 0.17, Math.sin(a) * 0.42, furnace); });
  const fglow = makeGlowSprite(0xffb05a, 1.8, 0.4); fglow.position.set(0, 1.38, 0); furnace.add(fglow);
  registerInteract('danxia', wellG, [1.6, 0, -0.8], [1.6, 3.1, -0.8], { kind: 'poi', id: 'danxia_well', label: '地火井', scene: 'danxia' });
  addCollider('danxia', 1.6, -0.8, 2.0);
  addCollider('danxia', 3.6, -2.4, 0.85);

  // 金髓崖（右侧崖壁）
  const cliffG = new THREE.Group(); cliffG.position.set(5.9, 0, -3.9); g.add(cliffG);
  const slab = box(2.6, 3.9, 1.5, redRock, 0, 1.95, 0, cliffG); slab.rotation.y = -0.35;
  const slab2 = box(1.6, 2.9, 1.2, redDark, 0.9, 1.45, 0.7, cliffG); slab2.rotation.y = -0.15;
  // 崖缝金丝
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xf0c860 });
  const vein = box(0.14, 1.9, 0.1, goldMat, -0.62, 1.85, 0.72, cliffG); vein.rotation.y = -0.35;
  for (let i = 0; i < 4; i++){
    const leaf = mesh(new THREE.ConeGeometry(0.07, 0.5, 4), goldMat, -0.9 + i * 0.22, 2.75 + (i % 2) * 0.18, 0.62 - i * 0.06, cliffG);
    leaf.rotation.z = (i - 1.5) * 0.3;
  }
  const cglow = makeGlowSprite(0xf0c860, 2.4, 0.42); cglow.position.set(-0.6, 2.2, 0.9); cliffG.add(cglow);
  registerInteract('danxia', cliffG, [5.4, 0, -3.4], [5.4, 4.9, -3.4], { kind: 'poi', id: 'danxia_cliff', label: '金髓崖壁', scene: 'danxia' });
  addCollider('danxia', 5.9, -3.9, 2.1);

  // NPC：丹房主事 · 火工长老
  const huo = createPerson({ robe: 0x6b3a24, trim: 0xd9ac55, hat: 'none', pack: false, beard: true, scale: 1.06 });
  huo.position.set(2.4, 0, 2.5); huo.rotation.y = -0.2; g.add(huo);
  registerInteract('danxia', huo, [2.4, 0, 2.5], [2.4, 2.95, 2.5], { kind: 'npc', id: 'huo', label: '丹房主事·火工长老', scene: 'danxia' });
  addCollider('danxia', 2.4, 2.5, 0.55);
  // 告示牌（丹房门口）
  const notice = new THREE.Group(); notice.position.set(4.6, 0, 1.4); notice.rotation.y = -0.3; g.add(notice);
  box(0.12, 1.9, 0.12, MAT.woodDark, -0.6, 0.95, 0, notice); box(0.12, 1.9, 0.12, MAT.woodDark, 0.6, 0.95, 0, notice);
  box(1.3, 1.1, 0.08, MAT.woodMid, 0, 1.45, 0, notice);
  box(1.0, 0.78, 0.04, MAT.paper, 0, 1.45, 0.06, notice);
  addCollider('danxia', 4.6, 1.4, 0.8);

  // 石灯与枯松
  const sl1 = createStoneLantern(0.85, 5, true); sl1.position.set(-6.6, 0, 3.9); g.add(sl1); addCollider('danxia', -6.6, 3.9, 0.5);
  const sl2 = createStoneLantern(0.85, 5, true); sl2.position.set(6.8, 0, 3.6); g.add(sl2); addCollider('danxia', 6.8, 3.6, 0.5);
  g.add(createPine(-8.4, 0, 1.0, 0.72, 0.08)); addCollider('danxia', -8.4, 1.0, 0.5);
  g.add(createPine(8.6, 0, 0.6, 0.68, -0.06)); addCollider('danxia', 8.6, 0.6, 0.5);

  buildWalkPlane('danxia', 19.2, 11.2);
}

const _v12BaseBuildRavine = buildRavineScene;
buildRavineScene = function(){
  _v12BaseBuildRavine();
  buildLibraryScene();
  buildDanxiaScene();
};

/* ---------------- 5. 新场景交互（对话 / 卡点 / 勘验） ---------------- */
function v12TalkGateFire(){
  v12EnsureState();
  if (state.cult.gateJsFire) return '<p>炉已开过，凝元丹就在你行囊里。</p>';
  if (state.realmIdx !== 1 || state.layer !== 1) return '<p>火工长老瞥你一眼：“这炉只给筑基初期冲中期的人开——你现在用不上。”</p>';
  if ((state.money || 0) < V12_GATE_COST.fire) return '<p>“炉料钱 ' + V12_GATE_COST.fire + ' 枚灵钱，少一枚不点火。”（你的灵钱不够。）</p>';
  state.money -= V12_GATE_COST.fire;
  spendMinutes(8 * 120);
  state.cult.gateJsFire = true;
  bagAdd('dan_ningyuan', 1);
  cultLog('在丹霞峰地火井借地火开炉，炼成「凝元丹」');
  return '<p>火工长老把炉门一挑，赤金地火顺着炉膛舔上来。丹丸在炉心转了三转，凝出一道沉金纹——“成了。拿去。”（灵钱 −' + V12_GATE_COST.fire + '，耗时 8 时辰，行囊 +凝元丹×1）</p><p style="color:#8fd0a5;">【卡点 · 缺地火】已过：可以冲筑基中期了。</p>';
}
function v12TalkGateArray(){
  v12EnsureState();
  if (state.cult.gateJsArray) return '<p>“阵图已在你手上，好生护着周天经脉。”</p>';
  if (state.realmIdx !== 1 || state.layer !== 2) return '<p>柳执事摇头：“此图只借筑基中期冲后期的人——你现在的火候用不上。”</p>';
  if ((state.money || 0) < V12_GATE_COST.array) return '<p>“押金 ' + V12_GATE_COST.array + ' 枚灵钱，少一枚都不成。”（你的灵钱不够。）</p>';
  state.money -= V12_GATE_COST.array;
  spendMinutes(4 * 120);
  state.cult.gateJsArray = true;
  cultLog('向藏经阁柳执事借阅《周天护脉阵图》');
  return '<p>柳执事从二层书架搬下一卷青布包着的阵图，展开来是周天三百六十处穴位的气息走向。“三日之内来还。”（押灵钱 −' + V12_GATE_COST.array + '，耗时 4 时辰）</p><p style="color:#8fd0a5;">【卡点 · 缺护道阵】已过：可以冲筑基后期了。</p>';
}
function v12TalkGateXin(){
  v12EnsureState();
  if (state.cult.gateJsXin) return '<p>照心壁已照过你一回，壁面清清静静。</p>';
  if (state.realmIdx !== 1 || state.layer !== 3) return '<p>你还没到照心壁显影的火候（须筑基后期冲圆满）。</p>';
  const cnt = (state.cult.brokenCount || 0) + (state.cult.mineCount || 0);
  if (cnt < 2) return '<p>壁面死水一片——你局中无根，先破/设两局再来（当前 ' + cnt + ' 局，须 ≥2 局）。</p>';
  spendMinutes(12 * 120);
  state.cult.gateJsXin = true;
  cultLog('在藏经阁照心壁前静坐一夜');
  return '<p>你盘坐在照心壁前，从入夜到天明。壁面先是一片死水，后来渐渐映出你这些年在局里进出的影子……天光透进窗时，心里那点发虚的根，稳了。（耗时 12 时辰）</p><p style="color:#8fd0a5;">【卡点 · 缺心境】已过：可以冲筑基圆满了。</p>';
}
function v12TalkGateZifu(){
  v12EnsureState();
  if (state.cult.gateZifu) return '<p>紫府已在地火旁温养过了。</p>';
  if (state.realmIdx !== 2 || state.layer !== 1) return '<p>火工长老道：“紫府温养是给刚开府的人稳神魂的——你现在用不着。”</p>';
  if ((state.money || 0) < V12_GATE_COST.zifu) return '<p>“温养三日要烧丹房的火料，' + V12_GATE_COST.zifu + ' 枚灵钱。”（你的灵钱不够。）</p>';
  state.money -= V12_GATE_COST.zifu;
  spendMinutes(3 * 1440);
  state.cult.gateZifu = true;
  cultLog('在丹霞峰地火井旁静养三日，借地火温养紫府');
  return '<p>你在井旁蒲团上坐了三天三夜。地火温热如药汤，紫府里那盏神魂之灯一点点稳了下来。（灵钱 −' + V12_GATE_COST.zifu + '，耗时 3 日）</p><p style="color:#8fd0a5;">【卡点 · 缺紫府温养】已过：可以冲紫府圆满了。</p>';
}
function v12TalkBuyJinsui(){
  v12EnsureState();
  if (state.realmIdx < 2) return '<p>火工长老嗤了一声：“你紫府都没开，要金髓做什么？”</p>';
  if ((state.money || 0) < V12_GATE_COST.jinsui) return '<p>“代寻一份金髓，' + V12_GATE_COST.jinsui + ' 枚灵钱，不二价。”（你的灵钱不够。）</p>';
  state.money -= V12_GATE_COST.jinsui;
  spendMinutes(2 * 1440);
  bagAdd('item_jinsui', 1);
  cultLog('花 ' + V12_GATE_COST.jinsui + ' 枚灵钱请丹霞峰丹房代寻，得结丹灵物「金髓」一份');
  return '<p>火工长老两天后从丹房内库捧出一只温热的玉盒：“丹房存的一份金髓，百年没动过——便宜你。”（灵钱 −' + V12_GATE_COST.jinsui + '，耗时 2 日，行囊 +金髓×1）</p>';
}

function v12LibraryInteract(info){
  v12EnsureState();
  let title = '', subtitle = '', intro = '', actions = [];
  if (info.kind === 'npc' && info.id === 'liu'){
    title = '藏经阁执事 · 柳先生';
    subtitle = '藏经阁石阶前 · 管着借阅簿与照心壁';
    intro = '柳执事青布长衫洗得发白，袖口沾着一点靛蓝的墨渍。他抬眼看了看你：“借阅、还书、照心壁——三件事，说。”';
    actions = [
      { label: '问话 · 筑基之上的功法传承', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){
        if (state.realmIdx < 1) return '<p>柳执事眼皮也没抬：“练气还没坐满，问什么筑基之后的事？先把丹田里那口气练匀了再来。”</p>';
        return '<p>“筑基之后，靠苦坐是坐不上去的。”他把借阅簿往你面前一推，“中期要护道阵图，后期要照心壁，圆满要护心丹——三样，藏经阁出两样。阵图押六十枚灵钱；照心壁不要钱，要的是你局里有‘根’。”</p>';
      } },
      { label: '问话 · 照心壁的来历', min: 20, costLabel: '问话 · 耗时 1 刻', run: function(){
        return '<p>“老一辈传下来的，说这壁能照出修士的自欺。”柳执事顿了顿，“它不看你嘴上说什么，只看你做过什么——你破过的局、设过的局，它都记着。”</p>';
      } },
      { label: '借阅《周天护脉阵图》（押灵钱 ' + V12_GATE_COST.array + ' · 4 时辰）', min: 0, costLabel: '押灵钱 ' + V12_GATE_COST.array + ' · 耗时 4 时辰', run: v12TalkGateArray },
      { label: '在照心壁前静坐一夜（过「缺心境」卡点 · 12 时辰）', min: 0, costLabel: '耗时 12 时辰', run: v12TalkGateXin }
    ];
  } else if (info.id === 'library_stele'){
    title = '照心壁';
    subtitle = '藏经阁前 · 一方照出自欺的青玉佩壁';
    intro = '一方半人高的青玉佩壁立在石座上，壁面青润如镜，映出你立在壁前的影子。';
    actions = [
      { label: '细看壁面（15 分钟）', min: 15, costLabel: '细看 · 耗时 1 刻', run: function(){
        if ((state.karma || 0) >= 2) return '<p>壁面上浮起一团散不开的浊影，影子里有被你坑过的人模样——业力缠身，壁面照出来的全是自欺。</p><p style="color:#f08a78;">业力 ' + state.karma + ' 桩：照心壁蒙尘。少行贪心之事，壁面自清。</p>';
        if ((state.cult.brokenCount || 0) + (state.cult.mineCount || 0) >= 2) return '<p>壁面如水，映出你破局、设局时的两个背影——影子站得很直，没有发虚。<b style="color:#8fd0a5;">壁面清明：可在此静坐过「缺心境」。</b></p>';
        return '<p>壁面一片死水，映不出什么来。柳执事在旁道：“你局里还没长出根，照心壁懒得照你。”</p>';
      } },
      { label: '贴壁静坐一夜（过「缺心境」卡点 · 12 时辰）', min: 0, costLabel: '耗时 12 时辰', run: v12TalkGateXin },
      { label: '拂去基座上的香灰（10 分钟）', min: 10, costLabel: '拂灰 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('照心壁基座香灰：柳执事每日辰时拂一次，壁下常年无尘。')) addInsight('照心壁基座香灰：柳执事每日辰时拂一次，壁下常年无尘。');
        return '<p>基座香灰薄薄一层，香脚却断得齐整——有人每天辰时来拂一次，从来不多话。</p>';
      } }
    ];
  } else if (info.id === 'library_desk'){
    title = '借阅登记案';
    subtitle = '藏经阁门前 · 一本《借阅登记簿》与一摞还回的旧书';
    intro = '木案上摊着一本厚厚一册《借阅登记簿》，旁边立着笔架、压着半张未干的“新书入阁”签条。';
    actions = [
      { label: '翻一翻《借阅登记簿》（20 分钟）', min: 20, costLabel: '翻簿 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('近月借阅簿：丹房火工长老借《地火返潮图》；外门周师兄借《三阴草谱》，逾期未还。')) addInsight('近月借阅簿：丹房火工长老借《地火返潮图》；外门周师兄借《三阴草谱》，逾期未还。');
        return '<p>簿子写得工整：近月来，丹房火工长老借走过《地火返潮图》；再往前翻几页，有一行写“外门周师兄 借《三阴草谱》”，后头画了个没还的圈。</p><p style="color:#8fd3de;">→ 百艺洞察：丹房靠《地火返潮图》看火候；周师兄早就在翻三阴草的书了。</p>';
      } },
      { label: '看案头那摞还回来的书（15 分钟）', min: 15, costLabel: '翻书 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('《周天护脉阵图》旧借签注“筑基以上可借，押灵钱六十”。')) addInsight('《周天护脉阵图》旧借签注“筑基以上可借，押灵钱六十”。');
        return '<p>最上头那卷书里夹着一张旧借签，墨迹已淡：“周天护脉阵图——筑基以上可借，押灵钱六十，三日必还。”</p><p style="color:#8fd3de;">→ 百艺洞察：要过筑基「缺护道阵」这一关，找柳执事押六十灵钱借它。</p>';
      } },
      { label: '替柳执事研一砚墨（10 分钟）', min: 10, costLabel: '研墨 · 耗时 1 刻', run: function(){
        return '<p>你挽起袖子把砚台磨得墨香四溢。柳执事瞥了一眼，语气缓了些：“心倒是细。借阵图的事，晚些来。”</p>';
      } }
    ];
  }
  openTalk(title, subtitle, intro, actions);
  try { if (typeof v11InspectAttach === 'function') v11InspectAttach(info); } catch (e) {}
}

function v12DanxiaInteract(info){
  v12EnsureState();
  let title = '', subtitle = '', intro = '', actions = [];
  if (info.kind === 'npc' && info.id === 'huo'){
    title = '丹房主事 · 火工长老';
    subtitle = '丹霞峰丹房前 · 一身炉灰、手背叠着旧烫疤';
    intro = '火工长老赤着半条胳膊，手背上三块烫出来的旧疤叠成一片。他抄起炉钩挑开炉门看了一眼，才回头：“开炉、寻金髓、问旧例——三样，说。”';
    actions = [
      { label: '问话 · 地火井开炉的规矩', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){
        if (state.realmIdx < 1) return '<p>“练气的小崽子？去去去，通脉之前别往地火边上凑。”</p>';
        return '<p>“筑基初期缺的是‘地火’——光靠丹田里那点火，烧不开经脉。”他拿炉钩指了指井口，“来丹霞峰地火井，开一炉凝元丹，这关就算过了。炉料钱四十枚灵钱，先交。”</p>';
      } },
      { label: '借地火开炉 · 炼「凝元丹」（灵钱 ' + V12_GATE_COST.fire + ' · 8 时辰）', min: 0, costLabel: '灵钱 ' + V12_GATE_COST.fire + ' · 耗时 8 时辰', run: v12TalkGateFire },
      { label: '请丹房代寻一份「金髓」（灵钱 ' + V12_GATE_COST.jinsui + ' · 2 日）', min: 0, costLabel: '灵钱 ' + V12_GATE_COST.jinsui + ' · 耗时 2 日', run: v12TalkBuyJinsui },
      { label: '问话 · 丹房“试火徒”的旧例', min: 20, costLabel: '问话 · 耗时 1 刻', run: function(){
        if (state.realmIdx >= 1 && !state.insights.includes('丹房真告示必盖火工长老火纹铜印；不盖印的“试火徒”告示，多是要拿活人填炉的私招。')) addInsight('丹房真告示必盖火工长老火纹铜印；不盖印的“试火徒”告示，多是要拿活人填炉的私招。');
        return '<p>“试火徒？那是正经差事，年年都招。”火工长老把炉钩往地上一顿，“可丹房贴出去的告示，必盖我这枚火纹铜印——不盖印的，你别去坐那个蒲团。”</p>';
      } }
    ];
  } else if (info.id === 'danxia_well'){
    title = '地火井';
    subtitle = '丹霞峰地火口 · 赤焰终年不熄';
    intro = '井口一圈被烧成暗红的青石，井底一线赤金火色终年不熄，热浪一阵阵往上扑。井沿铁链磨得发亮。';
    actions = [
      { label: '探身看井（15 分钟）', min: 15, costLabel: '细看 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('地火井火色赤中带金，是返潮将至之兆——丹房历书上写“火色转金，七日返潮”。')) addInsight('地火井火色赤中带金，是返潮将至之兆——丹房历书上写“火色转金，七日返潮”。');
        return '<p>你扶着铁链往下看：井底火色赤中带金，像一锅将沸未沸的赤铜水。热浪扑上来，烤得人眉发发焦。（返潮之兆：火色转金。）</p>';
      } },
      { label: '借地火开炉 · 炼「凝元丹」（灵钱 ' + V12_GATE_COST.fire + ' · 8 时辰）', min: 0, costLabel: '灵钱 ' + V12_GATE_COST.fire + ' · 耗时 8 时辰', run: v12TalkGateFire },
      { label: '地火井旁静养 · 紫府温养三日（灵钱 ' + V12_GATE_COST.zifu + ' · 3 日）', min: 0, costLabel: '灵钱 ' + V12_GATE_COST.zifu + ' · 耗时 3 日', run: v12TalkGateZifu }
    ];
  } else if (info.id === 'danxia_cliff'){
    title = '金髓崖壁';
    subtitle = '丹霞峰背阴崖 · 石缝里挂着一线金丝';
    intro = '崖壁背阴处一道石缝，缝口苔藓上挂着一线极细的金色反光，日光一晃，那线金纹竟像活的。';
    actions = [
      { label: '打量崖壁（15 分钟）', min: 15, costLabel: '细看 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('真金髓芝的金丝长在芝肉里，隔崖缝也见它缓缓游动；金粉浮表的必是假的。')) addInsight('真金髓芝的金丝长在芝肉里，隔崖缝也见它缓缓游动；金粉浮表的必是假的。');
        return '<p>你踮脚细看：那线金丝是从芝肉里透出来的，隐隐还在游动——不是金粉能刷出来的样子。（若遇人拿“金丝浮表”的金髓芝兜售，必是假的。）</p>';
      } },
      { label: '看崖下旧迹（15 分钟）', min: 15, costLabel: '细看 · 耗时 1 刻', run: function(){
        if (!state.insights.includes('金髓崖有半截被刀割断的旧绳梯与旧药篓——早年有人在此做过“请君下崖”的局。')) addInsight('金髓崖有半截被刀割断的旧绳梯与旧药篓——早年有人在此做过“请君下崖”的局。');
        return '<p>崖下石缝里卡着半截旧绳梯，断口是被刀割过的齐口；再往下还泡烂着一只旧药篓。看来这崖壁上，早年吃过亏的不止一人。</p>';
      } },
      { label: '以玉铲探缝（30 分钟）', min: 30, costLabel: '探缝 · 耗时 2 刻', run: function(){
        return '<p>你以玉铲刚探进缝口半寸，一股柔风便从缝里涌出，把铲子轻轻推了回来——残禁还在，只守不杀。硬取不得，须等它“送客”的那口气，或留意丹霞峰的风声（机缘）。</p>';
      } }
    ];
  }
  openTalk(title, subtitle, intro, actions);
  try { if (typeof v11InspectAttach === 'function') v11InspectAttach(info); } catch (e) {}
}

const _v12BaseOpenInteraction = openInteraction;
openInteraction = function(info){
  if (info && info.scene === 'library' && (info.id === 'liu' || info.id === 'library_stele' || info.id === 'library_desk')){
    return v12LibraryInteract(info);
  }
  if (info && info.scene === 'danxia' && (info.id === 'huo' || info.id === 'danxia_well' || info.id === 'danxia_cliff')){
    return v12DanxiaInteract(info);
  }
  return _v12BaseOpenInteraction.apply(this, arguments);
};

/* ---------------- 6. 新勘验特写（6 处：2 人 + 4 物） ---------------- */
const V12_INSPECT = {
  'npc:liu': {
    title: '柳执事 · 近身特写', subtitle: '藏经阁石阶 · 袖口、腰间钥匙、手中书卷、案上借阅簿',
    spots: [
      { id: 'cuff', name: '袖口', x: 240, y: 344, r: 32,
        any: { insight: '柳执事袖口有靛蓝墨渍与糨糊痕——他常亲手修补旧册。', text: '袖口那点靛蓝是旧书铺的印色，旁边还沾着一星糨糊痕——常亲手补书的人才有。' } },
      { id: 'keys', name: '腰间钥匙串', x: 438, y: 340, r: 28,
        any: { insight: '柳执事腰挂“丙字三层”小木牌——顶层锁着历代结丹手记，非借阅可得。', text: '一串铜钥匙，最大那把上挂着“丙字三层”的小木牌。' } },
      { id: 'book', name: '手中书卷', x: 610, y: 252, r: 28,
        any: { text: '手里那卷《衡照宗规》翻到了“私抄外传，逐出山门”一条，折角都磨白了。' } },
      { id: 'ledger', name: '案上借阅簿', x: 566, y: 366, r: 42,
        any: { insight: '借阅簿上《周天护脉阵图》后注“筑基以上可借，押灵钱六十”。', text: '簿子摊着的那页写着：“周天护脉阵图——筑基以上可借，押灵钱六十，三日必还。”' } }
    ]
  },
  'npc:huo': {
    title: '火工长老 · 近身特写', subtitle: '丹霞峰丹房前 · 手背旧疤、腰间铜印、炉钩、袖口',
    spots: [
      { id: 'scar', name: '手背旧疤', x: 300, y: 332, r: 32,
        any: { insight: '火工长老手背三块旧烫疤叠成一片——替丹房挡了三十年炉火的人。', text: '三块烫疤叠成一片，旧得发亮——这是常年守炉的人才会有的伤。' } },
      { id: 'seal', name: '腰间铜印', x: 470, y: 336, r: 28,
        any: { insight: '火工长老腰间火纹铜印：正式告示必盖此印，“丹房外院”的小告示没盖。', text: '一枚火纹铜印挂在腰间，印面被炉灰养得乌亮——“丹房正经告示，都盖这个。”' } },
      { id: 'hook', name: '炉钩', x: 562, y: 252, r: 30,
        any: { text: '炉钩磨得雪亮，钩头还带着新淬的火色。' } },
      { id: 'sleeve', name: '袖口', x: 236, y: 256, r: 26,
        any: { text: '袖口卷到手肘，布边烧出一排小焦洞。' } }
    ]
  },
  'poi:library_stele': {
    title: '照心壁 · 近景特写', subtitle: '藏经阁前 · 壁面玉光、侧缘刻字、基座香灰',
    spots: [
      { id: 'sheen', name: '壁面玉光', x: 400, y: 214, r: 64,
        any: { insight: '照心壁照的是“自欺”：局里有根（破/设 ≥2 局）且业力未缠身，壁面才显清明。', text: '壁面青玉如镜，映出你立在壁前的影子。细看之下，影子里还有两道影子在墙根下递换着什么……' } },
      { id: 'inscription', name: '侧缘刻字', x: 248, y: 190, r: 30,
        any: { text: '侧缘一行小字：“心有所欺，则壁有色；行无所愧，则壁自清。”' } },
      { id: 'ash', name: '基座香灰', x: 540, y: 356, r: 34,
        any: { text: '基座香灰积了半寸，香脚却断得齐整——有人每日辰时来拂一次，从不多言。' } }
    ]
  },
  'poi:library_desk': {
    title: '借阅登记案 · 桌面特写', subtitle: '藏经阁门前 · 登记簿、还书摞、砚台',
    spots: [
      { id: 'book', name: '借阅登记簿', x: 380, y: 300, r: 56,
        any: { insight: '近月借阅簿：丹房火工长老借《地火返潮图》；外门周师兄借《三阴草谱》，逾期未还。', text: '摊开的那页写得工整：丹房火工长老借《地火返潮图》——再往前翻，一行小字“外门周师兄 借《三阴草谱》”，后头画了个没还的圈。' } },
      { id: 'stack', name: '还书摞', x: 214, y: 330, r: 40,
        any: { insight: '旧借签：《周天护脉阵图》——筑基以上可借，押灵钱六十。', text: '最上头那卷夹着旧借签：“周天护脉阵图——筑基以上可借，押灵钱六十，三日必还。”' } },
      { id: 'ink', name: '砚台', x: 594, y: 322, r: 30,
        any: { text: '砚池里墨汁新研，旁边压着半张未干的“新书入阁”签条。' } }
    ]
  },
  'poi:danxia_well': {
    title: '地火井 · 井口特写', subtitle: '丹霞峰地火口 · 井底火色、井壁朱符、井口铁链',
    spots: [
      { id: 'fire', name: '井底火色', x: 400, y: 296, r: 58,
        any: { insight: '地火井火色赤中带金，是返潮将至之兆——丹房历书上写“火色转金，七日返潮”。', text: '井底火光赤中带金，像一锅将沸未沸的赤铜水。热浪一阵阵扑上来，烤得人眉发发焦。' } },
      { id: 'rune', name: '井壁朱符', x: 248, y: 242, r: 30,
        any: { insight: '井壁朱符是“封火”旧符，笔画被地火烤得发白——这井的年头比丹房还老。', text: '井壁朱砂画的符已被地火烤得发白，笔画却还认得出：是一道“封火”的旧符。' } },
      { id: 'chain', name: '井口铁链', x: 564, y: 248, r: 34,
        any: { text: '铁链被烤得发暗红，链环却磨得发亮——常有人扶着它往井里看。' } }
    ]
  },
  'poi:danxia_cliff': {
    title: '金髓崖壁 · 崖缝特写', subtitle: '丹霞峰背阴崖 · 崖缝金丝、旧绳梯、崖下药篓',
    spots: [
      { id: 'vein', name: '崖缝金丝', x: 420, y: 232, r: 52,
        any: { insight: '真金髓芝的金丝长在芝肉里，隔崖缝也见它缓缓游动；金粉浮表的必是假的。', text: '石缝里那一线金丝在日光下一晃，像活物一样缓缓游动——金丝是从芝肉里透出来的。' } },
      { id: 'ladder', name: '旧绳梯', x: 222, y: 250, r: 30,
        any: { insight: '金髓崖半截旧绳梯断口被刀割过——早年有人在此做过“请君下崖”的局。', text: '崖壁上垂着半截旧绳梯，断口是利刃割出来的齐口——不是磨断的。' } },
      { id: 'basket', name: '崖下药篓', x: 582, y: 360, r: 36,
        any: { text: '崖下石缝里卡着一只泡烂的旧药篓，篓底的编号是几十年前的旧制。' } }
    ]
  }
};
Object.assign(V11_INSPECT, V12_INSPECT);

const V12_INSPECT_ART = {
  'npc:liu':
    '<ellipse cx="400" cy="438" rx="200" ry="13" fill="#2b2016" opacity=".16"/>' +
    '<path d="M336 196 L464 196 L546 448 L254 448 Z" fill="#2f4a5f" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M360 196 L400 258 L440 196" fill="none" stroke="#1f1a14" stroke-width="3"/>' +
    '<path d="M310 244 L222 340 L256 368 L340 296" fill="#2f4a5f" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M222 340 L256 368 L272 350 L238 322 Z" fill="#253c4d" stroke="#1f1a14" stroke-width="2.6"/>' +
    '<circle cx="236" cy="342" r="2.4" fill="#1f3a6a"/><circle cx="248" cy="352" r="2" fill="#1f3a6a"/><circle cx="254" cy="362" r="2.4" fill="#1f3a6a"/>' +
    '<circle cx="512" cy="330" r="12" fill="none" stroke="#c9a45a" stroke-width="4"/><circle cx="528" cy="344" r="8" fill="none" stroke="#c9a45a" stroke-width="3.4"/>' +
    '<rect x="500" y="306" width="22" height="16" rx="2" fill="#b28d46" stroke="#1f1a14" stroke-width="2"/>' +
    '<g transform="rotate(-10 570 250)"><rect x="546" y="222" width="54" height="70" fill="#f2e8cf" stroke="#1f1a14" stroke-width="2.6"/><path d="M558 240 h30 M558 252 h30 M558 264 h30 M558 276 h22" stroke="#4a3a2a" stroke-width="2"/></g>' +
    '<circle cx="400" cy="132" r="46" fill="#e2c9a2" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M352 114 Q400 44 448 114 Q422 90 400 94 Q378 90 352 114Z" fill="#231a12"/>' +
    '<rect x="356" y="84" width="88" height="30" fill="#231a12" stroke="#1f1a14" stroke-width="2"/><line x1="366" y1="84" x2="366" y2="114" stroke="#b39252" stroke-width="3"/><line x1="434" y1="84" x2="434" y2="114" stroke="#b39252" stroke-width="3"/>' +
    '<path d="M380 138 Q388 132 396 138 M406 138 Q414 132 422 138" fill="none" stroke="#1f1a14" stroke-width="2.6"/>' +
    '<path d="M392 164 Q400 176 408 164 Q400 168 392 164Z" fill="#d8d2c0" stroke="#1f1a14" stroke-width="1.6"/>' +
    '<path d="M386 160 Q400 206 414 160" fill="none" stroke="#231a12" stroke-width="5"/>' +
    '<g transform="rotate(-4 590 366)"><rect x="500" y="330" width="182" height="70" fill="#f4ebd4" stroke="#1f1a14" stroke-width="2.6"/><line x1="590" y1="330" x2="590" y2="400" stroke="#1f1a14" stroke-width="1.6"/>' +
    '<path d="M512 350 h66 M512 362 h66 M512 374 h58 M602 350 h64 M602 362 h58 M602 374 h48" stroke="#5a4a3a" stroke-width="1.6" opacity=".7"/><rect x="606" y="334" width="10" height="60" fill="#b8392b"/></g>',
  'npc:huo':
    '<ellipse cx="400" cy="438" rx="200" ry="13" fill="#2b2016" opacity=".16"/>' +
    '<path d="M330 196 L470 196 L556 448 L244 448 Z" fill="#6b3a24" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M348 196 L400 268 L452 196" fill="none" stroke="#1f1a14" stroke-width="3"/>' +
    '<path d="M346 222 L238 300 L262 338 L360 282" fill="#8a4a30" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M238 300 L262 338 L280 330 L252 292 Z" fill="#e2c9a2" stroke="#1f1a14" stroke-width="2.6"/>' +
    '<ellipse cx="306" cy="322" rx="12" ry="7" fill="#b5523a" stroke="#1f1a14" stroke-width="2"/><ellipse cx="322" cy="334" rx="11" ry="6" fill="#b5523a" stroke="#1f1a14" stroke-width="2"/><ellipse cx="308" cy="342" rx="10" ry="6" fill="#b5523a" stroke="#1f1a14" stroke-width="2"/>' +
    '<circle cx="470" cy="336" r="15" fill="#b28d46" stroke="#1f1a14" stroke-width="2.8"/><path d="M462 336 q8 -12 16 0 q-8 12 -16 0Z" fill="#8d3324"/>' +
    '<line x1="520" y1="330" x2="612" y2="222" stroke="#3a2c1e" stroke-width="7"/><path d="M612 222 q16 -8 18 14 q-16 8 -22 -2Z" fill="#5a5a5a" stroke="#1f1a14" stroke-width="2.4"/>' +
    '<circle cx="400" cy="128" r="48" fill="#d9b08a" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M352 110 Q400 40 448 110 Q420 86 400 90 Q380 86 352 110Z" fill="#231a12"/>' +
    '<ellipse cx="400" cy="62" rx="20" ry="13" fill="#231a12"/><line x1="382" y1="58" x2="418" y2="58" stroke="#b39252" stroke-width="4"/>' +
    '<path d="M378 132 Q388 126 398 132 M404 132 Q414 126 424 132" fill="none" stroke="#1f1a14" stroke-width="2.8"/>' +
    '<path d="M384 168 Q400 182 416 168" fill="none" stroke="#1f1a14" stroke-width="2.8"/><path d="M388 162 Q400 200 412 162" fill="none" stroke="#231a12" stroke-width="4"/>' +
    '<g fill="#3a2a1a"><circle cx="486" cy="240" r="3"/><circle cx="500" cy="256" r="2.4"/><circle cx="474" cy="262" r="2.4"/></g>',
  'poi:library_stele':
    '<rect x="0" y="408" width="800" height="42" fill="#b0aa9a" opacity=".6"/>' +
    '<rect x="236" y="368" width="328" height="42" fill="#7a8580" stroke="#1f1a14" stroke-width="3"/>' +
    '<rect x="264" y="96" width="272" height="276" rx="8" fill="#6f9a8a" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<rect x="286" y="120" width="228" height="228" rx="6" fill="#8fc0b0" stroke="#1f1a14" stroke-width="1.6" opacity=".85"/>' +
    '<ellipse cx="400" cy="212" rx="70" ry="96" fill="#c8ece0" opacity=".55"/>' +
    '<path d="M380 300 Q360 230 376 160 M420 300 Q444 232 428 162" fill="none" stroke="#2f5a50" stroke-width="4" opacity=".55"/>' +
    '<path d="M214 200 v170 M586 200 v170" stroke="#8a857a" stroke-width="16"/>' +
    '<rect x="204" y="70" width="392" height="26" fill="#7a8580" stroke="#1f1a14" stroke-width="3"/>' +
    '<path d="M176 70 L400 22 L624 70 Z" fill="#465b60" stroke="#1f1a14" stroke-width="3.2"/>' +
    '<path d="M236 150 h8 v110 h-8Z M256 150 h8 v96 h-8Z" fill="#3a2c1e" opacity=".55"/>' +
    '<g fill="#a8a294"><ellipse cx="330" cy="404" rx="60" ry="10"/><ellipse cx="480" cy="410" rx="54" ry="9"/></g>' +
    '<g stroke="#8d3324" stroke-width="4"><line x1="440" y1="396" x2="470" y2="392"/><line x1="446" y1="404" x2="476" y2="400"/></g>',
  'poi:library_desk':
    '<rect x="0" y="352" width="800" height="98" fill="#6f4f2c" stroke="#1f1a14" stroke-width="3.2"/><rect x="0" y="352" width="800" height="12" fill="#8d6d45"/>' +
    '<g transform="rotate(-3 380 300)"><rect x="216" y="216" width="330" height="168" fill="#f4ebd4" stroke="#1f1a14" stroke-width="3.2"/><line x1="381" y1="216" x2="381" y2="384" stroke="#1f1a14" stroke-width="2.4"/>' +
    '<g stroke="#4a3a2a" stroke-width="2" opacity=".65"><path d="M234 246 h130 M234 264 h130 M234 282 h120 M234 300 h130 M234 318 h110 M234 336 h126 M234 354 h96"/><path d="M398 246 h130 M398 264 h118 M398 282 h130 M398 300 h104 M398 318 h126 M398 336 h112 M398 354 h90"/></g>' +
    '<rect x="530" y="226" width="10" height="96" fill="#b8392b"/></g>' +
    '<g><rect x="118" y="300" width="104" height="52" fill="#4f6b7a" stroke="#1f1a14" stroke-width="2.8"/><rect x="130" y="284" width="90" height="20" fill="#7a5a3a" stroke="#1f1a14" stroke-width="2.6"/><rect x="138" y="270" width="74" height="16" fill="#e9ddbe" stroke="#1f1a14" stroke-width="2.4"/></g>' +
    '<rect x="590" y="306" width="86" height="48" rx="4" fill="#3a3a40" stroke="#1f1a14" stroke-width="3"/><ellipse cx="633" cy="328" rx="28" ry="14" fill="#15151a"/>' +
    '<line x1="628" y1="322" x2="676" y2="228" stroke="#3a2c1e" stroke-width="6"/><path d="M676 228 q10 -14 2 -26 q-12 8 -4 26Z" fill="#231a12"/>',
  'poi:danxia_well':
    '<rect width="800" height="450" fill="#c9b8a0"/>' +
    '<ellipse cx="400" cy="250" rx="250" ry="140" fill="#5f3226" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<ellipse cx="400" cy="238" rx="222" ry="118" fill="#8a4a38" stroke="#1f1a14" stroke-width="3"/>' +
    '<ellipse cx="400" cy="240" rx="160" ry="82" fill="#2a1512" stroke="#1f1a14" stroke-width="3"/>' +
    '<ellipse cx="400" cy="256" rx="132" ry="62" fill="#ff8a3a" opacity=".92"/>' +
    '<ellipse cx="400" cy="262" rx="86" ry="38" fill="#ffd070"/>' +
    '<ellipse cx="400" cy="266" rx="42" ry="18" fill="#fff2c8"/>' +
    '<g fill="none" stroke="#7a2a1e" stroke-width="5"><path d="M244 168 q18 30 4 62 q-20 20 -12 46"/><path d="M556 164 q-16 32 -2 62 q18 22 8 44"/></g>' +
    '<g stroke="#1f1a14" stroke-width="3" fill="#6b3d26"><ellipse cx="400" cy="112" rx="20" ry="12"/><ellipse cx="428" cy="128" rx="18" ry="10"/><ellipse cx="376" cy="128" rx="18" ry="10"/><ellipse cx="404" cy="146" rx="16" ry="9"/></g>' +
    '<path d="M96 96 L184 400 M704 96 L616 400" stroke="#3a2c1e" stroke-width="14"/>' +
    '<rect x="70" y="78" width="660" height="22" fill="#3a2c1e" stroke="#1f1a14" stroke-width="3"/>' +
    '<line x1="470" y1="96" x2="430" y2="420" stroke="#6b3d26" stroke-width="7"/>' +
    '<g fill="#e8c26a" opacity=".85"><circle cx="400" cy="200" r="3"/><circle cx="452" cy="214" r="2.4"/><circle cx="350" cy="220" r="2.4"/><circle cx="420" cy="176" r="2"/></g>',
  'poi:danxia_cliff':
    '<rect width="800" height="450" fill="#b9a48c"/>' +
    '<path d="M80 450 L80 120 Q200 40 420 56 Q640 40 740 130 L740 450 Z" fill="#8a4a38" stroke="#1f1a14" stroke-width="3.4"/>' +
    '<path d="M80 230 Q260 200 430 224 Q600 204 740 236 L740 270 Q600 240 430 262 Q260 238 80 266 Z" fill="#b0704e" opacity=".85"/>' +
    '<path d="M80 330 Q260 304 430 326 Q600 306 740 338 L740 366 Q600 338 430 356 Q260 334 80 360 Z" fill="#b0704e" opacity=".7"/>' +
    '<path d="M380 80 Q366 190 392 300 Q380 380 400 450" fill="none" stroke="#1f1a14" stroke-width="8"/>' +
    '<path d="M392 110 Q404 200 390 290 Q398 350 392 410" fill="none" stroke="#f0c860" stroke-width="6"/>' +
    '<g fill="#f0c860" stroke="#1f1a14" stroke-width="1.4"><ellipse cx="392" cy="150" rx="18" ry="7" transform="rotate(-40 392 150)"/><ellipse cx="388" cy="196" rx="20" ry="7" transform="rotate(30 388 196)"/><ellipse cx="396" cy="240" rx="16" ry="6" transform="rotate(-30 396 240)"/></g>' +
    '<g stroke="#3a2c1e" stroke-width="4"><line x1="180" y1="120" x2="176" y2="300"/><line x1="204" y1="118" x2="200" y2="286"/><line x1="180" y1="170" x2="202" y2="170"/><line x1="178" y1="210" x2="200" y2="210"/><line x1="177" y1="250" x2="199" y2="250"/></g>' +
    '<path d="M176 300 l10 -18 M200 286 l-12 -12" stroke="#1f1a14" stroke-width="3"/>' +
    '<g transform="rotate(8 590 372)"><ellipse cx="590" cy="360" rx="64" ry="26" fill="#b28d46" stroke="#1f1a14" stroke-width="3"/><path d="M540 350 Q590 322 640 350" fill="none" stroke="#1f1a14" stroke-width="3"/><path d="M556 374 h68 M562 386 h56" stroke="#6b4a2a" stroke-width="2.4"/></g>'
};

const _v12BaseInspectArt = v11InspectArt;
v11InspectArt = function(key){
  if (V12_INSPECT_ART[key]){
    const bg = '<rect width="800" height="450" fill="#e9dfc8"/><rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".55"/>';
    const seal = '<g transform="translate(742,398)" opacity=".8"><rect width="36" height="36" rx="3" fill="#8d3324"/><text x="18" y="16" font-size="11" fill="#f6ecd4" text-anchor="middle">衡照</text><text x="18" y="30" font-size="11" fill="#f6ecd4" text-anchor="middle">勘验</text></g>';
    return bg + V12_INSPECT_ART[key] + seal;
  }
  return _v12BaseInspectArt(key);
};

const _v12BaseResetCam = resetCamForMode;
resetCamForMode = function(){
  _v12BaseResetCam();
  if (state.mode === 'scene'){
    if (state.currentNode === 'library') camState.theta = -0.10;
    else if (state.currentNode === 'danxia') camState.theta = 0.18;
  }
};
