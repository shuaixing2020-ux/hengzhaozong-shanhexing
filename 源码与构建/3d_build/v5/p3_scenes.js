/* =========================================================
   6. 三个可行走场景（山门 / 坊市 / 断魂涧）
   ========================================================= */
const SCENES = {}; // key -> { group, bounds, obstacles, interactables, walkPlane, spawn, interactById }
const riverFoams = [];
let noonBeam = null;
let ravineWarmLight = null;
const poiRings = [];

function addCollider(key, x, z, r){ SCENES[key].obstacles.push({ x: x, z: z, r: r }); }

function addGroundRing(parent, x, z, color, radius){
  const r = new THREE.Mesh(new THREE.RingGeometry(radius || 0.75, (radius || 0.75) + 0.12, 32), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.04, z);
  parent.add(r); poiRings.push(r);
  return r;
}

function registerInteract(key, group, labelPos, markerPos, info){
  group.traverse(function(o){
    if (o.isMesh) o.userData.interact = info;
  });
  // 扩大拾取热区
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.0, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.set(labelPos[0], 1.0, labelPos[2]); hit.userData.interact = info; hit.userData.isProxyHit = true;
  SCENES[key].group.add(hit);
  SCENES[key].hitMeshes.push(hit);
  // 头顶浮动菱形 + 文字标签 + 地面圆环
  const color = info.kind === 'npc' ? 0x7fd8e6 : (info.kind === 'boss' ? 0xf07a60 : 0xf0c86a);
  const mk = new THREE.Group(); mk.position.set(markerPos[0], markerPos[1], markerPos[2]);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), new THREE.MeshBasicMaterial({ color: color }));
  mk.add(gem); mk.add(makeGlowSprite(color, 1.3, 0.32));
  mk.userData.baseY = markerPos[1]; mk.userData.phase = rnd() * 6; mk.userData.gem = gem;
  mk.traverse(function(o){ o.userData.interact = info; });
  SCENES[key].group.add(mk);
  SCENES[key].markers.push(mk);
  const lab = makeLabel(info.label, {
    fontSize: 30, color: info.kind === 'npc' ? '#bff0f7' : (info.kind === 'boss' ? '#ffc4b4' : '#fbe5ad'),
    bg: 'rgba(8,16,22,0.86)', border: info.kind === 'npc' ? 'rgba(127,216,230,0.65)' : 'rgba(240,200,106,0.7)', scale: 0.0112, padX: 18, padY: 10
  });
  lab.position.set(markerPos[0], markerPos[1] + 0.52, markerPos[2]);
  lab.userData.interact = info;
  SCENES[key].group.add(lab);
  SCENES[key].hitMeshes.push(lab);
  addGroundRing(SCENES[key].group, labelPos[0], labelPos[2], color, 0.85);
  SCENES[key].interactables.push(group);
  if (!SCENES[key].interactById[info.kind + ':' + info.id]) SCENES[key].interactById[info.kind + ':' + info.id] = { info: info, pos: [labelPos[0], labelPos[2]] };
}

function buildWalkPlane(key, w, d){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05;
  SCENES[key].group.add(m);
  SCENES[key].walkPlane = m;
}

/* ---------------- 场景一：宗门山门 ---------------- */
function buildGateScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.gate = { key: 'gate', group: g, bounds: { minX: -10.6, maxX: 10.6, minZ: -7.2, maxZ: 5.0 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 2.6] };

  // 台地与石板广场
  const mesa = new THREE.CylinderGeometry(14.5, 21, 34, 12, 4); displace(mesa, 0.9);
  mesh(mesa, MAT.rock, 0, -17.2, -1, g, false, true);
  const platGeo = new THREE.BoxGeometry(25.6, 3.6, 16.6, 10, 2, 7); displace(platGeo, 0.42, 1.75);
  mesh(platGeo, MAT.stone, 0, -1.8, -1.2, g, false, true);
  box(23.2, 0.12, 14.4, MAT.stonePave, 0, 0.0, -1.4, g, false, true);

  // 山门前七级青石阶（装饰在下坡方向，边界外）
  for (let i = 0; i < 8; i++){
    const topY = -(i + 1) * 0.36;
    box(6.4, 0.4, 0.66, MAT.stoneLight, 0, topY - 0.2, 5.7 + i * 0.65, g);
  }
  box(14, 2.2, 4.4, MAT.stone, 0, -3.5, 12.2, g);
  box(13.8, 0.12, 4.2, MAT.stoneLight, 0, -2.36, 12.2, g, false, true);
  // 台缘矮栏杆
  [-1, 1].forEach(function(s){
    for (let i = 0; i < 4; i++){
      const z = -5.5 + i * 3.0;
      box(0.35, 1.0, 0.35, MAT.stone, s * 11.6, 0.5, z, g);
    }
    box(0.24, 0.2, 9.4, MAT.stoneLight, s * 11.6, 0.95, -1.0, g);
  });

  // 山门门楼（放在 z = -4.2）
  const gate = new THREE.Group(); gate.position.set(0, 0, -4.2); g.add(gate);
  const COL_X = 3.3, COL_Z = 1.05, COL_H = 4.5;
  [-1, 1].forEach(function(sx){
    [-1, 1].forEach(function(sz){
      const x = sx*COL_X, z = sz*COL_Z;
      box(0.72, 0.34, 0.72, MAT.stoneLight, x, 0.17, z, gate);
      mesh(new THREE.CylinderGeometry(0.25, 0.31, COL_H, 12), MAT.red, x, COL_H/2 + 0.3, z, gate);
      // 柱顶承托交由 Sculta 斗拱层与传统挑檐枋完成
      addCollider('gate', x, -4.2 + z, 0.5);
    });
  });
  box(8.7, 0.42, 0.48, MAT.wood, 0, 4.42, COL_Z, gate);
  box(8.7, 0.42, 0.48, MAT.wood, 0, 4.42, -COL_Z, gate);
  box(0.48, 0.42, 2.55, MAT.wood, COL_X, 4.42, 0, gate);
  box(0.48, 0.42, 2.55, MAT.wood, -COL_X, 4.42, 0, gate);
  box(8.0, 0.26, 0.32, MAT.redDark, 0, 3.02, COL_Z, gate);
  box(8.0, 0.26, 0.32, MAT.redDark, 0, 3.02, -COL_Z, gate);
  box(2.55, 1.22, 0.12, MAT.wood, 0, 3.8, 1.26, gate);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.04), new THREE.MeshBasicMaterial({ map: makePlaqueTexture('衡照宗') }));
  pl.position.set(0, 3.8, 1.33); gate.add(pl);
  [-1, 1].forEach(function(s){
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.3), new THREE.MeshStandardMaterial({ color: 0x7a1f19, roughness: 0.8, side: THREE.DoubleSide }));
    banner.position.set(s*2.55, 2.35, 1.08); banner.castShadow = true; gate.add(banner);
  });
  upgradeGateArchitecture(g, gate);

  // 灯笼与灯
  g.add(createHangingLantern(-4.15, 3.3, -2.05, true, 1.05));
  g.add(createHangingLantern( 4.15, 3.3, -2.05, true, 1.05));
  // 神道两侧朱漆灯杆挑挂红灯笼（对称排列，入夜形成迎宾灯阵）
  [[-7.8, 1.6], [7.8, 1.6], [-7.8, 5.2], [7.8, 5.2]].forEach(function(p){
    const lx = p[0], lz = p[1], dir = lx < 0 ? 1 : -1;
    mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.85, 8), MAT.redDark, lx, 1.98, lz, g);
    mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.32, 8), MAT.stoneDark, lx, 0.16, lz, g);
    box(1.15, 0.11, 0.12, MAT.woodDark, lx + dir * 0.45, 3.78, lz, g);
    g.add(createHangingLantern(lx + dir * 0.88, 3.26, lz, true, 1.15));
    addCollider('gate', lx, lz, 0.3);
  });
  // 山门青石高台基座裙边与四周青白石栏杆望柱（留出下山石阶口，消除悬空薄板感）
  box(24.6, 6.5, 15.6, MAT.stoneDark, 0, -3.3, -0.6, g, false, true);
  function baluster(x, z){ box(0.22, 0.95, 0.22, MAT.stoneLight, x, 0.52, z, g); box(0.28, 0.1, 0.28, MAT.stone, x, 1.03, z, g); mesh(new THREE.SphereGeometry(0.1, 8, 6), MAT.stoneLight, x, 1.14, z, g); }
  function railX(z, x0, x1){
    const len = x1 - x0;
    box(len, 0.14, 0.18, MAT.stoneLight, (x0 + x1) / 2, 0.82, z, g);
    box(len, 0.32, 0.1, MAT.stone, (x0 + x1) / 2, 0.32, z, g);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) baluster(x0 + len * i / n, z);
  }
  function railZ(x, z0, z1){
    const len = z1 - z0;
    box(0.18, 0.14, len, MAT.stoneLight, x, 0.82, (z0 + z1) / 2, g);
    box(0.1, 0.32, len, MAT.stone, x, 0.32, (z0 + z1) / 2, g);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) baluster(x, z0 + len * i / n);
  }
  railX(7.3, -11.3, -2.4); railX(7.3, 2.4, 11.3); // 前缘两侧栏板（正中 4.8m 为下山石阶口）
  railZ(-11.4, -5.5, 7.3); railZ(11.4, -5.5, 7.3); // 左右两侧栏板
  // 下山口两侧石阶外沿垂带栏杆
  box(0.35, 0.6, 4.2, MAT.stoneLight, -2.4, -0.8, 9.0, g);
  box(0.35, 0.6, 4.2, MAT.stoneLight, 2.4, -0.8, 9.0, g);
  /* 门楼后景层叠青山石与苍松：柔化后山直边，营造深山宗门层次 */
  (function gateBackdropRocks(){
    const rockM = new THREE.MeshStandardMaterial({ map: (typeof GEN_TEX !== 'undefined' ? GEN_TEX.tex_rock : null), color: 0x4f6863, roughness: 0.92, flatShading: true });
    const bgSpots = [ [-12.8, -9.6, 7.5], [-9.2, -11.2, 9.2], [-5.6, -12.4, 7.8], [5.6, -12.2, 8.4], [9.4, -11.0, 9.6], [12.8, -9.5, 7.6] ];
    bgSpots.forEach(function(sp, i){
      const cg = new THREE.CylinderGeometry(sp[2]*0.2, sp[2]*0.52, sp[2], 7, 3);
      displace(cg, 0.55);
      const m = mesh(cg, rockM, sp[0], sp[2]*0.42, sp[1], g, false, true);
      m.rotation.y = i * 0.9;
    });
    try {
      const pines = [ [-10.6, -8.6, 1.45], [-7.2, -9.8, 1.65], [7.4, -9.6, 1.6], [10.8, -8.5, 1.4] ];
      pines.forEach(function(ps){
        const p = createPine(ps[0], 0.1, ps[1], ps[2], (ps[0] < 0 ? 0.08 : -0.08));
        g.add(p);
      });
    } catch (e) {}
  })();
  const sl1 = createStoneLantern(1.0, 7.5, true); sl1.position.set(-5.2, 0, -2.4); g.add(sl1);
  const sl2 = createStoneLantern(1.0, 7.5, true); sl2.position.set( 5.2, 0, -2.4); g.add(sl2);
  const sl3 = createStoneLantern(0.85, 6, true); sl3.position.set(-4.2, -2.4, 11.8); g.add(sl3);
  const sl4 = createStoneLantern(0.85, 6, false); sl4.position.set( 4.2, -2.4, 11.8); g.add(sl4);
  addCollider('gate', -5.2, -2.4, 0.6); addCollider('gate', 5.2, -2.4, 0.6);

  // 石狮（左狮可搜证底座）
  const lionL = createLion(1.05); lionL.position.set(-4.3, 0, -0.3); lionL.rotation.y = 0.12; g.add(lionL);
  const lionR = createLion(1.05); lionR.position.set( 4.3, 0, -0.3); lionR.rotation.y = -0.12; g.add(lionR);
  addCollider('gate', -4.3, -0.3, 0.85); addCollider('gate', 4.3, -0.3, 0.85);

  // 古松
  const pine1 = createPine(-9.5, 0, -4.6, 1.05); g.add(pine1);
  const pine2 = createPine( 9.4, 0, -5.2, 0.85); g.add(pine2);
  addCollider('gate', -9.5, -4.6, 0.6); addCollider('gate', 9.4, -5.2, 0.6);
  // 古松上的红绳布条
  box(0.12, 0.75, 0.04, MAT.red, -9.2, 1.7, -4.25, g, false, false);
  box(0.5, 0.1, 0.1, MAT.red, -9.3, 2.05, -4.3, g, false, false);

  // 吐纳蒲团
  const cushion = new THREE.Group(); cushion.position.set(0, 0, 3.4); g.add(cushion);
  mesh(new THREE.CylinderGeometry(0.65, 0.7, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xb5975c, roughness: 0.95 }), 0, 0.09, 0, cushion);
  mesh(new THREE.TorusGeometry(0.42, 0.02, 6, 24), MAT.woodMid, 0, 0.19, 0, cushion).rotation.x = Math.PI / 2;

  // 远处山影
  [[-36, -90, 34, 42], [28, -98, 36, 48], [-80, -110, 30, 38]].forEach(function(p){
    const m = mesh(new THREE.ConeGeometry(p[2], p[3], 7, 2), MAT.rockDark, p[0], -12 + p[3]/2, p[1], g, false, false);
    m.rotation.y = p[0];
  });

  // NPC：周师兄、值守执事
  const zhou = createPerson({ robe: 0x355f7c, trim: 0xc8a45a, pack: false }); zhou.position.set(-2.2, 0, 0.9); zhou.rotation.y = 0.25; g.add(zhou);
  addCollider('gate', -2.2, 0.9, 0.5);
  const elder = createPerson({ robe: 0x2d3542, trim: 0x9b8350, hat: 'fu', beard: true, pack: false }); elder.position.set(5.8, 0, 2.2); elder.rotation.y = -0.4; g.add(elder);
  addCollider('gate', 5.8, 2.2, 0.5);

  buildWalkPlane('gate', 21, 12.2);
  registerInteract('gate', zhou, [-2.2, 0, 0.9], [-2.2, 3.0, 0.9], { kind: 'npc', id: 'zhou', label: '周师兄', scene: 'gate' });
  registerInteract('gate', elder, [5.8, 0, 2.2], [5.8, 3.0, 2.2], { kind: 'npc', id: 'elder', label: '值守老执事', scene: 'gate' });
  registerInteract('gate', lionL, [-4.3, 0, -0.3], [-4.3, 3.6, -0.3], { kind: 'poi', id: 'lion_base', label: '石狮底座刻痕', scene: 'gate' });
  registerInteract('gate', pine1, [-9.5, 0, -4.6], [-9.5, 4.4, -4.6], { kind: 'poi', id: 'pine_ribbon', label: '古松红绳', scene: 'gate' });
  registerInteract('gate', cushion, [0, 0, 3.4], [0, 2.0, 3.4], { kind: 'poi', id: 'meditate', label: '吐纳蒲团 · 打坐/等候', scene: 'gate' });
}

/* ---------------- 场景二：坊市（百草堂前铺 + 丹炉符摊） ---------------- */
function buildMarketScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.market = { key: 'market', group: g, bounds: { minX: -6.1, maxX: 5.6, minZ: -6.4, maxZ: 6.5 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0, 5.2] };

  // 青石板长街
  box(30, 2.4, 24, MAT.stonePave, 0, -1.2, 0, g, false, true);
  for (let i = -6; i <= 6; i++){
    box(11.6, 0.02, 0.06, MAT.stoneDark, 0, 0.01, i * 1.7, g, false, true);
  }

  // 左侧：百草堂（开敞前铺，面向 +x 街道）
  // 后墙与百子柜（柜墙在 x = -10.0，面向 +x）
  box(0.4, 5.2, 8.6, MAT.woodDark, -10.4, 2.6, 0, g);
  const drawerMatA = new THREE.MeshStandardMaterial({ color: 0x3d291b, roughness: 0.8 });
  const drawerMatB = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.8 });
  const drawerGeo = new THREE.BoxGeometry(0.14, 0.46, 0.6);
  const ringGeo = new THREE.BoxGeometry(0.06, 0.09, 0.05);
  for (let r = 0; r < 7; r++){
    for (let c = 0; c < 12; c++){
      const d = new THREE.Mesh(drawerGeo, (r + c) % 2 ? drawerMatA : drawerMatB);
      d.position.set(-9.98, 0.85 + r * 0.53, -3.85 + c * 0.7);
      d.castShadow = false; d.receiveShadow = true; g.add(d);
      const ring = new THREE.Mesh(ringGeo, MAT.bronze);
      ring.position.set(-9.88, 0.85 + r * 0.53, -3.85 + c * 0.7); g.add(ring);
    }
  }
  // 百草堂立柱、屋檐、牌匾（面向 +x）
  [-3.9, 3.9].forEach(function(z){
    mesh(new THREE.CylinderGeometry(0.2, 0.22, 4.8, 10), MAT.redDark, -5.8, 2.4, z, g);
    box(4.8, 0.3, 0.3, MAT.woodDark, -8.1, 4.7, z, g);
  });
  box(0.35, 0.42, 8.6, MAT.woodDark, -5.8, 4.72, 0, g);
  // 单坡屋檐
  const eave = box(5.6, 0.18, 9.4, MAT.roofGrey, -8.0, 5.3, 0, g); eave.rotation.z = -0.22;
  const signPlaque = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.0), new THREE.MeshBasicMaterial({ map: makePlaqueTexture('百草堂') }));
  signPlaque.position.set(-5.62, 4.2, 0); signPlaque.rotation.y = Math.PI / 2; g.add(signPlaque);

  // 柜台（x = -7.3，沿 z 摆开）
  box(1.1, 1.05, 5.6, MAT.woodMid, -7.3, 0.525, 0, g);
  box(1.25, 0.08, 5.8, MAT.woodDark, -7.3, 1.09, 0, g);
  addCollider('market', -7.3, 0, 1.0);
  // 烛台
  mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.34, 10), MAT.bronze, -7.15, 1.3, -0.3, g);
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), MAT.paper, -7.15, 1.55, -0.3, g);
  mesh(new THREE.SphereGeometry(0.045, 8, 6), MAT.fireGlow, -7.15, 1.72, -0.3, g, false, false);
  const candleLight = new THREE.PointLight(0xffb257, 5, 9, 2); candleLight.position.set(-7.1, 1.8, -0.3); g.add(candleLight);
  // 药包纸（摊开 4 张 + 朱砂末）—— POI
  const paperGroup = new THREE.Group(); paperGroup.position.set(-7.3, 1.14, -1.7); g.add(paperGroup);
  for (let i = 0; i < 4; i++){
    const p = mesh(new THREE.PlaneGeometry(0.52, 0.46), MAT.paper, -0.2 + (i%2)*0.45, 0.01 + i*0.002, -0.25 + Math.floor(i/2)*0.5, paperGroup, false, false);
    p.rotation.x = -Math.PI / 2; p.rotation.z = i * 0.35;
    if (i < 2){
      const powder = mesh(new THREE.ConeGeometry(0.08, 0.04, 8), MAT.cinnabar, -0.2 + (i%2)*0.45, 0.04, -0.25 + Math.floor(i/2)*0.5, paperGroup, false, false);
      powder.position.y = 0.04;
    }
  }
  // 戥秤（装饰在柜台中段）
  const scaleG = new THREE.Group(); scaleG.position.set(-7.3, 1.13, 0.3); g.add(scaleG);
  box(0.26, 0.05, 0.2, MAT.woodDark, 0, 0.025, 0, scaleG);
  mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.6, 6), MAT.bronze, 0, 0.3, 0, scaleG);
  box(0.03, 0.03, 0.56, MAT.bronze, 0, 0.58, 0, scaleG).rotation.x = 0.1;
  const pan = mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.03, 12), MAT.gold, 0, 0.38, 0.26, scaleG); pan.position.y = 0.38;
  // 翻开的账册（右侧 z = 1.7）—— POI
  const ledgerGroup = new THREE.Group(); ledgerGroup.position.set(-7.15, 1.15, 1.8); g.add(ledgerGroup);
  const book = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.6), new THREE.MeshStandardMaterial({ map: makeBookPageTexture(), roughness: 0.9, side: THREE.DoubleSide }));
  book.rotation.x = -Math.PI / 2; book.rotation.z = Math.PI / 2 + 0.08; ledgerGroup.add(book);
  ledgerGroup.position.set(-6.95, 1.16, 1.85);
  // 调整两个 POI 的坐标以区分开（药包纸在 z=-1.7，账册在 z=1.85）

  // 药铺掌柜（柜台后）与伙计（街上）
  const shopNpc = createPerson({ robe: 0x5c3848, trim: 0xb8924c, hat: 'fu', pack: false }); shopNpc.position.set(-8.55, 0, -0.5); shopNpc.rotation.y = Math.PI / 2 - 0.2; g.add(shopNpc);
  const clerkNpc = createPerson({ robe: 0x4c5d5b, trim: 0x8d7a50, pack: false }); clerkNpc.position.set(-4.3, 0, 3.0); clerkNpc.rotation.y = 1.1; g.add(clerkNpc);
  addCollider('market', -4.3, 3.0, 0.5);

  // 右侧：丹房丹炉（可实做丹艺）
  const danG = new THREE.Group(); danG.position.set(7.4, 0, -2.0); g.add(danG);
  buildMarketDanlu(danG);
  // 丹房屋檐背景
  const danHouse = createHouse(4.6, 3.2, 3.8, { roofMat: MAT.roof, plaque: '炼丹房' }); danHouse.position.set(10.6, 0, -2.4); danHouse.rotation.y = -Math.PI / 2; g.add(danHouse);

  // 右侧：符摊（可实做符艺）
  const fuG = new THREE.Group(); fuG.position.set(6.8, 0, 2.8); g.add(fuG);
  box(2.2, 0.1, 1.3, MAT.woodMid, 0, 0.9, 0, fuG);
  [-0.95, 0.95].forEach(function(x){ [-0.5, 0.5].forEach(function(z){ box(0.1, 0.9, 0.1, MAT.woodDark, x, 0.45, z, fuG); }); });
  for (let i = 0; i < 5; i++){
    const f = mesh(new THREE.PlaneGeometry(0.22, 0.52), new THREE.MeshStandardMaterial({ color: 0xe4c25c, roughness: 0.85, side: THREE.DoubleSide }), -0.7 + i * 0.35, 0.97, 0, fuG);
    f.rotation.x = -Math.PI / 2; f.rotation.z = (i - 2) * 0.12;
    box(0.1, 0.01, 0.04, MAT.cinnabar, -0.7 + i * 0.35, 0.97, 0.05, fuG, false, false);
  }
  [-1.2, 1.2].forEach(function(x){ mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 6), MAT.woodDark, x, 1.4, -0.5, fuG); });
  const canopy = box(3.0, 0.08, 2.0, MAT.redDark, 0, 2.85, -0.1, fuG); canopy.rotation.x = 0.18;

  // 街角药材摊（辨药龄）
  const herbG = new THREE.Group(); herbG.position.set(-4.5, 0, -4.5); g.add(herbG);
  box(2.0, 0.85, 1.2, MAT.woodMid, 0, 0.425, 0, herbG);
  [-0.6, 0, 0.6].forEach(function(x, i){
    mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x9d8452, roughness: 0.9 }), x, 0.9, 0, herbG);
    mesh(new THREE.ConeGeometry(0.26, 0.14, 10), i === 1 ? MAT.auraGrass : MAT.herb, x, 1.0, 0, herbG);
  });
  // 陶罐架
  for (let i = 0; i < 3; i++){
    const jar = mesh(new THREE.SphereGeometry(0.38, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2e2722, roughness: 0.4 }), -10.4, 0.55, 4.6 + i * 0.95, g);
    jar.scale.set(1, 1.2, 1);
    mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 10), MAT.woodDark, -10.4, 1.0, 4.6 + i * 0.95, g);
  }

  // 街口牌坊与背景屋舍
  box(0.36, 5.4, 0.36, MAT.red, -2.8, 2.7, 7.6, g); box(0.36, 5.4, 0.36, MAT.red, 2.8, 2.7, 7.6, g);
  const pfRoof = createHipRoof(7.2, 2.4, 1.0, 1.4, MAT.roofGrey); pfRoof.position.set(0, 5.5, 7.6); g.add(pfRoof);
  box(6.2, 0.34, 0.34, MAT.woodDark, 0, 4.6, 7.6, g);
  const pfSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.78), new THREE.MeshBasicMaterial({ map: makePlaqueTexture('青梧坊') }));
  pfSign.position.set(0, 4.6, 7.82); g.add(pfSign);

  const bgHouses = [[-9, -9.5, 0.1], [0, -11, 0], [9, -10, -0.2], [12, 5.5, -Math.PI/2]];
  bgHouses.forEach(function(h){
    const hh = createHouse(5, 3.6, 4.2, { roofMat: MAT.roofGrey }); hh.position.set(h[0], 0, h[1]); hh.rotation.y = h[2]; g.add(hh);
  });
  // 街灯
  g.add(createHangingLantern(-5.6, 3.9, -3.6, false, 0.95));
  g.add(createHangingLantern(-5.6, 3.9, 3.6, true, 0.95));
  g.add(createHangingLantern( 5.6, 3.9, -3.6, true, 0.95));
  g.add(createHangingLantern( 2.2, 4.5, 7.6, false, 1.0));
  g.add(createHangingLantern(-2.2, 4.5, 7.6, false, 1.0));

  // 远处雾中山影
  mesh(new THREE.ConeGeometry(30, 38, 7), MAT.rockDark, -25, 6, -80, g, false, false);

  buildWalkPlane('market', 12.4, 13.4);
  registerInteract('market', shopNpc, [-8.55, 0, -0.5], [-8.3, 3.1, -0.5], { kind: 'npc', id: 'shop', label: '药铺掌柜', scene: 'market' });
  registerInteract('market', clerkNpc, [-4.3, 0, 3.0], [-4.3, 2.9, 3.0], { kind: 'npc', id: 'clerk', label: '药铺伙计', scene: 'market' });
  // 两个柜台 POI 的标记位置略错开，避免重叠
  registerInteract('market', paperGroup, [-6.9, 0, -1.7], [-6.6, 2.6, -1.9], { kind: 'poi', id: 'market_paper', label: '柜上药包纸', scene: 'market' });
  registerInteract('market', ledgerGroup, [-6.9, 0, 1.85], [-6.4, 3.4, 2.2], { kind: 'poi', id: 'market_ledger', label: '流水账册', scene: 'market' });
  registerInteract('market', danG, [7.4, 0, -2.0], [7.4, 4.1, -2.0], { kind: 'poi', id: 'market_dan', label: '丹炉 · 炼丹实做', scene: 'market' });
  registerInteract('market', fuG, [6.8, 0, 2.8], [6.8, 4.0, 2.8], { kind: 'poi', id: 'market_fu', label: '符摊 · 画符实做', scene: 'market' });
  registerInteract('market', herbG, [-4.5, 0, -4.5], [-4.5, 2.8, -4.5], { kind: 'poi', id: 'market_herb', label: '药材摊', scene: 'market' });
}

/* ---------------- 场景三：断魂涧（黑岩夹涧、石拱桥、三阴草、午时阳气） ---------------- */
function buildRavineScene(){
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  SCENES.ravine = { key: 'ravine', group: g, bounds: { minX: -0.55, maxX: 9.2, minZ: -7.0, maxZ: 7.2 }, obstacles: [], interactables: [], hitMeshes: [], markers: [], interactById: {}, spawn: [0.9, -3.2] };

  // 右岸湿石滩地（玩家行走区）
  box(12.0, 3.2, 20.0, new THREE.MeshStandardMaterial({ color: 0x3a4a49, roughness: 0.85, flatShading: true }), 4.6, -1.6, 0.2, g, false, true);
  // 左岸
  box(9.0, 3.2, 22.0, MAT.ravineRock, -8.8, -1.6, 0, g, false, true);
  // 溪槽与湍急溪水（x 在 -4.4 ~ -0.9）
  box(4.0, 0.2, 26, new THREE.MeshStandardMaterial({ color: 0x132830, roughness: 0.4 }), -2.65, -2.2, 0, g, false, false);
  const water = box(3.6, 0.1, 26, MAT.water, -2.65, -1.45, 0, g, false, true);
  for (let i = 0; i < 34; i++){
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.12 + rnd()*0.22, 0.7 + rnd()*1.2), MAT.foam);
    f.rotation.x = -Math.PI / 2; f.rotation.z = (rnd() - 0.5) * 0.4;
    f.position.set(-4.1 + rnd()*2.9, -1.38, -13 + rnd()*26);
    g.add(f); riverFoams.push({ m: f, speed: 4.5 + rnd()*3.5 });
  }

  // 两侧高耸黑岩峭壁
  for (let i = -6; i <= 6; i++){
    const z = i * 2.6;
    const hl = 14 + (Math.sin(i * 2.1) * 0.5 + 0.5) * 12;
    const cg = new THREE.CylinderGeometry(1.5, 2.5, hl, 7, 3); displace(cg, 0.42);
    mesh(cg, MAT.ravineRock, -7.6 - (i%2)*1.1, hl/2 - 1.5, z, g, true, true);
    const hr = 15 + (Math.cos(i * 1.7) * 0.5 + 0.5) * 11;
    const cg2 = new THREE.CylinderGeometry(1.8, 2.8, hr, 7, 3); displace(cg2, 0.45);
    mesh(cg2, MAT.ravineRock, 13.2 + (i%2)*1.4, hr/2 - 1.5, z, g, true, true);
  }
  // 扭曲树根与斜松
  const pL = createPine(-6.4, 0, -2.5, 1.25, -0.22); g.add(pL);
  const pR = createPine(11.2, 0, -5.5, 1.1, 0.18); g.add(pR);

  // 左侧湿青石板栈道（沿左岸抬升）
  for (let i = 0; i < 9; i++){
    box(1.7, 0.3, 1.5, MAT.wetStone, -5.3, 0.2 + i * 0.22, -6.5 + i * 1.35, g);
  }

  // 弧形石拱桥（跨溪水，桥中站一个提灯剪影人影）
  const bridge = createArchBridge(10.2, 2.2, 1.55, [-2.7, -0.35, -4.2], 0); g.add(bridge);
  const silhouette = createPerson({ robe: 0x1b242b, trim: 0x4a3d28, hat: 'douli', lantern: true, pack: false });
  silhouette.position.set(-2.7, 1.22, -4.2); silhouette.rotation.y = Math.PI * 0.15; g.add(silhouette);

  // 涧口石门柱
  box(0.6, 4.2, 0.6, MAT.stoneDark, -0.2, 2.1, -6.2, g);
  box(0.6, 4.2, 0.6, MAT.stoneDark, 2.6, 2.1, -6.2, g);
  box(3.8, 0.5, 0.8, MAT.stone, 1.2, 4.3, -6.2, g);
  addCollider('ravine', -0.2, -6.2, 0.5); addCollider('ravine', 2.6, -6.2, 0.5);

  // 朱砂阵位环（三环八石 + 朱砂刻线）
  const arrG = new THREE.Group(); arrG.position.set(3.0, 0, -1.2); g.add(arrG);
  const r1 = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.72, 48), MAT.cinnabar); r1.rotation.x = -Math.PI / 2; r1.position.y = 0.03; arrG.add(r1);
  const r2 = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.84, 32), MAT.cinnabar); r2.rotation.x = -Math.PI / 2; r2.position.y = 0.03; arrG.add(r2);
  const r3 = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.24, 48), new THREE.MeshBasicMaterial({ color: 0x8f8270, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); r3.rotation.x = -Math.PI / 2; r3.position.y = 0.025; arrG.add(r3);
  for (let i = 0; i < 8; i++){
    const a = i * Math.PI / 4;
    const sx = Math.cos(a) * 2.12, sz = Math.sin(a) * 2.12;
    const st = box(0.34, 0.46, 0.34, MAT.stoneDark, sx, 0.23, sz, arrG);
    st.rotation.y = -a;
    if (i === 2){ // 东南第三块青石位置对应的朱砂记号
      box(0.36, 0.06, 0.36, MAT.cinnabar, sx, 0.48, sz, arrG);
    }
  }
  // 朱砂细线沟槽（法阵连纹）
  for (let i = 0; i < 8; i++){
    const a = i * Math.PI / 4 + Math.PI / 8;
    const line = box(1.5, 0.015, 0.06, MAT.cinnabar, Math.cos(a)*0.85, 0.03, Math.sin(a)*0.85, arrG, false, false);
    line.rotation.y = -a;
  }

  // 午时阳气光柱（强度随时辰变化）
  const beamGroup = new THREE.Group(); beamGroup.position.set(3.0, 0, -1.2); g.add(beamGroup);
  const bc = document.createElement('canvas'); bc.width = 8; bc.height = 128;
  const bctx = bc.getContext('2d');
  const bgrad = bctx.createLinearGradient(0, 0, 0, 128);
  bgrad.addColorStop(0, 'rgba(255,205,110,0)');
  bgrad.addColorStop(0.45, 'rgba(255,205,110,0.22)');
  bgrad.addColorStop(1, 'rgba(255,224,160,0.95)');
  bctx.fillStyle = bgrad; bctx.fillRect(0, 0, 8, 128);
  const beamTex = new THREE.CanvasTexture(bc); beamTex.colorSpace = THREE.SRGBColorSpace;
  const outerMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd27a, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, side: THREE.FrontSide, depthWrite: false });
  const innerMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe2a8, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, side: THREE.FrontSide, depthWrite: false });
  const outerCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 34, 24, 1, true), outerMat);
  outerCyl.position.y = 17; beamGroup.add(outerCyl);
  const innerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 34, 18, 1, true), innerMat);
  innerCyl.position.y = 17; beamGroup.add(innerCyl);
  const groundHalo = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  groundHalo.rotation.x = -Math.PI / 2; groundHalo.position.y = 0.05; beamGroup.add(groundHalo);
  ravineWarmLight = new THREE.PointLight(0xffc46a, 4, 18, 2); ravineWarmLight.position.set(0, 3.2, 0); beamGroup.add(ravineWarmLight);
  // 上升金色浮尘
  const motGeo = new THREE.BufferGeometry();
  const mArr = new Float32Array(60 * 3);
  for (let i = 0; i < 60; i++){ mArr[i*3] = (rnd()-0.5)*2.6; mArr[i*3+1] = rnd()*9; mArr[i*3+2] = (rnd()-0.5)*2.6; }
  motGeo.setAttribute('position', new THREE.BufferAttribute(mArr, 3));
  const motMat = new THREE.PointsMaterial({ map: GLOW_TEX, color: 0xffd27a, size: 0.42, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const motPoints = new THREE.Points(motGeo, motMat); beamGroup.add(motPoints);
  noonBeam = { group: beamGroup, outerMat: outerMat, innerMat: innerMat, groundMat: groundHalo.material, motGeo: motGeo, motMat: motMat };

  // 幽蓝三阴草（石缝发光灵植）
  const herbRock = new THREE.Group(); herbRock.position.set(6.6, 0, -3.8); g.add(herbRock);
  const mound = new THREE.DodecahedronGeometry(1.1, 0); displace(mound, 0.18);
  const hm = mesh(mound, MAT.rockDark, 0, 0.35, 0, herbRock); hm.scale.set(1.3, 0.62, 1.1);
  for (let k = 0; k < 7; k++){
    const a = (k / 7) * Math.PI * 2;
    const leaf = mesh(new THREE.ConeGeometry(0.085, 1.05 + (k%2)*0.25, 5), MAT.auraGrass, Math.cos(a)*0.24, 0.95, Math.sin(a)*0.24, herbRock);
    leaf.rotation.z = -Math.cos(a) * 0.48; leaf.rotation.x = Math.sin(a) * 0.48;
    const fl = mesh(new THREE.OctahedronGeometry(0.13, 0), MAT.auraGrass, Math.cos(a)*0.52, 1.38 + (k%2)*0.12, Math.sin(a)*0.52, herbRock, false, false);
  }
  const herbGlow = makeGlowSprite(0x48d0ff, 4.8, 0.6); herbGlow.position.set(0, 1.2, 0); herbRock.add(herbGlow);
  const herbLight = new THREE.PointLight(0x45ccff, 5.5, 11, 2); herbLight.position.set(0, 1.3, 0); herbRock.add(herbLight);
  addCollider('ravine', 6.6, -3.8, 0.9);

  // 柴棚、柴堆与锈柴刀
  const shedG = new THREE.Group(); shedG.position.set(7.0, 0, 4.2); g.add(shedG);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(c){
    box(0.12, 2.3, 0.12, MAT.woodDark, c[0]*1.3, 1.15, c[1]*1.0, shedG);
  });
  const roofL = box(3.2, 0.14, 1.4, new THREE.MeshStandardMaterial({ color: 0x6b5634, roughness: 0.98 }), 0, 2.45, -0.55, shedG); roofL.rotation.x = 0.32;
  const roofR = box(3.2, 0.14, 1.4, new THREE.MeshStandardMaterial({ color: 0x6b5634, roughness: 0.98 }), 0, 2.45, 0.55, shedG); roofR.rotation.x = -0.32;
  for (let i = 0; i < 9; i++){
    const log = mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 7), MAT.woodMid, -0.4 + (i%3)*0.28, 0.14 + Math.floor(i/3)*0.24, -0.4, shedG);
    log.rotation.z = Math.PI / 2;
  }
  // 木桩与插着的柴刀
  mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.62, 10), MAT.trunk, -1.6, 0.31, 0.5, shedG);
  const knife = new THREE.Group(); knife.position.set(-1.6, 0.64, 0.5); knife.rotation.z = -0.42; shedG.add(knife);
  box(0.07, 0.38, 0.06, MAT.woodMid, 0, 0.3, 0, knife);
  box(0.3, 0.34, 0.035, MAT.ironRust, 0.12, 0.02, 0, knife);
  // 桩边还有一捆湿柴与麻绳
  box(0.6, 0.08, 0.08, MAT.ironRust, -0.2, 0.35, 0.85, shedG).rotation.y = 0.6;
  addCollider('ravine', 7.0, 4.2, 1.35);

  // NPC：老樵夫与周师兄（涧口等候）
  const woodNpc = createPerson({ robe: 0x5d4733, trim: 0x8b744e, hat: 'douli', beard: true, axe: true, lantern: true, pack: false });
  woodNpc.position.set(5.2, 0, 2.0); woodNpc.rotation.y = -0.5; g.add(woodNpc);
  addCollider('ravine', 5.2, 2.0, 0.5);
  const zhouR = createPerson({ robe: 0x355f7c, trim: 0xc8a45a, pack: false });
  zhouR.position.set(1.4, 0, -4.9); zhouR.rotation.y = 0.3; g.add(zhouR);
  addCollider('ravine', 1.4, -4.9, 0.5);

  // 几块卧石与枯木作点缀/遮挡
  [[8.3, -0.8, 0.7], [2.2, 5.6, 0.8], [8.2, 0.8, 0.6]].forEach(function(r){
    const m = mesh(new THREE.DodecahedronGeometry(r[2], 0), MAT.rockDark, r[0], r[2]*0.4, r[1], g);
    addCollider('ravine', r[0], r[1], r[2] * 0.9);
  });

  buildWalkPlane('ravine', 10.0, 14.2);
  registerInteract('ravine', zhouR, [1.4, 0, -4.9], [1.4, 2.95, -4.9], { kind: 'npc', id: 'zhou', label: '周师兄', scene: 'ravine' });
  registerInteract('ravine', woodNpc, [5.2, 0, 2.0], [5.2, 3.15, 2.0], { kind: 'npc', id: 'wood', label: '老樵夫', scene: 'ravine' });
  registerInteract('ravine', arrG, [3.0, 0, -1.2], [3.0, 2.5, -1.2], { kind: 'boss', id: 'ravine_array', label: '朱砂阵位', scene: 'ravine' });
  registerInteract('ravine', herbRock, [6.6, 0, -3.8], [6.6, 2.8, -3.8], { kind: 'poi', id: 'ravine_herb', label: '三阴草', scene: 'ravine' });
  registerInteract('ravine', shedG, [7.0, 0, 4.2], [7.0, 3.5, 4.2], { kind: 'poi', id: 'ravine_knife', label: '柴棚与柴刀', scene: 'ravine' });
  /* ravineSealPeaks：南北群峰封口 + 深涧潭底盘，杜绝峡谷两端露出地平线裸色 */
  (function ravineSealPeaks(){
    const deepMat = new THREE.MeshStandardMaterial({ color: 0x102830, roughness: 0.3, metalness: 0.22 });
    mesh(new THREE.CylinderGeometry(95, 95, 2, 32), deepMat, 0, -11.2, 0, g, false, true);
    const sealPositions = [];
    for (let i = 0; i < 13; i++){
      sealPositions.push([-42 + i * 7.2, -58 - (i % 3) * 5, 118 + (i % 4) * 14]);
      sealPositions.push([-42 + i * 7.2, 58 + (i % 3) * 5, 112 + ((i + 2) % 4) * 14]);
    }
    for (let i = 0; i < 9; i++){
      sealPositions.push([-38 - (i % 3) * 7, -36 + i * 9, 96 + (i % 3) * 16]);
      sealPositions.push([40 + (i % 3) * 7, -36 + i * 9, 98 + ((i + 1) % 3) * 16]);
    }
    sealPositions.forEach(function(sp, idx){
      const h = sp[2];
      const cg = new THREE.CylinderGeometry(6.5 + (idx % 3), 11 + (idx % 2) * 3, h, 7, 3);
      displace(cg, 1.8);
      const m = mesh(cg, MAT.ravineRock, sp[0], h / 2 - 12, sp[1], g, false, true);
      m.rotation.y = idx * 0.63;
    });
  })();
}

/* 午时阳气强度：11:00–13:00 为正午窗口，12:00 最盛 */
function noonStrength(minutes){
  const m = ((minutes % 1440) + 1440) % 1440;
  const diff = Math.abs(m - 720); // 距 12:00 的分钟差
  if (diff <= 60) return 1 - (diff / 60) * 0.45;      // 午时正前后一个时辰内鼎盛
  if (diff <= 120) return 0.55 - ((diff - 60) / 60) * 0.35; // 午时边缘渐弱
  return 0.06;
}
function updateNoonVisual(minutes, dt, t){
  if (!noonBeam) return;
  const s = noonStrength(minutes);
  noonBeam.outerMat.opacity = 0.03 + s * 0.16;
  noonBeam.innerMat.opacity = 0.02 + s * 0.12;
  noonBeam.groundMat.opacity = 0.03 + s * 0.22;
  noonBeam.motMat.opacity = s > 0.3 ? 0.85 : 0.12;
  if (ravineWarmLight) ravineWarmLight.intensity = 1 + s * 14;
  const arr = noonBeam.motGeo.attributes.position.array;
  for (let i = 0; i < 60; i++){
    arr[i*3+1] += dt * (0.8 + s * 2.6);
    if (arr[i*3+1] > 11) arr[i*3+1] = 0.1;
  }
  noonBeam.motGeo.attributes.position.needsUpdate = true;
  noonBeam.group.rotation.y = t * 0.12;
}
