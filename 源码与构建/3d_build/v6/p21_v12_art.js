/* =========================================================
   v1.2 筑基 · 紫府 · 金丹 扩容 · 模块 D：画面扩容（氛围粒子 + 高境界灵环）
   - 藏经阁：楼前浮空「书页灵光」缓缓升沉、闪烁
   - 丹霞峰：地火井火星升腾（18 枚）+ 金髓崖金屑微光（6 枚）
   - 紫府 / 金丹：脚下一圈灵环（紫府为紫、金丹为金），随行旋转
   ========================================================= */
const V12_ART = { pages: [], embers: [], sparks: [], ring: null, glow: null, t: 0 };

function v12InitSceneFx(){
  // 藏经阁：书页灵光
  if (SCENES.library && !V12_ART.pages.length){
    for (let i = 0; i < 12; i++){
      const s = makeGlowSprite(0xf0d890, 0.32 + rnd() * 0.34, 0.55 + rnd() * 0.3);
      s.position.set(-4.4 + rnd() * 8.8, 3.4 + rnd() * 6.2, -5.4 + rnd() * 4.6);
      SCENES.library.group.add(s);
      V12_ART.pages.push({ sprite: s, y: s.position.y, ph: rnd() * 6.28, spd: 0.35 + rnd() * 0.5, op: 0.45 + rnd() * 0.3, rot: (rnd() - 0.5) * 0.8 });
    }
  }
  // 丹霞峰：地火井火星 + 金髓崖金屑
  if (SCENES.danxia && !V12_ART.embers.length){
    for (let i = 0; i < 18; i++){
      const s = makeGlowSprite(0xffa040, 0.18 + rnd() * 0.26, 0.85);
      const a = rnd() * 6.28, r = rnd() * 0.85;
      s.position.set(1.6 + Math.cos(a) * r, 0.9 + rnd() * 0.5, -0.8 + Math.sin(a) * r);
      SCENES.danxia.group.add(s);
      V12_ART.embers.push({ sprite: s, vy: 0.55 + rnd() * 0.75, ph: rnd() * 6.28, x0: s.position.x, z0: s.position.z, drift: (rnd() - 0.5) * 0.5 });
    }
    for (let i = 0; i < 6; i++){
      const s = makeGlowSprite(0xf0c860, 0.2 + rnd() * 0.2, 0.7);
      s.position.set(4.9 + rnd() * 1.0, 1.9 + rnd() * 1.6, -3.3 + (rnd() - 0.5) * 0.8);
      SCENES.danxia.group.add(s);
      V12_ART.sparks.push({ sprite: s, ph: rnd() * 6.28 });
    }
  }
  // 高境界灵环（挂在玩家棋子脚下）
  if (!V12_ART.ring && typeof playerGroup !== 'undefined'){
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 40),
      new THREE.MeshBasicMaterial({ color: 0xb08cff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.17; ring.visible = false;
    playerGroup.add(ring);
    const glow = makeGlowSprite(0xb08cff, 2.3, 0.1); glow.position.set(0, 0.14, 0); glow.visible = false;
    playerGroup.add(glow);
    V12_ART.ring = ring; V12_ART.glow = glow;
  }
}

function v12ArtTick(dt){
  V12_ART.t += dt;
  const t = V12_ART.t;
  if (SCENES.library && SCENES.library.group.visible){
    for (let i = 0; i < V12_ART.pages.length; i++){
      const p = V12_ART.pages[i];
      p.sprite.position.y = p.y + Math.sin(t * p.spd + p.ph) * 0.9;
      p.sprite.material.opacity = p.op * (0.72 + 0.28 * Math.sin(t * 1.4 + p.ph));
      p.sprite.material.rotation += dt * p.rot;
    }
  }
  if (SCENES.danxia && SCENES.danxia.group.visible){
    for (let i = 0; i < V12_ART.embers.length; i++){
      const e = V12_ART.embers[i];
      e.sprite.position.y += e.vy * dt;
      e.sprite.position.x = e.x0 + Math.sin(t * 1.7 + e.ph) * 0.22 + e.drift * (e.sprite.position.y - 0.9) * 0.4;
      if (e.sprite.position.y > 4.4){
        e.sprite.position.y = 0.9;
        const a = rnd() * 6.28, r = rnd() * 0.85;
        e.sprite.position.x = 1.6 + Math.cos(a) * r;
        e.sprite.position.z = -0.8 + Math.sin(a) * r;
        e.x0 = e.sprite.position.x; e.z0 = e.sprite.position.z;
      }
      e.sprite.material.opacity = clamp(1.15 - (e.sprite.position.y - 0.9) / 3.6, 0.15, 0.95);
    }
    for (let i = 0; i < V12_ART.sparks.length; i++){
      const sp = V12_ART.sparks[i];
      sp.sprite.material.opacity = 0.45 + 0.35 * Math.sin(t * 1.8 + sp.ph);
    }
  }
  if (V12_ART.ring){
    const show = (state.realmIdx >= 2) && state.mode === 'scene';
    V12_ART.ring.visible = show; V12_ART.glow.visible = show;
    if (show){
      const col = state.realmIdx >= 3 ? 0xffd24a : 0xb08cff;
      V12_ART.ring.material.color.setHex(col);
      V12_ART.glow.material.color.setHex(col);
      V12_ART.ring.rotation.z += dt * 0.7;
      V12_ART.glow.material.opacity = 0.09 + 0.035 * Math.sin(t * 2.2);
    }
  }
}

const _v12BaseUpdateCameraArt = updateCamera;
updateCamera = function(dt){
  _v12BaseUpdateCameraArt(dt);
  try { v12ArtTick(dt || 0.016); } catch (e) {}
};

const _v12BaseBuildRavineArt = buildRavineScene;
buildRavineScene = function(){
  _v12BaseBuildRavineArt();
  v12InitSceneFx();
};

const _v12PrevInitMainlineArt = initMainlineV05;
initMainlineV05 = function(){
  _v12PrevInitMainlineArt();
  try { v12InitSceneFx(); } catch (e) {}
  if (window.__game && window.__game.v12){
    window.__game.v12.art = function(){
      return {
        pages: V12_ART.pages.length, embers: V12_ART.embers.length, sparks: V12_ART.sparks.length,
        aura: !!V12_ART.ring, auraVisible: !!(V12_ART.ring && V12_ART.ring.visible)
      };
    };
    window.__game.v12.fxTick = v12ArtTick;
  }
};
