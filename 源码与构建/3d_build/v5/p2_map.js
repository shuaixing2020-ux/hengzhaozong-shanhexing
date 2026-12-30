/* =========================================================
   5. 区域图：水墨淡彩沙盘（三节点 + 路线 + 移动棋子）
   ========================================================= */
const mapRoot = new THREE.Group();
mapRoot.visible = false;
scene.add(mapRoot);
const mapNodeGroups = {};
const routeVisuals = {};
const mapClouds = [];
const mapToken = new THREE.Group();
const mapPlayer = createPerson({ robe: 0x2b666e, hat: 'none', pack: true, scale: 0.78 });
mapToken.add(mapPlayer);
{
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 32), new THREE.MeshBasicMaterial({ color: 0xe8b64c, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; mapToken.add(ring);
  const halo = makeGlowSprite(0xf0c46a, 3.2, 0.25); halo.position.y = 0.8; mapToken.add(halo);
}
mapRoot.add(mapToken);

const NODE_MAP_POS = {
  gate:   new THREE.Vector3(-13, 2.25, -9),
  market: new THREE.Vector3(0, 0.3, -1),
  ravine: new THREE.Vector3(13, 0.3, 9)
};

function tagMapNode(group, key){
  group.traverse(function(o){
    if (o.isMesh || o.isSprite){ o.userData.mapNode = key; }
  });
}

function buildMapRoot(){
  // 沙盘底框与宣纸面
  const board = box(46, 1.6, 36, new THREE.MeshStandardMaterial({ color: 0xe9e1cc, roughness: 0.95 }), 0, -0.8, 0, mapRoot, false, true);
  box(47.2, 0.5, 37.2, MAT.woodMid, 0, -1.65, 0, mapRoot, false, true);
  [-1, 1].forEach(function(s){
    box(47.4, 0.6, 0.5, MAT.woodDark, 0, -0.3, s*18.2, mapRoot, false, true);
    box(0.5, 0.6, 36.6, MAT.woodDark, s*23.5, -0.3, 0, mapRoot, false, true);
  });
  // 标题刻字牌
  const titlePlaque = makeLabel('衡 照 山 河 图', { fontSize: 40, color: '#4b2a1c', bg: 'rgba(243,236,218,0.95)', border: '#8b3226', scale: 0.014 });
  titlePlaque.position.set(0, 3.4, -15.2); mapRoot.add(titlePlaque);

  // 青绿远山群（沿沙盘边缘高低错落）
  for (let i = 0; i < 42; i++){
    const ang = (i / 42) * Math.PI * 2;
    const rx = 20.5 + rnd() * 2, rz = 14.5 + rnd() * 2;
    const x = Math.cos(ang) * rx, z = Math.sin(ang) * rz;
    // 避开山门、坊市、断魂涧三个主体位
    if (x < -8 && z < -4 && x > -18 && z > -14) continue;
    if (Math.abs(x - 13) < 6 && Math.abs(z - 9) < 5) continue;
    const h = 2.2 + rnd() * 5.5, r = 2.2 + rnd() * 2.4;
    const mats = [MAT.terrainGreen, MAT.terrainTeal, MAT.terrainLight];
    const g = new THREE.ConeGeometry(r, h, 6, 2);
    displace(g, r * 0.12);
    const m = mesh(g, mats[i % 3], x, h/2 - 0.1, z, mapRoot, true, true);
    m.rotation.y = rnd() * 3;
  }

  // 河流（自山门瀑布蜿蜒经坊市流向断魂涧）
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.5, 0.03, -7.5), new THREE.Vector3(-5, 0.04, -4.5), new THREE.Vector3(-2.2, 0.04, 1.2),
    new THREE.Vector3(2.5, 0.04, 5.2), new THREE.Vector3(9.5, 0.04, 10.8), new THREE.Vector3(15, 0.04, 15.5)
  ]);
  const riverGeo = new THREE.TubeGeometry(riverCurve, 60, 0.62, 8, false);
  riverGeo.scale(1, 0.08, 1);
  const riverMesh = new THREE.Mesh(riverGeo, new THREE.MeshStandardMaterial({ color: 0x7fb3b8, roughness: 0.4, transparent: true, opacity: 0.85 }));
  riverMesh.position.y = 0.05; mapRoot.add(riverMesh);

  // 灵田（左下田字格）
  for (let gx = 0; gx < 4; gx++){
    for (let gz = 0; gz < 2; gz++){
      box(2.3, 0.1, 1.7, new THREE.MeshStandardMaterial({ color: (gx+gz)%2 ? 0x9cb87c : 0x88a86c, roughness: 0.95 }), -12 + gx * 2.6, 0.06, 9 + gz * 2.1, mapRoot, false, true);
    }
  }

  // 云雾团（柔和纸白云片缓慢飘动）
  for (let i = 0; i < 22; i++){
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
    s.scale.set(7 + rnd()*5, 3 + rnd()*1.5, 1);
    s.position.set(-20 + rnd()*40, 1.4 + rnd()*2.4, -15 + rnd()*30);
    mapRoot.add(s);
    mapClouds.push({ s: s, vx: 0.12 + rnd()*0.16, x0: s.position.x });
  }

  /* ---- 节点一：宗门山门（高山台地 + 山门 + 长石阶 + 瀑布） ---- */
  {
    const p = NODE_MAP_POS.gate;
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
    const mesaGeo = new THREE.CylinderGeometry(5.2, 7.4, 2.3, 10, 3);
    displace(mesaGeo, 0.28);
    mesh(mesaGeo, MAT.terrainTeal, 0, 1.1, 0, g);
    const topGeo = new THREE.CylinderGeometry(4.9, 5.2, 0.2, 10);
    mesh(topGeo, MAT.terrainLight, 0, 2.2, 0, g);
    const gateMini = createMiniGate(1.0); gateMini.position.set(0, 2.3, -0.8); g.add(gateMini);
    // 长石阶下坡
    for (let k = 0; k < 9; k++){
      box(1.6, 0.22, 0.42, MAT.stoneLight, 2.4 + k*0.36, 2.05 - k*0.2, 1.6 + k*0.42, g);
    }
    // 瀑布（青白垂落水帘 + 雾光）
    const fallMat = new THREE.MeshBasicMaterial({ color: 0xd8f0f2, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.3), fallMat);
    fall.position.set(3.7, 1.15, 0.4); fall.rotation.y = 0.7; g.add(fall);
    const mist = makeGlowSprite(0xe8fbff, 3.2, 0.45); mist.position.set(3.9, 0.3, 0.8); g.add(mist);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 6, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 3; g.add(hit);
    const lab = makeLabel('宗门山门 · 衡照宗', { color: '#2b3b33', bg: 'rgba(246,240,222,0.95)', border: '#7b5630', scale: 0.012 });
    lab.position.set(0, 6.4, -0.8); g.add(lab);
    tagMapNode(g, 'gate');
    mapNodeGroups.gate = g;
  }

  /* ---- 节点二：坊市（青瓦屋群 + 牌坊 + 灯笼 + 灵田） ---- */
  {
    const p = NODE_MAP_POS.market;
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
    mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.32, 12), MAT.terrainLight, 0, 0.15, 0, g);
    const houses = [[-2.8, -1.8, 0.3], [-2.9, 0.6, 0.3], [2.8, -1.8, -0.3], [2.9, 0.7, -0.3], [-1.2, -3.1, 0], [1.3, -3.1, 0], [-1.4, 2.7, Math.PI], [1.5, 2.7, Math.PI]];
    houses.forEach(function(h, i){
      const hs = createHouse(1.9 + (i%2)*0.4, 1.3 + (i%3)*0.18, 1.5, { roofMat: MAT.roofGrey });
      hs.scale.setScalar(0.85); hs.position.set(h[0], 0.3, h[1]); hs.rotation.y = h[2]; g.add(hs);
    });
    // 牌坊
    box(0.22, 2.0, 0.22, MAT.red, -1.0, 1.3, 0.4, g); box(0.22, 2.0, 0.22, MAT.red, 1.0, 1.3, 0.4, g);
    const pr = createHipRoof(2.8, 1.1, 0.5, 0.5, MAT.roof); pr.position.set(0, 2.3, 0.4); g.add(pr);
    box(2.4, 0.2, 0.2, MAT.gold, 0, 1.95, 0.4, g);
    // 暖灯点（无额外光源）
    for (let i = 0; i < 8; i++){
      const a = i * Math.PI / 4;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), MAT.lantern);
      s.position.set(Math.cos(a)*3.6, 0.9, Math.sin(a)*3.6); g.add(s);
    }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 5, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 2.5; g.add(hit);
    const lab = makeLabel('坊市 · 百草堂街', { color: '#2b3b33', bg: 'rgba(246,240,222,0.95)', border: '#7b5630', scale: 0.012 });
    lab.position.set(0, 5.2, 0); g.add(lab);
    tagMapNode(g, 'market');
    mapNodeGroups.market = g;
  }

  /* ---- 节点三：断魂涧（裂谷 + 石拱桥 + 幽蓝三阴草） ---- */
  {
    const p = NODE_MAP_POS.ravine;
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); mapRoot.add(g);
    // 两岸崖壁夹裂谷（裂谷沿 z 方向，x 在 -1.6 ~ +1.6 之间）
    [-1, 1].forEach(function(s){
      for (let k = -2; k <= 2; k++){
        const rock = new THREE.CylinderGeometry(1.4, 1.9, 2.8 + (k%2)*0.8, 7);
        displace(rock, 0.22);
        mesh(rock, MAT.inkRock, s * 3.1, 1.1, k * 2.1, g);
      }
      box(3.6, 0.3, 10.4, MAT.terrainTeal, s * 3.7, 0.15, 0, g);
    });
    box(3.4, 0.2, 10.4, new THREE.MeshBasicMaterial({ color: 0x294b56 }), 0, 0.05, 0, g, false, false);
    // 石拱桥跨裂谷（桥身沿 x 方向）
    const br = createArchBridge(7.2, 1.8, 1.25, [0, 2.1, 0.4], 0);
    br.scale.set(1, 0.72, 1); g.add(br);
    // 幽蓝三阴草簇
    for (let i = 0; i < 4; i++){
      const a = i * 1.6;
      const sx = -2.2 + Math.cos(a)*0.35, sz = -2.6 + Math.sin(a)*0.4;
      const leaf = mesh(new THREE.ConeGeometry(0.09, 0.65, 4), MAT.auraGrass, sx, 0.65, sz, g);
      leaf.rotation.z = (i - 1.5) * 0.35;
    }
    const bg = makeGlowSprite(0x4fd4ff, 3.0, 0.65); bg.position.set(-2.2, 1.0, -2.6); g.add(bg);
    const bl = new THREE.PointLight(0x4fd4ff, 3.5, 7, 2); bl.position.set(-2.2, 1.2, -2.6); g.add(bl);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 6, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 3; g.add(hit);
    const lab = makeLabel('断魂涧 · 三阴草', { color: '#4b1f18', bg: 'rgba(246,240,222,0.95)', border: '#9c2f24', scale: 0.012 });
    lab.position.set(0, 6.4, 0); g.add(lab);
    tagMapNode(g, 'ravine');
    mapNodeGroups.ravine = g;
  }

  // 三条路线 Tube + 标签（在 ROUTES 常量定义后初始化路线几何）
  buildMapRoutes();
  mapToken.position.copy(NODE_MAP_POS.gate).add(new THREE.Vector3(2.2, 0.1, 3.2));
}

function createMiniGate(scale){
  const g = new THREE.Group();
  [-1, 1].forEach(function(sx){
    [-1, 1].forEach(function(sz){
      mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.6, 8), MAT.red, sx*1.6, 1.3, sz*0.7, g);
    });
  });
  box(4.2, 0.28, 0.3, MAT.woodDark, 0, 2.5, 0.7, g);
  box(4.2, 0.28, 0.3, MAT.woodDark, 0, 2.5, -0.7, g);
  box(1.5, 0.6, 0.1, new THREE.MeshBasicMaterial({ map: makePlaqueTexture('衡照') }), 0, 2.05, 0.86, g);
  const r = createHipRoof(5.6, 3.6, 1.35, 1.3, MAT.roof); r.position.set(0, 2.7, 0); g.add(r);
  g.scale.setScalar(scale || 1);
  return g;
}

function getRouteCurve(routeKey){
  const r = ROUTES[routeKey];
  const pA = NODE_MAP_POS[r.a], pB = NODE_MAP_POS[r.b];
  let pts;
  if (routeKey === 'gate-market'){
    pts = [
      new THREE.Vector3(-10.2, 2.3, -7.2), new THREE.Vector3(-8.6, 1.1, -4.6), new THREE.Vector3(-4.8, 0.32, -3.2), new THREE.Vector3(-2.6, 0.32, -1.2)
    ];
  } else if (routeKey === 'market-ravine'){
    pts = [new THREE.Vector3(3.0, 0.32, 1.2), new THREE.Vector3(6.2, 0.32, 3.8), new THREE.Vector3(9.2, 0.32, 6.4), new THREE.Vector3(11.6, 0.32, 8.6)];
  } else {
    pts = [
      new THREE.Vector3(-12.5, 2.3, -4.5), new THREE.Vector3(-14.2, 0.3, 2.5), new THREE.Vector3(-7.5, 0.3, 11.8), new THREE.Vector3(2.5, 0.3, 13.4), new THREE.Vector3(10.6, 0.32, 10.4)
    ];
  }
  const c = new THREE.CatmullRomCurve3(pts);
  // 保证首尾连接正确
  const pAEnd = pts[0].clone(), pBEnd = pts[pts.length - 1].clone();
  c.userData = { startPt: pAEnd, endPt: pBEnd };
  return c;
}

function buildMapRoutes(){
  Object.keys(ROUTES).forEach(function(key){
    const r = ROUTES[key];
    const curve = getRouteCurve(key);
    const group = new THREE.Group(); mapRoot.add(group);
    const isRoad = r.terrainMod === 0;
    const mat = new THREE.MeshStandardMaterial({ color: isRoad ? 0xc8983e : 0x5f8588, roughness: 0.55, emissive: isRoad ? 0x4a310a : 0x123034, emissiveIntensity: 0.4, transparent: true, opacity: 0.88 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.13, 8, false), mat);
    tube.receiveShadow = true; group.add(tube);
    // 路桩小旗
    for (let i = 1; i < 6; i++){
      const pt = curve.getPointAt(i / 6);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), MAT.woodDark, pt.x, pt.y + 0.45, pt.z, group, false, false);
      box(0.36, 0.22, 0.03, isRoad ? MAT.gold : MAT.stoneLight, pt.x + 0.18, pt.y + 0.78, pt.z, group, false, false);
    }
    const mid = curve.getPointAt(0.5);
    const distLabel = makeLabel(r.terrainType + ' · ' + r.dist + ' 里', { fontSize: 28, color: '#3b2b1a', bg: 'rgba(246,240,222,0.94)', border: isRoad ? '#b88732' : '#5f8588', scale: 0.0105 });
    distLabel.position.set(mid.x, mid.y + 1.1, mid.z); group.add(distLabel);
    const timeLabel = makeLabel('预计 --', { fontSize: 34, color: '#7a2419', bg: 'rgba(255,244,220,0.96)', border: '#b33728', scale: 0.0105 });
    timeLabel.position.set(mid.x, mid.y + 3.6, mid.z); timeLabel.scale.multiplyScalar(1.35); group.add(timeLabel);

    // 路线点击热区（宽扁透明带）
    const hitTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.7, 6, false), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hitTube.userData.routeKey = key; group.add(hitTube);

    routeVisuals[key] = { group: group, curve: curve, mat: mat, tube: tube, distLabel: distLabel, timeLabel: timeLabel, baseColor: mat.color.clone() };
  });
}
