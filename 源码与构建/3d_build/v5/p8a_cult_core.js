/* =========================================================
   v0.5 主线修仙升级与机缘破夺（模块 A：修行核心、50% 局源规则、寿元与突破）
   拼接位置：p7_bag_baiyi.js 之后、p6_ui.js 之前
   说明：本文件顶层只定义常量、注册新物品/配方与函数声明，不访问 p6 的 let/const TDZ 变量。
   ========================================================= */

const CULT_START_MIN = 480;          // 开局第 1 日 08:00（分钟数），用来计算在山门已熬过的天数
const MIN_PER_MONTH = 30 * 1440;     // 闭关吐纳一次按 1 个月（30 日）计
const QI_STAGE_LIST = ['练气初期', '练气中期', '练气后期', '练气圆满'];

// 各层突破资粮消耗：清修资粮与局源资粮严格各半（局源须 ≥ 50%）
const BREAK_COST_QI = {
  1: 20,    // 练气1→2
  2: 24,    // 练气2→3
  3: 40,    // 练气3→4 入中期
  4: 48,    // 练气4→5
  5: 56,    // 练气5→6
  6: 96,    // 练气6→7 入后期
  7: 108,   // 练气7→8
  8: 120,   // 练气8→9
  9: 200,   // 练气9→圆满
  10: 360   // 练气圆满→筑基（另需护心与心魔问心）
};
const BREAK_COST_JS = { 1: 100, 2: 150, 3: 240 }; // 筑基小层（本版开放至筑基圆满）

// 纯枯坐效率：锁灵大阵抽走七成灵气，外门弟子每月闭关只能挤出这点进境
// rate 为基准灵根每月提升的修为进度（%），jing 为每月附带凝聚的清修资粮
const MEDITATE_QI = [
  { minL: 1, maxL: 3, rate: 1.5,  jing: 5 },   // 初期：纯枯坐每层约 5.6 年
  { minL: 4, maxL: 6, rate: 0.8,  jing: 5 },   // 中期：每层约 10.4 年
  { minL: 7, maxL: 9, rate: 0.32, jing: 4 },   // 后期：每层约 26 年
  { minL: 10, maxL: 10, rate: 0.2, jing: 3 }   // 圆满：磨大圆满道基
];

// 宗门「催肥名册」三道死线（按入山后的游戏日数计）
const SECT_DEADLINES = [
  { days: 180, needLayer: 4,  title: '半年小考 · 引气验功', failTag: '未入练气中期' },
  { days: 360, needLayer: 7,  title: '一年点验 · 肥瘦册点名', failTag: '未入练气后期' },
  { days: 720, needLayer: 10, title: '两年大限 · 下山历练册', failTag: '未入练气圆满' }
];

/* ---------------- 新物品与新配方（真实走百艺与背包链） ---------------- */
Object.assign(ITEMS, {
  dan_juling: {
    name: '聚灵散', icon: 'ico_juling', cat: '丹药', w: 0.4,
    desc: '以陈根精气浓缩成的一枚碧色灵散丸，入腹化作绵绵灵流（服后修为进度 +4%~+10% 视当前阶段、清修资粮 +6、法力 +20）。只补清修底子，冲关仍须五成局源资粮。'
  },
  dan_ningpo: {
    name: '凝魄护心丹', icon: 'ico_ningpo', cat: '丹药', w: 0.4,
    desc: '将三阴草的燥烈药性炼去七成、佐陈根温养而成的紫金护心丹。服后神识 +20、清心护脉 +2，并得 1 重「护心丹力」（破假机缘遭反噬、谋局翻脸或冲关心魔劫时自动挡煞减折寿）。'
  },
  item_mapfake: {
    name: '古洞残图·摹本', icon: 'ico_map', cat: '饵物', w: 0.2,
    desc: '你亲手以陈墨旧纸摹出的“前人坐化洞府”残图，朱砂路线足以唬住外行。贪心的人见了走不动道，眼力毒辣的老饕却可能看出纸张火气未退——是设局谋人的好饵。'
  },
  item_pouch: {
    name: '灵石锦囊', icon: 'ico_pouch', cat: '财货', w: 1.2,
    desc: '从局里缴获的小锦囊，里头盛着别人辛辛苦苦攒下、又被你做局截下的一捧碎灵石。拆开后可直接换成灵钱（使用得灵钱 +18）。'
  }
});

// 新配方一律 push 到末尾：保留原配方在前部顺序与按钮位置
RECIPES.push(
  { id: 'r_juling', baiyi: 'dan', name: '聚灵散（助修资粮）', outId: 'dan_juling', outN: [1, 2], suggestLv: 0,
    time: 35, mp: 12, sp: 0, baseRate: 0.8, wood: true, inputs: [{ id: 'herb_chen', n: 2 }],
    desc: '两株陈根文火熬膏收丹，专补清修底子、推涨修为进度。吃了能涨功，但冲开道基关隘仍须去破别人的局。' },
  { id: 'r_ningpo', baiyi: 'dan', name: '凝魄护心丹（化饵为药）', outId: 'dan_ningpo', outN: [1, 1], suggestLv: 1,
    time: 50, mp: 16, sp: 4, baseRate: 0.72, wood: true, inputs: [{ id: 'herb_sanyin', n: 1 }, { id: 'herb_chen', n: 1 }],
    desc: '别人拿三阴草催肥做饵，你偏以丹火炼去燥毒炼成护心丹。服下增神识、护心脉，是闯局与冲筑基前的保命底牌。' },
  { id: 'r_mapfake', baiyi: 'fu', name: '摹绘古洞残图（谋人饵物）', outId: 'item_mapfake', outN: [1, 2], suggestLv: 0,
    time: 25, mp: 8, sp: 2, baseRate: 0.82, wood: false, inputs: [{ id: 'mat_paper', n: 2 }, { id: 'mat_cinnabar', n: 1 }],
    desc: '以旧纸熏色、朱砂走笔摹出古洞藏宝路线，产自你的符摊笔头。用来设局引贪心人入瓮，饵越像那么回事越容易得手。' }
);

/* ---------------- 主线状态初始化与兼容 ---------------- */
function createDefaultCultState(){
  return {
    jing: 12,               // 开局清修资粮（引气诀粗浅根底攒的一点）
    ju: 0,                  // 局源资粮（破他人之局 / 主动谋夺他人所得）
    layerProgress: 0,       // 当前小层修为进度（0~100）
    peakLayer: 1,           // 历史真实最高层数（用于宗门死线判定，不受沙盘试算层数影响）
    peakRealmIdx: 0,        // 历史真实最高大境界（0 练气、1 筑基）
    totalJingEarned: 12,    // 累计获得清修资粮
    totalJuEarned: 0,       // 累计获得局源资粮
    brokenCount: 0,         // 破除别人谋划成功的次数（含断魂涧上局）
    realFoundCount: 0,      // 识破并取到真机缘的次数
    mineCount: 0,           // 主动谋人得手次数
    fallCount: 0,           // 掉进假机缘陷阱吃亏次数
    meditateCount: 0,       // 累计枯坐闭关次数
    pillJingUsed: 0,        // 累计服用助修丹数量
    deadlinesDone: {},      // 已触发的死线 key -> true（或奖励 key）
    scars: 0,               // 道基刻痕（心魔回避或说谎留下，后续冲关心魔更难）
    xinhu: 0,               // 护心丹力层数（存于 buffs.xinhu，此处备份兼容）
    greedyCount: 0,         // 贪心追吞 100% 的次数（涨因果与天机）
    heat: 0,                // 外门风声（连续做局太多引人疑心，随日子消散）
    history: []             // 近期修行/破夺大事记（存文字摘要）
  };
}

function ensureMainlineState(){
  if (!state.cult) state.cult = createDefaultCultState();
  const def = createDefaultCultState();
  Object.keys(def).forEach(function(k){
    if (state.cult[k] === undefined) state.cult[k] = def[k];
  });
  if (state.cult.deadlinesDone == null || typeof state.cult.deadlinesDone !== 'object') state.cult.deadlinesDone = {};
  if (!Array.isArray(state.cult.history)) state.cult.history = [];
  if (!Array.isArray(state.opps)) state.opps = [];
  if (state.buffs && state.buffs.xinhu === undefined) state.buffs.xinhu = 0;
  if (state.layer === undefined || state.layer == null) state.layer = 1;
  if (state.layerProgressOnLoad) state.layerProgressOnLoad = false;
}

function cultLog(text){
  ensureMainlineState();
  const ft = formatTime(state.totalMinutes);
  state.cult.history.unshift('第' + ft.day + '日：' + text);
  if (state.cult.history.length > 30) state.cult.history.length = 30;
}

/* ---------------- 境界、寿元与灵根效率计算 ---------------- */
function qiStageIndex(realmIdx, layer){
  if (realmIdx >= 1) return layer >= 4 ? 4 : (layer + 3); // 筑基映射扩展用
  if (layer <= 3) return 0;
  if (layer <= 6) return 1;
  if (layer <= 9) return 2;
  return 3;
}
function stageNameOf(realmIdx, layer){
  if (realmIdx === 0) return QI_STAGE_LIST[qiStageIndex(0, layer)];
  if (realmIdx === 1){
    return layer === 1 ? '筑基初期' : (layer === 2 ? '筑基中期' : (layer === 3 ? '筑基后期' : '筑基圆满'));
  }
  return REALMS[realmIdx].name;
}
function layerFullLabel(realmIdx, layer){
  if (realmIdx === 0 && layer >= 10) return '练气圆满';
  if (realmIdx === 1 && layer >= 4) return '筑基圆满';
  return stageNameOf(realmIdx, layer) + ' · ' + layer + ' 层';
}
function nextLayerFullLabel(realmIdx, layer){
  if (realmIdx === 0){
    if (layer >= 10) return '筑基初期';
    const nextL = layer + 1;
    return layerFullLabel(0, nextL) + (nextL === 4 || nextL === 7 || nextL === 10 ? '（跨阶段大关）' : '');
  }
  if (realmIdx === 1){
    if (layer >= 4) return null;
    return layerFullLabel(1, layer + 1);
  }
  return REALMS[realmIdx] ? REALMS[realmIdx].name + '（后续章节）' : null;
}

function livedDaysNow(){
  return Math.max(0, (state.totalMinutes - CULT_START_MIN) / 1440);
}
// 真实生理年龄（startAge 17 岁 + 山门熬过岁月），折寿单独计入寿元损耗
function physicalAgeYears(){
  return state.startAge + livedDaysNow() / 360;
}
// 剩余寿元 = 寿命上限岁数（练气120岁/筑基240岁）- 当前生理年龄 - 折损折算年（随时间真实流逝、折寿真实减少）
function lifeRemainYears(){
  return state.lifespanMax - physicalAgeYears() - (state.lifespanLostDays || 0) / 360;
}

// 灵根修速系数：从开局灵根文案解析 +30% / −10% 等真实加成
function linggenCultMult(){
  const lg = state.linggen;
  if (!lg) return 1;
  if (typeof lg.speedBonus === 'number') return Math.max(0.3, 1 + lg.speedBonus);
  if (!lg.eff || typeof lg.eff !== 'string') return 1;
  const m = lg.eff.match(/([+＋−\-])(\d+)%/);
  if (m){
    const sign = (m[1] === '+' || m[1] === '＋') ? 1 : -1;
    return 1 + sign * parseInt(m[2], 10) / 100;
  }
  if (lg.eff.indexOf('偏慢') >= 0) return 0.92;
  return 1;
}

function meditateProfile(){
  if (state.realmIdx === 1) return { rate: 0.9, jing: 10 };
  const l = Math.min(10, Math.max(1, state.layer || 1));
  for (let i = 0; i < MEDITATE_QI.length; i++){
    if (l >= MEDITATE_QI[i].minL && l <= MEDITATE_QI[i].maxL) return MEDITATE_QI[i];
  }
  return MEDITATE_QI[0];
}

// 纯枯坐不修旁门、从当前层一路打坐到练气圆满还需多少年
function estimatePureMeditateYears(){
  if (state.realmIdx >= 1) return { years: 0, lifeRemain: lifeRemainYears(), enough: true };
  let monthsNeeded = 0;
  const mult = linggenCultMult();
  for (let l = Math.max(1, state.layer || 1); l <= 10; l++){
    let prof = null;
    for (let i = 0; i < MEDITATE_QI.length; i++){ if (l >= MEDITATE_QI[i].minL && l <= MEDITATE_QI[i].maxL) prof = MEDITATE_QI[i]; }
    let remainPct = 100;
    if (l === state.layer) remainPct = Math.max(0, 100 - (state.cult.layerProgress || 0));
    monthsNeeded += remainPct / (prof.rate * mult);
  }
  const years = Math.round(monthsNeeded / 12 * 10) / 10;
  const lifeR = Math.round(lifeRemainYears() * 10) / 10;
  return { years: years, lifeRemain: lifeR, enough: years < lifeR };
}

function breakCostFor(realmIdx, layer){
  const base = realmIdx === 0 ? BREAK_COST_QI[layer] : (realmIdx === 1 ? BREAK_COST_JS[layer] : null);
  if (!base) return null;
  const half = Math.ceil(base * 0.5); // 局源严格 50% 向上取整
  return { cost: base, juNeed: half, jingNeed: half };
}

function breakthroughCheck(){
  ensureMainlineState();
  const nextLabel = nextLayerFullLabel(state.realmIdx, state.layer);
  if (!nextLabel){
    return { ok: false, reason: '当前已至本版本最高境界圆满（紫府篇将在后续章节开放）。', cost: null };
  }
  const cost = breakCostFor(state.realmIdx, state.layer);
  const progOk = state.cult.layerProgress >= 99.99;
  const juOk = state.cult.ju >= cost.juNeed;
  const jingOk = state.cult.jing >= cost.jingNeed;
  const isZhuji = (state.realmIdx === 0 && state.layer >= 10);
  const hasProtect = (state.buffs.xinhu > 0 || state.buffs.qingxin > 0 || bagCount('dan_qingxin') > 0 || bagCount('dan_ningpo') > 0);
  let reason = '';
  if (!progOk) reason = '修为进度未满（当前 ' + (Math.round(state.cult.layerProgress * 10) / 10) + '%）：可闭关吐纳或服聚灵散增进。';
  else if (!juOk) reason = '局源资粮不足五成（需 ' + cost.juNeed + '，现有 ' + state.cult.ju + '）：纯靠打坐攒不出这道资粮，须去「机缘破局」或「主动谋人」。';
  else if (!jingOk) reason = '清修资粮不足（需 ' + cost.jingNeed + '，现有 ' + state.cult.jing + '）：吐纳闭关或服聚灵散可补清修底子。';
  else if (isZhuji && !hasProtect) reason = '冲击筑基需先备护脉之物：服「清心护脉丹 / 凝魄护心丹」或随身带丹护心（坊市百草堂或自炼可得）。';
  return { ok: !reason, reason: reason, cost: cost, progOk: progOk, juOk: juOk, jingOk: jingOk, isZhuji: isZhuji, hasProtect: hasProtect };
}

/* ---------------- 护命道具联动（护符/护心丹挡折寿） ---------------- */
// 返回 { lostDays, protectedNote }：优先用凝魄护心丹力抵消折寿，其次腰间/怀中佩戴的朱砂护身符自燃挡劫
function protectLifespanLoss(days){
  ensureMainlineState();
  let left = days || 0, note = '';
  const wearHushen = (state.equip && (state.equip.waist === 'fu_hushen' || state.equip.chest === 'fu_hushen')) ? (state.equip.waist === 'fu_hushen' ? 'waist' : 'chest') : null;
  if (left >= 30 && wearHushen){
    // 佩戴的护身符自燃，直接挡掉 40 日折寿（一场局够挡一次）
    const slotName = wearHushen === 'waist' ? '腰间' : '怀中';
    bagRemove('fu_hushen', 1); // 若装备在 equip 上，移除穿戴位
    if (state.equip[wearHushen] === 'fu_hushen') state.equip[wearHushen] = null;
    left = Math.max(0, left - 45);
    note += '【朱砂护身符自燃护主】你' + slotName + '那道亲手画/求来的朱砂护身符「嚓」地燃起赤火，符灰纷飞中替你挡下了一道阴煞重击！（折寿减免 45 日，护身符已燃毁）<br>';
    try { if (typeof syncEquipVisuals === 'function') syncEquipVisuals(); } catch (e) {}
  } else if (left >= 20 && bagCount('fu_hushen') > 0 && state.flags.hushenAutoUsed !== Math.floor(state.totalMinutes)){
    // 背包未穿戴的护符不自动触发（遵守 v0.4 规则：必须穿在身上才自动护主）
  }
  if (left >= 15 && state.buffs.xinhu > 0){
    state.buffs.xinhu -= 1;
    left = Math.max(0, left - 25);
    note += '【护心丹力护住心脉】体内凝魄护心的药力化作温润暖流托住命门，替你化去 25 日折寿（护心丹力 −1）。<br>';
  }
  const actual = Math.max(0, Math.round(left));
  state.lifespanLostDays = (state.lifespanLostDays || 0) + actual;
  return { lostDays: actual, note: note };
}

/* ---------------- 日常吐纳与冲关突破 ---------------- */
// 闭关吐纳 1 个月（30 日）：得清修资粮与修为进度，法力神识回满
function doMeditateMonth(){
  ensureMainlineState();
  const prof = meditateProfile();
  const mult = linggenCultMult();
  const gainJing = prof.jing;
  let gainRate = prof.rate * mult;
  // 香炉伴身略助静心凝神
  if (bagCount('incense') > 0 && state.baiyi.nong) gainRate += 0.02;

  spendMinutes(MIN_PER_MONTH);
  state.stats.mp = 100;
  state.stats.sp = clamp(state.stats.sp + 30, 0, 100);
  state.stats.hp = clamp(state.stats.hp + 20, 0, 100);

  state.cult.jing += gainJing;
  state.cult.totalJingEarned += gainJing;
  state.cult.meditateCount += 1;

  let progTxt = '';
  if (state.realmIdx === 0 && state.layer < 10){
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + gainRate) * 100) / 100, 0, 100);
    progTxt = '修为进度 +' + (Math.round(gainRate * 100) / 100) + '%（当前 ' + state.cult.layerProgress + '%）';
  } else if (state.realmIdx === 0 && state.layer >= 10){
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + gainRate) * 100) / 100, 0, 100);
    progTxt = '圆满道基温养 +' + (Math.round(gainRate * 100) / 100) + '%（当前 ' + state.cult.layerProgress + '%）';
  } else {
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + gainRate) * 100) / 100, 0, 100);
    progTxt = '修为进度 +' + (Math.round(gainRate * 100) / 100) + '%（当前 ' + state.cult.layerProgress + '%）';
  }

  const ft = formatTime(state.totalMinutes);
  cultLog('闭关吐纳一月，得清修资粮 +' + gainJing + '，' + progTxt);
  checkMainlineDeadlines();
  renderHUD();
  const est = estimatePureMeditateYears();
  return '<p><b style="color:#8fd0a5;">一月吐纳已毕</b>（出关已是' + ft.shichen + '，第 ' + ft.day + ' 日）：体内周天运转了三十周天，法力回满、气血微暖（+20）。</p>' +
    '<p>· 凝聚<b>清修资粮 +' + gainJing + '</b>（清修存量 ' + state.cult.jing + '）<br>· ' + progTxt + '</p>' +
    (est.years > 0 ? '<p class="muted">照这样枯坐下去，摸到练气圆满还要约 <b style="color:#e8b64c;">' + est.years + ' 年</b>——而你寿元只剩约 <b style="color:#e8b64c;">' + est.lifeRemain + ' 年</b>，何况冲关还须五成局源资粮。</p>' : '');
}

// 练气小层与筑基小层突破：进度、清修、局源齐备即稳成（爽感来自筹措，不掷骰卡人）
function applyLayerBreakthrough(){
  ensureMainlineState();
  const chk = breakthroughCheck();
  if (!chk.ok) return { ok: false, msg: chk.reason };
  const oldLabel = layerFullLabel(state.realmIdx, state.layer);
  state.cult.jing -= chk.cost.jingNeed;
  state.cult.ju -= chk.cost.juNeed;

  let text = '';
  if (state.realmIdx === 0 && state.layer === 10){
    // 圆满冲筑基由心魔问心通过后调用完成
    state.realmIdx = 1; state.layer = 1; state.lifespanMax = 240;
  } else {
    state.layer += 1;
  }
  state.cult.layerProgress = 0;
  // 真实最高记录（用于宗门死线）
  if (state.realmIdx > state.cult.peakRealmIdx || (state.realmIdx === state.cult.peakRealmIdx && state.layer > state.cult.peakLayer)){
    state.cult.peakRealmIdx = state.realmIdx;
    state.cult.peakLayer = state.layer;
  }
  state.lifespanMax = (state.realmIdx === 1 ? 240 : 120);
  state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = clamp(state.stats.sp + 20, 0, 100);
  try { afterSpeedChange(); } catch (e) {}
  const newLabel = layerFullLabel(state.realmIdx, state.layer);
  const isStageUp = (state.realmIdx === 1 && state.layer === 1) ||
    (state.realmIdx === 0 && (state.layer === 4 || state.layer === 7 || state.layer === 10));
  text = '你吞下一口精纯的局源资粮，丹田内灵液如沸水冲开堤坝——那一层横亘在经脉前的「锁灵关隘」轰然洞开！<br>' +
    '境界由 <b>' + oldLabel + '</b> 一举踏入 <b style="color:#f0cd7d;">' + newLabel + '</b>！<br>' +
    '脚力随之增长（当前基础脚力见左栏），气血、法力尽数充盈。' +
    (isStageUp ? '<br><b style="color:#8fd0a5;">【跨阶段突破】' + (state.layer === 4 ? '你已踏入练气中期，半年小考的催命符算是揭过去了！' : state.layer === 7 ? '你已踏入练气后期，肥瘦册上的名字终于被你自己划淡了一笔！' : '你已踏入练气圆满！距离冲击筑基只差一步心魔问心！') + '</b>' : '');
  cultLog('冲关成功：' + oldLabel + ' → ' + newLabel);
  renderHUD();
  return { ok: true, msg: text, isStageUp: isStageUp, oldLabel: oldLabel, newLabel: newLabel };
}

// 筑基心魔问心三问（按玩家真实经历出题，回避或自欺留下道基刻痕）
const XINMO_QUESTIONS = [
  {
    key: 'greed',
    q: function(){
      if (state.cult.mineCount > state.cult.brokenCount)
        return '第一问 · 贪与手：你主动做局把别人引进巷子里的时候，看着对方喜滋滋掏出灵石袋子，你心里可有一瞬觉得“这人蠢，活该被我吃”？';
      return '第一问 · 惧与恨：那些给你递假机缘的人，巴不得把你的血抽干了喂他们的炉鼎。当真是他们天生恶么？还是说——在锁灵大阵里，人人都在等着别人比自己先死？';
    },
    opts: [
      { t: '认。我不装干净，我为了活命拿过别人的资粮，这双手沾过灰，我认。', good: true },
      { t: '都是宗门大阵逼的，要怪就怪上面，与我这颗心干不干净有什么相干！', good: false },
      { t: '……（闭目塞听，念清心咒把这个问题压下去）', good: false }
    ]
  },
  {
    key: 'shi',
    q: function(){
      return '第二问 · 利与义：若下一回有个跟你一样穷的外门师弟被人用假紫芝钓走，你只要装作没看见就能顺手捡走他掉在山道的灵石袋——你捡，还是不捡？';
    },
    opts: [
      { t: '不捡他的命钱。别人的局我破得，这种沾着同门血的小便宜，吃了脏道基。', good: true },
      { t: '先捡了再说，等他死了这灵石也是便宜山里的耗子。', good: false },
      { t: '看周围有没有巡逻执事，没人才捡。', good: false }
    ]
  },
  {
    key: 'lu',
    q: function(){
      return '第三问 · 道与局：他日你若真修到能翻开「肥瘦簿」、坐在长老位上的那一天，你打算把这吃人的簿子怎么办？';
    },
    opts: [
      { t: '留着放在案头，天天看，警醒我自己别活成当年卖我的人。', good: true },
      { t: '烧了，连那锁灵大阵一起砸了，让山里的灵气自己流！', good: true, bold: true },
      { t: '照着老簿子的法子，写一本我自己当庄家、让别人填名字的新簿子。', good: false }
    ]
  }
];

/* ---------------- 服用新丹药（拦截包装 useItem） ---------------- */
const _origUseItem = useItem;
useItem = function(id){
  ensureMainlineState();
  if (id === 'dan_juling'){
    if (bagCount('dan_juling') <= 0) return '行囊里没有聚灵散了。去坊市丹炉或百艺谱用两株陈根炼一炉吧。';
    bagRemove('dan_juling', 1);
    const l = state.layer;
    let rate = 4;
    if (state.realmIdx === 0){ rate = l <= 3 ? 10 : (l <= 6 ? 6 : (l <= 9 ? 4 : 2.5)); }
    else rate = 6;
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + rate) * 100) / 100, 0, 100);
    state.cult.jing += 6;
    state.cult.totalJingEarned += 6;
    state.cult.pillJingUsed = (state.cult.pillJingUsed || 0) + 1;
    state.stats.mp = clamp(state.stats.mp + 20, 0, 100);
    spendMinutes(10);
    cultLog('服聚灵散一粒，修为进度 +' + rate + '%、清修资粮 +6');
    renderHUD();
    return '聚灵散入口即化，一股温热灵流顺着十二正经冲刷而过（<b>修为进度 +' + rate + '%</b>，当前 ' + (Math.round(state.cult.layerProgress * 10) / 10) + '%，<b>清修资粮 +6</b>、法力 +20，耗时 10 分钟）。';
  }
  if (id === 'dan_ningpo'){
    if (bagCount('dan_ningpo') <= 0) return '行囊里没有凝魄护心丹。可用三阴草与陈根在丹炉以火炼去燥毒炼制。';
    bagRemove('dan_ningpo', 1);
    state.stats.sp = clamp(state.stats.sp + 20, 0, 100);
    state.buffs.qingxin = (state.buffs.qingxin || 0) + 2;
    state.buffs.xinhu = (state.buffs.xinhu || 0) + 1;
    spendMinutes(10);
    renderHUD();
    return '紫金丹丸化作温润莲香沉入紫府（<b>神识 +20</b>、获得 <b>2 重清心护脉</b> 与 <b>1 重护心丹力</b>）：往后破假机缘遭反噬、谋局翻脸或冲击筑基时，护心药力会自动替你挡下阴煞折寿。';
  }
  if (id === 'item_pouch'){
    if (bagCount('item_pouch') <= 0) return '行囊里没有灵石锦囊。';
    bagRemove('item_pouch', 1);
    state.money = (state.money || 0) + 18;
    spendMinutes(5);
    renderHUD();
    return '你解开锦缎束口，把里面晶莹剔透的灵石碎块拨进掌心，数了数正好抵 <b>18 枚灵钱</b>（已入账灵钱，耗时 5 分钟）。';
  }
  return _origUseItem(id);
};

// 炼化清修资粮助修：将囤积的清修资粮化作精纯真元推进修为
function refineJingCult(){
  ensureMainlineState();
  if (state.cult.layerProgress >= 99.99) return '当前这层修为进度已满，攒够局源资粮即可冲击下一层，无须再炼化。';
  const costs = [
    { spend: 12, gain: 25 },
    { spend: 18, gain: 16 },
    { spend: 28, gain: 10 },
    { spend: 36, gain: 7 }
  ];
  const rIdx = state.realmIdx, l = state.layer;
  const prof = (rIdx === 0) ? costs[qiStageIndex(0, l)] : { spend: 30, gain: 14 };
  if (state.cult.jing < prof.spend) return '清修资粮不足（本次炼化需 ' + prof.spend + ' 清修，当前仅 ' + state.cult.jing + '）。可闭关吐纳积攒，或用丹药/破局散逸灵气补充。';
  spendMinutes(10 * 24 * 60); // 闭关炼化耗时 10 天
  state.cult.jing -= prof.spend;
  state.stats.mp = 100;
  state.stats.hp = clamp(state.stats.hp + 12, 0, 100);
  const before = state.cult.layerProgress;
  state.cult.layerProgress = Math.min(100, state.cult.layerProgress + prof.gain * linggenCultMult());
  cultLog('闭关十日炼化清修资粮，修为进度 +' + (Math.round((state.cult.layerProgress - before) * 10) / 10) + '%');
  return '闭关十日，将 ' + prof.spend + ' 点清修资粮尽数炼入经脉：修为进度从 ' + (Math.round(before * 10) / 10) + '% 推至 <b>' + (Math.round(state.cult.layerProgress * 10) / 10) + '%</b>（耗时 10 日，寿元也随之流逝 10 天）。';
}
