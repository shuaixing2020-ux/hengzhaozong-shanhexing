/* =========================================================
   v1.1 之四/之五：
   A) 远山云海 —— 8 方位双层水墨远山（Canvas 画山脊贴图 + 随天色染色）+ 崖下云海（平面 + 环幕，缓慢流动）
   B) 顶栏默认收起 —— 顶栏收成左上角一个「☰ 顶栏」小钮（带地点/时辰），点开即展开；
      顶栏收起时 HUD/左右面板整体上移让位；场景镜头再拉近一档（半径 21 → 19.3）
   ========================================================= */
function v11FarRnd(seed){ let a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function v11MakeRidgeTex(seed, baseY, amp){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  const ridge = function(x, f){
    const u = x / 1024 * Math.PI * 2;
    const h = Math.sin(u * 1.3 + seed * 1.1) * 0.40 + Math.sin(u * 2.9 + seed * 2.3) * 0.26 + Math.sin(u * 5.7 + seed * 3.1) * 0.18 + Math.sin(u * 11.3 + seed * 4.7) * 0.10 + Math.sin(u * 23.1 + seed * 6.3) * 0.06;
    return Math.pow(Math.max(0, h * 0.5 + 0.5), 1.35) * f;
  };
  const drawRidge = function(base, amp, fillTop, fillMid){
    g.beginPath(); g.moveTo(0, 256);
    for (let x = 0; x <= 1024; x += 4){
      const y = base - amp * ridge(x, 1);
      g.lineTo(x, y);
    }
    g.lineTo(1024, 256); g.closePath();
    const gr = g.createLinearGradient(0, base - amp, 0, 256);
    gr.addColorStop(0, fillTop); gr.addColorStop(0.5, fillMid); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fill();
  };
  // 远一层（淡）
  g.globalAlpha = 0.45; drawRidge(baseY - 14, amp * 1.05, 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.3)');
  // 前一层（实）
  g.globalAlpha = 1; drawRidge(baseY + 8, amp, 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0.42)');
  // 山脊墨线
  g.globalAlpha = 0.55; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= 1024; x += 4){ const y = baseY + 8 - amp * ridge(x, 1); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function v11MakeCloudTex(seed, blobs){
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const rr = v11FarRnd(seed);
  g.clearRect(0, 0, 512, 256);
  for (let i = 0; i < blobs; i++){
    const x = rr() * 512, y = 70 + rr() * 120, r = 34 + rr() * 70;
    const alpha = 0.34 + rr() * 0.34;
    for (const dx of [-512, 0, 512]){
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,' + alpha.toFixed(3) + ')');
      gr.addColorStop(0.6, 'rgba(255,255,255,' + (alpha * 0.45).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x + dx, y, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

let V11_FAR = null;
const V11_INK_A = new THREE.Color(0x3f5865), V11_INK_B = new THREE.Color(0x243840), V11_INK_W = new THREE.Color(0xffffff);
function v11BuildFar(){
  if (V11_FAR) return;
  const grp = new THREE.Group(); grp.name = 'v11Far';
  const texA = v11MakeRidgeTex(1.7, 196, 120), texB = v11MakeRidgeTex(4.2, 206, 88);
  const texBand = v11MakeCloudTex(7.3, 46), texPlane = v11MakeCloudTex(11.9, 70);
  texBand.repeat.set(8, 1);
  texPlane.repeat.set(4, 4);
  const mk = function(map, op){ return new THREE.MeshBasicMaterial({ map: map, color: 0x8fa3aa, transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.DoubleSide }); };
  const mA = mk(texA, 0.62), mB = mk(texB, 0.68), mC = mk(texBand, 0.8), mP = mk(texPlane, 0.86);
  const geoA = new THREE.PlaneGeometry(520, 170), geoB = new THREE.PlaneGeometry(380, 118);
  for (let i = 0; i < 8; i++){
    const a = i * Math.PI / 4;
    const p = new THREE.Mesh(geoA, mA);
    p.position.set(Math.sin(a) * 330, 40, Math.cos(a) * 330);
    p.lookAt(0, 40, 0); p.renderOrder = -6; grp.add(p);
    const a2 = a + Math.PI / 8;
    const q = new THREE.Mesh(geoB, mB);
    q.position.set(Math.sin(a2) * 272, 16, Math.cos(a2) * 272);
    q.lookAt(0, 16, 0); q.renderOrder = -5; grp.add(q);
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(238, 238, 52, 64, 1, true), mC);
  band.position.y = -10; band.renderOrder = -4; grp.add(band);
  const plane = new THREE.Mesh(new THREE.CircleGeometry(360, 56), mP);
  plane.rotation.x = -Math.PI / 2; plane.position.y = -26; plane.renderOrder = -7; grp.add(plane);
  scene.add(grp);
  V11_FAR = { grp: grp, mA: mA, mB: mB, mC: mC, mP: mP, texBand: texBand, texPlane: texPlane };
  v11UpdateFarTint();
  setInterval(function(){
    if (!V11_FAR) return;
    V11_FAR.texBand.offset.x = (V11_FAR.texBand.offset.x + 0.0011) % 1;
    V11_FAR.texPlane.offset.x = (V11_FAR.texPlane.offset.x + 0.00022) % 1;
    V11_FAR.texPlane.offset.y = (V11_FAR.texPlane.offset.y + 0.00009) % 1;
  }, 120);
}
function v11UpdateFarTint(){
  if (!V11_FAR) return;
  const bottom = skyMat.uniforms.bottomColor.value;
  V11_FAR.mA.color.copy(bottom).lerp(V11_INK_A, 0.86);
  V11_FAR.mB.color.copy(bottom).lerp(V11_INK_B, 0.93);
  V11_FAR.mC.color.copy(bottom).lerp(V11_INK_W, 0.80);
  V11_FAR.mP.color.copy(bottom).lerp(V11_INK_W, 0.78);
  const isMap = (state.mode === 'map');
  V11_FAR.mA.opacity = isMap ? 0.30 : 0.74;
  V11_FAR.mB.opacity = isMap ? 0.32 : 0.86;
  V11_FAR.mC.opacity = isMap ? 0.36 : 0.88;
  V11_FAR.mP.opacity = isMap ? 0.42 : 0.92;
}
const _v11ApplyLightingFar = applyLighting;
applyLighting = function(){ const r = _v11ApplyLightingFar.apply(this, arguments); try { v11UpdateFarTint(); } catch (e) {} return r; };

/* ---------------- 顶栏默认收起 ---------------- */
function v11MiniTime(){
  const el = document.getElementById('miniTime');
  if (!el || typeof state === 'undefined') return;
  try {
    const ft = formatTime(state.totalMinutes);
    el.textContent = '· ' + NODES[state.currentNode].name + ' · 第' + ft.day + '日 ' + ft.clock + ' ' + ft.shichen;
  } catch (e) {}
}
function v11TopbarInit(){
  const tw = document.querySelector('.top-wrap');
  if (!tw || document.getElementById('topToggle')) return;
  tw.classList.add('collapsed');
  document.body.classList.add('topCollapsed');
  const btn = document.createElement('button');
  btn.id = 'topToggle';
  btn.type = 'button';
  btn.innerHTML = '☰ 顶栏 <span id="miniTime"></span>';
  document.body.appendChild(btn);
  btn.addEventListener('click', function(){
    const collapsed = tw.classList.toggle('collapsed');
    document.body.classList.toggle('topCollapsed', collapsed);
    btn.innerHTML = (collapsed ? '☰ 顶栏 ' : '× 收起 ') + '<span id="miniTime"></span>';
    v11MiniTime();
  });
  v11MiniTime();
}
function v11TopbarStyles(){
  const st = document.createElement('style');
  st.textContent = `
  .top-wrap.collapsed{display:none !important;}
  #topToggle{position:fixed;left:14px;top:12px;z-index:11;appearance:none;display:flex;align-items:center;gap:6px;background:rgba(10,19,27,.88);border:1px solid rgba(217,181,108,.5);color:#f0cd7d;font-family:inherit;font-size:12px;letter-spacing:.06em;padding:5px 11px;border-radius:5px;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,.35);white-space:nowrap;max-width:calc(100vw - 28px);overflow:hidden;text-overflow:ellipsis;}
  #topToggle:hover{border-color:#f0cd7d;background:rgba(24,38,49,.94);}
  #topToggle #miniTime{color:rgba(239,231,210,.72);font-size:11.5px;letter-spacing:.02em;}
  body.topCollapsed #playerHud{top:48px;}
  body.topCollapsed #leftPanel{top:220px !important;max-height:calc(100vh - 320px) !important;}
  body.topCollapsed #rightPanel{top:48px;max-height:calc(100vh - 120px);}
  body.topCollapsed #toastBox{top:48px;}
  @media (max-width:1100px){ body.topCollapsed #leftPanel{top:220px !important;} }
  `;
  document.head.appendChild(st);
}

/* ---------------- 镜头再拉近一档 ---------------- */
const _v11ResetCamForMode = resetCamForMode;
resetCamForMode = function(){
  _v11ResetCamForMode.apply(this, arguments);
  if (state.mode !== 'map') camState.radius = 19.3;
};

const _v11RenderHUDFarArt = renderHUD;
renderHUD = function(){ const r = _v11RenderHUDFarArt.apply(this, arguments); v11MiniTime(); return r; };

const _v11PrevInitMainlineFar = initMainlineV05;
initMainlineV05 = function(){
  _v11PrevInitMainlineFar();
  v11TopbarStyles();
  v11TopbarInit();
  try { v11BuildFar(); } catch (e) { console.warn('v11 far', e); }
  if (window.__game && window.__game.art){
    window.__game.art.farInfo = function(){
      if (!V11_FAR) return null;
      return { mountains: 16, cloudBand: !!V11_FAR.mC, cloudPlane: !!V11_FAR.mP, bandOffset: V11_FAR.texBand.offset.x };
    };
  }
  if (window.__game){
    window.__game.ui = window.__game.ui || {};
    window.__game.ui.topbarCollapsed = function(){ const tw = document.querySelector('.top-wrap'); return !!(tw && tw.classList.contains('collapsed')); };
    window.__game.ui.toggleTopbar = function(){ const b = document.getElementById('topToggle'); if (b) b.click(); };
    window.__game.ui.camRadius = function(){ return camState.radius; };
  }
};
