/* =========================================================
   v1.4 七眼合阵 · 模块 D：合阵光效（七点金芒绕身）+ __game.v14 暴露
   ========================================================= */
const V14_ART = { motes: [], sceneKey: '', t: 0 };

function v14EnsureMotes(group){
  if (!V14_ART.motes.length){
    for (let i = 0; i < 7; i++){
      const sp = makeGlowSprite(0xffdf8a, 0.5 + (i % 2) * 0.22, 0.55);
      V14_ART.motes.push({ sp: sp, ph: i * Math.PI * 2 / 7 });
    }
  }
  V14_ART.motes.forEach(function(m){ if (m.sp.parent !== group) group.add(m.sp); });
}

function v14ArtTick(dt){
  try {
    if (typeof state === 'undefined' || !state.v14 || !state.v14.finale || !state.v14.finale.done) return;
    const node = state.currentNode || 'gate';
    const sc = (typeof SCENES !== 'undefined') ? SCENES[node] : null;
    if (!sc || !sc.group) return;
    V14_ART.sceneKey = node;
    v14EnsureMotes(sc.group);
    V14_ART.t += (dt || 0.016);
    const t = V14_ART.t;
    const px = (typeof player !== 'undefined' && player) ? player.x : 0;
    const pz = (typeof player !== 'undefined' && player) ? player.z : 0;
    for (let i = 0; i < V14_ART.motes.length; i++){
      const m = V14_ART.motes[i];
      const a = t * 0.85 + m.ph;
      m.sp.position.set(px + Math.cos(a) * 1.15, 1.78 + Math.sin(t * 1.7 + i) * 0.18, pz + Math.sin(a) * 1.15);
      m.sp.material.opacity = 0.42 + 0.18 * Math.sin(t * 2.3 + i);
    }
  } catch (e) { window.__v14ArtErr = String(e); }
}
const _v14BaseV13ArtTick = v13ArtTick;
v13ArtTick = function(dt){
  _v14BaseV13ArtTick.apply(this, arguments);
  v14ArtTick(dt);
};

/* ---------------- 初始化挂载 + __game.v14 ---------------- */
const _v14PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v14PrevInitMainline();
  try { v14EnsureState(); } catch (e) {}
  try { v14FinaleCss(); } catch (e) {}
  if (window.__game){
    window.__game.v14 = {
      MAIN_ID: V14_MAIN_ID, FINALE: V14_FINALE, SLOTS: V14_MAIN_SLOTS, STORY: V14_MAIN_STORY,
      ensure: v14EnsureState, sync: v14SyncMainState, eligible: v14FinaleEligible, missingText: v14MissingText,
      openFinale: v14OpenFinale, submitFinale: v14SubmitFinale, solvedCount: v14SolvedCount,
      openCase: v13OpenCase, mainCase: function(){ return v13EnsureState().cases[V14_MAIN_ID]; },
      dir: v14CaseDirHtml, nextMain: v14NextMainCase, inNoon: v14InNoon,
      setAnswer: function(k, v){ const f = v14EnsureState().finale; if (k in f) f[k] = v; return f[k]; },
      art: function(){ return { motes: V14_ART.motes.length, scene: V14_ART.sceneKey }; },
      motes: V14_ART
    };
  }
};
