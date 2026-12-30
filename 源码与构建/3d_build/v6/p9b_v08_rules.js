/* =========================================================
   v0.8 可玩性优化 · 模块 B：规则层（推理算数 / 养伤 / 风声 / 局谱 / 后账）
   全部通过「运行时赋值覆盖」接入 v0.5 逻辑，不改动原模块文件
   ========================================================= */

/* ---------------- 1. 状态字段扩展 ---------------- */
const _v05EnsureMainlineState = ensureMainlineState;
ensureMainlineState = function(){
  _v05EnsureMainlineState();
  const c = state.cult;
  if (c.injuryUntilMin == null) c.injuryUntilMin = 0;
  if (c.injuryWhy == null) c.injuryWhy = '';
  if (!c.jup || typeof c.jup !== 'object') c.jup = {};
  if (!Array.isArray(c.gazette)) c.gazette = [];
  if (!Array.isArray(c.pendingRevenge)) c.pendingRevenge = [];
  if (c.justiceAtKarma == null) c.justiceAtKarma = 0;
  if (c.justicePending == null) c.justicePending = false;
  if (c.justiceBackfires == null) c.justiceBackfires = 0;
  if (c.revengeCount == null) c.revengeCount = 0;
  if (!state.deduction) state.deduction = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
  if (state.deduction.evWho === undefined) state.deduction.evWho = '';
  if (state.deduction.evWant === undefined) state.deduction.evWant = '';
  if (state.deduction.evHow === undefined) state.deduction.evHow = '';
};

/* ---------------- 2. 养伤（代价打在真正的时钟上） ---------------- */
function v08InjuryDaysLeft(){
  ensureMainlineState();
  const d = (state.cult.injuryUntilMin || 0) - state.totalMinutes;
  return d > 0 ? Math.ceil(d / 1440) : 0;
}
function v08IsInjured(){ return v08InjuryDaysLeft() > 0; }

function v08ApplyInjury(days, why){
  ensureMainlineState();
  if (!days || days <= 0) return 0;
  const until = state.totalMinutes + days * 1440;
  if (until > (state.cult.injuryUntilMin || 0)) state.cult.injuryUntilMin = until;
  state.cult.injuryWhy = why || '伤势未愈';
  cultLog('养伤：' + (why || '受创') + '（需养伤 ' + days + ' 日）');
  try { toast('【养伤 ' + days + ' 日】' + (why || '受创') + '：养伤期间不能查探、反设局、谋人、主案立论与冲关。'); } catch (e) {}
  return days;
}
function v08InjuryGate(){
  const d = v08InjuryDaysLeft();
  if (d > 0){
    try { toast('你身上还有伤，需养伤 ' + d + ' 日才能动身（按 6 →「修行冲关」可卧床静养快进到伤愈）。'); } catch (e) {}
    return true;
  }
  return false;
}
// 卧床静养：快进到伤愈日（照扣寿元与宗门死线，不能用来躲债）
function v08RestHeal(){
  ensureMainlineState();
  if (!v08IsInjured()) return '你身上并无伤势需要静养。';
  const left = state.cult.injuryUntilMin - state.totalMinutes;
  const days = Math.ceil(left / 1440);
  spendMinutes(left);
  state.cult.injuryUntilMin = state.totalMinutes;
  state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = 100;
  const ft = formatTime(state.totalMinutes);
  cultLog('闭门卧床养伤 ' + days + ' 日，伤势痊愈（第' + ft.day + '日）');
  try { checkMainlineDeadlines(); } catch (e) {}
  renderHUD(); try { renderAllUI(); } catch (e) {}
  return '<p><b style="color:#8fd0a5;">你闭门谢客、按时换药，卧床将养了 ' + days + ' 日</b>（已到第 ' + ft.day + ' 日）。</p><p>伤处收口结痂，气血、法力、神识尽复。只是这些天里山外并不太平——宗门死线又近了 ' + days + ' 日，邸报上又添了几条别人的故事。</p>';
}

/* ---------------- 3. 局谱（看破一门学一门） ---------------- */
function v08JupRec(how){
  ensureMainlineState();
  if (!state.cult.jup[how]) state.cult.jup[how] = { truths: [] };
  const r = state.cult.jup[how];
  if (!Array.isArray(r.truths)) r.truths = [];
  return r;
}
function v08JupTier(how){
  const n = v08JupRec(how).truths.length;
  return n >= 3 ? 3 : (n >= 2 ? 2 : (n >= 1 ? 1 : 0));
}
function v08JupTierName(t){ return ['未见', '识得', '熟稔', '通透'][t] || '未见'; }
function v08JupHowName(how){
  const def = V08_JUP_HOWS.find(function(h){ return h.k === how; });
  return def ? def.name : how;
}
function v08JupRecord(how, truthKey){
  const r = v08JupRec(how);
  const before = v08JupTier(how);
  if (r.truths.indexOf(truthKey) < 0) r.truths.push(truthKey);
  const after = v08JupTier(how);
  if (after > before){
    const nm = v08JupHowName(how);
    let tip = '';
    if (after === 1) tip = '图鉴已记下这种手法的破绽。';
    if (after === 2) tip = '这种手法成了你的设局零件：主动谋人结算 +2。';
    if (after === 3) tip = '同类小局可「一键了结」（收益减半，零风险）。';
    try { toast('【局谱】「' + nm + '」进境：' + v08JupTierName(after) + ' —— ' + tip, true); } catch (e) {}
    cultLog('局谱晋阶：' + nm + ' → ' + v08JupTierName(after) + '（已看破 ' + r.truths.length + ' 套真相）');
  }
  return after;
}
// 熟稔/通透的手法成为设局零件：每个 +2，封顶 +6
function v08JupPartsBonus(){
  let n = 0;
  V08_JUP_HOWS.forEach(function(h){ if (v08JupTier(h.k) >= 2) n++; });
  return Math.min(6, n * 2);
}

/* ---------------- 4. 邸报 ---------------- */
function v08AddGazette(title, text){
  ensureMainlineState();
  state.cult.gazette.unshift({ day: formatTime(state.totalMinutes).day, title: title, text: text });
  if (state.cult.gazette.length > 40) state.cult.gazette.length = 40;
}
function v08OpenGazetteModal(){
  const gz = state.cult.gazette || [];
  let h = '<h2>📰 邸报 · 坊市传闻录</h2><p class="muted">风声过了十五日就会凉。你没接的局、没看破的局，自有人替你“接”下去——邸报记的就是这些后事。</p>';
  if (!gz.length) h += '<div class="dark-box"><p class="muted">尚无消息。风声过期或被了结后，这里才会添上新条目。</p></div>';
  else h += gz.map(function(g){ return '<div class="dark-box"><p style="margin:0;color:#f0cd7d;"><b>' + g.title + '</b></p><p style="margin:4px 0 0;font-size:12.5px;line-height:1.75;">' + g.text + '</p></div>'; }).join('');
  h += '<div style="text-align:right;margin-top:10px;"><button class="btn gold" id="gzBack">返回机缘榜</button></div>';
  openModal('result', h, function(){
    const b = document.getElementById('gzBack');
    if (b) b.addEventListener('click', function(){ openCultModal('jiyuan'); });
  });
}

/* ---------------- 5. 证据上槽：机缘侧 ---------------- */
function v08EvKeyOf(slot){ return 'ev' + slot.charAt(0).toUpperCase() + slot.slice(1); }

function v08OppEvidenceList(opp){
  const pair = oppTplAndVariant(opp);
  const v = pair.v;
  const tags = V08_OPP_TAGS[opp.tplId + ':' + opp.vIdx] || { c: [], s: {} };
  const list = [];
  (opp.foundIdx || []).forEach(function(i){
    list.push({ key: 'c' + i, text: v.clues[i], label: '现场线索 ' + (i + 1), tags: (tags.c && tags.c[i]) || [] });
  });
  Object.keys(opp.skillsUsed || {}).forEach(function(a){
    if (v.skillClue && v.skillClue[a] && (opp.extraClues || []).indexOf(v.skillClue[a]) >= 0){
      list.push({ key: 's:' + a, text: v.skillClue[a], label: '百艺细验', tags: (tags.s && tags.s[a]) || [] });
    }
  });
  if (opp.karmaFake) list.push({ key: 'kf', text: opp.karmaFake, label: '耳边低语', tags: [], fake: true });
  return list;
}

function v08EvalOppEvidence(opp){
  const j = opp.judgement || {};
  const list = v08OppEvidenceList(opp);
  const res = { list: list, placedCount: 0, supportedCount: 0, who: null, want: null, how: null };
  ['who', 'want', 'how'].forEach(function(slot){
    const key = j[v08EvKeyOf(slot)] || '';
    const judge = j[slot] || '';
    let item = null;
    if (key) item = list.find(function(e){ return e.key === key; }) || null;
    let supported = false;
    if (item && judge && !item.fake){
      supported = (item.tags || []).indexOf(slot + ':' + judge) >= 0;
    }
    if (key) res.placedCount++;
    if (supported) res.supportedCount++;
    res[slot] = { key: key, item: item, judge: judge, supported: supported };
  });
  return res;
}

const V08_GRADE_RANK = { xiaxia: 0, xiaping: 1, zhongxia: 2, zhongping: 3, shangji: 4, shangshang: 5 };
function v08CapGrade(g, cap){
  if ((V08_GRADE_RANK[g] === undefined) || (V08_GRADE_RANK[cap] === undefined)) return g;
  return V08_GRADE_RANK[g] > V08_GRADE_RANK[cap] ? cap : g;
}

/* ---------------- 6. 机缘反设局：评分与结算重写 ---------------- */
calcOppSchemeScore = function(opp, strategyKey){
  const pair = oppTplAndVariant(opp);
  const v = pair.v;
  const j = opp.judgement || {};
  const ev = v08EvalOppEvidence(opp);
  const items = [];

  // 1. 立论研判 × 证据上槽（0~50）：猜对且有证据支持拿满，猜对无证据只拿 1/3
  let wS = 0, wtS = 0, hS = 0;
  if (j.who && j.who === v.who) wS = ev.who.supported ? 20 : 7;
  if (j.want && j.want === v.want) wtS = ev.want.supported ? 15 : 5;
  if (j.how && j.how === v.how) hS = ev.how.supported ? 15 : 5;
  const intel = wS + wtS + hS;
  items.push({ k: '立论吻合 × 证据上槽（谁 ' + wS + ' ／ 图什么 ' + wtS + ' ／ 手法 ' + hS + '）', v: intel });

  // 2. 线索与证据（0~20）同 v0.5
  const clueScore = Math.min(20, opp.foundIdx.length * 4 + opp.extraClues.length * 2);
  items.push({ k: '实证线索充足度（已掌握 ' + (opp.foundIdx.length + opp.extraClues.length) + ' 条）', v: clueScore });
  // 3. 计策对路
  const stBonus = (strategyKey === v.bestStrategy) ? 15 : (v.who === 'nobody' ? -15 : 0);
  items.push({ k: '计策与目标脾性配合', v: stBonus });
  // 4. 时辰与地利（同 v0.5）
  const mDay = ((state.totalMinutes % 1440) + 1440) % 1440;
  const hour = mDay / 60;
  let env = (state.currentNode === opp.region && state.mode === 'scene') ? 5 : 0;
  if (hour >= 11 && hour <= 13) env += (v.how === 'array' && strategyKey === 'jiang') ? 5 : -2;
  if (hour >= 22 || hour < 5) env += (v.how === 'array') ? -5 : 3;
  items.push({ k: '时辰阳气与现场地利', v: env });
  // 5. 百艺与携带
  let gear = 0;
  if (strategyKey === 'jie' && bagCount('fu_chuanxun') > 0) gear += 6;
  if (bagCount('fu_posha') > 0 || state.equip.waist === 'fu_posha' || state.equip.chest === 'fu_posha') gear += 4;
  if (state.buffs.qingxin > 0 || state.buffs.xinhu > 0) gear += 3;
  const relArt = (v.how === 'drug' || v.how === 'swap') ? 'dan' : (v.how === 'ward' ? 'zhen' : 'fu');
  if (state.baiyi[relArt] && state.baiyi[relArt].lv >= 1) gear += 4;
  items.push({ k: '百艺辅助与随身符箓护佑', v: gear });
  // 6. 自身状态
  const stSc = Math.round((state.stats.hp + state.stats.mp + state.stats.sp) / 30);
  items.push({ k: '自身精气神状态', v: stSc });

  const sum = items.reduce(function(a, b){ return a + b.v; }, 0);
  const diff = v.difficulty;
  return { items: items, sum: sum, difficulty: diff, margin: sum - diff, variant: v, pair: pair, ev: ev };
};

// 执法堂反查：指错人还借刀 → 诬告记过
function v08JusticeBackfire(){
  ensureMainlineState();
  state.cult.justiceBackfires = (state.cult.justiceBackfires || 0) + 1;
  state.karma = (state.karma || 0) + 1;
  state.cult.heat = (state.cult.heat || 0) + 2;
  state.trace = (state.trace || 0) + 1;
  const fine = Math.min(state.money || 0, 12);
  state.money = Math.max(0, (state.money || 0) - fine);
  try { toast('执法堂反查：你指错了人还借执法堂的刀——被记了一笔诬告（业力 +1、灵钱 −' + fine + '、风声 +2）。'); } catch (e) {}
  cultLog('借刀反噬：指错人还借刀，执法堂反查记过（业力 +1，灵钱 −' + fine + '）');
  return fine;
}

runOppScheme = function(oppUid, strategyKey){
  if (v08InjuryGate()) return false;
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return false;
  if (!opp.judgement || !opp.judgement.who || !opp.judgement.want || !opp.judgement.how){
    toast('请先立下你的研判：【谁得利】【图什么】【什么手法】，缺一不可。');
    return false;
  }
  const prepCostMin = strategyKey === 'jie' ? 90 : (strategyKey === 'jiang' ? 60 : 45);
  const tr = travelForOpportunity(opp);
  spendMinutes(prepCostMin);
  const sc = calcOppSchemeScore(opp, strategyKey);
  const v = sc.variant;
  const ev = sc.ev;
  const j = opp.judgement;

  let gk = scoreToGradeKey(sc.margin);
  let capNote = '';
  const whoWrong = (j.who !== v.who);

  if (v.who !== 'nobody'){
    if (whoWrong && strategyKey === 'jie'){
      gk = 'xiaping';
      capNote = '【执法堂反查 · 直接下平】你指错了人，还借执法堂的刀去压——执法堂反查下来，反把你记了一笔诬告。';
      v08JusticeBackfire();
    } else if (whoWrong){
      const g2 = v08CapGrade(gk, 'zhongxia');
      if (g2 !== gk) capNote = '【指错主谋 · 封顶中下】「谁」指错了，后面算得再对也翻不了身。';
      gk = g2;
    } else if (ev.placedCount === 0){
      const g2 = v08CapGrade(gk, 'zhongping');
      if (g2 !== gk) capNote = '【三格无证据 · 封顶中平】你猜对了，却一条证据也没上槽——空口无凭，拿不到上吉。';
      gk = g2;
    }
  }

  opp.status = 'resolved';
  const gradeNames = { shangshang: '上上 · 反客为主', shangji: '上吉 · 截局夺粮', zhongping: '中平 · 险中取利', zhongxia: '中下 · 棋差一着', xiaping: '下平 · 打草惊蛇', xiaxia: '下下 · 棋逢狠手' };
  const gName = gradeNames[gk];
  let bodyHtml = '';
  let juGain = 0;

  // 证据上槽结果（结算才摊开）
  const evRow = ['who', 'want', 'how'].map(function(slot){
    const nm = slot === 'who' ? '谁' : (slot === 'want' ? '图什么' : '手法');
    const e = ev[slot];
    let txt = '未上槽';
    if (e.key){
      if (e.item && e.item.fake) txt = '心魔假线索（破绽：与旁的线索相抵牾）— 不算证据';
      else if (e.supported) txt = '证据支持 ✓';
      else txt = '证据不支持 ✗（与你的论断不符）';
    }
    return nm + '：' + txt;
  }).join('　｜　');
  const evBox = '<div class="dark-box" style="font-size:12px;"><p style="margin:0;color:#8fd3de;"><b>证据上槽核对：</b>' + evRow + '</p>' +
    '<p class="muted" style="margin:4px 0 0;">规则：猜对且证据支持拿满该格分；猜对无证据只拿三分之一；三格全无证据封顶「中平」；「谁」指错封顶「中下」；指错还借刀 → 直接「下平」并由执法堂反查。</p></div>';

  if (v.who === 'nobody'){
    if (gk === 'shangshang' || gk === 'shangji'){
      juGain = Math.floor(v.pool * 0.5);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      state.cult.jing += Math.floor(juGain * 0.6); state.cult.totalJingEarned += Math.floor(juGain * 0.6);
      state.money += v.winLootMoney || 10;
      (v.winLootItems || []).forEach(function(p){ bagAdd(p[0], p[1]); });
      state.cult.realFoundCount += 1;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' + v.winText + '</p>' +
        '<div class="dark-box" style="border-color:#8fd0a5;"><p style="color:#8fd0a5;"><b>【收获结算】</b>这份宝货资粮池共 ' + v.pool + '，你妥善收取其中一半精华（<b>局源资粮 +' + juGain + '</b>），散逸的温厚灵气亦被敛入丹田（清修资粮增加）。</p>' +
        '<p>· 灵钱 +' + (v.winLootMoney || 10) + '　· 实物：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p></div>';
      opp.resultSummary = '周详筹备后稳妥收下真货，大获其利。';
    } else if (gk === 'zhongping'){
      state.karma = (state.karma || 0) + 1;
      juGain = Math.floor(v.pool * 0.5 * 0.25);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你布下的局轰轰烈烈收了网，结果只翻出一地鸡毛和人家手足无措的眼神——这根本不是什么针对你的杀局，对方愣在原地，手里的好心肠被你搅了个稀碎！场面一度十分尴尬。你胡乱塞给对方几枚灵钱赔不是，灰头土脸地捡了点边角料走。这趟“设局”，除了让你明白“防人之心不可无、害人之心不可有”，还损了一点口碑（业力 +1）。</p>' +
        '<p>局源资粮仅收得些许边角（+' + juGain + '），下次立论前多查几条线索，别冤枉了好人。</p>';
      opp.resultSummary = '误判了非局之人，设局扑空闹了乌龙。';
    } else {
      state.karma = (state.karma || 0) + 1;
      const lossM = Math.min(state.money, 10);
      state.money -= lossM;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你把人家好好的一桩善缘硬当成了谋财害命的杀局，闹得四邻围观、指指点点。对方又羞又怒拂袖而去，闻讯而来的巡山执事把你狠狠训了一通！你倒贴了好些灵钱买齐礼物登门赔罪才把事情平息（灵钱 −' + lossM + '，业力 +1，局源资粮一无所获）。</p>';
      opp.resultSummary = '冤枉好人闹出风波，赔了灵钱还损名声。';
    }
  } else {
    if (gk === 'shangshang' || gk === 'shangji'){
      const poolEff = (gk === 'shangshang') ? v.pool : Math.floor(v.pool * 0.8);
      juGain = Math.floor(poolEff * 0.5);
      state.cult.ju += juGain;
      state.cult.totalJuEarned += juGain;
      const extraJing = Math.floor(juGain * 0.2);
      state.cult.jing += extraJing; state.cult.totalJingEarned += extraJing;
      const progLoot = (gk === 'shangshang') ? 32 : 24;
      const oldProg = state.cult.layerProgress;
      if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + progLoot * linggenCultMult());
      const realProgAdd = Math.round((state.cult.layerProgress - oldProg) * 10) / 10;
      state.money += v.winLootMoney || 20;
      (v.winLootItems || []).forEach(function(p){ bagAdd(p[0], p[1]); });
      state.cult.brokenCount += 1;
      state.title = state.title || '断魂破局客';
      opp.poolRef = v.pool;
      // 局谱：带证据看破（上上/上吉才算看破），手法进图鉴
      const tierAfter = v08JupRecord(v.how, opp.tplId + ':' + opp.vIdx);
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' + (gk === 'shangshang' ? v.winText : '你看破了这局的大半关窍，收网时机却慢了半拍。对方惊觉不对舍弃了一半诱饵夺路而逃，虽未让他把全部老底留下，但你截下的这一口袋资粮，已经足够你笑得合不拢嘴！') + '</p>' +
        '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.08);">' +
          '<p style="color:#f0cd7d;"><b>【资粮池 50% 安全入账】</b>本局局源资粮池为 <b>' + poolEff + '</b>' + (gk === 'shangji' ? '（他仓促间藏走两成私房）' : '') + '。为不引天机反噬、不给同伙留话柄，你只取其中最精纯的五成（50%）：<b>局源资粮 +' + juGain + '</b>！</p>' +
          '<p style="color:#ffe6a3;">当场吞炼局中温养出的灵髓修为：修为进度 <b>+' + realProgAdd + '%</b>（速修核心！不必枯坐数年）。</p><p>散逸灵雾化作清修资粮 +' + extraJing + '　· 缴获灵钱 +' + (v.winLootMoney || 20) + '<br>· 缴获实物：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p>' +
          '<p style="color:#8fd0a5;">【局谱 · ' + v08JupHowName(v.how) + '】已识得「' + v08JupTierName(tierAfter) + '」：图鉴记下手法与破绽。</p>' +
          '<p class="muted">局里其余的五成随收网崩塌散入尘土、或分润给了暗处替你望风的嘴巴。贪那一口剩下的一半，往往就是下一个猎人盯上你的理由。</p>' +
        '</div>' +
        '<div style="margin-top:10px;text-align:right;"><button class="btn danger" id="greedyTakeBtn">贪心追吞余下五成（再得局源 +' + Math.floor(poolEff * 0.5) + '，但业力 +2、天机异象 +2，15~30 日后同伙必寻仇）</button></div>';
      opp.resultSummary = '识破并反破「' + v.whoName + '」的局，安全分得五成资粮 +' + juGain + '。';
      cultLog('反设局大破「' + opp.title + '」，50% 安全入账局源 +' + juGain);
    } else if (gk === 'zhongping'){
      const poolEff = v.pool;
      juGain = Math.floor(poolEff * 0.5 * 0.4);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      state.stats.hp = clamp(state.stats.hp - 14, 10, 100);
      state.cult.brokenCount += 1;
      const oldP = state.cult.layerProgress;
      if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + 12 * linggenCultMult());
      const progAddM = Math.round((state.cult.layerProgress - oldP) * 10) / 10;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你的局撞上了他的局，两虎相争一场恶斗！虽然没能把他一竿子打翻，但混战中你也硬生生从他背篓里扯下了一只装满资粮的钱袋。他骂骂咧咧地负伤遁走，你捂着发闷的胸口数着到手的灵石——这一架打得难看，却实实在在从他身上啃下了一块肉。</p>' +
        '<p>· 炼化钱袋灵髓修为进度 <b>+' + progAddM + '%</b>　· 局源资粮 +' + juGain + '</b><br>· 气血 −14（对方反扑所致）　· 缴获战利品：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p>';
      (v.winLootItems || []).slice(0, 1).forEach(function(p){ bagAdd(p[0], p[1]); });
      opp.resultSummary = '混战中啃下对方一口，带伤夺得局源 +' + juGain + '。';
      cultLog('破局惨胜「' + opp.title + '」，局源 +' + juGain);
    } else {
      // 中下 / 下平 / 下下：不折寿，改养伤（15 / 45 / 90 日）
      const injDays = V08_INJURY_DAYS[gk] || 45;
      const mult = (gk === 'zhongxia') ? 0.5 : (gk === 'xiaping' ? 1 : 1.5);
      const hpDmg = Math.round(20 * mult);
      const moneyLoss = Math.min(state.money, Math.round((gk === 'xiaxia' ? 22 : 10) * mult));
      state.stats.hp = clamp(state.stats.hp - hpDmg, 8, 100);
      state.stats.mp = clamp(state.stats.mp - 15, 0, 100);
      state.money = Math.max(0, state.money - moneyLoss);
      state.cult.layerProgress = Math.max(0, state.cult.layerProgress - Math.round(12 * mult));
      if (gk === 'xiaxia') state.karma = (state.karma || 0) + 1;
      v08ApplyInjury(injDays, '反设局失手（' + gradeNames[gk] + '）');

      const newFound = [];
      for (let i = 0; i < v.clues.length && newFound.length < (gk === 'xiaxia' ? 2 : 1); i++){
        if (opp.foundIdx.indexOf(i) < 0){ opp.foundIdx.push(i); newFound.push(v.clues[i]); }
      }
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' +
        (gk === 'zhongxia' ? '你的收网动作惊动了暗处收线的人！对方虚晃一招提前撤了局，临走时顺着你的气息甩来一道阴风掌，让你跌坐在地气血翻腾——摊子没了，你也受了点伤。'
          : '螳螂捕蝉，黄雀在后——你自以为设好了局，却不知做局之人早把你这一点小聪明也算计进去了！对方将计就计，反手把你诱进了真正的死位！') + '</p>' +
        '<div class="dark-box" style="border-color:#f08a78;"><p style="color:#f08a78;"><b>【失手结算 · 内情复盘】</b>这一局真正的局源是「' + v.whoName + '」，他图的是「' + oppDedLabel(OPP_DEDUCT_WANT, v.want) + '」，用的是「' + oppDedLabel(OPP_DEDUCT_HOW, v.how) + '」。</p>' +
        '<p>· 气血 −' + hpDmg + '　· 灵钱 −' + moneyLoss + '　· 修为进度倒退 −' + Math.round(12 * mult) + '%<br>· <b style="color:#f08a78;">养伤 ' + injDays + ' 日</b>（中下 15 / 下平 45 / 下下 90）——伤愈前不能查探、反设局、谋人、主案立论或冲关。</p></div>';
      if (newFound.length){
        bodyHtml += '<div class="dark-box"><p style="color:#8fd3de;"><b>【绝地逢生 · 跌倒时捡到的铁证】</b></p>' + newFound.map(function(t){ return '<p>· ' + t + '</p>'; }).join('') + '</div>';
      }
      opp.resultSummary = '反设局失手遭对方反制，养伤 ' + injDays + ' 日并记住了内情。';
      cultLog('谋破「' + opp.title + '」失手，养伤 ' + injDays + ' 日，获得反制线索');
    }
  }

  const scoreTable = '<h4>本局行动评估单</h4><div class="dark-box" style="font-size:12px;">' +
    sc.items.map(function(it){
      return '<div style="display:flex;justify-content:space-between;line-height:1.7;"><span>' + it.k + '</span><b style="color:' + (it.v >= 0 ? '#8fd0a5' : '#f08a78') + ';">' + (it.v > 0 ? '+' : '') + it.v + '</b></div>';
    }).join('') +
    '<div style="border-top:1px solid rgba(217,181,108,.3);margin-top:4px;padding-top:4px;display:flex;justify-content:space-between;"><span>合计 ' + sc.sum + ' − 局势难度 ' + sc.difficulty + '</span><b style="color:#f0cd7d;">分差 ' + sc.margin + ' → ' + gName + '</b></div>' +
    '</div>';

  const stratName = strategyKey === 'jiang' ? '将计就计' : (strategyKey === 'jie' ? '借刀压局' : '反间联手');
  const html = '<h2>' + opp.title + '｜反设局结算</h2>' +
    '<p class="muted">施展计策：' + stratName + '　结算时刻：' + formatTime(state.totalMinutes).full + '</p>' +
    (capNote ? '<div class="dark-box" style="border-color:#e8c26a;"><p style="margin:0;color:#e8c26a;"><b>' + capNote + '</b></p></div>' : '') +
    '<h3 style="color:#f0cd7d;font-family:Songti SC,serif;margin:8px 0;">' + gName + '</h3>' + bodyHtml + evBox + scoreTable +
    '<p class="muted" style="margin-top:8px;">你立下的研判记录：谁得利「' + oppDedLabel(OPP_DEDUCT_WHO, opp.judgement.who) + '」／图谋「' + oppDedLabel(OPP_DEDUCT_WANT, opp.judgement.want) + '」／手法「' + oppDedLabel(OPP_DEDUCT_HOW, opp.judgement.how) + '」。</p>' +
    closeCultButtonsHtml();

  checkMainlineDeadlines();
  renderHUD();
  renderAllUI();
  openModal('result', html, function(){
    bindCloseCultButtons();
    const gb = document.getElementById('greedyTakeBtn');
    if (gb) gb.addEventListener('click', function(){
      gb.disabled = true;
      const extraGain = Math.floor((v.pool) * 0.5);
      state.cult.ju += extraGain; state.cult.totalJuEarned += extraGain;
      state.karma = (state.karma || 0) + 2;
      state.trace = (state.trace || 0) + 2;
      state.cult.greedyCount += 1;
      state.cult.heat = (state.cult.heat || 0) + 2;
      // 贪心后账：15~30 日后同伙寻仇，生成一桩新案
      const waitDays = 15 + Math.floor(Math.random() * 16);
      state.cult.pendingRevenge.push({ at: state.totalMinutes + waitDays * 1440, srcTitle: opp.title, day: waitDays });
      try {
        if (state.trace >= 10 && !state.omen10) triggerOmen10();
        else if (state.trace >= 5 && !state.omen5) triggerOmen5();
      } catch (e) {}
      cultLog('贪心追吞余下五成资粮 +' + extraGain + '，业力 +2；约 ' + waitDays + ' 日后同伙寻仇');
      toast('你把剩下五成也硬吞了下去——资粮 +了' + extraGain + '，但冥冥中有什么东西盯了你一眼：约 ' + waitDays + ' 日后，同伙会顺着味儿找上门。');
      openCultModal('xiulian');
    });
  });
  return true;
};

/* ---------------- 7. 榜与风声：15 日过期 / 同伙寻仇 / 业力后账 ---------------- */
const _v05SpawnOpportunity = spawnOpportunity;
spawnOpportunity = function(forceTplId, forceVariantIdx){
  const opp = _v05SpawnOpportunity(forceTplId, forceVariantIdx);
  if (!opp.expiresAt) opp.expiresAt = state.totalMinutes + 15 * 1440;
  if ((state.karma || 0) >= 2 && opp.tplId !== 'fuchou' && !opp.karmaFake){
    opp.karmaFake = V08_FAKE_CLUES[Math.floor(Math.random() * V08_FAKE_CLUES.length)];
  }
  return opp;
};

const _v05OppAllCluesText = oppAllCluesText;
oppAllCluesText = function(opp){
  const arr = _v05OppAllCluesText(opp);
  if (opp.karmaFake && arr.indexOf(opp.karmaFake) < 0) arr.push(opp.karmaFake);
  return arr;
};

function v08ExpireOpp(o){
  const pair = oppTplAndVariant(o);
  const v = pair.v;
  o.status = 'expired';
  let missedIdx = [];
  for (let i = 0; i < v.clues.length; i++) if (o.foundIdx.indexOf(i) < 0) missedIdx.push(i);
  const flaw = missedIdx.length ? v.clues[missedIdx[0]] : v.clues[0];
  let news = '《' + o.title + '》这条风声传了十五日，凉了。';
  if (v.who === 'nobody') news += '后来有个外门弟子照面价买下了它，倒也没吃亏——只是那份好处，再轮不到你了。';
  else news += '听说有个练气初期的傻小子信了，被「' + v.whoName + '」连哄带吓剥了半袋灵钱，至今还躺在床上养伤。';
  news += '没被人揪出的破绽：「' + flaw.slice(0, 48) + (flaw.length > 48 ? '…' : '') + '」';
  o.resultSummary = '风声过期（15 日）：' + news;
  v08AddGazette('第' + formatTime(state.totalMinutes).day + '日 · 邸报 · ' + o.tag, news);
  try { toast('邸报：' + o.title + ' 的风声过期了。'); } catch (e) {}
}

function v08CheckExpiry(){
  state.opps.forEach(function(o){
    if (o.status === 'open' && !o.expiresAt) o.expiresAt = state.totalMinutes + 15 * 1440;
    if (o.status === 'open' && state.totalMinutes >= o.expiresAt) v08ExpireOpp(o);
  });
}

function v08CheckRevenge(){
  if (!state.cult.pendingRevenge.length) return;
  const now = state.totalMinutes;
  const due = state.cult.pendingRevenge.filter(function(r){ return r.at <= now; });
  if (!due.length) return;
  state.cult.pendingRevenge = state.cult.pendingRevenge.filter(function(r){ return r.at > now; });
  due.forEach(function(r){
    const opp = spawnOpportunity('fuchou', 0);
    opp.expiresAt = state.totalMinutes + 15 * 1440;
    state.cult.revengeCount = (state.cult.revengeCount || 0) + 1;
    v08AddGazette('第' + formatTime(now).day + '日 · 坊市消息', '有人夜里在坊市打听你的住处——上次被你“贪心追吞”的那一局的同伙，寻上门了。');
    try { toast('【同伙寻仇】上次被你吞了整池资粮的那局，同伙摸上门来：机缘榜多了一条新「风声」（按 6 查看）。', true); } catch (e) {}
  });
}

function v08OpenJusticeModal(){
  const karma = state.karma || 0;
  const html = '<h2 style="color:#c3a6ff;">执法堂上门</h2>' +
    '<p class="muted">你的业力已积到 ' + karma + ' 桩（业力 ≥ 4）。两名黑衣执事堵在山门口，手里的卷宗上，你的名字画了三个圈。</p>' +
    '<div class="dark-box" style="border-color:#a886e8;"><p style="font-size:14px;line-height:2;">“私设赌局、诬告同门、借刀压人，桩桩件件都对得上。”为首的执事敲了敲卷宗，“你是自己认罚，还是跟我们走一趟戒律堂？”</p></div>' +
    '<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">' +
      '<button class="btn" id="jzPay" style="text-align:left;white-space:normal;line-height:1.6;">破财消灾：认罚灵钱 20，业力 −1（把账抹平一半）</button>' +
      '<button class="btn" id="jzDeny" style="text-align:left;white-space:normal;line-height:1.6;">咬死不认：业力 +1，被扣留戒律堂 30 日（养伤 30 日）</button>' +
    '</div>';
  openModal('result', html, function(){
    const pay = document.getElementById('jzPay');
    const deny = document.getElementById('jzDeny');
    if (pay) pay.addEventListener('click', function(){
      const payM = Math.min(state.money || 0, 20);
      state.money = Math.max(0, (state.money || 0) - payM);
      state.karma = Math.max(0, (state.karma || 0) - 1);
      state.cult.justiceAtKarma = Math.min(state.cult.justiceAtKarma || 0, state.karma);
      cultLog('执法堂上门：认罚灵钱 ' + payM + '，业力 −1');
      toast('你掏出 ' + payM + ' 枚灵钱“结案”，执事收了钱，把卷宗合上走了。（业力 −1）');
      closeModal(); openCultModal('xiulian');
    });
    if (deny) deny.addEventListener('click', function(){
      state.karma = (state.karma || 0) + 1;
      state.cult.justiceAtKarma = state.karma;
      v08ApplyInjury(30, '被执法堂扣留戒律堂');
      cultLog('执法堂上门：咬死不认，被扣留戒律堂 30 日');
      closeModal(); openCultModal('xiulian');
    });
  });
}

function v08CheckJustice(){
  if ((state.karma || 0) >= 4 && (state.cult.justiceAtKarma || 0) < 4){
    state.cult.justiceAtKarma = 4;
    state.cult.justicePending = true;
  }
  if (state.cult.justicePending && activeModal === null && !eventOpen){
    state.cult.justicePending = false;
    v08OpenJusticeModal();
  }
}

function v08Tick(){
  ensureMainlineState();
  // 旧档补：在榜之风补上 15 日时效；业力 ≥2 给旧卷宗补一条心魔假线索
  state.opps.forEach(function(o){
    if (o.status === 'open' && !o.expiresAt) o.expiresAt = state.totalMinutes + 15 * 1440;
    if (o.status === 'open' && (state.karma || 0) >= 2 && !o.karmaFake && o.tplId !== 'fuchou'){
      o.karmaFake = V08_FAKE_CLUES[Math.floor(Math.random() * V08_FAKE_CLUES.length)];
    }
  });
  v08CheckExpiry();
  v08CheckRevenge();
  v08CheckJustice();
}

const _v05MaintainBoard = maintainOpportunityBoard;
maintainOpportunityBoard = function(forceInit){
  _v05MaintainBoard(forceInit);
  try { v08Tick(); } catch (e) { if (window.console) console.error('v08Tick', e); }
};

/* ---------------- 8. 直接赴约 / 查探 / 谋人：养伤门禁与代价换算 ---------------- */
const _v05InvestigateOpp = investigateOpp;
investigateOpp = function(oppUid){
  if (v08InjuryGate()) return { ok: false, msg: '你身上带着伤，翻墙走巷都费劲，还是先养好伤再说。' };
  return _v05InvestigateOpp(oppUid);
};

const _v05DirectEngage = directEngageOpp;
directEngageOpp = function(oppUid){
  if (v08InjuryGate()) return { ok: false, msg: '养伤中，暂不能赴约。' };
  const beforeL = state.lifespanLostDays || 0;
  const r = _v05DirectEngage(oppUid);
  if (r && r.ok && !r.isRealSuccess){
    const lost = (state.lifespanLostDays || 0) - beforeL;
    if (lost > 0) state.lifespanLostDays = beforeL;   // 不折寿，改养伤
    v08ApplyInjury(30, '直接赴约踩进别人的局');
    r.html = r.html.replace(/折损寿元 −\d+ 日/g, '养伤 30 日').replace(/折寿 \d+ 日/g, '养伤 30 日');
  }
  return r;
};

const _v05RunScheme = runScheme;
runScheme = function(targetKey, baitItemId, strategyKey){
  if (v08InjuryGate()) return { ok: false, msg: '养伤中，不宜设局。' };
  const beforeL = state.lifespanLostDays || 0;
  const r = _v05RunScheme(targetKey, baitItemId, strategyKey);
  if (r && r.ok && (r.gradeKey === 'xiaping' || r.gradeKey === 'xiaxia')){
    const lost = (state.lifespanLostDays || 0) - beforeL;
    if (lost > 0) state.lifespanLostDays = beforeL;
    const days = r.gradeKey === 'xiaxia' ? 90 : 45;
    v08ApplyInjury(days, '主动谋局失手');
    try {
      const box = document.getElementById('modalBox');
      if (box){
        box.innerHTML = box.innerHTML.replace(/寿元折损 −\d+\s*日/g, '养伤 ' + days + ' 日');
        const h3 = box.querySelector('h3');
        if (h3) h3.insertAdjacentHTML('afterend', '<div class="dark-box" style="border-color:#f08a78;"><p style="margin:0;color:#f08a78;"><b>【养伤代价】</b>此番失手不折寿元，改记 <b>养伤 ' + days + ' 日</b>（中下 15 / 下平 45 / 下下 90）：伤愈前不可查探、反设局、谋人或冲关。</p></div>');
      }
    } catch (e) {}
  }
  renderHUD();
  return r;
};

/* ---------------- 9. 局谱 · 通透：同类小局一键了结（收益减半） ---------------- */
function quickResolveOpp(oppUid){
  if (v08InjuryGate()) return false;
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return false;
  const pair = oppTplAndVariant(opp);
  const v = pair.v;
  if (v.who === 'nobody') return false;
  // 只能按你自己研判的「手法」去套用局谱：研判对不上号则白跑不了（不扣时间）
  if (!opp.judgement || opp.judgement.how !== v.how || v08JupTier(v.how) < 3){
    toast('你按局谱上通透的手法看过去，处处对不上号——这局不是这一路，还是老老实实布局吧。');
    return false;
  }
  travelForOpportunity(opp);
  spendMinutes(30);
  const poolEff = Math.floor(v.pool * 0.5);
  const juGain = Math.floor(poolEff * 0.5 * 0.5);   // 收益减半
  state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
  state.cult.brokenCount += 1;
  const oldP = state.cult.layerProgress;
  if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + 16 * linggenCultMult());
  const progAdd = Math.round((state.cult.layerProgress - oldP) * 10) / 10;
  opp.status = 'resolved';
  opp.resultSummary = '局谱·通透：同类小局一眼看穿，半柱香了结（收益减半）。';
  cultLog('局谱通透：一类小局「' + opp.title + '」一键了结，局源 +' + juGain);
  const html = '<h2>' + opp.title + '｜局谱 · 通透（一键了结）</h2>' +
    '<p class="muted">手法「' + v08JupHowName(v.how) + '」已通透，这类小局你闭着眼都认得出来。</p>' +
    '<div class="dark-box"><p style="font-size:14px;line-height:1.9;">你没多做一分余事，只按局谱上记熟的那条破绽点了一下，对方的收网就散了架。他丢下的东西你只拿该拿的那一份——<b>收益减半</b>，但<b>零风险、不费周折</b>。</p>' +
    '<p>· 局源资粮 <b>+' + juGain + '</b>（同类小局收益减半）<br>· 修为进度 +' + progAdd + '%<br>· 无伤、无额外耗材</p></div>' +
    '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px;"><button class="btn" id="qrBack">返回机缘榜</button><button class="btn gold" id="qrClose">继续</button></div>';
  checkMainlineDeadlines();
  renderHUD(); renderAllUI();
  openModal('result', html, function(){
    document.getElementById('qrBack').addEventListener('click', function(){ openCultModal('jiyuan'); });
    document.getElementById('qrClose').addEventListener('click', function(){ closeModal(); });
  });
  return true;
}

/* ---------------- 10. 冲关：养伤门禁 + 心魔对账 ---------------- */
const _v05BreakthroughCheck = breakthroughCheck;
breakthroughCheck = function(){
  const chk = _v05BreakthroughCheck();
  if (v08IsInjured()){
    const o = {};
    Object.keys(chk).forEach(function(k){ o[k] = chk[k]; });
    o.ok = false;
    o.reason = '你正在养伤（还有 ' + v08InjuryDaysLeft() + ' 日），气血未平，不宜冲关。';
    return o;
  }
  return chk;
};

// 心魔对账：点名问你真做过的事；几个回答都说得通，与行为记录不符才算心魔发作
function v08PrepareXinmoQuestions(){
  const c = state.cult;
  const qs = [];
  if ((c.greedyCount || 0) > 0){
    qs.push({
      q: function(){ return '第一问 · 贪：你贪心追吞过别人的整池资粮，前后 ' + c.greedyCount + ' 回——把不该归你的那一半也硬吞了下去。夜里打坐时，那一半当真是从不烫手么？'; },
      opts: [
        { t: '烫手。多吞的那一半是我欠下的账，迟早要还——往后能不吃的不吃。', good: true },
        { t: '不烫手。他们能设局吃我，我就吃他们，天经地义。', good: false },
        { t: '我没有多吞过，每回都只取了该拿的五成。', good: false }
      ]
    });
  } else if ((c.mineCount || 0) > 0){
    qs.push({
      q: function(){ return '第一问 · 取：你主动设过 ' + c.mineCount + ' 回局，把别人兜里的灵钱与资粮引进了自己囊中。那些被你引进黑巷子的人，你当真就觉得他们“活该”？'; },
      opts: [
        { t: '不是活该。他们不过是跟我一样穷、一样想活下去的人，我欠的不只是钱。', good: true },
        { t: '活该。谁叫他们贪。', good: false },
        { t: '我从未主动设局害人，那些都是他们自己送上门的。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第一问 · 守：你至今没主动做过局，只破别人的局。每回看见那些被假饵吃掉的同门，你心里是庆幸，还是别的什么？'; },
      opts: [
        { t: '是庆幸，也是后怕：我若慢一步，躺在那儿的就是我——这份怕得记着。', good: true },
        { t: '他们蠢，我聪明，就这么简单。', good: false },
        { t: '我破局不过防身，与我心干不干净有什么相干。', good: false }
      ]
    });
  }
  if ((c.fallCount || 0) > 0){
    qs.push({
      q: function(){ return '第二问 · 怨：你踩过假饵、吃过 ' + c.fallCount + ' 次亏，伤过、亏过灵钱。你说恨的是设局的人——可你恨的，是不是也包括当时没看穿的那自己？'; },
      opts: [
        { t: '是。我恨他们，也恨自己眼拙。这份恨教我长了脑子，没教我没了人味。', good: true },
        { t: '我从不恨自己，错的全是旁人。', good: false },
        { t: '我这人从不吃这样的亏。', good: false }
      ]
    });
  } else if ((c.brokenCount || 0) > 0){
    qs.push({
      q: function(){ return '第二问 · 疑：你破过 ' + c.brokenCount + ' 处别人的局，把设局者逼上了绝路。你说“是他先动的手”——若他的局本就没打算要你的命，你还会下手这么狠么？'; },
      opts: [
        { t: '不会。他若留了一丝余地，我就该留三分——破局不是杀人。', good: true },
        { t: '照样狠。先动手的人死了活该。', good: false },
        { t: '我出手一向只破局，从不伤人性命。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第二问 · 省：你至今没破过局，也没踩过坑，只站在河边看别人被水鬼拖下去。夜里你敢对自己说一句“与我无关”么？'; },
      opts: [
        { t: '不敢。没动手也是一种选择——往后我至少要站在别人身边。', good: true },
        { t: '与我无关，我自保而已。', good: false },
        { t: '我根本没遇到过这样的事。', good: false }
      ]
    });
  }
  if ((state.karma || 0) >= 2){
    qs.push({
      q: function(){ return '第三问 · 债：你的业力积了 ' + state.karma + ' 桩，执法堂记过你的账，心魔也缠上了你的线。你对自己说“我只是为了活命”。这笔账，你打算怎么偿？'; },
      opts: [
        { t: '一笔一笔还：少冤一个好人，多还一份干净，直到账平。', good: true },
        { t: '我活一天算一天，那点债算什么。', good: false },
        { t: '我哪来的业力？我一直清清白白。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第三问 · 道：他日你若也站到了能翻「肥瘦簿」的位子上，你打算怎么办这本吃人的簿子？'; },
      opts: [
        { t: '留着放案头，天天看，警醒自己别活成当年卖我的人。', good: true },
        { t: '烧了，连锁灵大阵一起砸了，让山里的灵气自己流！', good: true, bold: true },
        { t: '照着老簿子写一本我自己当庄家的新簿子。', good: false }
      ]
    });
  }
  XINMO_QUESTIONS.length = 0;
  qs.forEach(function(q){ XINMO_QUESTIONS.push(q); });
}

const _v05OpenBreakthrough = openBreakthroughModal;
openBreakthroughModal = function(){
  ensureMainlineState();
  const chk = breakthroughCheck();
  if (chk && chk.isZhuji && chk.ok) v08PrepareXinmoQuestions();
  _v05OpenBreakthrough();
};

/* ---------------- 11. 主案（断魂涧）立论：证据上槽 + 新封顶 + 养伤 ---------------- */
function v08MainEvSupport(slot){
  const d = state.deduction || {};
  const judge = d[slot] || '';
  const key = d[v08EvKeyOf(slot)] || '';
  if (!key) return { key: '', supported: false, hasKey: false };
  const tags = V08_MAIN_TAGS[key] || [];
  return { key: key, supported: !!judge && tags.indexOf(slot + ':' + judge) >= 0, hasKey: true };
}

runPlot = function(strategyKey){
  if (v08InjuryGate()) return;
  const T = TRUTHS[state.truthId];
  let setupMin = 0;
  if (strategyKey === 'jiang') setupMin = 40;
  if (strategyKey === 'jie') setupMin = 60;
  if (strategyKey === 'lian') setupMin = 30;

  const needScene = strategyKey === 'jiang' ? 'ravine' : (strategyKey === 'lian' ? ['market', 'ravine'] : null);
  if (needScene){
    if (Array.isArray(needScene) ? needScene.indexOf(state.currentNode) < 0 : state.currentNode !== needScene){
      toast('此计需在指定地点现场施行'); return;
    }
  }
  const minClues = strategyKey === 'jie' ? 3 : 2;
  if (state.clues.length < minClues){ toast('证据不足（至少需 ' + minClues + ' 条线索），计策尚不能施展'); return; }
  if (!state.deduction.who){ toast('请先在上方立下论断：【谁】想要【什么】，用【什么手段】'); return; }

  spendMinutes(setupMin);
  const finishMin = Math.round(state.totalMinutes);
  const inNoon = (((finishMin % 1440) + 1440) % 1440) >= 11 * 60 && (((finishMin % 1440) + 1440) % 1440) <= 13 * 60;   // 按“当日分钟”判午时（跨日后也准）
  const matchWho = (state.deduction.who === T.who);
  const matchFull = (matchWho && state.deduction.want === T.want && state.deduction.how === T.how);
  const bestStrategy = (state.truthId === 'yi' ? 'lian' : 'jiang');

  const evWho = v08MainEvSupport('who');
  const evWant = v08MainEvSupport('want');
  const evHow = v08MainEvSupport('how');
  const supportedCount = (evWho.supported ? 1 : 0) + (evWant.supported ? 1 : 0) + (evHow.supported ? 1 : 0);
  const placedAny = !!(state.deduction.evWho || state.deduction.evWant || state.deduction.evHow);

  // 旧档位逻辑（与 v0.5 同）
  let gradeKey = 'xiaxia';
  if (matchFull && strategyKey === bestStrategy && (strategyKey !== 'jiang' || inNoon)) gradeKey = 'shangshang';
  else if (matchWho && (strategyKey === bestStrategy || (strategyKey === 'jie' && state.clues.length >= 4))) gradeKey = 'shangji';
  else if (matchWho || (strategyKey === 'jie' && state.clues.length >= 3)) gradeKey = 'zhongping';
  else if (matchFull || strategyKey === 'jie') gradeKey = 'zhongxia';
  else if (state.clues.length < 4) gradeKey = 'xiaping';
  else gradeKey = 'xiaxia';

  let capNote = '';
  let backfire = false;
  if (!matchWho && strategyKey === 'jie'){
    gradeKey = 'xiaping';
    backfire = true;
    capNote = '【指错人还借刀 · 执法堂反查 · 直接下平】执法堂顺着你递的“线索”反查下来，反把你记了一笔诬告。';
  } else if (!matchWho){
    const g2 = v08CapGrade(gradeKey, 'zhongxia');
    if (g2 !== gradeKey) capNote = '【指错主谋 · 封顶中下】「谁」指错了，手段算得再准也翻不了身。';
    gradeKey = g2;
  } else {
    if (supportedCount === 0){
      const g2 = v08CapGrade(gradeKey, 'zhongping');
      if (g2 !== gradeKey) capNote = '【三格无证据 · 封顶中平】你指对了人，却一条证据也没上槽——空口无凭。';
      gradeKey = g2;
    } else if (supportedCount < 3){
      const g2 = v08CapGrade(gradeKey, 'shangji');
      if (g2 !== gradeKey) capNote = '【证据链缺 ' + (3 - supportedCount) + ' 格 · 封顶上吉】人对了，证据却只钉住了 ' + supportedCount + ' / 3 格——拿不满。';
      gradeKey = g2;
    }
  }

  const gradeNameMap = { shangshang: '上上 · 反客为主', shangji: '上吉 · 识破迷局', zhongping: '中平 · 小胜带伤', zhongxia: '中下 · 打草惊蛇', xiaping: '下平 · 折财损寿', xiaxia: '下下 · 坠局得线' };
  const gradeName = gradeNameMap[gradeKey];
  let title = '', text = '';
  let injDays = 0;

  if (gradeKey === 'shangshang'){
    title = '你把局做成了别人的坟';
    if (state.truthId === 'jia') text = '你装作吃了诱饵，比约定早一步踏进涧里，却踩的是阳气未泄、阵纹未合的生门。午时阳气烧到最旺的一瞬，周师兄按老规矩来“收阵”，反被他自己画下的锁阳困阵锁在了东南第三块青石前。人赃并获，名册、阵砂、邀人签条一样不少。你第一次看清了“宗门养资粮”四个字背后的血色。';
    if (state.truthId === 'yi') text = '你没有拆穿周师兄，反而把包药纸的纸屑推到他眼前。他看完脸色发青，当场跟你站到了一边。你们将计就计给百草堂递了假消息，说“货已到手，今夜送到后巷”。掌柜亲自提着朱砂匣来验货时，等他的不只有你们，还有被你提前请来的两名外门执事。柜台下那本账，一页都没来得及烧。';
    if (state.truthId === 'bing') text = '你故意放出话去：“午时一到，准来涧底采草。”老樵夫以为你这条鱼咬死了钩，午时正提着灯笼守在阵眼旁等你“阳气灌顶”。可你比他还早一步藏在石拱阴影里——日头最正的那一刻，你想通了“午时阳气既能养阵、也能冲阵”，用尽全力震碎了他压在阵眼上的引符。他几十年的“山神规矩”，在光天化日下被冲得干干净净。';
  } else if (gradeKey === 'shangji'){
    title = '局破了，但收网差了一寸';
    if (strategyKey === 'jiang' && !inNoon) text = '你看穿了是谁在设局，也提前到了断魂涧。可惜计谋落成时已是 ' + formatTime(finishMin).clock + '，午时的阳气早偏了——锁阳阵没了天时，威力泄去七成。你拼着挨了一下冲出阵外，做局者见势不妙遁入深山，只丢下一角阵图和满地来不及收的朱砂。';
    else text = '你认准了做局的人，也抢在了前头。对方察觉不对提前收手，你保住了性命和洞府里的东西，顺手扯下了他的一角衣襟、半本账页。主谋未落网，但“这局想吃你”这件事，你已经看明白了。';
    if (supportedCount < 3) text += '（证据只有 ' + supportedCount + ' / 3 格钉死——差了一口气，只落在上吉。）';
  } else if (gradeKey === 'zhongping'){
    title = '看对了人，没算尽手段';
    state.stats.hp = clamp(state.stats.hp - 15, 15, 100); state.stats.sp = clamp(state.stats.sp - 10, 0, 100);
    text = '你猜中了想害你的人，却把他真正的后手想简单了。一番交锋你虽脱出身来，仍被震得气血翻涌。你退到安全处复盘，把交手时看到的破绽一条条补进了线索册——下一回再遇上，就不只是“惨胜”了。';
  } else if (gradeKey === 'zhongxia'){
    title = '方向没错，招出早了';
    state.stats.sp = clamp(state.stats.sp - 18, 0, 100);
    state.totalMinutes += 120;
    injDays = V08_INJURY_DAYS.zhongxia;
    text = '你的论断七七八八是对的，只是这一计使得太直、太早。对方闻到了风声，当天夜里就把痕迹抹了个干净，反放出话来说你“外门弟子癔症缠身，污蔑同门”。这一折腾又耗去两个时辰（+120 分钟），你还被对方临走前一掌拍得气血翻腾——你没有白吃亏：收拾残局时，你捡到/听到了一条原本没注意到的线索。';
  } else if (gradeKey === 'xiaping'){
    title = backfire ? '借刀杀人，刀反噬了自己' : '认错了人，替别人挡了刀';
    state.stats.hp = clamp(state.stats.hp - 25, 15, 100);
    injDays = V08_INJURY_DAYS.xiaping;
    if (backfire){
      text = '你指错了做局的人，还把执法堂的长老请来当你的刀。执法堂一查，你递上去的“证据”桩桩对不上人——反把你的诬告记进了卷宗。真正的做局者躲在暗处，看着你被执法堂的执事当众训诫、记过、罚了灵钱，连个照面都没露。你带着一身伤回到住处，越想越咽不下这口气。';
      v08JusticeBackfire();
    } else {
      text = '你把自己的论断当成了铁案，照着错的做局对象扑了过去。真正的做局者躲在暗处，看着你撞进别人布好的局里，顺手又推了你一把。你虽靠着最后一口气退回山门，但这一伤一吓，元气大损。躺回床上时，你忽然想起一条被你忽略了的线索。';
    }
  } else {
    title = '局吃了你一口，你也咬下它一块肉';
    state.stats.hp = 15; state.stats.mp = 5; state.stats.sp = 10;
    state.totalMinutes += 240;
    injDays = V08_INJURY_DAYS.xiaxia;
    text = '非是绝地的失手，只让你吃了大亏、没要你的命——你怀里的替死木符“咔”地碎成两半，把你从鬼门关拉了回来。你在山神庙后昏睡了两个时辰（+240 分钟），气血修为都跌到谷底。可越是疼，记忆越是清楚：你昏死前看见的那一角真相，比十句好话都管用。';
  }

  if (injDays > 0) v08ApplyInjury(injDays, '主案立论失手（' + gradeName + '）');

  // 线索奖惩（与 v0.5 相同）
  const newClues = [];
  if (gradeKey === 'zhongxia' || gradeKey === 'xiaping' || gradeKey === 'zhongping' || gradeKey === 'xiaxia'){
    const Tc = T.clues.filter(function(id){ return state.clues.indexOf(id) < 0; });
    const takeN = (gradeKey === 'xiaxia') ? 2 : 1;
    for (let i = 0; i < takeN && i < Tc.length; i++){ state.clues.push(Tc[i]); newClues.push(Tc[i]); }
    if (state.clues.indexOf('fail_insight') < 0){ state.clues.push('fail_insight'); newClues.push('fail_insight'); }
  }

  const rewardText = [];
  if (gradeKey === 'shangshang' || gradeKey === 'shangji'){
    const gain = gradeKey === 'shangshang' ? 40 : 18;
    const key = (state.truthId === 'jia') ? 'fu' : (state.truthId === 'yi' ? 'jian' : 'nong');
    const bk = state.baiyi[key];
    if (bk && bk.lv >= 0){
      bk.pts += gain;
      while (bk.pts >= 100 && bk.lv < 4){ bk.pts -= 100; bk.lv += 1; if (bk.lv >= 4){ bk.pts = 100; bk.certified = true; } }
      rewardText.push('案件复盘感悟：' + BAIYI_DEF.find(function(b){ return b.key === key; }).name + '艺熟练度 +' + gain + '（含跨级感悟）');
    }
    state.title = (gradeKey === 'shangshang') ? '断魂执棋人' : '识局者';
    rewardText.push('获得称号：' + state.title);
    if (!state.usedTa){ state.title = '老龟失业了'; rewardText.push('全程未用推演台即破上局 → 额外获得称号「老龟失业了」！'); }
  }

  state.caseResolved = true;
  state.caseResult = { gradeName: gradeName, title: title };

  // 主线资粮入账（v0.5 的 p8b 包装逻辑内联进来）
  let juAdd = 0, jingAdd = 0, moneyAdd = 0, progAddP = 0, label = '';
  if (gradeKey === 'shangshang'){ juAdd = 60; jingAdd = 15; moneyAdd = 24; progAddP = 35; label = '上上大吉 · 把局做成别人的坟'; }
  else if (gradeKey === 'shangji'){ juAdd = 40; jingAdd = 10; moneyAdd = 16; progAddP = 25; label = '上吉破局 · 截下散局资粮'; }
  else if (gradeKey === 'zhongping'){ juAdd = 18; jingAdd = 5; moneyAdd = 8; progAddP = 12; label = '中平小胜 · 顺手撕下一块肉'; }
  let currencyBanner = '';
  if (juAdd > 0){
    state.cult.ju += juAdd; state.cult.totalJuEarned += juAdd;
    state.cult.jing += jingAdd; state.cult.totalJingEarned += jingAdd;
    const oldRP = state.cult.layerProgress;
    if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + progAddP * linggenCultMult());
    const realRP = Math.round((state.cult.layerProgress - oldRP) * 10) / 10;
    state.money = (state.money || 0) + moneyAdd;
    state.cult.brokenCount += 1;
    cultLog('断魂涧第' + state.caseNum + '局破局得资粮：局源 +' + juAdd + '、清修 +' + jingAdd + '、灵钱 +' + moneyAdd);
    currencyBanner = '<div class="dark-box" style="margin-top:8px;border-color:#f0cd7d;background:rgba(217,181,108,.1);">' +
      '<p style="color:#f0cd7d;"><b>【主线资粮入账 · ' + label + '】</b></p>' +
      '<p>你把做局者攒下来吃人的资粮池掀了个底朝天，按<b>五成（50%）安全份额</b>收入囊中：<b>局源资粮 +' + juAdd + '</b>（突破关卡必需的五成硬通货）<br>当场吞炼其局底灵髓：修为进度 <b>+' + realRP + '%</b>　· 清修资粮 +' + jingAdd + '、灵钱 +' + moneyAdd + '。<br>当前局源资粮存量：<b style="color:#ffe6a3;">' + state.cult.ju + '</b>（按 <b>6</b> 查看修行与冲关）</p></div>';
  }

  const fTime = formatTime(state.totalMinutes);
  const revealHtml = (gradeKey === 'shangshang')
    ? '<div class="dark-box" style="border-color:#8fd0a5;"><p style="color:#8fd0a5;"><b>本轮真相揭晓（第' + state.caseNum + ' 局 · 真相' + T.code + '）：' + T.titleTruth + '</b></p><p>' + T.clues.slice(0, 4).map(function(id){ return '· ' + CLUES[id].title; }).join('　') + '</p></div>'
    : '<p class="muted">系统未判你立论当场对错，结果已在行动中显现。真相仍未完全揭开——你可以继续搜证、补充证据后再次立论，或选择「重开一局新案」体验另一套真相。</p>';

  // 证据上槽核对框
  const evNames = { who: '谁', want: '图什么', how: '手法' };
  const evRow = ['who', 'want', 'how'].map(function(slot){
    const key = state.deduction[v08EvKeyOf(slot)] || '';
    if (!key) return evNames[slot] + '：未上槽';
    const supported = (slot === 'who' ? evWho : (slot === 'want' ? evWant : evHow)).supported;
    const cname = (CLUES[key] && CLUES[key].title) || key;
    return evNames[slot] + '：' + cname + (supported ? ' ✓' : ' ✗（不支持）');
  }).join('　｜　');
  const evBox = '<div class="dark-box" style="font-size:12px;"><p style="margin:0;color:#8fd3de;"><b>证据上槽核对：</b>' + evRow + '</p>' +
    (placedAny ? '' : '<p class="muted" style="margin:4px 0 0;">（三格全空 → 结果封顶「中平」）</p>') + '</div>';

  let html = '<h2>' + gradeName + '｜' + title + '</h2>' +
    '<p class="muted">施行计策：' + (strategyKey === 'jiang' ? '将计就计' : (strategyKey === 'jie' ? '借刀' : '反间联手')) +
    '　实际入阵/结算时刻：第' + fTime.day + '日 ' + fTime.shichen + ' ' + fTime.clock + '　<span class="tag ' + (inNoon ? 'warn' : 'ok') + '">' + (inNoon ? '午时阳气窗口内' : '非午时窗口（阳气强度约 ' + noonStrengthLabel(finishMin) + '）') + '</span></p>' +
    (capNote ? '<div class="dark-box" style="border-color:#e8c26a;"><p style="margin:0;color:#e8c26a;"><b>' + capNote + '</b></p></div>' : '') +
    '<div class="dark-box"><p style="font-size:14px;line-height:1.95;">' + text + '</p></div>' + revealHtml + evBox + currencyBanner;
  if (injDays > 0) html += '<div class="dark-box" style="border-color:#f08a78;"><p style="margin:0;color:#f08a78;"><b>【代价 · 养伤 ' + injDays + ' 日】</b>中下 15 / 下平 45 / 下下 90。伤愈前不可查探、反设局、谋人、主案立论或冲关（按 6 →「修行冲关」可卧床静养快进）。</p></div>';
  if (rewardText.length) html += '<h4>结算所得</h4><div class="dark-box">' + rewardText.map(function(s){ return '<p>· ' + s + '</p>'; }).join('') + '</div>';
  if (newClues.length) html += '<h4>吃亏换来的新线索</h4><div class="dark-box">' + newClues.map(function(id){ return '<p>· <b style="color:#d9b56c;">' + CLUES[id].title + '</b>：' + CLUES[id].text.slice(0, 60) + '……</p>'; }).join('') + '</div>';
  html += '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;">' +
    '<button class="btn lg" id="plotCont">继续留在本局搜证</button>' +
    '<button class="btn gold lg" id="plotNext">重开一局新案（换一套真相，保留修为与百艺）</button>' +
    '</div>';
  html += applyPlotItemSynergy(strategyKey, gradeKey);

  checkMainlineDeadlines();
  renderHUD();
  openModal('result', html, function(){
    document.getElementById('plotCont').addEventListener('click', function(){ closeModal(true); renderAllUI(); });
    document.getElementById('plotNext').addEventListener('click', function(){ closeModal(true); startNextCase(); });
  });
};
