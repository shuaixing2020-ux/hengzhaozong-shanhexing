/* =========================================================
   v1.1 之二：新手引导 —— 开局只开放「人物 / 卷宗 / 地图」，其余功能逐个解锁
   - 引导计时从选定灵根那一刻起算，满 10 分钟（现实时间）自动全开兜底
   - 解锁链：脚力(启程) → 任务事件(第1条线索) → 推演台(2条线索) → 百艺谱(到坊市) → 立论设局(3条线索) → 修行破局(到断魂涧)
   - 锁只锁 UI（按钮变灰带 🔒、点击/快捷键被拦并提示解锁条件），不锁底层函数；
     自动化测试 / 读旧档 可 __game.guide.skip() 一键全开
   ========================================================= */
const V11_GUIDE_STEPS = [
  { id: 'foot',   name: '脚力与行进',   key: '2',  hint: '第一次启程赶路后解锁',       test: function(){ return !!(state.guide && state.guide.flagTravel) || state.currentNode === 'market' || state.currentNode === 'ravine'; } },
  { id: 'events', name: '任务与事件',   key: '4',  hint: '拿到第 1 条线索后解锁',       test: function(){ return state.clues.length >= 1; } },
  { id: 'ta',     name: '推演台 · 老龟', key: '推演台', hint: '集到 2 条线索后解锁',     test: function(){ return state.clues.length >= 2; } },
  { id: 'baiyi',  name: '百艺谱',       key: '百艺谱', hint: '抵达青梧坊（坊市）后解锁',  test: function(){ return state.currentNode === 'market'; } },
  { id: 'deduce', name: '立论 · 设局',  key: '卷宗', hint: '集到 3 条线索后解锁',       test: function(){ return state.clues.length >= 3; } },
  { id: 'cult',   name: '修行与破局',   key: '6',  hint: '抵达断魂涧后解锁',           test: function(){ return state.currentNode === 'ravine'; } }
];
const V11_GUIDE_LOCKS = [
  { step: 'foot',   sel: '#panelDock [data-pmod="m2"]' },
  { step: 'events', sel: '#panelDock [data-pmod="m4"], #panelDock [data-pmod="m5"]' },
  { step: 'ta',     sel: '#btnTa, [data-qopen="ta"], #btnRiddle, [data-qopen="riddle"]' },
  { step: 'baiyi',  sel: '#btnBaiyi, [data-qopen="baiyi"]' },
  { step: 'deduce', sel: '#btnDeduce, [data-qopen="deduce"]' },
  { step: 'cult',   sel: '#dockCultBtn, #btnOpenCultLeft' }
];
const V11_GUIDE_ALL_IDS = ['base'].concat(V11_GUIDE_STEPS.map(function(s){ return s.id; }));

function v11GuideEnsure(){
  if (!state.guide || typeof state.guide !== 'object'){
    state.guide = { startAt: Date.now(), unlocked: { base: true }, skipped: false, done: false, flagTravel: false };
  }
  if (!state.guide.unlocked) state.guide.unlocked = { base: true };
  if (!state.guide.startAt) state.guide.startAt = Date.now();
  return state.guide;
}
function v11GuideUnlocked(id){
  if (id === 'base') return true;
  const g = v11GuideEnsure();
  if (g.skipped) return true;
  return !!g.unlocked[id];
}
function v11GuideStepOf(id){ return V11_GUIDE_STEPS.find(function(s){ return s.id === id; }); }

function v11GuideNextStep(){
  const g = v11GuideEnsure();
  if (g.skipped) return null;
  return V11_GUIDE_STEPS.find(function(s){ return !g.unlocked[s.id]; }) || null;
}

function v11GuideTipText(){
  const g = v11GuideEnsure();
  if (g.skipped || g.done) return '';
  const total = V11_GUIDE_STEPS.length;
  const got = V11_GUIDE_STEPS.filter(function(s){ return g.unlocked[s.id]; }).length;
  const nx = v11GuideNextStep();
  if (!nx) return '';
  return '新手指引 · 已解锁 ' + got + ' / ' + total + ' · 下一步：' + nx.hint + ' → 解锁「' + nx.name + '」　（当前只开 人物 · 卷宗 · 地图）';
}
function v11GuideUpdateTip(){
  const el = document.getElementById('guideTip');
  if (!el) return;
  const t = v11GuideTipText();
  el.style.display = t ? 'block' : 'none';
  if (t) el.textContent = t;
}

function v11GuideMarkLocked(el, step){
  const st = v11GuideStepOf(step);
  if (!el) return;
  if (!el.dataset.v11OrigDetail) el.dataset.v11OrigDetail = el.getAttribute('data-detail') || '';
  el.setAttribute('data-detail', '尚未解锁「' + st.name + '」：' + st.hint);
  el.setAttribute('data-guide-lock', step);
  el.classList.add('v11-locked');
}
function v11GuideMarkOpen(el){
  if (!el) return;
  el.removeAttribute('data-guide-lock');
  el.classList.remove('v11-locked');
  if (el.dataset.v11OrigDetail !== undefined){
    if (el.dataset.v11OrigDetail) el.setAttribute('data-detail', el.dataset.v11OrigDetail);
    else el.removeAttribute('data-detail');
  }
}
function v11GuideRefreshUI(){
  const g = v11GuideEnsure();
  V11_GUIDE_LOCKS.forEach(function(lk){
    let locked = !g.skipped && !g.unlocked[lk.step];
    let els = [];
    try { els = Array.prototype.slice.call(document.querySelectorAll(lk.sel)); } catch (e) {}
    els.forEach(function(el){
      if (locked) v11GuideMarkLocked(el, lk.step);
      else v11GuideMarkOpen(el);
    });
    // 已挂锁但状态变为解锁（例如锁选择器变动后遗留）
    if (!locked){
      try { document.querySelectorAll('[data-guide-lock="' + lk.step + '"]').forEach(v11GuideMarkOpen); } catch (e) {}
    }
  });
  v11GuideUpdateTip();
}

function v11GuideUnlock(id, silent){
  const g = v11GuideEnsure();
  if (g.unlocked[id]) return false;
  g.unlocked[id] = true; g.unlockedAt = g.unlockedAt || {}; g.unlockedAt[id] = Date.now();
  const st = v11GuideStepOf(id);
  if (st && !silent) toast('✦ 新解锁「' + st.name + '」（快捷键 ' + st.key + '）—— ' + st.hint, true);
  return true;
}

function v11GuideTick(){
  const g = v11GuideEnsure();
  if (g.skipped || g.done) return;
  // 10 分钟兜底：体验满 10 分钟仍未解锁的，逐个补开
  if (Date.now() - g.startAt >= 10 * 60 * 1000){
    V11_GUIDE_STEPS.forEach(function(s){ if (!g.unlocked[s.id]) v11GuideUnlock(s.id, true); });
    if (!g.done){ g.done = true; toast('新手指引结束：满十分钟，全部功能已开放。以后的路，看你自己了。', true); }
    v11GuideRefreshUI();
    return;
  }
  let changed = false;
  V11_GUIDE_STEPS.forEach(function(s){
    if (!g.unlocked[s.id]){
      let ok = false;
      try { ok = !!s.test(); } catch (e) {}
      if (ok){ v11GuideUnlock(s.id); changed = true; }
    }
  });
  if (changed) v11GuideRefreshUI();
  const all = V11_GUIDE_STEPS.every(function(s){ return g.unlocked[s.id]; });
  if (all && !g.done){
    g.done = true;
    toast('新手指引完成：人物 · 卷宗 · 地图 · 推演 · 百艺 · 修行破局 已全部开放。', true);
    v11GuideRefreshUI();
  }
}

/* ---------------- 拦截：锁着的 UI 不给点（捕获阶段先于一切原监听） ---------------- */
(function v11GuideGuards(){
  document.addEventListener('click', function(e){
    const el = e.target && e.target.closest ? e.target.closest('[data-guide-lock]') : null;
    if (!el) return;
    const g = v11GuideEnsure();
    if (g.skipped) return;
    const step = el.getAttribute('data-guide-lock');
    if (step && !g.unlocked[step]){
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      const st = v11GuideStepOf(step);
      if (st) toast('尚未解锁「' + st.name + '」：' + st.hint);
    }
  }, true);
  window.addEventListener('keydown', function(e){
    try {
      const g = v11GuideEnsure();
      if (g.skipped || isTypingFocus() || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = (e.key || '');
      let step = null;
      if (k === '2') step = 'foot';
      else if (k === '4' || k === '5') step = 'events';
      else if (k === '6') step = 'cult';
      if (step && !g.unlocked[step]){
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        const st = v11GuideStepOf(step);
        if (st) toast('尚未解锁「' + st.name + '」：' + st.hint);
      }
    } catch (err) {}
  }, true);
})();

/* ---------------- 钩子：把几个进度点接上 ---------------- */
const _v11AddClueGuide = addClue;
addClue = function(id, source){ const r = _v11AddClueGuide(id, source); try { v11GuideTick(); } catch (e) {} return r; };
const _v11SetModeGuide = setMode;
setMode = function(){ const r = _v11SetModeGuide.apply(this, arguments); try { v11GuideTick(); v11GuideRefreshUI(); } catch (e) {} return r; };
const _v11StartTravelGuide = startTravel;
startTravel = function(){
  try { v11GuideEnsure().flagTravel = true; } catch (e) {}
  try { v11GuideTick(); } catch (e) {}
  return _v11StartTravelGuide.apply(this, arguments);
};
const _v11SelectLinggenGuide = selectLinggen;
selectLinggen = function(){
  const g = v11GuideEnsure();
  if (!g.unlocked.linggen){ g.unlocked.linggen = true; g.startAt = Date.now(); }
  const r = _v11SelectLinggenGuide.apply(this, arguments);
  try { v11GuideRefreshUI(); } catch (e) {}
  return r;
};
const _v11RenderCharPanelGuide = renderCharPanel;
renderCharPanel = function(){ const r = _v11RenderCharPanelGuide.apply(this, arguments); try { v11GuideRefreshUI(); } catch (e) {} return r; };
const _v11RenderHUDGuide = renderHUD;
renderHUD = function(){
  const r = _v11RenderHUDGuide.apply(this, arguments);
  try {
    const bc = document.getElementById('btnClues');
    if (bc) bc.textContent = '卷宗（' + state.clues.length + '）';
  } catch (e) {}
  return r;
};

(function v11GuideStyles(){
  const st = document.createElement('style');
  st.textContent = `
  .v11-locked{opacity:.42 !important;filter:grayscale(.5);}
  button.v11-locked::after{content:' 🔒';font-size:10px;}
  #guideTip{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:9;display:none;pointer-events:none;font-size:11.5px;letter-spacing:.04em;color:#ffe9b5;
    background:rgba(12,22,30,.86);border:1px solid rgba(217,181,108,.55);border-radius:14px;padding:4px 14px;box-shadow:0 6px 18px rgba(0,0,0,.4);white-space:nowrap;max-width:96vw;overflow:hidden;text-overflow:ellipsis;}
  `;
  document.head.appendChild(st);
  const d = document.createElement('div');
  d.id = 'guideTip';
  document.body.appendChild(d);
})();

/* ---------------- 初始化 + 接口 ---------------- */
const _v11PrevInitMainlineGuide = initMainlineV05;
initMainlineV05 = function(){
  _v11PrevInitMainlineGuide();
  v11GuideEnsure();
  v11GuideRefreshUI();
  setInterval(function(){ try { v11GuideTick(); v11GuideRefreshUI(); } catch (e) {} }, 900);
  if (window.__game){
    window.__game.guide = {
      state: function(){ return v11GuideEnsure(); },
      unlocked: v11GuideUnlocked,
      steps: V11_GUIDE_STEPS,
      tick: v11GuideTick,
      unlock: function(id){ const r = v11GuideUnlock(id); v11GuideRefreshUI(); return r; },
      skip: function(){ const g = v11GuideEnsure(); g.skipped = true; g.done = true; V11_GUIDE_STEPS.forEach(function(s){ g.unlocked[s.id] = true; }); v11GuideRefreshUI(); return true; },
      reset: function(){ state.guide = { startAt: Date.now(), unlocked: { base: true }, skipped: false, done: false, flagTravel: false }; v11GuideRefreshUI(); return state.guide; },
      next: v11GuideNextStep
    };
  }
};
