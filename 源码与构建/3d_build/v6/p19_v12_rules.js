/* =========================================================
   v1.2 筑基 · 紫府 · 金丹 扩容 · 模块 B：境界规则与界面
   - 筑基 4 大关（初期→中期→后期→圆满）→ 紫府（初期→圆满）→ 金丹初期
   - 每关换一种卡点：缺地火 / 缺护道阵 / 缺心境 / （冲紫府：资粮+护心）
                紫府初期：缺温养（地火井旁紫府温养）；紫府圆满：缺结丹灵物「金髓」→ 结丹大劫三问
   - 卡点都要亲至新地点（丹霞峰 / 藏经阁）办理，时间真正流逝
   ========================================================= */

const V12_REALM_LIFE = { 1: 240, 2: 360, 3: 500 };
// v1.5 资粮重算：冲关需求砍到三分之一（原 100/150/240/420、320/520 → 合计 1750 砍到 585）
const V12_COST = {
  1: { 1: 34, 2: 50, 3: 80, 4: 140 },   // 筑基：初期→中期→后期→圆满→（冲紫府）
  2: { 1: 107, 2: 174 }                    // 紫府：初期→圆满→（结丹）
};
const V12_GATE_COST = { fire: 40, array: 60, xin: 0, zifu: 80, jinsui: 200 };
const V12_CHAIN = [
  { r: 1, l: 1, name: '筑基初期' }, { r: 1, l: 2, name: '筑基中期' }, { r: 1, l: 3, name: '筑基后期' }, { r: 1, l: 4, name: '筑基圆满' },
  { r: 2, l: 1, name: '紫府初期' }, { r: 2, l: 2, name: '紫府圆满' }, { r: 3, l: 1, name: '金丹初期' }
];

function v12EnsureState(){
  ensureMainlineState();
  const c = state.cult;
  ['gateJsFire', 'gateJsArray', 'gateJsXin', 'gateZifu'].forEach(function(k){ if (c[k] === undefined) c[k] = false; });
}

/* ---------------- 1. 名称 ---------------- */
const _v12BaseStageName = stageNameOf;
stageNameOf = function(realmIdx, layer){
  if (realmIdx === 2) return layer >= 2 ? '紫府圆满' : '紫府初期';
  if (realmIdx === 3) return '金丹初期';
  return _v12BaseStageName(realmIdx, layer);
};
const _v12BaseLayerFull = layerFullLabel;
layerFullLabel = function(realmIdx, layer){
  if (realmIdx === 2) return layer >= 2 ? '紫府圆满' : '紫府初期';
  if (realmIdx === 3) return '金丹初期';
  return _v12BaseLayerFull(realmIdx, layer);
};
const _v12BaseNextLayerFull = nextLayerFullLabel;
nextLayerFullLabel = function(realmIdx, layer){
  if (realmIdx === 1){
    if (layer === 1) return '筑基中期（大关突破 · 缺地火）';
    if (layer === 2) return '筑基后期（大关突破 · 缺护道阵）';
    if (layer === 3) return '筑基圆满（大关突破 · 缺心境）';
    return '紫府初期（大关突破 · 须护心丹压阵）';
  }
  if (realmIdx === 2){
    if (layer <= 1) return '紫府圆满（大关突破 · 缺紫府温养）';
    return '金丹初期（结丹大劫 · 须金髓一份）';
  }
  if (realmIdx === 3) return null;
  return _v12BaseNextLayerFull(realmIdx, layer);
};

/* ---------------- 2. 冲关资粮 ---------------- */
const _v12BaseBreakCost = breakCostFor;
breakCostFor = function(realmIdx, layer){
  if (V12_COST[realmIdx] && V12_COST[realmIdx][layer] !== undefined){
    const base = V12_COST[realmIdx][layer], half = Math.ceil(base * 0.5);
    return { cost: base, juNeed: half, jingNeed: half };
  }
  return _v12BaseBreakCost(realmIdx, layer);
};

/* ---------------- 3. 卡点 ---------------- */
function v12GateMissing(){
  const c = state.cult, r = state.realmIdx, l = state.layer;
  if (r === 1){
    if (l === 1 && !c.gateJsFire) return 'fire';
    if (l === 2 && !c.gateJsArray) return 'array';
    if (l === 3 && !c.gateJsXin) return 'xin';
  }
  if (r === 2 && l === 1 && !c.gateZifu) return 'zifu';
  return null;
}
function v12GateReason(miss){
  if (miss === 'fire') return '【卡点 · 缺地火】筑基初期冲中期，只凭苦修烧不开经脉——须亲至丹霞峰地火井，借地火开炉炼成一枚「凝元丹」（修行页下方按钮可一键前往）。';
  if (miss === 'array') return '【卡点 · 缺护道阵】筑基中期冲后期，经脉外扩易伤脏腑——须亲至藏经阁，向柳执事借阅《周天护脉阵图》护住周天。';
  if (miss === 'xin') return '【卡点 · 缺心境】筑基后期冲圆满，道基将凝未凝——须亲至藏经阁照心壁前静坐一夜，照见自己局中的根（须曾破局或设局 ≥2 次）。';
  if (miss === 'zifu') return '【卡点 · 缺紫府温养】紫府初开，神魂如灯未稳——须亲至丹霞峰地火井旁，借地火温养紫府三日。';
  return '';
}

const _v12BaseCheck = breakthroughCheck;
breakthroughCheck = function(){
  v12EnsureState();
  const chk = _v12BaseCheck();
  if (state.realmIdx < 1) return chk;
  if (state.realmIdx === 3){
    chk.ok = false; chk.final = true;
    chk.reason = '你已修至金丹初期——后续大境界待续（本版开放至金丹）。';
    return chk;
  }
  const miss = v12GateMissing();
  if (miss){
    chk.gateMissing = miss;
    if (chk.ok){ chk.ok = false; chk.reason = v12GateReason(miss); }
  }
  if (state.realmIdx === 1 && state.layer === 4 && chk.ok){
    const hasProtect = (state.buffs.xinhu > 0 || state.buffs.qingxin > 0 || bagCount('dan_qingxin') > 0 || bagCount('dan_ningpo') > 0);
    chk.hasProtect = hasProtect;
    if (!hasProtect){ chk.ok = false; chk.reason = '冲击紫府须先备护脉之物：服「清心护脉丹 / 凝魄护心丹」（坊市百草堂或自炼可得）压住开府时冲撞的经脉。'; }
  }
  if (state.realmIdx === 2 && state.layer === 2 && chk.ok){
    const hasJ = bagCount('item_jinsui') > 0;
    chk.hasJinsui = hasJ;
    if (!hasJ){ chk.ok = false; chk.reason = '【卡点 · 缺结丹灵物】紫府圆满冲金丹，须备一份「金髓」：丹霞峰崖壁机缘可得，或去丹霞峰丹房以 ' + V12_GATE_COST.jinsui + ' 灵钱请代寻。'; }
  }
  return chk;
};

/* ---------------- 4. 突破（筑基 / 紫府） ---------------- */
const _v12BaseApply = applyLayerBreakthrough;
applyLayerBreakthrough = function(){
  v12EnsureState();
  const chk = breakthroughCheck();
  if (!chk.ok) return { ok: false, msg: chk.reason };
  if (state.realmIdx === 0) return _v12BaseApply();
  if (state.realmIdx === 3) return { ok: false, msg: '已至金丹初期——后续大境界待续。' };
  if (state.realmIdx === 2 && state.layer >= 2) return { ok: false, msg: '紫府圆满冲金丹须渡「结丹大劫」——请按「冲关破境」入劫（见修行页）。' };

  const oldLabel = layerFullLabel(state.realmIdx, state.layer);
  state.cult.jing -= chk.cost.jingNeed;
  state.cult.ju -= chk.cost.juNeed;
  let extra = '';
  if (state.realmIdx === 1){
    if (state.layer < 4){
      state.layer += 1;
      extra = state.layer === 2 ? '筑基中期：丹田那滴灵液道基胀大了一圈，经脉里隐隐有潮声。'
        : state.layer === 3 ? '筑基后期：道基深处凝出一缕紫意，紫府将开未开。'
        : '筑基圆满：紫府在望，只差一步「开府」护脉。';
    } else {
      state.realmIdx = 2; state.layer = 1;
      extra = '紫府初开！丹田深处如有一间石室豁然亮起——神魂自此有了归处，寿元上限跃至 360 年。';
    }
  } else if (state.realmIdx === 2 && state.layer === 1){
    state.layer = 2;
    extra = '紫府圆满：府中神魂如灯长明，只差一份金髓便可结丹。';
  }
  state.cult.layerProgress = 0;
  if (state.realmIdx > state.cult.peakRealmIdx || (state.realmIdx === state.cult.peakRealmIdx && state.layer > state.cult.peakLayer)){
    state.cult.peakRealmIdx = state.realmIdx; state.cult.peakLayer = state.layer;
  }
  state.lifespanMax = V12_REALM_LIFE[state.realmIdx] || 240;
  state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = clamp(state.stats.sp + 20, 0, 100);
  if (state.realmIdx >= 2 && !state.title) state.title = '紫府真人';
  try { afterSpeedChange(); } catch (e) {}
  const newLabel = layerFullLabel(state.realmIdx, state.layer);
  const text = '你吞下一口精纯的局源资粮，丹田内灵液如沸水冲开堤坝——横亘在经脉前的那道「锁灵关隘」轰然洞开！<br>' +
    '境界由 <b>' + oldLabel + '</b> 一举踏入 <b style="color:#f0cd7d;">' + newLabel + '</b>！<br>' +
    '脚力随之增长（当前基础脚力见左栏），气血、法力尽数充盈。寿元上限：<b>' + state.lifespanMax + ' 岁</b>。' +
    '<br><b style="color:#8fd0a5;">【大关突破】' + extra + '</b>';
  cultLog('冲关成功：' + oldLabel + ' → ' + newLabel);
  renderHUD();
  return { ok: true, msg: text, isStageUp: true, oldLabel: oldLabel, newLabel: newLabel };
};

/* ---------------- 5. 结丹大劫（紫府圆满 → 金丹） ---------------- */
const V12_JINDAN_Q = [
  {
    q: function(){
      const c = state.cult;
      if ((c.mineCount || 0) > (c.brokenCount || 0))
        return '第一道雷火里立着个跟你一模一样的人：他把别人的粮一口口吃进自己肚里，吃到后来，连自己原本想拿这些粮换什么都忘了。你像他么？';
      return '第一道雷火落下时，你想起那些把假饵递到你面前的人——他们也曾是被逼得没路可走。此刻你要结丹了，你打算拿这颗丹去做什么？';
    },
    opts: [
      { t: '我像他。可我记着自己要拿这些粮换什么——换一条不用再吃人的路。', good: true },
      { t: '我跟他不一样，我从不吃人。', good: false },
      { t: '……（以清心咒压住念头，不去想它）', good: false }
    ]
  },
  {
    q: function(){
      if ((state.karma || 0) >= 2) return '第二道雷火里翻出一本账：上头记着你欠下的 ' + state.karma + ' 桩业。雷火问你——结了这颗丹，这笔账你打算怎么还？';
      return '第二道雷火里悬着一面照心壁：上头照出你在衡照宗这些年，为一个位子让过谁、踩过谁。雷火问你——可有一笔，是你本不该拿的？';
    },
    opts: [
      { t: '有。拿过的我认：结丹之后先还欠人的，再谈长生。', good: true },
      { t: '修行路上哪有不踩人的，结丹之后自会有人替我抹平。', good: false },
      { t: '我一身清白，从未亏欠过谁。', good: false }
    ]
  },
  {
    q: function(){
      return '第三道雷火烧的是道心：金丹一成，寿元五百、脚力千倍，天下大可去得。你结这颗丹，究竟是为了什么？';
    },
    opts: [
      { t: '为了把「肥瘦簿」翻过来——让这座山里不再有人被当成资粮养着。', good: true, bold: true },
      { t: '为了活得久些、走得远些，别死在锁灵大阵里。', good: true },
      { t: '为了当庄家——把簿子抢到我手里，让别人替我填名字。', good: false }
    ]
  }
];

function v12StartJindanTribulation(){
  v12EnsureState();
  const chk = breakthroughCheck();
  if (!chk.ok){ toast(chk.reason); openCultModal('xiulian'); return; }
  state.cult.jing -= chk.cost.jingNeed;
  state.cult.ju -= chk.cost.juNeed;
  bagRemove('item_jinsui', 1);
  state.flags.jindanPaid = true;
  v12JindanRound(0);
}

function v12JindanRound(idx){
  const qObj = V12_JINDAN_Q[idx];
  const scarsTxt = state.cult.scars > 0 ? ('（你道基上已有 ' + state.cult.scars + ' 道刻痕，雷火格外不留情）') : '';
  openEventModal(
    '<h2 style="color:#ffd98a;">结丹大劫 · 三重雷火问心（' + (idx + 1) + ' / 3）</h2>' +
    '<p class="muted">' + scarsTxt + ' 丹霞峰上空乌云压顶，赤金雷火在云里翻涌。紫府中那盏神魂之灯被雷声震得明灭不定，三道雷火，问你三句真话。</p>' +
    '<div class="dark-box" style="border-color:#e8a94a;margin-top:10px;"><p style="font-size:14.5px;line-height:2;">' + qObj.q() + '</p></div>' +
    '<div style="display:flex;flex-direction:column;gap:9px;margin-top:14px;">' +
      qObj.opts.map(function(o, i){
        return '<button class="btn" data-jdopt="' + i + '" style="text-align:left;white-space:normal;line-height:1.6;padding:10px 14px;">' + o.t + '</button>';
      }).join('') +
    '</div>',
    function(){
      document.querySelectorAll('[data-jdopt]').forEach(function(btn){
        btn.addEventListener('click', function(){
          const oi = parseInt(btn.getAttribute('data-jdopt'), 10);
          const opt = qObj.opts[oi];
          if (!opt.good){
            state.flags.jindanPaid = false;
            state.cult.scars += 1;
            state.lifespanLostDays += 120;
            state.cult.layerProgress = 60;
            cultLog('结丹大劫第' + (idx + 1) + '问心口不一，雷火反噬');
            closeEventModal();
            openModal('result',
              '<h2>结丹劫 · 雷火反噬</h2>' +
              '<div class="dark-box" style="border-color:#f08a78;"><p style="font-size:14px;line-height:2;">你话音未落，云中那道赤金雷火便直直劈落下来！府中神魂之灯剧烈一晃，紫府四壁裂开蛛网般的细纹——心口不一的回答，雷火听得一清二楚。</p>' +
              '<p>· 道基刻痕 +1（累计 ' + state.cult.scars + ' 道）<br>· 寿元折损 −120 日　· 修为进度跌至 60%（须重新温养紫府圆满）<br>· 冲劫投入的资粮与那份「金髓」已随雷火化灰</p></div>' +
              '<div style="text-align:right;"><button class="btn gold" id="jdFailBtn">稳住紫府，日后再劫</button></div>',
              function(){ document.getElementById('jdFailBtn').addEventListener('click', function(){ closeModal(); }); });
            return;
          }
          if (idx < 2){ v12JindanRound(idx + 1); return; }
          // 结丹功成！
          state.flags.jindanPaid = false;
          state.realmIdx = 3; state.layer = 1;
          state.cult.layerProgress = 0;
          state.lifespanMax = V12_REALM_LIFE[3];
          state.cult.peakRealmIdx = 3; state.cult.peakLayer = 1;
          state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = 100;
          state.title = opt.bold ? '翻簿结丹人' : '结丹真人';
          try { afterSpeedChange(); } catch (e) {}
          cultLog('三道雷火问心不破道心，紫府凝丹——踏入金丹初期！寿元上限跃至 500 年');
          closeEventModal();
          openModal('result',
            '<h2 style="color:#ffe6a3;">丹成九转 · 金丹功成！</h2>' +
            '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.12);">' +
              '<p style="font-size:15px;line-height:2;">第三道雷火在眉心前三寸停住，散作满天金屑。紫府正中那盏神魂之灯忽然一缩，缩成一枚鸽卵大小、滴溜溜旋转的<b style="color:#f0cd7d;">金丹</b>——丹面九道丹纹流转如活，映得整个紫府亮如白昼。</p>' +
              '<p>· 大境界：<b style="color:#f0cd7d;">金丹初期</b>　· 寿元上限：<b style="color:#f0cd7d;">360 岁 → 500 岁</b>！<br>· 基础脚力：紫府 300 里/时辰 跃升至金丹 <b>900 里/时辰</b><br>· 获得称号：「' + state.title + '」</p>' +
              '<p style="color:#8fd0a5;">从今往后，衡照宗长老见了你也要拱手称一声“真人”。锁灵大阵在你眼里，已不过是一道可以盘算的篱笆——但篱笆外头的天，还大得很。</p>' +
            '</div>' +
            '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="jindanOkBtn">收丹入府，继续大道</button></div>',
            function(){ document.getElementById('jindanOkBtn').addEventListener('click', function(){ closeModal(); renderAllUI(); }); });
        });
      });
    });
}

const _v12BaseOpenBreakthrough = openBreakthroughModal;
openBreakthroughModal = function(){
  v12EnsureState();
  if (state.realmIdx === 2 && state.layer >= 2){
    const chk = breakthroughCheck();
    if (!chk.ok){ toast(chk.reason); openCultModal('xiulian'); return; }
    v12StartJindanTribulation();
    return;
  }
  _v12BaseOpenBreakthrough();
};

/* ---------------- 6. 枯坐 / 炼化 / 丹药：紫府金丹口径 ---------------- */
const _v12BaseMeditate = meditateProfile;
meditateProfile = function(){
  if (state.realmIdx === 2) return { rate: 0.55, jing: 11 };
  if (state.realmIdx === 3) return { rate: 0.35, jing: 13 };
  return _v12BaseMeditate();
};
const _v12BaseRefineJing = refineJingCult;
refineJingCult = function(){
  v12EnsureState();
  if (state.realmIdx >= 2){
    if (state.cult.layerProgress >= 99.99) return '本关修为进度已满，攒够局源资粮即可冲关，无须再炼化。';
    const prof = state.realmIdx === 2 ? { spend: 38, gain: 12 } : { spend: 46, gain: 10 };
    if (state.cult.jing < prof.spend) return '清修资粮不足（本次炼化需 ' + prof.spend + ' 清修，当前仅 ' + state.cult.jing + '）。可闭关吐纳积攒，或用丹药/破局散逸灵气补充。';
    spendMinutes(10 * 24 * 60);
    state.cult.jing -= prof.spend;
    state.stats.mp = 100;
    state.stats.hp = clamp(state.stats.hp + 12, 0, 100);
    const before = state.cult.layerProgress;
    state.cult.layerProgress = Math.min(100, state.cult.layerProgress + prof.gain * linggenCultMult());
    cultLog('闭关十日炼化清修资粮，修为进度 +' + (Math.round((state.cult.layerProgress - before) * 10) / 10) + '%');
    return '闭关十日，将 ' + prof.spend + ' 点清修资粮炼入经脉：本关进度从 ' + (Math.round(before * 10) / 10) + '% 推至 <b>' + (Math.round(state.cult.layerProgress * 10) / 10) + '%</b>（耗时 10 日，寿元也随之流逝 10 天）。';
  }
  return _v12BaseRefineJing();
};
const _v12BaseUseItem = useItem;
useItem = function(id){
  v12EnsureState();
  if (id === 'dan_ningyuan'){
    if (bagCount('dan_ningyuan') <= 0) return '行囊里没有凝元丹。去丹霞峰地火井开一炉，或从丹房告示、破局缴获里得。';
    bagRemove('dan_ningyuan', 1);
    const rate = state.realmIdx === 1 ? 12 : (state.realmIdx === 2 ? 8 : (state.realmIdx === 0 ? 6 : 4));
    state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + rate) * 100) / 100, 0, 100);
    state.cult.jing += 10;
    state.cult.totalJingEarned += 10;
    state.cult.pillJingUsed = (state.cult.pillJingUsed || 0) + 1;
    state.stats.mp = clamp(state.stats.mp + 15, 0, 100);
    spendMinutes(10);
    cultLog('服凝元丹一粒，修为进度 +' + rate + '%、清修资粮 +10');
    renderHUD();
    return '凝元丹入口先苦后甘，一线丹力直沉丹田（<b>修为进度 +' + rate + '%</b>，当前 ' + (Math.round(state.cult.layerProgress * 10) / 10) + '%，<b>清修资粮 +10</b>、法力 +15，耗时 10 分钟）。';
  }
  return _v12BaseUseItem(id);
};

/* ---------------- 7. 卡点动作（须亲至新地点） ---------------- */
function v12Goto(node){
  if (state.currentNode !== node){
    const est = estimateRoute(state.currentNode, node);
    spendMinutes(Math.max(30, Math.round(est.minutes)));
    state.currentNode = node;
  }
  setMode('scene');
  if (typeof closeModal === 'function') { try { closeModal(true); } catch (e) {} }
  renderAllUI();
}
function v12AtScene(node, name){
  if (state.currentNode !== node){
    toast('此事须亲至「' + name + '」方可办理——先按「前往' + name + '」或去区域图启程。');
    return false;
  }
  return true;
}
function v12GateFire(){
  v12EnsureState();
  if (state.cult.gateJsFire) return true;
  if (!v12AtScene('danxia', '丹霞峰')) return false;
  if ((state.money || 0) < V12_GATE_COST.fire){ toast('灵钱不足（需 ' + V12_GATE_COST.fire + ' 枚）——坊市卖点货，或去破一局来钱。'); return false; }
  state.money -= V12_GATE_COST.fire;
  spendMinutes(8 * 120);
  state.cult.gateJsFire = true;
  bagAdd('dan_ningyuan', 1);
  cultLog('在丹霞峰地火井借地火开炉，炼成「凝元丹」——过筑基「缺地火」卡点');
  toast('地火顺着炉膛舔上来，丹丸在炉心转了三转，凝出一道沉金纹——「凝元丹」成了！', true);
  renderHUD();
  return true;
}
function v12GateArray(){
  v12EnsureState();
  if (state.cult.gateJsArray) return true;
  if (!v12AtScene('library', '藏经阁')) return false;
  if ((state.money || 0) < V12_GATE_COST.array){ toast('灵钱不足（需 ' + V12_GATE_COST.array + ' 枚）——借阅高阶阵图须押一笔灵钱。'); return false; }
  state.money -= V12_GATE_COST.array;
  spendMinutes(4 * 120);
  state.cult.gateJsArray = true;
  cultLog('在藏经阁向柳执事借阅《周天护脉阵图》——过筑基「缺护道阵」卡点');
  toast('柳执事从顶层书架抽出一卷《周天护脉阵图》，嘱咐你三日之内归还——护道阵图到手，卡点过了。', true);
  renderHUD();
  return true;
}
function v12GateXin(){
  v12EnsureState();
  if (state.cult.gateJsXin) return true;
  if (!v12AtScene('library', '藏经阁')) return false;
  if ((state.cult.brokenCount || 0) + (state.cult.mineCount || 0) < 2){
    toast('照心壁上空空如也——你局中无根，先破/设两局再来（当前 ' + ((state.cult.brokenCount || 0) + (state.cult.mineCount || 0)) + ' 局）。');
    return false;
  }
  spendMinutes(12 * 120);
  state.cult.gateJsXin = true;
  cultLog('在藏经阁照心壁前静坐一夜，照见自己局中的根——过筑基「缺心境」卡点');
  toast('照心壁上映出你这些年在局里进出的影子，你盯着看了整整一夜——天光透进窗时，心里那点发虚的根扎稳了。', true);
  renderHUD();
  return true;
}
function v12GateZifu(){
  v12EnsureState();
  if (state.cult.gateZifu) return true;
  if (!v12AtScene('danxia', '丹霞峰')) return false;
  if ((state.money || 0) < V12_GATE_COST.zifu){ toast('灵钱不足（需 ' + V12_GATE_COST.zifu + ' 枚）——温养紫府要烧丹房的地火料。'); return false; }
  state.money -= V12_GATE_COST.zifu;
  spendMinutes(3 * 1440);
  state.cult.gateZifu = true;
  cultLog('在丹霞峰地火井旁静养三日，借地火温养紫府神魂——过紫府「缺温养」卡点');
  toast('地火温热，三日三夜如浸药汤——紫府里那盏神魂之灯稳了。', true);
  renderHUD();
  return true;
}
function v12BuyJinsui(){
  v12EnsureState();
  if (!v12AtScene('danxia', '丹霞峰')) return false;
  if ((state.money || 0) < V12_GATE_COST.jinsui){ toast('灵钱不足（需 ' + V12_GATE_COST.jinsui + ' 枚）——丹房代寻金髓，张口就是天价。'); return false; }
  state.money -= V12_GATE_COST.jinsui;
  spendMinutes(2 * 1440);
  bagAdd('item_jinsui', 1);
  cultLog('花 ' + V12_GATE_COST.jinsui + ' 枚灵钱请丹霞峰丹房代寻，得结丹灵物「金髓」一份');
  toast('火工长老掂着一只温热的玉盒出来：“丹房存的一份金髓，百年没动过了，便宜你。”', true);
  renderHUD();
  return true;
}

/* ---------------- 8. 修行页界面：境界链 + 卡点横条 ---------------- */
function v12ChainHtml(){
  const r = state.realmIdx, l = state.layer;
  let cur = -1;
  V12_CHAIN.forEach(function(s, i){ if (s.r === r && (s.l === l || (s.r === 3 && r === 3))) cur = i; });
  return '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:12px;">' +
    V12_CHAIN.map(function(s, i){
      const isCur = i === cur, done = cur > i;
      return '<div class="dark-box" style="margin:0;padding:7px 4px;text-align:center;border-color:' + (isCur ? '#f0cd7d' : (done ? 'rgba(143,208,165,.55)' : 'rgba(217,181,108,.2)')) + ';background:' + (isCur ? 'rgba(217,181,108,.13)' : 'rgba(255,255,255,.02)') + ';">' +
        '<div style="font-size:12px;font-weight:700;color:' + (isCur ? '#ffe6a3' : (done ? '#8fd0a5' : 'rgba(239,231,210,.55)')) + ';">' + (done ? '✓ ' : (isCur ? '▶ ' : '')) + s.name + '</div></div>';
    }).join('') + '</div>';
}

function v12GateBarHtml(){
  const r = state.realmIdx, l = state.layer, c = state.cult;
  if (r < 1) return '';
  const prog = Math.round((c.layerProgress || 0) * 10) / 10;
  const atDan = state.currentNode === 'danxia', atLib = state.currentNode === 'library';
  const goBtn = function(node, name, id){
    return '<button class="btn sm" id="' + id + '">前往' + name + '（按脚力赶路）</button>';
  };
  let inner = '';
  if (r === 3){
    inner = '<b style="color:#8fd0a5;">【金丹初期 · 本版最高境界】</b> <span class="muted">丹成九转，寿元 500 年，脚力 900 里/时辰。后续大境界（元婴）待续——可继续破局、谋人、刷局谱。</span>';
  } else if (r === 1 && l === 1){
    if (c.gateJsFire) inner = '<b style="color:#8fd0a5;">【卡点 · 缺地火】✓ 已过</b> <span class="muted">地火开炉已成，凝元丹在手——筑基初期冲中期的门已经推开。</span>';
    else inner = '<b style="color:#e8c26a;">【卡点 · 缺地火】</b> <span class="muted">须亲至<b>丹霞峰地火井</b>，借地火开炉炼一枚「凝元丹」（灵钱 ' + V12_GATE_COST.fire + ' · 8 时辰）。' + (atDan ? '' : '（你现在不在丹霞峰）') + '</span>' +
      '<div style="text-align:right;margin-top:6px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' + (atDan ? '' : goBtn('danxia', '丹霞峰', 'btnGoDanxia')) + '<button class="btn gold" id="btnGateFire">借地火开炉 · 炼凝元丹（灵钱 ' + V12_GATE_COST.fire + ' · 8 时辰）</button></div>';
  } else if (r === 1 && l === 2){
    if (c.gateJsArray) inner = '<b style="color:#8fd0a5;">【卡点 · 缺护道阵】✓ 已过</b> <span class="muted">《周天护脉阵图》已借到手——中期冲后期只差资粮。</span>';
    else inner = '<b style="color:#e8c26a;">【卡点 · 缺护道阵】</b> <span class="muted">须亲至<b>藏经阁</b>，向柳执事借阅《周天护脉阵图》（押灵钱 ' + V12_GATE_COST.array + ' · 4 时辰）。' + (atLib ? '' : '（你现在不在藏经阁）') + '</span>' +
      '<div style="text-align:right;margin-top:6px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' + (atLib ? '' : goBtn('library', '藏经阁', 'btnGoLibrary')) + '<button class="btn gold" id="btnGateArray">借《周天护脉阵图》（灵钱 ' + V12_GATE_COST.array + ' · 4 时辰）</button></div>';
  } else if (r === 1 && l === 3){
    const cnt = (c.brokenCount || 0) + (c.mineCount || 0);
    if (c.gateJsXin) inner = '<b style="color:#8fd0a5;">【卡点 · 缺心境】✓ 已过</b> <span class="muted">照心壁前静坐一夜，道心已稳——后期冲圆满只差资粮。</span>';
    else inner = '<b style="color:#e8c26a;">【卡点 · 缺心境】</b> <span class="muted">须亲至<b>藏经阁照心壁</b>前静坐一夜（12 时辰 · 免费；须曾破局或设局 ≥2 次，当前 ' + cnt + ' 局）。' + (atLib ? '' : '（你现在不在藏经阁）') + '</span>' +
      '<div style="text-align:right;margin-top:6px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' + (atLib ? '' : goBtn('library', '藏经阁', 'btnGoLibrary')) + '<button class="btn gold" id="btnGateXin">照心壁前静坐一夜（12 时辰）</button></div>';
  } else if (r === 1 && l === 4){
    inner = '<b style="color:#e8c26a;">【卡点 · 缺资粮】</b> <span class="muted">筑基圆满冲紫府：局源 ' + Math.ceil(V12_COST[1][4] * 0.5) + ' ／ 清修 ' + Math.ceil(V12_COST[1][4] * 0.5) + ' 各半；另需护心丹（清心护脉丹 / 凝魄护心丹）压阵，冲关即成紫府。</span>';
  } else if (r === 2 && l === 1){
    if (c.gateZifu) inner = '<b style="color:#8fd0a5;">【卡点 · 缺紫府温养】✓ 已过</b> <span class="muted">地火井旁温养三日，紫府已稳——只差资粮冲紫府圆满。</span>';
    else inner = '<b style="color:#e8c26a;">【卡点 · 缺紫府温养】</b> <span class="muted">须亲至<b>丹霞峰地火井</b>旁，借地火温养紫府三日（灵钱 ' + V12_GATE_COST.zifu + ' · 3 日）。' + (atDan ? '' : '（你现在不在丹霞峰）') + '</span>' +
      '<div style="text-align:right;margin-top:6px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' + (atDan ? '' : goBtn('danxia', '丹霞峰', 'btnGoDanxia')) + '<button class="btn gold" id="btnGateZifu">地火井旁 · 紫府温养三日（灵钱 ' + V12_GATE_COST.zifu + '）</button></div>';
  } else if (r === 2 && l === 2){
    const hasJ = bagCount('item_jinsui') > 0;
    inner = '<b style="color:#e8c26a;">【卡点 · 缺结丹灵物】</b> <span class="muted">紫府圆满冲金丹，须备一份「金髓」（当前：' + (hasJ ? '<b style="color:#8fd0a5;">已有</b>' : '<b style="color:#f08a78;">尚无</b>') + '）：丹霞峰「金髓芝」机缘可得，或赴丹霞峰请丹房代寻（灵钱 ' + V12_GATE_COST.jinsui + ' · 2 日）。齐备后按「冲关破境」渡结丹大劫三问。</span>' +
      '<div style="text-align:right;margin-top:6px;display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' + (hasJ ? '' : (atDan ? '' : goBtn('danxia', '丹霞峰', 'btnGoDanxia')) + '<button class="btn" id="btnBuyJinsui">请丹霞峰丹房代寻金髓（灵钱 ' + V12_GATE_COST.jinsui + ' · 2 日）</button>') + '</div>';
  }
  const bar = '<div style="display:flex;align-items:center;gap:8px;margin-top:6px;">' +
    '<span class="muted" style="font-size:11.5px;flex:none;">' + layerFullLabel(r, l) + ' · 本关进度 ' + prog + '%</span>' +
    '<div style="flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;"><i style="display:block;height:100%;width:' + Math.max(2, prog) + '%;background:linear-gradient(90deg,#b98b3e,#f0cd7d);"></i></div>' +
    '<span class="muted" style="font-size:11.5px;flex:none;">寿元上限 ' + (V12_REALM_LIFE[r] || state.lifespanMax) + ' 岁</span></div>';
  return '<div class="dark-box" style="border-color:rgba(232,194,106,.55);background:rgba(232,194,106,.06);margin-bottom:8px;">' +
    '<p style="margin:0;font-size:12.5px;line-height:1.75;">' + inner + '</p>' + bar + '</div>';
}

const _v12BaseRenderXiuLian = renderCultXiuLianHtml;
renderCultXiuLianHtml = function(){
  let h = _v12BaseRenderXiuLian();
  if (state.realmIdx >= 1){
    try {
      const startMark = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">';
      const endMark = '<div class="dark-box" style="margin-bottom:10px;border-color:rgba(143,208,165,.4)';
      const i0 = h.indexOf(startMark), i1 = h.indexOf(endMark);
      if (i0 >= 0 && i1 > i0) h = h.slice(0, i0) + v12ChainHtml() + h.slice(i1);
      if (state.realmIdx >= 2){
        h = h.replace('已入筑基，寿元倍增；后续关隘仍须五成局源资粮方可突破。', '已入紫府/金丹，寿元上限 ' + state.lifespanMax + ' 年；每一道大关仍须五成局源资粮，冲金丹另须护心渡劫。');
      }
    } catch (e) {}
    h = v12GateBarHtml() + h;
  }
  return h;
};

const _v12BaseBindCult = bindCultModalEvents;
bindCultModalEvents = function(){
  _v12BaseBindCult();
  const bind = function(id, fn){
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', function(){ if (fn()) openCultModal('xiulian'); });
  };
  bind('btnGateFire', v12GateFire);
  bind('btnGateArray', v12GateArray);
  bind('btnGateXin', v12GateXin);
  bind('btnGateZifu', v12GateZifu);
  bind('btnBuyJinsui', v12BuyJinsui);
  const gd = document.getElementById('btnGoDanxia');
  if (gd) gd.addEventListener('click', function(){ v12Goto('danxia'); openCultModal('xiulian'); toast('已赶到丹霞峰（按脚力扣了路程时间）。'); });
  const gl = document.getElementById('btnGoLibrary');
  if (gl) gl.addEventListener('click', function(){ v12Goto('library'); openCultModal('xiulian'); toast('已赶到藏经阁（按脚力扣了路程时间）。'); });
};

/* ---------------- 8.5 筑基以上机缘池切换到高阶模板 ---------------- */
const _v12BaseSpawnOpp = spawnOpportunity;
spawnOpportunity = function(forceTplId, forceVariantIdx, forceCastIdx){
  if (!forceTplId && state.realmIdx >= 1){
    const hi = OPP_TEMPLATES.filter(function(t){ return V12_HI_TPL_IDS.indexOf(t.tplId) >= 0; });
    if (hi.length){
      const active = (state.opps || []).filter(function(o){ return o.status === 'open'; }).map(function(o){ return o.tplId; });
      let pool = hi.filter(function(t){ return active.indexOf(t.tplId) < 0; });
      if (!pool.length) pool = hi;
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      const vIdx = Math.floor(Math.random() * tpl.variants.length);
      return _v12BaseSpawnOpp(tpl.tplId, vIdx, 0);
    }
  }
  return _v12BaseSpawnOpp(forceTplId, forceVariantIdx, forceCastIdx);
};

/* ---------------- 9. 挂 window.__game.v12 ---------------- */
const _v12PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v12PrevInitMainline();
  v12EnsureState();
  if (window.__game){
    window.__game.v12 = {
      REALM_LIFE: V12_REALM_LIFE,
      COST: V12_COST,
      CHAIN: V12_CHAIN,
      GATE_COST: V12_GATE_COST,
      gateMissing: v12GateMissing,
      gateFire: v12GateFire,
      gateArray: v12GateArray,
      gateXin: v12GateXin,
      gateZifu: v12GateZifu,
      buyJinsui: v12BuyJinsui,
      goto: v12Goto,
      gateBarHtml: v12GateBarHtml,
      startJindan: v12StartJindanTribulation,
      jindanRound: v12JindanRound,
      JINDAN_Q: V12_JINDAN_Q,
      HI_TPL_IDS: V12_HI_TPL_IDS
    };
  }
};
