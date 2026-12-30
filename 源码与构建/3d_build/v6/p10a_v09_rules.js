/* =========================================================
   v0.9 减层：练气只留 4 大关（初期 → 中期 → 后期 → 圆满），层数只作显示
   - 每关 1 条进度条（0~100%），约 2~3 个大案可满：全程 8~10 案
   - 每关换一种卡点：中期→后期「缺传承」；后期→圆满「缺感悟」；圆满→筑基「缺资粮」（+ 护心丹 + 心魔对账）
   - 纯枯坐仍是 160+ 年的死路（寿元只有 103 年），逼玩家去破局夺资粮
   - 拼接位置：p9c 之后、p6_ui 之前（运行时覆盖，不改 v5 文件）
   ========================================================= */

const V09_STAGES = [
  { layer: 1,  name: '练气初期', cases: '2~3 大案', gate: null },
  { layer: 4,  name: '练气中期', cases: '3 大案',   gate: 'chuan' },
  { layer: 7,  name: '练气后期', cases: '3 大案',   gate: 'gan' },
  { layer: 10, name: '练气圆满', cases: '2 大案',   gate: 'ziliang' }
];
const V09_NEXT_LAYER = { 1: 4, 4: 7, 7: 10 };
// 大关突破总资粮（局源 / 清修各半）：初期 60 → 中期 100 → 后期 140 → 圆满冲筑基 240
const V09_COST_QI = { 1: 60, 4: 100, 7: 140, 10: 240 };
// 纯枯坐（每月）：4 关合计 ≈ 1950 月 ≈ 162 年，远超 103 年寿元
const V09_MEDITATE = [
  { layer: 1,  rate: 0.8,  jing: 5 },
  { layer: 4,  rate: 0.42, jing: 5 },
  { layer: 7,  rate: 0.17, jing: 4 },
  { layer: 10, rate: 0.1,  jing: 3 }
];
// 炼化清修资粮助修（每 10 日一次）
const V09_REFINE = { 1: { spend: 18, gain: 8 }, 4: { spend: 24, gain: 5 }, 7: { spend: 30, gain: 3 }, 10: { spend: 40, gain: 2 } };
// 聚灵散（每粒）
const V09_JULING = { 1: 5, 4: 4, 7: 3, 10: 2 };

const V09_GATE_CHUAN_MONEY = 35, V09_GATE_CHUAN_MIN = 90;
const V09_GATE_GAN_MIN = 120, V09_GATE_GAN_GUI_MONEY = 60;

function v09StageOf(layer){
  for (let i = 0; i < V09_STAGES.length; i++) if (V09_STAGES[i].layer === layer) return V09_STAGES[i];
  return V09_STAGES[0];
}
function v09StageIndex(layer){
  for (let i = 0; i < V09_STAGES.length; i++) if (V09_STAGES[i].layer === layer) return i;
  return 0;
}
function v09MeditateProf(layer){
  for (let i = 0; i < V09_MEDITATE.length; i++) if (V09_MEDITATE[i].layer === layer) return V09_MEDITATE[i];
  return V09_MEDITATE[0];
}

/* ---------- 状态：把 layer 规范成 1 / 4 / 7 / 10，并补卡点字段 ---------- */
const _v09EnsureMainline = ensureMainlineState;
ensureMainlineState = function(){
  _v09EnsureMainline();
  if (state.realmIdx === 0){
    const L = state.layer || 1;
    state.layer = L <= 3 ? 1 : (L <= 6 ? 4 : (L <= 9 ? 7 : 10));
  }
  if (state.cult.gateChuan === undefined) state.cult.gateChuan = false;
  if (state.cult.gateGan === undefined) state.cult.gateGan = false;
};

/* ---------- 名称：练气期不再报「第 N 层」，只报大关 ---------- */
const _v09LayerFullLabel = layerFullLabel;
layerFullLabel = function(realmIdx, layer){
  if (realmIdx === 0) return QI_STAGE_LIST[qiStageIndex(0, layer)];
  return _v09LayerFullLabel(realmIdx, layer);
};
const _v09NextLayerFullLabel = nextLayerFullLabel;
nextLayerFullLabel = function(realmIdx, layer){
  if (realmIdx === 0){
    if (layer >= 10) return '筑基初期';
    return layerFullLabel(0, V09_NEXT_LAYER[layer] || layer) + '（大关突破）';
  }
  return _v09NextLayerFullLabel(realmIdx, layer);
};

/* ---------- 冲关资粮：只在 4 个大关收一次 ---------- */
const _v09BreakCostFor = breakCostFor;
breakCostFor = function(realmIdx, layer){
  if (realmIdx === 0){
    const base = V09_COST_QI[layer];
    if (!base) return null;
    const half = Math.ceil(base * 0.5);
    return { cost: base, juNeed: half, jingNeed: half };
  }
  return _v09BreakCostFor(realmIdx, layer);
};

/* ---------- 卡点：中期缺传承 / 后期缺感悟 / 圆满缺资粮 ---------- */
function v09GateMissing(){
  if (state.realmIdx !== 0) return null;
  const l = state.layer, c = state.cult;
  if (l === 4 && !c.gateChuan) return 'chuan';
  if (l === 7 && !c.gateGan) return 'gan';
  return null;
}

const _v09BreakthroughCheck = breakthroughCheck;
breakthroughCheck = function(){
  const chk = _v09BreakthroughCheck();
  const miss = v09GateMissing();
  if (miss){
    chk.gateMissing = miss;
    if (chk.ok){                       // 进度 / 资粮 / 护心都齐了，只差卡点
      chk.ok = false;
      if (miss === 'chuan') chk.reason = '【卡点 · 缺传承】进度与资粮都够了，却背不出一句完整的锁灵诀——中期冲后期，须先从某人手里套出一篇功法传承（修行页「向藏经阁执事套问」）。';
      else chk.reason = '【卡点 · 缺感悟】进度与资粮都够了，可这一层不是砸资粮能砸开的——后期冲圆满，须闭门复盘一桩自己吃过的亏（修行页「复盘旧局」）。';
    }
  }
  return chk;
};

/* ---------- 冲关：练气直接跨大关（1→4→7→10），筑基沿用原逻辑 ---------- */
const _v09ApplyBreakthrough = applyLayerBreakthrough;
applyLayerBreakthrough = function(){
  ensureMainlineState();
  const chk = breakthroughCheck();
  if (!chk.ok) return { ok: false, msg: chk.reason };
  if (state.realmIdx !== 0 || state.layer >= 10) return _v09ApplyBreakthrough();   // 圆满→筑基走心魔问心；筑基走原逻辑
  const oldLabel = layerFullLabel(0, state.layer);
  state.cult.jing -= chk.cost.jingNeed;
  state.cult.ju -= chk.cost.juNeed;
  state.layer = V09_NEXT_LAYER[state.layer];
  state.cult.layerProgress = 0;
  if (state.layer > state.cult.peakLayer) state.cult.peakLayer = state.layer;
  state.lifespanMax = 120;
  state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = clamp(state.stats.sp + 20, 0, 100);
  try { afterSpeedChange(); } catch (e) {}
  const newLabel = layerFullLabel(0, state.layer);
  const extra = state.layer === 4 ? '你已踏入练气中期，半年小考的催命符算是揭过去了！'
    : (state.layer === 7 ? '你已踏入练气后期，肥瘦册上的名字终于被你自己划淡了一笔！'
    : '你已踏入练气圆满！距离冲击筑基只差一步心魔问心！');
  const text = '你吞下一口精纯的局源资粮，丹田内灵液如沸水冲开堤坝——横亘在经脉前的那道「锁灵关隘」轰然洞开！<br>' +
    '境界由 <b>' + oldLabel + '</b> 一举踏入 <b style="color:#f0cd7d;">' + newLabel + '</b>！<br>' +
    '脚力随之增长（当前基础脚力见左栏），气血、法力尽数充盈。<br><b style="color:#8fd0a5;">【大关突破】' + extra + '</b>';
  cultLog('冲关成功：' + oldLabel + ' → ' + newLabel);
  renderHUD();
  return { ok: true, msg: text, isStageUp: true, oldLabel: oldLabel, newLabel: newLabel };
};

/* ---------- 枯坐 / 炼化 / 聚灵散：按大关口径重定速率 ---------- */
meditateProfile = function(){
  if (state.realmIdx === 1) return { rate: 0.9, jing: 10 };
  return v09MeditateProf(state.layer);
};

estimatePureMeditateYears = function(){
  if (state.realmIdx >= 1) return { years: 0, lifeRemain: lifeRemainYears(), enough: true };
  let monthsNeeded = 0;
  const mult = linggenCultMult();
  V09_STAGES.forEach(function(st){
    const remainPct = (st.layer === state.layer) ? Math.max(0, 100 - (state.cult.layerProgress || 0)) : 100;
    monthsNeeded += remainPct / (v09MeditateProf(st.layer).rate * mult);
  });
  const years = Math.round(monthsNeeded / 12 * 10) / 10;
  const lifeR = Math.round(lifeRemainYears() * 10) / 10;
  return { years: years, lifeRemain: lifeR, enough: years < lifeR };
};

refineJingCult = function(){
  ensureMainlineState();
  if (state.cult.layerProgress >= 99.99) return '本关修为进度已满，攒够局源资粮即可冲关，无须再炼化。';
  const prof = (state.realmIdx === 0) ? V09_REFINE[state.layer] : { spend: 30, gain: 14 };
  if (state.cult.jing < prof.spend) return '清修资粮不足（本次炼化需 ' + prof.spend + ' 清修，当前仅 ' + state.cult.jing + '）。可闭关吐纳积攒，或用丹药/破局散逸灵气补充。';
  spendMinutes(10 * 24 * 60);
  state.cult.jing -= prof.spend;
  state.stats.mp = 100;
  state.stats.hp = clamp(state.stats.hp + 12, 0, 100);
  const before = state.cult.layerProgress;
  state.cult.layerProgress = Math.min(100, state.cult.layerProgress + prof.gain * linggenCultMult());
  cultLog('闭关十日炼化清修资粮，修为进度 +' + (Math.round((state.cult.layerProgress - before) * 10) / 10) + '%');
  return '闭关十日，将 ' + prof.spend + ' 点清修资粮尽数炼入经脉：本关进度从 ' + (Math.round(before * 10) / 10) + '% 推至 <b>' + (Math.round(state.cult.layerProgress * 10) / 10) + '%</b>（耗时 10 日，寿元也随之流逝 10 天）。';
};

const _v09UseItem = useItem;
useItem = function(id){
  if (id === 'dan_juling'){
    ensureMainlineState();
    if (bagCount('dan_juling') <= 0) return '行囊里没有聚灵散了。去坊市丹炉或百艺谱用两株陈根炼一炉吧。';
    bagRemove('dan_juling', 1);
    const rate = (state.realmIdx === 0) ? V09_JULING[state.layer] : 6;
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + rate) * 100) / 100, 0, 100);
    state.cult.jing += 6;
    state.cult.totalJingEarned += 6;
    state.cult.pillJingUsed = (state.cult.pillJingUsed || 0) + 1;
    state.stats.mp = clamp(state.stats.mp + 20, 0, 100);
    spendMinutes(10);
    cultLog('服聚灵散一粒，修为进度 +' + rate + '%、清修资粮 +6');
    renderHUD();
    return '聚灵散入口即化，一股温热灵流顺着十二正经冲刷而过（<b>本关进度 +' + rate + '%</b>，当前 ' + (Math.round(state.cult.layerProgress * 10) / 10) + '%，<b>清修资粮 +6</b>、法力 +20，耗时 10 分钟）。';
  }
  return _v09UseItem(id);
};

/* ---------- 卡点动作 ---------- */
function v09AskChuan(){
  ensureMainlineState();
  if (state.cult.gateChuan) return true;
  if ((state.money || 0) < V09_GATE_CHUAN_MONEY){
    toast('灵钱不足（需 ' + V09_GATE_CHUAN_MONEY + ' 枚）——坊市卖点货，或去破一局来钱。');
    return false;
  }
  state.money -= V09_GATE_CHUAN_MONEY;
  spendMinutes(V09_GATE_CHUAN_MIN);
  state.cult.gateChuan = true;
  cultLog('以 ' + V09_GATE_CHUAN_MONEY + ' 枚灵钱请藏经阁执事吃酒，套出《锁灵诀·残篇》——过「缺传承」卡点');
  toast('执事收了灵钱，蘸着酒在桌上划了半篇《锁灵诀·残篇》——中期冲后期的卡点过了。', true);
  renderHUD();
  return true;
}
function v09ReviewGan(){
  ensureMainlineState();
  const c = state.cult;
  if (c.gateGan) return true;
  const hasLoss = (c.fallCount || 0) >= 1 || (c.brokenCount || 0) >= 1;
  if (hasLoss){
    spendMinutes(V09_GATE_GAN_MIN);
    c.gateGan = true;
    cultLog('闭门两时辰复盘旧局（吃亏 ' + c.fallCount + ' 次 / 破局 ' + c.brokenCount + ' 次），悟出关隘——过「缺感悟」卡点');
    toast('你把吃过的亏一桩桩摊在桌上重演，忽然明白当年差在哪一口气——后期冲圆满的卡点过了。', true);
  } else {
    if ((state.money || 0) < V09_GATE_GAN_GUI_MONEY){
      toast('你既没栽过跟头，也没有旧局可复盘——攒够 ' + V09_GATE_GAN_GUI_MONEY + ' 枚灵钱请老龟讲一桩别人的败局也行。');
      return false;
    }
    state.money -= V09_GATE_GAN_GUI_MONEY;
    spendMinutes(V09_GATE_GAN_MIN);
    c.gateGan = true;
    cultLog('花 ' + V09_GATE_GAN_GUI_MONEY + ' 枚灵钱请老龟讲古（别人的败局），勉强悟出一层——过「缺感悟」卡点');
    toast('老龟眯着眼讲了半炷香别人的败局，你听得后背发凉——勉强悟出一层，卡点算是过了。', true);
  }
  renderHUD();
  return true;
}
