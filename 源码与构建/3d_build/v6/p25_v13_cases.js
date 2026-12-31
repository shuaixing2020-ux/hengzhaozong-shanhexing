/* =========================================================
   v1.3 野境 · 人物志 · 七处镇眼 · 模块 D：两桩新主案引擎（证据上槽 / 指错封顶 / 养伤天数 / 内情复盘）
   ========================================================= */

const V13_GRADE = {
  shangshang: { name: '上上 · 反客为主', color: '#f0cd7d' },
  shangji:    { name: '上吉 · 识破设局', color: '#8fd0a5' },
  zhongping:  { name: '中平 · 险中取利', color: '#e8c26a' },
  zhongxia:   { name: '中下 · 打草惊蛇', color: '#e8a06a' },
  xiaping:    { name: '下平 · 引来反查', color: '#f08a78' }
};
const V13_STRAT_NAME = { jiang: '将计就计', jie: '借刀', lian: '反间' };
const V13_INJURY_DAYS_V13 = { zhongxia: 15, xiaping: 45 };

function v13CulpritOf(cid){
  const c = V13_CASES[cid], cs = v13EnsureState().cases[cid];
  for (let i = 0; i < c.culprits.length; i++) if (c.culprits[i].id === cs.truthId) return c.culprits[i];
  return c.culprits[0];
}
function v13FoundClues(cid){
  const cs = v13EnsureState().cases[cid];
  return v13CulpritOf(cid).clues.filter(function(cl){ return cs.found[cl.id]; });
}
function v13SlotName(s){ return s === 'who' ? '谁' : (s === 'want' ? '图什么' : (s === 'how' ? '手法' : '误导')); }

/* 进入某地/点某人时：七眼线索 + 在办主案的线索自动入卷 */
function v13OnVisitInteract(info, fromAction){
  if (!info || !info.id) return '';
  const v = v13EnsureState();
  const msgs = [];
  Object.keys(V13_EYES).forEach(function(k){
    const e = V13_EYES[k];
    if (e.src && e.src === info.id){
      if (v13NoteEye(k, true)) msgs.push('【七眼线索 ' + v13EyeCount() + '/7】' + e.name);
    }
  });
  V13_CASE_ORDER.forEach(function(cid){
    const c = V13_CASES[cid], cs = v.cases[cid];
    if (!cs || cs.status !== 'open') return;
    if (state.realmIdx < c.realmMin) return;
    const cu = v13CulpritOf(cid);
    cu.clues.forEach(function(cl){
      if (cl.src === info.id && !cs.found[cl.id] && !(typeof v15IsGrudge === 'function' && v15IsGrudge(info.id))){
        cs.found[cl.id] = true;
        msgs.push('【' + c.no + ' · 线索】' + cl.title);
        try { toast('录得线索：' + cl.title + '（卷宗 → ' + c.no + '「' + c.title + '」）', true); } catch (e) {}
      }
    });
  });
  return msgs.join('；');
}

/* ---------------- 卷宗页 ---------------- */
function v13CasePageHtml(cid){
  const c = V13_CASES[cid], cs = v13EnsureState().cases[cid];
  const cu = v13CulpritOf(cid);
  const j = cs.judge;
  const found = v13FoundClues(cid);
  const locked = state.realmIdx < c.realmMin;
  let h = '<div class="cb-head"><div class="cb-title">' + c.no + ' · ' + c.title + '</div><div class="cb-meta">衡照宗案牍 · 事发地 <b style="color:#f0cd7d;">' + c.placeTxt + '</b> · 须 <b>' + c.realmTxt + '</b> 方可插手</div></div>';
  h += '<div class="dark-box" style="margin-bottom:8px;"><p style="margin:0;font-size:13px;line-height:1.85;">' + c.intro + '</p></div>';
  if (locked){
    h += '<div class="dark-box" style="border-color:rgba(232,194,106,.55);"><p style="margin:0;color:#e8c26a;"><b>道行未到：</b>此案须「' + c.realmTxt + '」方能插手——先把修为提上来，这桩案子会在卷宗里等你。</p></div>';
    return h;
  }
  if (cs.status === 'void'){
    h += '<div class="dark-box" style="border-color:rgba(240,138,120,.6);"><p style="margin:0;color:#f08a78;"><b>本案已作废 · 真凶得手</b></p><p style="margin:6px 0 0;font-size:12.5px;line-height:1.8;">两次指错主谋，' + cu.name + '把该销的账销尽、该走的人送走——此案再无翻案余地。' + (cu.voidLine || '') + '</p></div>';
    h += v13ClueListHtml(found, true);
    if (typeof v15RestartBtnHtml === 'function') h += v15RestartBtnHtml(cid);
    return h;
  }
  if (cs.status === 'solved'){
    const g = V13_GRADE[cs.grade] || { name: '已结', color: '#8fd0a5' };
    h += '<div class="dark-box" style="border-color:' + g.color + ';"><p style="margin:0;color:' + g.color + ';"><b>已结案 · ' + g.name + '</b>（第 ' + cs.attempts + ' 次呈案）</p><p style="margin:6px 0 0;font-size:12.5px;line-height:1.8;">' + cu.truthLine + '</p></div>';
    h += v13ClueListHtml(found, true);
    return h;
  }
  h += '<div class="cb-cols" style="margin-top:8px;">';
  h += '<div class="dark-box cb-col-l" style="margin:0;">' + v13ClueListHtml(found, false) +
    '' + (c.clueTip || '<p class="muted" style="font-size:11px;margin:8px 0 0;line-height:1.7;">线索从「点人、点物、勘验特写」里来：查探地火井、金髓崖、老松钉、沉钟、残炉、水井、照心壁，或找相应的人说话（吴二、邋遢张、阿芷、老聂、阿湄、小满、半聋老头……）。找不到就去这几个地方多转转。</p>') + '</div>';
  // 右：研判 + 证据上槽 + 定计
  const optHtml = function(list, cur){
    return list.map(function(o){ return '<option value="' + o.v + '"' + (o.v === cur ? ' selected' : '') + '>' + o.t + '</option>'; }).join('');
  };
  const evOpt = function(slot, cur){
    let o = '<option value="">— 未放证据 —</option>';
    found.forEach(function(cl){
      o += '<option value="' + cl.id + '"' + (cl.id === cur ? ' selected' : '') + '>' + cl.title + '</option>';
    });
    return o;
  };
  const jComplete = !!(j.who && j.want && j.how);
  let r = '<div class="dark-box cb-col-r" style="margin:0;">';
  r += '<div class="cb-step-t" style="margin-top:0;">第一步 · 立三格研判 <span>谁 · 图什么 · 手法（' + (jComplete ? '已立全 ✓' : '未立全') + '）</span></div>';
  r += '<div class="cb-grid3" style="margin-bottom:6px;">' +
    '<div><div class="cb-lbl">谁（主谋 / 得利者）</div><select class="sel" id="v13Who" style="font-size:12px;padding:5px;">' + optHtml(c.whoOpts, j.who) + '</select></div>' +
    '<div><div class="cb-lbl">图什么（动机）</div><select class="sel" id="v13Want" style="font-size:12px;padding:5px;">' + optHtml(c.wantOpts || V13_CASE_WANT, j.want) + '</select></div>' +
    '<div><div class="cb-lbl">用什么手段（手法）</div><select class="sel" id="v13How" style="font-size:12px;padding:5px;">' + optHtml(c.howOpts || V13_CASE_HOW, j.how) + '</select></div>' +
    '</div>';
  r += '<div class="cb-step-t" style="margin-top:8px;">第二步 · 证据上槽 <span>每格选一条支持它的线索（已得线索 ' + found.length + ' 条）</span></div>';
  r += '<div class="cb-grid3" style="margin-bottom:4px;">' +
    '<div><div class="cb-lbl">「谁」的证据</div><select class="sel" id="v13EvWho" style="font-size:11.5px;padding:5px;">' + evOpt('who', j.evWho) + '</select></div>' +
    '<div><div class="cb-lbl">「图什么」的证据</div><select class="sel" id="v13EvWant" style="font-size:11.5px;padding:5px;">' + evOpt('want', j.evWant) + '</select></div>' +
    '<div><div class="cb-lbl">「手法」的证据</div><select class="sel" id="v13EvHow" style="font-size:11.5px;padding:5px;">' + evOpt('how', j.evHow) + '</select></div>' +
    '</div>';
  r += '<p class="muted" style="margin:5px 0 0;font-size:11px;line-height:1.7;">规则：猜对且证据支持 → 该格拿满分；猜对没证据 → 只拿三分之一；证据不足或全无证据 → 封顶「中平」，只结案领一半灵钱与第一件主物、不记局源与修为进度；「谁」指错 → 封顶「中下」（养伤 15 日，无所得）；两次指错主谋 → 真凶得手、本案作废；「谁」指错还选「借刀」→ 直接「下平」（养伤 45 日 + 执法堂反查）。线索里未必条条可靠，拿不准的别上槽。</p>';
  r += '<div class="cb-step-t" style="margin-top:8px;">第三步 · 定计呈案 <span>' + (c.planMode ? '自拼计策：诱饵 · 放给谁 · 时机（零件随局谱解锁）' : '选一套计策施行') + '</span></div>';
  if (c.planMode && typeof v15PlanUiHtml === 'function'){
    r += v15PlanUiHtml(c, j);
  } else {
  V13_CASE_STRATS.forEach(function(st){
    r += '<div class="cb-opline" data-detail="' + escAttr(st.d + '（计策：' + st.name + '）') + '" style="margin-bottom:5px;">' +
      '<div style="flex:1;min-width:0;"><b style="font-size:12.5px;color:#f0cd7d;">' + st.name + '</b><div class="muted" style="font-size:11px;">' + st.d + '</div></div>' +
      '<button class="btn sm gold" data-v13submit="' + st.k + '">呈案 · ' + V13_STRAT_NAME[st.k] + '</button></div>';
  });
  }
  r += '<p class="muted" id="v13CaseMsg" style="margin:6px 0 0;font-size:11.5px;color:#e8c26a;">' + (cs.attempts ? '此前已呈案 ' + cs.attempts + ' 次（重试结案，所得减半）。' : '呈案之后才见真章——不判对错，行动见分晓。') + '</p>';
  r += '</div>';
  h += r + '</div>';
  return h;
}
function v13ClueListHtml(found, plain){
  let h = '<div class="cb-step-t" style="margin-top:0;">已录线索 <span>' + found.length + ' 条</span></div>';
  if (!found.length) return h + '<p class="muted" style="margin:0;">卷宗还空着。先去案发地转一圈——点人、点物、开勘验特写，线索自会入卷。</p>';
  h += '<div style="max-height:300px;overflow-y:auto;">';
  found.forEach(function(cl, i){
    h += '<p style="margin:4px 0;font-size:12px;line-height:1.65;">' + (i + 1) + '. <b style="color:#f0cd7d;">' + cl.title + '</b><br/>' + cl.text + '</p>';
  });
  h += '</div>';
  return h;
}

function v13OpenCase(cid){
  const c = V13_CASES[cid]; if (!c) return;
  const v = v13EnsureState();
  const prevScroll = (document.getElementById('modalBox') || {}).scrollTop || 0;
  let dir = '<div class="cb-dir"><div class="cb-dir-h">山河要案<span>v1.3</span></div>';
  V13_CASE_ORDER.forEach(function(x){
    const cc = V13_CASES[x], cs = v.cases[x];
    const meta = cs.status === 'solved' ? '已结' : (cs.status === 'void' ? '已作废 · 真凶得手' : (state.realmIdx >= cc.realmMin ? '在办 · 线索 ' + Object.keys(cs.found).length : '道行未到'));
    dir += '<button class="cb-dir-item' + (x === cid ? ' active' : '') + (cs.status === 'solved' ? ' done' : '') + '" data-v13case="' + x + '"><b>' + cc.no + ' · ' + cc.title + '</b><span class="cb-dir-meta">' + meta + '</span></button>';
  });
  dir += '</div>';
  const html = '<h2>卷宗 · ' + c.no + '「' + c.title + '」</h2>' +
    '<p class="muted" style="margin:0 0 10px;">与主案、机缘同一套卷宗规矩：<b>查探验明 → 立三格研判 → 证据上槽 → 定计呈案</b>。</p>' +
    '<div class="cb-wrap">' + dir + '<div class="cb-page">' + v13CasePageHtml(cid) + '</div></div>' +
    '<div style="text-align:right;margin-top:10px;"><button class="btn sm" id="v13CaseClose">收起卷宗</button></div>';
  openModal('casebook', html, function(){
    const mb = document.getElementById('modalBox');
    mb.className = 'modal wide';
    if (prevScroll) mb.scrollTop = prevScroll;
    const closeB = document.getElementById('v13CaseClose');
    if (closeB) closeB.addEventListener('click', function(){ closeModal(); });
    const cs = state.v13.cases[cid], j = cs.judge;
    const bindSel = function(id, key){
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', function(e){ j[key] = e.target.value; v13OpenCase(cid); });
    };
    bindSel('v13Who', 'who'); bindSel('v13Want', 'want'); bindSel('v13How', 'how');
    bindSel('v13EvWho', 'evWho'); bindSel('v13EvWant', 'evWant'); bindSel('v13EvHow', 'evHow');
    if (typeof v15BindPlanEvents === 'function') { try { v15BindPlanEvents(cid); } catch (e) {} }
    document.querySelectorAll('[data-v13submit]').forEach(function(b){
      b.addEventListener('click', function(){ v13SubmitCase(cid, b.getAttribute('data-v13submit')); });
    });
  });
}

/* ---------------- 结算 ---------------- */
function v13CapGrade(gk, cap){
  const order = ['zhongxia', 'zhongping', 'shangji', 'shangshang'];
  const a = order.indexOf(gk), b = order.indexOf(cap);
  if (a < 0 || b < 0) return gk;
  return a > b ? cap : gk;
}
function v13EvalCase(cid, strategy){
  const c = V13_CASES[cid], cs = v13EnsureState().cases[cid];
  const cu = v13CulpritOf(cid);
  const j = cs.judge || {};
  const found = v13FoundClues(cid);
  const evOk = function(slot, evId){
    if (!evId) return false;
    for (let i = 0; i < found.length; i++) if (found[i].id === evId) return found[i].slot === slot;
    return false;
  };
  const whoOk = j.who === cu.id, wantOk = j.want === cu.want, howOk = j.how === cu.how;
  const evWho = evOk('who', j.evWho), evWant = evOk('want', j.evWant), evHow = evOk('how', j.evHow);
  const anyEv = !!(j.evWho || j.evWant || j.evHow);
  const score = (whoOk ? (evWho ? 1 : 0.33) : 0) + (wantOk ? (evWant ? 1 : 0.33) : 0) + (howOk ? (evHow ? 1 : 0.33) : 0);
  const planMode = !!c.planMode;
  const planRes = planMode ? v15EvalPlan(cu, j.plan) : null;
  let gk, stratNote = '';
  if (whoOk){
    if (!anyEv) gk = 'zhongping';
    else if (score >= 2.9) gk = 'shangshang';
    else if (score >= 2.0) gk = 'shangji';
    else gk = 'zhongping';
    if (planMode){
      if (planRes.score <= 1){ gk = v13CapGrade(gk, 'zhongping'); stratNote = '计策三格只对一格，天时地利都没踩上——再好的局也只落个中平。'; }
      else if (planRes.score === 2){ gk = v13CapGrade(gk, 'shangji'); stratNote = '计策三格对了两格，还差一处没算到——最高只得上吉。'; }
    } else if (strategy !== cu.best){
      const counter = (typeof V15_STRAT_COUNTER !== 'undefined') ? V15_STRAT_COUNTER[cu.best] : '';
      if (strategy === counter){ gk = 'zhongxia'; stratNote = '计策用反了——正撞在设局人算好的那一步上。'; }
      else { gk = v13CapGrade(gk, 'shangji'); stratNote = '计策不是此案最合手的一路——最高只得上吉。'; }
    }
  } else {
    gk = (strategy === 'jie') ? 'xiaping' : 'zhongxia';
  }
  const best = planMode ? (planRes.score === 3) : (strategy === cu.best && gk !== 'zhongxia');
  return { gk: gk, score: score, whoOk: whoOk, wantOk: wantOk, howOk: howOk, evWho: evWho, evWant: evWant, evHow: evHow, anyEv: anyEv, best: best, strat: strategy, cu: cu, plan: planRes, stratNote: stratNote };
}
function v13SubmitCase(cid, strategy){
  const c = V13_CASES[cid], cs = v13EnsureState().cases[cid];
  if (state.realmIdx < c.realmMin){ toast('道行未到，尚不能插手此案'); return; }
  if (cs.status === 'solved'){ toast('此案已结。'); return; }
  if (cs.status === 'void'){ toast('此案已作废——真凶已得手，只能重开一局另寻突破口。'); return; }
  const j = cs.judge || {};
  if (!j.who || !j.want || !j.how){ toast('请先立全三格研判：谁 · 图什么 · 手法'); return; }
  if (c.planMode && typeof v15PlanReady === 'function' && !v15PlanReady(j.plan)){ toast('请先把「诱饵 · 放给谁 · 时机」三格计策排好'); return; }
  const r = v13EvalCase(cid, c.planMode ? 'plan' : strategy);
  const cu = r.cu;
  cs.attempts = (cs.attempts || 0) + 1;
  const whoWrong = !r.whoOk;
  if (whoWrong) cs.wrongCount = (cs.wrongCount || 0) + 1;
  const voidNow = whoWrong && cs.wrongCount >= 2;
  const day = Math.floor(state.totalMinutes / 1440) + 1;
  let rw = null, head = '', body = '';
  if (r.gk === 'shangshang' || r.gk === 'shangji' || r.gk === 'zhongping'){
    cs.status = 'solved'; cs.grade = r.gk;
    const zeroEv = !(r.evWho || r.evWant || r.evHow);
    const mult = (cs.attempts > 1 ? 0.6 : 1) * (r.gk === 'shangshang' ? 1.2 : (r.gk === 'zhongping' ? 0.5 : 1));
    rw = v13ApplyReward(c, mult, r.gk === 'zhongping', zeroEv);
    body = '<p style="line-height:1.9;">' + cu.winText + '</p>';
    head = r.gk === 'shangshang' ? '三格全中、证据齐全——你把设局人的算盘整副端走，还倒客为主，把它的资粮吃干抹净。'
      : (r.gk === 'shangji' ? '主谋看对了，证据也上了槽，只是还差一两处火候没算尽。' : (r.anyEv ? (zeroEv ? '你猜中了主谋，也把线索填了上槽，可没有一条真能支持它——白忙一场，只算中平：案是结了，局源与修为进度分文不记。' : '人算看对了，可证据没能把三格撑满——只算中平：财货只落一半，局源与修为进度不记。') : '你空口猜中了主谋，却一条证据也没上槽——空口无凭，只算中平：案是结了，局源与修为进度分文不记。'));
    if (r.stratNote) head += ' ' + r.stratNote;
    v08AddGazette('第' + day + '日 · 邸报', '「' + c.no + ' · ' + c.title + '」告破：' + cu.name + '落入法网（' + V13_GRADE[r.gk].name + '）。照着修：真凶是被自己的贪心拖出来的。');
  } else {
    if (r.gk === 'xiaping'){
      v08ApplyInjury(V13_INJURY_DAYS_V13.xiaping, c.no + '「' + c.title + '」指错主谋还借刀：被执法堂反查（养伤 45 日）');
      state.money = Math.max(0, (state.money || 0) - 15);
      state.karma = (state.karma || 0) + 1;
      cultLog(c.no + '「' + c.title + '」呈案失手（下平）：执法堂反查，灵钱 −15、业力 +1、养伤 45 日');
      rw = { ju: 0, prog: 0, money: -15, itemsGot: [] };
      body = '<p style="line-height:1.9;">' + cu.failText + '</p>';
      head = '指错人还借执法堂的刀——执法堂反查下来，先罚的是你。';
      v08AddGazette('第' + day + '日 · 邸报', '「' + c.no + ' · ' + c.title + '」有人指错人还借执法堂的刀：执法堂反查下来，罚了 15 枚灵钱，记业力一桩，还白养了 45 日伤。');
    } else {
      v08ApplyInjury(V13_INJURY_DAYS_V13.zhongxia, c.no + '「' + c.title + '」' + (whoWrong ? '指错主谋' : '计策用反') + '（养伤 15 日）');
      cultLog(c.no + '「' + c.title + '」呈案失手（中下）：' + (whoWrong ? '指错主谋' : '计策用反') + '，养伤 15 日，一无所获');
      rw = { ju: 0, prog: 0, money: 0, itemsGot: [], zeroGain: true };
      body = '<p style="line-height:1.9;">' + cu.failText + '</p>';
      head = (whoWrong ? '指错了主谋' : '计策用反，打草惊蛇') + '——这一回一无所获，还白养 15 日伤。';
      v08AddGazette('第' + day + '日 · 邸报', '「' + c.no + ' · ' + c.title + '」有人' + (whoWrong ? '错点真凶' : '计策用反') + '：' + cu.name + '躲在暗处笑出了声。错点之人吃了 15 日养伤的苦头。');
    }
    if (voidNow){
      cs.status = 'void'; cs.grade = 'void';
      head = '真凶得手 · 本案作废';
      body += '<p style="line-height:1.9;color:#f08a78;"><b>第二次指错人：</b>' + cu.name + '已把该销的账销尽、该走的人送走——真凶得手，此案再无翻案余地，卷宗作废。</p>';
      v08AddGazette('第' + day + '日 · 邸报', '「' + c.no + ' · ' + c.title + '」两次错点真凶：' + cu.name + '从容脱身，人证物证一夜清空——此案作废，真凶得手。');
    }
  }
  if (typeof v15AfterCase === 'function'){ try { v15AfterCase(cid, r, whoWrong); } catch (e) { window.__v15AfterErr = String(e); } }
  v13CaseResultModal(cid, r, rw, head, body);
  try { renderAllUI(); } catch (e) {}
}

function v13ApplyReward(c, mult, firstMainItemOnly, zeroEv){
  const rr = c.reward;
  let ju = Math.round(rr.ju * mult);
  let prog = Math.round(rr.prog * mult * 10) / 10;
  if (zeroEv) prog = 0;
  // v1.5：中平（firstMainItemOnly=true）只结案——不记局源、不记修为进度，只落一半灵钱与第一件主物
  if (firstMainItemOnly) { ju = 0; prog = 0; }
  const money = Math.round(rr.money * mult);
  state.cult.ju = (state.cult.ju || 0) + ju;
  if (prog) state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + prog) * 10) / 10, 0, 100);
  state.money = (state.money || 0) + money;
  const got = [];
  (rr.items || []).forEach(function(it, i){
    if (firstMainItemOnly && i > 0) return;
    bagAdd(it[0], it[1]);
    got.push(ITEMS[it[0]].name + ' ×' + it[1]);
  });
  if (rr.eye) v13NoteEye(rr.eye, true);
  cultLog('主案「' + c.title + '」结案：局源 +' + ju + '、修为进度 +' + prog + '%' + (zeroEv ? '（零证据：不记进度）' : '') + '、灵钱 +' + money);
  return { ju: ju, prog: prog, money: money, itemsGot: got, eye: rr.eye || null };
}

function v13CaseResultModal(cid, r, rw, head, body){
  const c = V13_CASES[cid], g = V13_GRADE[r.gk], cu = r.cu;
  const cs = state.v13.cases[cid];
  const label = function(list, v){ for (let i = 0; i < list.length; i++) if (list[i].v === v) return list[i].t; return v || '（未选）'; };
  const j = cs.judge || {};
  let html = '<h2 style="color:' + g.color + ';">' + c.no + ' · ' + g.name + '</h2>';
  html += '<p class="muted" style="margin:0 0 8px;">' + head + '</p>';
  html += '<div class="dark-box"><p style="font-size:13.5px;line-height:1.9;">' + body + '</p></div>';
  html += '<div class="dark-box" style="border-color:rgba(143,208,165,.5);"><p style="margin:0;line-height:1.85;font-size:12.5px;"><b>【内情复盘】</b>真凶是「' + cu.name + '」——' + cu.truthLine + '</p></div>';
  let stratTxt;
  if (r.plan){
    const ptxt = (typeof v15PlanText === 'function') ? v15PlanText(cu, j.plan) : '';
    stratTxt = '自拼计策：' + ptxt + '（三格对 ' + r.plan.score + ' 格' + (r.best ? '，正合此案' : '，未全对') + '）';
  } else {
    stratTxt = '计策「' + (V13_STRAT_NAME[r.strat] || r.strat) + '」' + (r.best ? '（正合此案）' : (r.gk === 'zhongxia' ? '（计策用反）' : '（非最佳计策）'));
  }
  html += '<div class="dark-box"><p style="margin:0;font-size:12.5px;line-height:1.85;">你立下的研判：谁「' + label(c.whoOpts, j.who) + '」／图什么「' + label(c.wantOpts || V13_CASE_WANT, j.want) + '」／手法「' + label(c.howOpts || V13_CASE_HOW, j.how) + '」；' + stratTxt + '。<br/>' +
    '三格得分：谁 ' + (r.whoOk ? (r.evWho ? '对＋有证' : '对・无证') : '错') + '；图什么 ' + (r.wantOk ? (r.evWant ? '对＋有证' : '对・无证') : '错') + '；手法 ' + (r.howOk ? (r.evHow ? '对＋有证' : '对・无证') : '错') + '。</p></div>';
  if (rw){
    const lines = [];
    if (rw.ju) lines.push('局源 +' + rw.ju);
    if (rw.prog) lines.push('修为进度 +' + rw.prog + '%');
    if (rw.money > 0) lines.push('灵钱 +' + rw.money);
    if (rw.money < 0) lines.push('灵钱 ' + rw.money);
    if (rw.itemsGot && rw.itemsGot.length) lines.push('得物：' + rw.itemsGot.join('、'));
    if (rw.eye) lines.push('七眼图残（' + V13_EYES[rw.eye].name + '）');
    if (rw.zeroGain) lines.push('无所得——指错主谋不给任何收益');
    if (r.gk === 'zhongping') lines.push('<b style="color:#e8c26a;">中平只结案：不记局源、不记修为进度</b>');
    if (r.gk === 'zhongxia' || r.gk === 'xiaping') lines.push('<b style="color:#f08a78;">养伤 ' + (r.gk === 'xiaping' ? 45 : 15) + ' 日</b>（伤愈前不可查探、反设局、冲关）' + (r.gk === 'xiaping' ? '，业力 +1' : ''));
    html += '<div class="dark-box" style="border-color:rgba(240,205,125,.6);"><p style="margin:0;font-size:13px;line-height:1.9;"><b>结算：</b>' + lines.join('　·　') + '</p></div>';
  }
  if (cs.status === 'void'){
    html += '<p class="muted" style="font-size:12px;color:#f08a78;">本案已作废：真凶得手，卷宗封存——只能重开一局（换一套真相，+3 日）另寻突破口。</p>';
  } else if (cs.status !== 'solved'){
    html += '<p class="muted" style="font-size:12px;">此案未结——养好伤后可回卷宗重立案再呈（所得减半）' + (cs.wrongCount ? '；已指错主谋 ' + cs.wrongCount + ' 次，再指错一次，真凶得手、本案作废' : '') + '。</p>';
  }
  html += '<div style="text-align:right;margin-top:12px;"><button class="btn gold lg" id="v13CaseResultOk">收起</button></div>';
  openModal('result', html, function(){
    const b = document.getElementById('v13CaseResultOk');
    if (b) b.addEventListener('click', function(){ closeModal(); });
  });
}

/* ---------------- 卷宗目录注入两桩新案 ---------------- */
const _v13BaseCaseDirHtml = v11CaseDirHtml;
v11CaseDirHtml = function(){
  let h = _v13BaseCaseDirHtml();
  const v = (typeof state !== 'undefined' && state.v13) ? state.v13 : { cases: {} };
  let ins = '<div class="cb-dir-sub">山河要案 · 筑基 / 紫府</div>';
  V13_CASE_ORDER.forEach(function(cid){
    const c = V13_CASES[cid], cs = (v.cases && v.cases[cid]) || { status: 'open', found: {} };
    let meta;
    if (cs.status === 'solved') meta = (V13_GRADE[cs.grade] ? V13_GRADE[cs.grade].name.split(' ')[0] : '已结') + '已结';
    else if (cs.status === 'void') meta = '已作废 · 真凶得手';
    else if (state.realmIdx >= c.realmMin) meta = '线索 ' + Object.keys(cs.found || {}).length + (state.cult && v08IsInjured && v08IsInjured() ? ' · 养伤中' : '');
    else meta = '道行未到（需' + c.realmTxt + '）';
    ins += '<button class="cb-dir-item' + (cs.status === 'solved' ? ' done' : '') + '" data-v13case="' + cid + '"><b>' + c.no + ' · ' + c.title + '</b><span class="cb-dir-meta">' + meta + '</span></button>';
  });
  return h.replace(/<\/div>$/, ins + '</div>');
};
