/* =========================================================
   v1.5 推理算数 · 自拼计策 · 名册暗线 · 人情记账 · 资粮重算 · 模块 C：界面层
   - 第三步「自拼计策」三格下拉（零件随局谱解锁，锁住的显示 🔒 与解锁条件）
   - 作废 / 重开一局按钮
   - __game.v15 测试与调试接口
   ========================================================= */

/* ---------------- 1. 自拼计策 UI ---------------- */
function v15PlanUiHtml(c, j){
  const jp = (j && j.plan) || {};
  const capK = function(s){ return s.charAt(0).toUpperCase() + s.slice(1); };
  let h = '<div class="cb-grid3" style="margin-bottom:4px;">';
  V15_PLAN_SLOTS.forEach(function(sl){
    const parts = V15_PLAN_PARTS[sl.k] || [], cur = jp[sl.k] || '';
    let opts = '<option value="">— 未排 —</option>';
    parts.forEach(function(p){
      const ok = v15PartUnlocked(p, c.id);
      opts += '<option value="' + p.k + '"' + (p.k === cur ? ' selected' : '') + (ok ? '' : ' disabled') + '>' + p.name + (ok ? '' : ' 🔒 ' + v15UnlockText(p.unlock, p, c.id)) + '</option>';
    });
    h += '<div><div class="cb-lbl">' + sl.name + ' · ' + sl.hint + '</div><select class="sel" id="v15' + capK(sl.k) + '" style="font-size:11.5px;padding:5px;">' + opts + '</select></div>';
  });
  h += '</div>';
  // 已选零件的说明
  const descs = [];
  V15_PLAN_SLOTS.forEach(function(sl){
    const k = jp[sl.k]; if (!k) return;
    const p = (V15_PLAN_PARTS[sl.k] || []).find(function(x){ return x.k === k; });
    if (p) descs.push('<b style="color:#f0cd7d;">' + sl.name + '</b>「' + p.name + '」——' + p.d);
  });
  if (descs.length) h += '<p class="muted" style="margin:3px 0 0;font-size:11px;line-height:1.7;">' + descs.join('<br/>') + '</p>';
  h += '<p class="muted" style="margin:4px 0 0;font-size:11px;line-height:1.7;">自拼计策三格：<b>诱饵</b>（拿什么钓）→ <b>放给谁</b>（饵送到谁手里）→ <b>时机</b>（何时收网）。三格全对才算「正合此案」；对两格最高「上吉」；只对一格最高「中平」。零件两条解锁路：<b>① 本案已录得线索</b> → 本案用得上的零件直接可用；<b>② 局谱火候</b>只解锁跨案通用零件（假执法符 / 执法堂当值 / 午时，任何一案都能当零件使）。带 🔒 的写明缺哪一条。</p>';
  h += '<div style="text-align:right;margin:6px 0 2px;"><button class="btn sm gold" data-v15submit="1">呈案 · 按此计行事</button></div>';
  return h;
}

const _v15PickedDesc = null;
function v15BindPlanEvents(cid){
  const cs = v13EnsureState().cases[cid]; if (!cs) return;
  if (!cs.judge) cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
  if (!cs.judge.plan) cs.judge.plan = { bait: '', tgt: '', tim: '' };
  [['v15Bait', 'bait'], ['v15Tgt', 'tgt'], ['v15Tim', 'tim']].forEach(function(pair){
    const el = document.getElementById(pair[0]);
    if (el) el.addEventListener('change', function(e){
      cs.judge.plan[pair[1]] = e.target.value;
      try { v13OpenCase(cid); } catch (err) {}
    });
  });
  const sb = document.querySelector('[data-v15submit]');
  if (sb) sb.addEventListener('click', function(){
    const p = cs.judge.plan || {};
    if (!v15PlanReady(p)){ toast('请先把「诱饵 · 放给谁 · 时机」三格计策排好'); return; }
    v13SubmitCase(cid, 'plan');
  });
}

/* ---------------- 2. 作废重开（筑基 / 紫府两案） ---------------- */
function v15RestartBtnHtml(cid){
  if (cid === V14_MAIN_ID) return ''; // 主案一走 v14 的「重开一局 · 换一套真相」
  return '<div style="margin-top:10px;text-align:right;"><button class="btn" data-v15restart="' + cid + '">重开此案 · 换一套真相（+3 日）</button></div>';
}
function v15RestartCase(cid){
  const c = V13_CASES[cid]; if (!c || cid === V14_MAIN_ID) return null;
  if (state.realmIdx < c.realmMin){ toast('道行未到，尚不能插手此案'); return null; }
  const v = v13EnsureState();
  const cur = v.cases[cid] || {};
  const others = c.culprits.filter(function(x){ return x.id !== cur.truthId; });
  const pick = others.length ? others[Math.floor(Math.random() * others.length)] : c.culprits[0];
  v.cases[cid] = { truthId: pick.id, found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '', plan: { bait: '', tgt: '', tim: '' } }, status: 'open', attempts: 0, grade: '', wrongCount: 0 };
  state.totalMinutes += 3 * 1440;
  try { toast('三日后，卷宗重新立案：' + c.no + '「' + c.title + '」换了新的说法（真相已重抽）。', true); } catch (e) {}
  try { v13OpenCase(cid); } catch (e) {}
  try { renderAllUI(); } catch (e) {}
  return pick.id;
}
document.addEventListener('click', function(e){
  try {
    const t = e.target && e.target.closest ? e.target.closest('[data-v15restart]') : null;
    if (t){ v15RestartCase(t.getAttribute('data-v15restart')); }
  } catch (err) {}
});

/* ---------------- 3. 初始化挂载 + __game.v15 ---------------- */
const _v15PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v15PrevInitMainline();
  try { const v = v13EnsureState(); if (!v.grudge) v.grudge = {}; } catch (e) {}
  if (window.__game){
    window.__game.v15 = {
      STRAT_COUNTER: V15_STRAT_COUNTER,
      PLAN_PARTS: V15_PLAN_PARTS, PLAN_OF: V15_PLAN_OF, PLAN_SLOTS: V15_PLAN_SLOTS,
      GATE_CASE: V15_GATE_CASE, LORE: V15_LORE_CLUES,
      partUnlocked: v15PartUnlocked, planUnlocked: v15PartUnlocked, jupAnyTier: v15JupAnyTier,
      evalPlan: v15EvalPlan, planText: v15PlanText, setPlan: v15SetPlan, autoPlan: v15AutoPlan,
      restartCase: v15RestartCase,
      grudge: v15Grudge, isGrudge: v15IsGrudge, trustUp: v15TrustUp,
      gateNeed: v15GateNeed, afterCase: v15AfterCase,
      jindanGood: function(){ return V15_LAST_JINDAN_GOOD; },
      buildJindanQuestions: v15BuildJindanQuestions,
      planUi: v15PlanUiHtml
    };
  }
};
