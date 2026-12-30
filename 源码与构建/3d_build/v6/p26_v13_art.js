/* =========================================================
   v1.3 野境 · 人物志 · 七处镇眼 · 模块 E：四套新氛围粒子 + 初始化挂载 + __game.v13
   - 黑松林：雾带缓慢横飘
   - 落雁坡：风屑打旋 + 老鸦绕树
   - 寒潭渡：水雾升沉 + 渔火明灭
   - 废丹房：余烬火星
   ========================================================= */
const V13_ART = { mists: [], winds: [], ravens: [], hMists: [], fires: [], embers: [], t: 0 };

function v13InitSceneFx(){
  // 黑松林：雾带
  if (SCENES.heisong && !V13_ART.mists.length){
    for (let i = 0; i < 10; i++){
      const s = makeGlowSprite(0xd8ece8, 2.6 + rnd() * 2.2, 0.16 + rnd() * 0.1);
      s.position.set(-8 + rnd() * 16, 0.6 + rnd() * 1.6, -5 + rnd() * 10);
      SCENES.heisong.group.add(s);
      V13_ART.mists.push({ sprite: s, x0: s.position.x, y: s.position.y, spd: 0.22 + rnd() * 0.3, ph: rnd() * 6.28, op: 0.14 + rnd() * 0.1 });
    }
  }
  // 落雁坡：风屑 + 老鸦
  if (SCENES.luoyan && !V13_ART.winds.length){
    for (let i = 0; i < 18; i++){
      const s = makeGlowSprite(0xe8e0c0, 0.12 + rnd() * 0.16, 0.5);
      s.position.set(-7 + rnd() * 14, 0.5 + rnd() * 3.6, -5 + rnd() * 10);
      SCENES.luoyan.group.add(s);
      V13_ART.winds.push({ sprite: s, x0: s.position.x, y: s.position.y, z: s.position.z, spd: 2.6 + rnd() * 2.4, ph: rnd() * 6.28 });
    }
    for (let i = 0; i < 5; i++){
      const rv = new THREE.Group();
      const body = box(0.34, 0.06, 0.1, new THREE.MeshBasicMaterial({ color: 0x1c1a18 }), 0, 0, 0, rv);
      const w1 = box(0.3, 0.04, 0.06, new THREE.MeshBasicMaterial({ color: 0x1c1a18 }), -0.28, 0.06, 0, rv); w1.rotation.z = 0.5;
      const w2 = box(0.3, 0.04, 0.06, new THREE.MeshBasicMaterial({ color: 0x1c1a18 }), 0.28, 0.06, 0, rv); w2.rotation.z = -0.5;
      SCENES.luoyan.group.add(rv);
      V13_ART.ravens.push({ g: rv, w1: w1, w2: w2, r: 2.6 + rnd() * 2.4, cx: -1 + rnd() * 2, cz: -2 + rnd() * 2, h: 6.2 + rnd() * 2.4, spd: 0.5 + rnd() * 0.4, ph: rnd() * 6.28 });
    }
  }
  // 寒潭渡：水雾 + 渔火
  if (SCENES.hantan && !V13_ART.hMists.length){
    for (let i = 0; i < 7; i++){
      const s = makeGlowSprite(0xa8d8dc, 2.0 + rnd() * 1.4, 0.14);
      s.position.set(-6 + rnd() * 12, 0.3 + rnd() * 0.5, -5 + rnd() * 4);
      SCENES.hantan.group.add(s);
      V13_ART.hMists.push({ sprite: s, y0: s.position.y, ph: rnd() * 6.28, op: 0.1 + rnd() * 0.08 });
    }
    [[-3.6, 2.3, 2.4], [3.2, 2.3, 2.3], [-0.6, 0.7, -1.8], [4.6, 0.5, -2.6]].forEach(function(p, i){
      const s = makeGlowSprite(0xffb45a, 1.4 + (i % 2) * 0.5, 0.5);
      s.position.set(p[0], p[1], p[2]);
      SCENES.hantan.group.add(s);
      V13_ART.fires.push({ sprite: s, y0: p[1], ph: rnd() * 6.28, spd: 0.8 + rnd() * 0.6 });
    });
  }
  // 废丹房：余烬火星
  if (SCENES.feidan && !V13_ART.embers.length){
    for (let i = 0; i < 16; i++){
      const s = makeGlowSprite(0xffa040, 0.14 + rnd() * 0.2, 0.85);
      const a = rnd() * 6.28, r = rnd() * 0.7;
      s.position.set(-1.6 + 0.3 + Math.cos(a) * r, 0.9 + rnd() * 0.4, -1.6 + 1.1 + Math.sin(a) * r * 0.5);
      SCENES.feidan.group.add(s);
      V13_ART.embers.push({ sprite: s, vy: 0.5 + rnd() * 0.7, ph: rnd() * 6.28, x0: s.position.x, drift: (rnd() - 0.5) * 0.5 });
    }
  }
}

function v13ArtTick(dt){
  V13_ART.t += dt;
  const t = V13_ART.t;
  if (SCENES.heisong && SCENES.heisong.group.visible){
    for (let i = 0; i < V13_ART.mists.length; i++){
      const m = V13_ART.mists[i];
      let x = m.x0 + ((t * m.spd + m.ph) % 18);
      if (x > 10) x -= 19;
      m.sprite.position.x = x;
      m.sprite.position.y = m.y + Math.sin(t * 0.6 + m.ph) * 0.18;
      m.sprite.material.opacity = m.op * (0.8 + 0.2 * Math.sin(t * 0.9 + m.ph));
    }
  }
  if (SCENES.luoyan && SCENES.luoyan.group.visible){
    for (let i = 0; i < V13_ART.winds.length; i++){
      const w = V13_ART.winds[i];
      let x = w.x0 + ((t * w.spd + w.ph * 2) % 16);
      if (x > 9.5) x -= 18;
      w.sprite.position.x = x;
      w.sprite.position.y = w.y + Math.sin(t * 2.2 + w.ph) * 0.3;
      w.sprite.material.opacity = 0.32 + 0.24 * Math.sin(t * 3 + w.ph);
    }
    for (let i = 0; i < V13_ART.ravens.length; i++){
      const rv = V13_ART.ravens[i];
      const a = t * rv.spd + rv.ph;
      rv.g.position.set(rv.cx + Math.cos(a) * rv.r, rv.h + Math.sin(a * 2.1) * 0.5, rv.cz + Math.sin(a) * rv.r * 0.8);
      rv.g.rotation.y = -a + Math.PI / 2;
      const flap = Math.sin(t * 7 + rv.ph) * 0.5;
      rv.w1.rotation.z = 0.5 + flap; rv.w2.rotation.z = -0.5 - flap;
    }
  }
  if (SCENES.hantan && SCENES.hantan.group.visible){
    for (let i = 0; i < V13_ART.hMists.length; i++){
      const m = V13_ART.hMists[i];
      m.sprite.position.y = m.y0 + 0.25 + Math.sin(t * 0.7 + m.ph) * 0.22;
      m.sprite.material.opacity = m.op * (0.8 + 0.25 * Math.sin(t * 1.1 + m.ph));
    }
    for (let i = 0; i < V13_ART.fires.length; i++){
      const f = V13_ART.fires[i];
      f.sprite.material.opacity = 0.34 + 0.24 * Math.sin(t * f.spd * 2 + f.ph);
    }
  }
  if (SCENES.feidan && SCENES.feidan.group.visible){
    for (let i = 0; i < V13_ART.embers.length; i++){
      const e = V13_ART.embers[i];
      e.sprite.position.y += e.vy * dt;
      e.sprite.position.x = e.x0 + Math.sin(t * 1.6 + e.ph) * 0.16 + e.drift * (e.sprite.position.y - 0.9) * 0.4;
      if (e.sprite.position.y > 4.2){
        e.sprite.position.y = 0.9;
        const a = rnd() * 6.28, r = rnd() * 0.7;
        e.sprite.position.x = -1.6 + 0.3 + Math.cos(a) * r;
        e.sprite.position.z = -1.6 + 1.1 + Math.sin(a) * r * 0.5;
        e.x0 = e.sprite.position.x;
      }
      e.sprite.material.opacity = clamp(1.1 - (e.sprite.position.y - 0.9) / 3.4, 0.15, 0.95);
    }
  }
}

const _v13BaseUpdateCameraArt = updateCamera;
updateCamera = function(dt){
  _v13BaseUpdateCameraArt(dt);
  try { v13ArtTick(dt || 0.016); } catch (e) {}
};

const _v13BaseBuildRavineArt = buildRavineScene;
buildRavineScene = function(){
  _v13BaseBuildRavineArt();
  v13InitSceneFx();
};

/* ---------------- 新 4 机缘模板并入筑基以上高阶池（40% 概率抽 v1.3 四模板） ---------------- */
const _v13BaseSpawnOpp = spawnOpportunity;
spawnOpportunity = function(forceTplId, forceVariantIdx, forceCastIdx){
  if (!forceTplId && state.realmIdx >= 1 && Math.random() < 0.4){
    const hi = OPP_TEMPLATES.filter(function(t){ return V13_TPL_IDS.indexOf(t.tplId) >= 0; });
    if (hi.length){
      const active = (state.opps || []).filter(function(o){ return o.status === 'open'; }).map(function(o){ return o.tplId; });
      let pool = hi.filter(function(t){ return active.indexOf(t.tplId) < 0; });
      if (!pool.length) pool = hi;
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      return _v13BaseSpawnOpp(tpl.tplId, Math.floor(Math.random() * tpl.variants.length), 0);
    }
  }
  return _v13BaseSpawnOpp(forceTplId, forceVariantIdx, forceCastIdx);
};

const _v13BaseSetMode = setMode;
setMode = function(m){
  _v13BaseSetMode(m);
  try { if (typeof v13ApplySchedule === 'function') v13ApplySchedule(); } catch (e) {}
};

/* ---------------- 测试 / 调试接口 ---------------- */
function v13SetTruth(cid, tid){
  const v = v13EnsureState();
  const c = V13_CASES[cid];
  if (!c || !c.culprits.some(function(x){ return x.id === tid; })) return false;
  v.cases[cid] = { truthId: tid, found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '' };
  return true;
}
function v13AddAllClues(cid){
  const cs = v13EnsureState().cases[cid];
  v13CulpritOf(cid).clues.forEach(function(cl){ cs.found[cl.id] = true; });
  return Object.keys(cs.found).length;
}

const _v13PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v13PrevInitMainline();
  try { v13EnsureState(); } catch (e) {}
  try { v13InitSceneFx(); } catch (e) {}
  try { v13ApplySchedule(true); } catch (e) {}
  if (window.__game){
    window.__game.v13 = {
      NPCS: V13_NPCS, NPC_ORDER: V13_NPC_ORDER, CASES: V13_CASES, CASE_ORDER: V13_CASE_ORDER, EYES: V13_EYES,
      TPL_IDS: V13_TPL_IDS, WILD_NODES: V13_WILD_NODES, LOST_NODES: V13_LOST_NODES, GATHER: V13_GATHER_DEF,
      ROUTE_KEYS: Object.keys(V13_ROUTE_KEYS), GRADE: V13_GRADE, STRATS: V13_CASE_STRATS,
      ensure: v13EnsureState, npcNode: v13NpcNode, whereText: v13WhereText, trust: v13Trust, gift: v13GiftNpc,
      applySchedule: v13ApplySchedule, eyeCount: v13EyeCount, noteEye: v13NoteEye, roster: openV13Roster,
      openCase: v13OpenCase, submitCase: v13SubmitCase, evalCase: v13EvalCase, culpritOf: v13CulpritOf, foundClues: v13FoundClues,
      setTruth: v13SetTruth, addAllClues: v13AddAllClues, onVisit: v13OnVisitInteract,
      wildBonus: v13WildBonusActive, gatherDef: V13_GATHER_DEF, openGazette: openV13Gazette,
      art: function(){
        return { mists: V13_ART.mists.length, winds: V13_ART.winds.length, ravens: V13_ART.ravens.length, hMists: V13_ART.hMists.length, fires: V13_ART.fires.length, embers: V13_ART.embers.length };
      },
      tplInfo: function(){
        return {
          templates: OPP_TEMPLATES.length,
          variants: OPP_TEMPLATES.reduce(function(n, t){ return n + t.variants.length; }, 0),
          ids: OPP_TEMPLATES.map(function(t){ return t.tplId; }),
          v13: V13_TPL_IDS.slice()
        };
      },
      routeCount: function(){ return Object.keys(ROUTES).length; },
      nodeCount: function(){ return Object.keys(NODES).length; },
      fxTick: v13ArtTick
    };
  }
};
