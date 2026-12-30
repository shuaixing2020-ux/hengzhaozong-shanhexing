/* =========================================================
   v1.1 之一：卷宗合册 —— 主案与机缘合成一种卷宗、一套操作
   - 左侧卷宗目录（主案 + 机缘风声在榜 / 已了结），右侧统一卷宗页：
     案情 → 线索 → 三步研判（谁 / 图什么 / 手法）→ 证据上槽 → 反设局施行
   - 主案沿用 #dWho/#dWant/#dHow + #dEv* + [data-runplot]
   - 机缘沿用 #odWho/#odWant/#odHow + #odEv* + [data-oprun]（旧入口/旧测试全部兼容）
   - 统一入口：openCaseBook(kind, uid)；openCluesModal / openDeduceModal / openOppDetailModal 均转到这里
   ========================================================= */
let _v11CaseSel = { kind: 'main', uid: null };
let _v11CaseMsg = '';

function v11CasePickOpp(opp){ return opp ? { kind: 'opp', uid: opp.uid } : null; }

function v11CaseResolveSel(kind, uid){
  if (kind === 'main') return { kind: 'main', uid: null };
  if (kind === 'opp' && uid && getOppObj(uid)) return { kind: 'opp', uid: uid };
  if (kind === 'opps' || kind === undefined){
    if (_v11CaseSel.kind === 'opp' && _v11CaseSel.uid && getOppObj(_v11CaseSel.uid) && getOppObj(_v11CaseSel.uid).status === 'open') return _v11CaseSel;
    const firstOpen = state.opps.filter(function(o){ return o.status === 'open'; })[0];
    if (firstOpen) return { kind: 'opp', uid: firstOpen.uid };
    return { kind: 'main', uid: null };
  }
  if (_v11CaseSel.kind === 'main') return _v11CaseSel;
  return { kind: 'main', uid: null };
}

/* ---------------- 左侧卷宗目录 ---------------- */
function v11CaseDirHtml(){
  const openOpps = state.opps.filter(function(o){ return o.status === 'open'; });
  const closedOpps = state.opps.filter(function(o){ return o.status !== 'open'; });
  const isMain = _v11CaseSel.kind === 'main';
  let h = '<div class="cb-dir">';
  h += '<div class="cb-dir-h">卷宗目录<span>案牍合册</span></div>';
  h += '<div class="cb-dir-sub">主案</div>';
  h += '<button class="cb-dir-item' + (isMain ? ' active' : '') + '" data-cb-main="1">' +
    '<b>断魂涧三阴草案</b><span class="cb-dir-meta">线索 ' + state.clues.length + ' 条' + (state.caseResult ? ' · ' + state.caseResult.gradeName.split(' ')[0] + '已结' : ' · 未结') + '</span></button>';
  h += '<div class="cb-dir-sub">机缘风声 · 在榜 ' + openOpps.length + '</div>';
  if (!openOpps.length){
    h += '<div class="cb-dir-empty">眼下没有新的风声。随着时间推移，山下会再传来消息。</div>';
  } else {
    openOpps.slice(0, 12).forEach(function(o){
      const sel = (_v11CaseSel.kind === 'opp' && _v11CaseSel.uid === o.uid);
      h += '<button class="cb-dir-item' + (sel ? ' active' : '') + '" data-opp-detail="' + o.uid + '">' +
        '<b>' + o.title + '</b><span class="cb-dir-meta">' + o.tag + ' · 线索 ' + (o.foundIdx.length + o.extraClues.length) + '</span></button>';
    });
  }
  if (closedOpps.length){
    h += '<div class="cb-dir-sub">已了结 · ' + closedOpps.length + '</div>';
    closedOpps.slice(0, 8).forEach(function(o){
      const sel = (_v11CaseSel.kind === 'opp' && _v11CaseSel.uid === o.uid);
      h += '<button class="cb-dir-item done' + (sel ? ' active' : '') + '" data-opp-detail="' + o.uid + '">' +
        '<b>' + o.title + '</b><span class="cb-dir-meta">' + (o.status === 'declined' ? '已回绝' : (o.status === 'expired' ? '风声已过' : '已了结')) + '</span></button>';
    });
  }
  h += '</div>';
  return h;
}

/* ---------------- 统一卷宗页：页头（两种卷宗共用） ---------------- */
function v11CaseHeaderHtml(title, meta, intro){
  let h = '<div class="cb-head"><div class="cb-title">' + title + '</div><div class="cb-meta">' + meta + '</div></div>';
  h += '<div class="dark-box" style="margin-bottom:8px;"><p style="margin:0;font-size:13px;line-height:1.85;">' + intro + '</p></div>';
  if (_v11CaseMsg) h += '<div class="dark-box" style="margin-bottom:8px;border-color:rgba(143,208,165,.4);"><p style="margin:0;font-size:12.5px;line-height:1.8;">' + _v11CaseMsg + '</p></div>';
  return h;
}

/* ---------------- 统一卷宗页：步骤二「研判立论 + 证据上槽」（两种卷宗共用同一模板） ---------------- */
function v11CaseVerdictBlockHtml(prefix, whoList, wantList, howList, cur, evList, evOpt, footNote){
  const optHtml = function(list, curV){
    return list.map(function(o){ return '<option value="' + o.v + '"' + (o.v === curV ? ' selected' : '') + '>' + o.t + '</option>'; }).join('');
  };
  const jComplete = !!(cur.who && cur.want && cur.how);
  let h = '<div class="cb-step-t">研判立论 <span>谁 · 图什么 · 手法（' + (jComplete ? '已立全 ✓' : '未立全') + '）</span></div>';
  h += '<div class="cb-grid3" style="margin-bottom:6px;">' +
    '<div><div class="cb-lbl">谁（主谋 / 得利者）</div><select class="sel" id="' + prefix + 'Who" style="font-size:12px;padding:5px;">' + optHtml(whoList, cur.who) + '</select></div>' +
    '<div><div class="cb-lbl">图什么（动机）</div><select class="sel" id="' + prefix + 'Want" style="font-size:12px;padding:5px;">' + optHtml(wantList, (cur.want || '')) + '</select></div>' +
    '<div><div class="cb-lbl">用什么手段（手法）</div><select class="sel" id="' + prefix + 'How" style="font-size:12px;padding:5px;">' + optHtml(howList, (cur.how || '')) + '</select></div>' +
    '</div>';
  h += '<div class="cb-step-t" style="margin-top:8px;">证据上槽 <span>每格选一条支持你论断的线索</span></div>' +
    '<div class="cb-grid3" style="margin-bottom:4px;">' +
    '<div><div class="cb-lbl">「谁」的证据</div><select class="sel" id="' + prefix + 'EvWho" style="font-size:11.5px;padding:5px;">' + evOpt(cur.evWho || '') + '</select></div>' +
    '<div><div class="cb-lbl">「图什么」的证据</div><select class="sel" id="' + prefix + 'EvWant" style="font-size:11.5px;padding:5px;">' + evOpt(cur.evWant || '') + '</select></div>' +
    '<div><div class="cb-lbl">「手法」的证据</div><select class="sel" id="' + prefix + 'EvHow" style="font-size:11.5px;padding:5px;">' + evOpt(cur.evHow || '') + '</select></div>' +
    '</div>';
  h += '<p class="muted" style="margin:5px 0 0;font-size:11px;line-height:1.6;">' + footNote + '</p>';
  return h;
}
function v11CaseCluesHtml(list, emptyTip){
  let h = '<div class="cb-step-t">已录线索 <span>' + list.length + ' 条</span></div><div class="cb-clues">';
  if (!list.length){
    h += '<p class="muted" style="margin:0;">' + emptyTip + '</p>';
  } else {
    h += list.map(function(t, i){ return '<p style="margin:4px 0;font-size:12.5px;line-height:1.7;">' + (i + 1) + '. ' + t + '</p>'; }).join('');
  }
  h += '</div>';
  return h;
}

/* ---------------- 主案卷宗页 ---------------- */
function v11RenderMainDossierHtml(){
  const d = state.deduction || {};
  if (d.evWho === undefined) d.evWho = '';
  if (d.evWant === undefined) d.evWant = '';
  if (d.evHow === undefined) d.evHow = '';
  state.deduction = d;
  const ft = formatTime(state.totalMinutes);
  const clues = state.clues.map(function(id){ return CLUES[id]; }).filter(Boolean);

  let h = v11CaseHeaderHtml('主案 · 断魂涧三阴草案',
    '衡照宗外门案牍 · 事发地 <b style="color:#f0cd7d;">断魂涧（落阳涧）</b> · 约期：第 1 日午时（11:00–13:00） · 当前录于 ' + ft.full,
    '有人以「同去采三阴草」为名约你第 1 日午时赴断魂涧。两名外门弟子此前已在午时前后出山未归。先查线索、再立论断、后择计策反设局——<b>系统不当场判你立论对错，施行之后才见真章</b>。');

  h += v11CaseCluesHtml(clues, '卷宗还空着。去山门问周师兄与值守执事（看袖口、翻名簿），去青梧坊百草堂翻包药纸与账册，去断魂涧看朱砂阵、三阴草与柴刀——点场景里的人或物，还会弹 2D 勘验特写让你自己在图上找疑点。');

  if (state.insights.length){
    h += '<div class="dark-box" style="padding:6px 10px;margin-bottom:6px;"><p style="margin:0;font-size:11.5px;"><b style="color:#8fd3de;">百艺洞察：</b>' + state.insights.slice(-3).join('　·　') + '</p></div>';
  }

  const locked = (typeof v11GuideUnlocked === 'function') && !v11GuideUnlocked('deduce');
  if (locked){
    h += '<div class="dark-box" style="border-color:rgba(232,194,106,.55);background:rgba(232,194,106,.06);"><p style="margin:0;color:#e8c26a;"><b>研判立论尚未开启：</b>先集齐至少 3 条线索（当前 ' + state.clues.length + ' / 3），「立论 · 设局」会在这里开放。</p></div>';
    return h;
  }

  h += '<div class="cb-cols" style="margin-top:8px;">';
  h += '<div class="dark-box cb-col-l" style="margin:0;">' +
    '<div class="cb-step-t" style="margin-top:0;">第一步 · 查探与验明</div>' +
    '<div class="cb-btncol">' +
      '<button class="btn sm gold" id="cbGoRavine">赴断魂涧现场搜证</button>' +
      '<button class="btn sm" id="cbGoGate">回山门问周师兄 / 值守执事</button>' +
      '<button class="btn sm" id="cbGoMarket">去青梧坊百草堂翻纸翻账</button>' +
      '<button class="btn sm" id="cbTaDir">叩问老龟 · 指个方向（神识 −6）</button>' +
    '</div>' +
    '<p class="muted" style="font-size:11px;margin:6px 0 0;">亲赴现场后，点场景中的人或物可开「2D 勘验特写」自己找疑点。</p>' +
  '</div>';

  const evOpt = function(cur){
    return '<option value="">— 未放证据 —</option>' + state.clues.map(function(id){
      const c = CLUES[id]; if (!c) return '';
      return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + c.title + '</option>';
    }).join('');
  };
  let right = '<div class="dark-box cb-col-r" style="margin:0;">';
  right += v11CaseVerdictBlockHtml('d', DEDUCT_WHO, DEDUCT_WANT, DEDUCT_HOW, d, null, evOpt,
    '三格全无证据 → 结果封顶「中平」；证据链缺格 → 封顶「上吉」；「谁」指错 → 封顶「中下」；指错还借刀 → 直接「下平」，执法堂反查你。');

  const jiangMin = Math.round(state.totalMinutes + 40);
  const inNoonAfter = (((jiangMin % 1440) + 1440) % 1440) >= 11 * 60 && (((jiangMin % 1440) + 1440) % 1440) <= 13 * 60;
  const fTime = formatTime(jiangMin);
  const cards = [
    { key: 'jiang', name: '将计就计 · 假装咬钩反收网', d: '假装咬钩，抢在午时阳气正盛时先占生门，引设局人按原计划收网，让他自己入自己画的阵。' },
    { key: 'jie', name: '借刀 · 借执法堂规矩压人', d: '把“断魂涧藏重宝 / 邪阵”的风声用传讯符放给执法堂与巡夜修士，借宗门规矩与长老的眼睛来压人。' },
    { key: 'lian', name: '反间联手 · 分化拉人做对质', d: '给局中第三方递一条假消息，点破他也被人当枪使，拉局中人反水联手对质。' }
  ];
  right += '<div class="cb-step-t" style="margin-top:8px;">第二步 · 定计并施行 <span>不判对错，行动见真章</span></div>';
  cards.forEach(function(c){
    const st = plotStatusInfo(c.key);
    const cluesOk = state.clues.length >= st.minC;
    const canRun = st.placeOk && cluesOk && !!state.deduction.who;
    let extra = '';
    if (c.key === 'jiang') extra = ' · 预计入阵时刻 <b style="color:' + (inNoonAfter ? '#8fd0a5' : '#e8c26a') + ';">第' + fTime.day + '日 ' + fTime.clock + '</b>' + (inNoonAfter ? '（在午时窗口内）' : '（不在午时窗口，阳气弱）');
    right += '<div class="cb-opline" data-detail="' + escAttr(c.d + ' 条件：' + st.placeTxt + '；需线索 ≥ ' + st.minC + ' 条；须先选【谁】') + '">' +
      '<div style="flex:1;min-width:0;"><b style="font-size:12.5px;color:#f0cd7d;">' + c.name + '</b>' +
      '<div class="muted" style="font-size:11px;">' + st.placeTxt + (st.placeOk ? ' ✓' : ' ✗') + ' · 线索 ≥' + st.minC + (cluesOk ? ' ✓' : ' ✗') + extra + '</div></div>' +
      '<button class="btn sm ' + (canRun ? 'gold' : '') + '" data-runplot="' + c.key + '"' + (canRun ? '' : ' disabled style="opacity:.45;cursor:not-allowed;"') + '>定计并施行</button></div>';
  });
  if (state.caseResult){
    right += '<p class="muted" style="margin-top:6px;">本局上次结算：' + state.caseResult.gradeName + '</p><button class="btn sm" id="dedNextCase">重开一局新案（重抽真相）</button>';
  }
  right += '</div>';
  h += right + '</div>';
  h += '<div style="text-align:right;margin-top:10px;"><button class="btn sm" id="cbCloseBtn">收起卷宗</button></div>';
  return h;
}

/* ---------------- 机缘卷宗页（沿用 v0.8 证据上槽 + 通透一键了结，套进统一模板） ---------------- */
function v11RenderOppDossierHtml(opp){
  const pair = oppTplAndVariant(opp);
  const open = opp.status === 'open';
  const clues = oppAllCluesText(opp);
  const j = opp.judgement || { who: '', want: '', how: '' };
  if (j.evWho === undefined) j.evWho = '';
  if (j.evWant === undefined) j.evWant = '';
  if (j.evHow === undefined) j.evHow = '';
  opp.judgement = j;

  const expTag = opp.expiresAt ? ' · <span class="tag warn">风声剩 ' + Math.max(0, Math.ceil((opp.expiresAt - state.totalMinutes) / 1440)) + ' 日</span>' : '';
  let h = v11CaseHeaderHtml(opp.title,
    opp.tag + ' · 事发/交易地域：<b style="color:#f0cd7d;">' + opp.regionTxt + '</b> · 当前你身处：' + NODES[state.currentNode].name + '（' + (state.currentNode === opp.region && state.mode === 'scene' ? '已在现场' : '点查探会自动按脚力赶路并扣时间') + '）' + expTag,
    opp.intro);

  h += v11CaseCluesHtml(clues, '尚未查到实证线索。光靠听对方吹，是分辨不出大饼和刀子的——先去现场翻一翻、或用百艺验一验。');

  if (!open){
    h += '<div class="dark-box" style="border-color:rgba(143,211,222,.4);"><p style="margin:0;color:#8fd3de;"><b>结案记录：</b>' + (opp.resultSummary || '此机缘已了结。') + '</p></div>' +
      '<div style="text-align:right;margin-top:10px;"><button class="btn gold" id="oppBackBtn">收起卷宗</button></div>';
    return h;
  }

  const evList = v08OppEvidenceList(opp);
  const evOpt = function(cur){
    return '<option value="">— 未放证据 —</option>' + evList.map(function(e){
      const t = e.text.replace(/<[^>]+>/g, '').slice(0, 30) + '…';
      return '<option value="' + e.key + '"' + (e.key === cur ? ' selected' : '') + '>' + e.label + '：' + t + '</option>';
    }).join('');
  };
  const jComplete = !!(j.who && j.want && j.how);

  h += '<div class="cb-cols" style="margin-top:8px;">';
  h += '<div class="dark-box cb-col-l" style="margin:0;">' +
    '<div class="cb-step-t" style="margin-top:0;">第一步 · 查探与验明</div>' +
    '<div class="cb-btncol">' +
      '<button class="btn sm gold" id="opBtnInv">亲赴现场查探（自动赶路 + 线索）</button>' +
      '<button class="btn sm" id="opBtnGossip">花 2 灵钱去茶摊打听（原地耗 30 分钟）</button>' +
      '<button class="btn sm" id="opBtnSkill">百艺细验（丹 / 农 / 鉴 / 符眼力）</button>' +
      '<button class="btn sm" id="opBtnTa">叩问老龟 · 指个方向（神识 −12）</button>' +
    '</div>' +
    '<div class="cb-step-t" style="margin-top:8px;">第二步 · 作出抉择（后果自负）</div>' +
    '<div class="cb-btncol">' +
      '<button class="btn sm" id="opBtnDecline" data-detail="回绝永远安全，不花本钱也不掉血，但这条机缘里的资粮从此与你无关，寿元照样流逝。">回绝此事（安全）</button>' +
      '<button class="btn sm" id="opBtnDirect" data-detail="不作反局布置，直接按对方说的条件交易、吞下或取宝：若对方是真心出货/无主遗泽，你能直接收下宝货；若对方暗中设局，你可能会一头撞进他的收网阵里（随身护符与清心药力会自动护主）。">按对方条件直接办</button>' +
    '</div>' +
  '</div>';

  let right = '<div class="dark-box cb-col-r" style="margin:0;">';
  right += v11CaseVerdictBlockHtml('od', OPP_DEDUCT_WHO, OPP_DEDUCT_WANT, OPP_DEDUCT_HOW, j, null, evOpt,
    '猜对且证据支持 → 拿满该格分；猜对但没证据 → 只拿三分之一；三格全无证据 → 结果封顶「中平」；「谁」指错 → 封顶「中下」；指错还借刀 → 直接「下平」并被执法堂反查。每条线索只支持特定的“格 + 结论”，也有故意指向错处的误导线索。');
  right += '<div class="cb-step-t" style="margin-top:8px;">反设局 · 破他的谋划 <span>' + (jComplete ? '研判已立全 ✓' : '须先立全三项研判 ✗') + '</span></div>' +
    '<div class="cb-btncol">' +
      '<button class="btn sm gold" data-oprun="jiang"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>将计就计 · 假装上钩反收网</button>' +
      '<button class="btn sm" data-oprun="jie"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>借刀压局 · 借执法堂规矩截局</button>' +
      '<button class="btn sm" data-oprun="lian"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>反间联手 · 分化拉人做掉正主</button>' +
    '</div>';
  if (v08JupTier(j.how) >= 3){
    right += '<div style="margin-top:6px;"><button class="btn sm" id="opBtnQuick" style="width:100%;border-color:#8fd0a5;color:#8fd0a5;">局谱 · 通透：按此手法研判「一键了结」（收益减半，零风险）</button></div>';
  }
  right += '<p class="muted" style="font-size:11px;margin:5px 0 0;">推演台与立论<b>不当场判你立论对错</b>，施行之后由行动结果见真章。</p></div>';
  h += right + '</div>';
  h += '<div style="text-align:right;margin-top:10px;"><button class="btn sm" id="oppBackBtn2">收起卷宗</button></div>';
  return h;
}

/* ---------------- 主入口：打开卷宗合册 ---------------- */
function openCaseBook(kind, uid){
  ensureMainlineState();
  maintainOpportunityBoard();
  _v11CaseSel = v11CaseResolveSel(kind, uid);
  const prevScroll = (document.getElementById('modalBox') || {}).scrollTop || 0;

  let pageHtml;
  let opp = null;
  if (_v11CaseSel.kind === 'main'){
    pageHtml = v11RenderMainDossierHtml();
  } else {
    opp = getOppObj(_v11CaseSel.uid);
    pageHtml = opp ? v11RenderOppDossierHtml(opp) : '<div class="dark-box"><p>这条卷宗已不在案头。</p></div>';
  }
  const html = '<h2>卷宗 · 案牍合册</h2>' +
    '<p class="muted" style="margin:0 0 10px;">主案与机缘合为一册：同一种卷宗、同一套操作——<b>查探验明 → 立三格研判 → 证据上槽 → 定计反设局</b>。</p>' +
    '<div class="cb-wrap">' + v11CaseDirHtml() + '<div class="cb-page">' + pageHtml + '</div></div>';

  openModal('casebook', html, function(){
    document.getElementById('modalBox').className = 'modal wide';
    v11BindCaseBookEvents(opp);
    const mb = document.getElementById('modalBox');
    if (prevScroll) mb.scrollTop = prevScroll;
  });
}

function v11BindCaseBookEvents(opp){
  document.querySelectorAll('[data-cb-main]').forEach(function(b){
    b.addEventListener('click', function(){ _v11CaseMsg = ''; openCaseBook('main'); });
  });
  document.querySelectorAll('[data-opp-detail]').forEach(function(b){
    b.addEventListener('click', function(){ _v11CaseMsg = ''; openCaseBook('opp', b.getAttribute('data-opp-detail')); });
  });
  const closeB = document.getElementById('cbCloseBtn'), closeB2 = document.getElementById('oppBackBtn'), closeB3 = document.getElementById('oppBackBtn2');
  [closeB, closeB2, closeB3].forEach(function(b){ if (b) b.addEventListener('click', function(){ closeModal(); }); });

  if (_v11CaseSel.kind === 'main'){
    const s = state.deduction;
    ['Who', 'Want', 'How'].forEach(function(suf){
      const el = document.getElementById('d' + suf);
      if (el) el.addEventListener('change', function(e){ s[suf.toLowerCase()] = e.target.value; openCaseBook('main'); });
    });
    ['EvWho', 'EvWant', 'EvHow'].forEach(function(suf){
      const el = document.getElementById('d' + suf);
      if (el) el.addEventListener('change', function(e){ s['ev' + suf.slice(2)] = e.target.value; openCaseBook('main'); });
    });
    document.querySelectorAll('[data-runplot]').forEach(function(b){
      b.addEventListener('click', function(){ if (!b.disabled) runPlot(b.dataset.runplot); });
    });
    const nb = document.getElementById('dedNextCase');
    if (nb) nb.addEventListener('click', function(){ closeModal(true); startNextCase(); });
    const goR = document.getElementById('cbGoRavine');
    if (goR) goR.addEventListener('click', function(){
      closeModal(true);
      if (state.currentNode !== 'ravine'){
        const est = estimateRoute(state.currentNode, 'ravine');
        spendMinutes(Math.max(30, Math.round(est.minutes)));
        state.currentNode = 'ravine';
      }
      setMode('scene');
      toast('已按当前脚力赶至断魂涧：点场景中的朱砂阵、三阴草、柴刀或老樵夫，可开 2D 勘验特写。');
      renderAllUI();
    });
    const goG = document.getElementById('cbGoGate');
    if (goG) goG.addEventListener('click', function(){
      closeModal(true);
      if (state.currentNode !== 'gate'){
        const est = estimateRoute(state.currentNode, 'gate');
        spendMinutes(Math.max(30, Math.round(est.minutes)));
        state.currentNode = 'gate';
      }
      setMode('scene');
      toast('回到宗门山门：点周师兄、值守执事或石狮底座可开 2D 勘验特写。');
      renderAllUI();
    });
    const goM = document.getElementById('cbGoMarket');
    if (goM) goM.addEventListener('click', function(){
      closeModal(true);
      if (state.currentNode !== 'market'){
        const est = estimateRoute(state.currentNode, 'market');
        spendMinutes(Math.max(30, Math.round(est.minutes)));
        state.currentNode = 'market';
      }
      setMode('scene');
      toast('到了青梧坊：点百草堂掌柜、伙计、药包纸、账册或药材摊可开 2D 勘验特写。');
      renderAllUI();
    });
    const taB = document.getElementById('cbTaDir');
    if (taB) taB.addEventListener('click', function(){
      if (state.stats.sp < 6){ toast('神识不足（需 6），先打坐或歇脚恢复神识'); return; }
      useTa('dir');
      _v11CaseMsg = '老龟指路：' + (state.lastTaText || '');
      openCaseBook('main');
    });
    return;
  }

  if (!opp) return;
  // ---- 机缘卷宗事件（与旧机缘卷宗一致）----
  ['Who', 'Want', 'How'].forEach(function(suf){
    const el = document.getElementById('od' + suf);
    if (el) el.addEventListener('change', function(e){ opp.judgement[suf.toLowerCase()] = e.target.value; openCaseBook('opp', opp.uid); });
  });
  ['EvWho', 'EvWant', 'EvHow'].forEach(function(suf){
    const el = document.getElementById('od' + suf);
    if (el) el.addEventListener('change', function(e){ opp.judgement['ev' + suf.slice(2)] = e.target.value; openCaseBook('opp', opp.uid); });
  });
  const rerenderWith = function(res){ _uiOppMsg = (res && res.msg) ? res.msg : ''; openCaseBook('opp', opp.uid); };
  const bi = document.getElementById('opBtnInv'); if (bi) bi.addEventListener('click', function(){ rerenderWith(investigateOpp(opp.uid)); });
  const bg = document.getElementById('opBtnGossip'); if (bg) bg.addEventListener('click', function(){ rerenderWith(gossipOpp(opp.uid)); });
  const bs = document.getElementById('opBtnSkill'); if (bs) bs.addEventListener('click', function(){ rerenderWith(skillCheckOpp(opp.uid)); });
  const bt = document.getElementById('opBtnTa'); if (bt) bt.addEventListener('click', function(){ rerenderWith(askTurtleForOpp(opp.uid)); });
  const bd = document.getElementById('opBtnDecline'); if (bd) bd.addEventListener('click', function(){ declineOpp(opp.uid); _v11CaseMsg = ''; openCaseBook('opps'); });
  const bdir = document.getElementById('opBtnDirect');
  if (bdir) bdir.addEventListener('click', function(){
    const r = directEngageOpp(opp.uid);
    if (!r.ok){ toast(r.msg); return; }
    openModal('result', r.html, function(){ document.getElementById('modalBox').className = 'modal wide'; bindCloseCultButtons(); });
  });
  document.querySelectorAll('[data-oprun]').forEach(function(b){
    b.addEventListener('click', function(){ if (!b.disabled) runOppScheme(opp.uid, b.getAttribute('data-oprun')); });
  });
  const qb = document.getElementById('opBtnQuick');
  if (qb) qb.addEventListener('click', function(){ quickResolveOpp(opp.uid); });
}

/* ---------------- 接入样式 ---------------- */
(function v11CaseStyles(){
  const st = document.createElement('style');
  st.textContent = `
  .cb-wrap{display:grid;grid-template-columns:218px 1fr;gap:12px;align-items:start;}
  .cb-dir{background:rgba(255,255,255,.03);border:1px solid rgba(217,181,108,.28);border-radius:4px;padding:8px;max-height:62vh;overflow-y:auto;position:sticky;top:0;}
  .cb-dir-h{font-size:13px;color:var(--gold);letter-spacing:.12em;font-weight:700;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;}
  .cb-dir-h span{font-size:10.5px;color:rgba(239,231,210,.45);letter-spacing:.05em;font-weight:normal;}
  .cb-dir-sub{font-size:11px;color:rgba(239,231,210,.55);letter-spacing:.08em;margin:8px 0 4px;}
  .cb-dir-empty{font-size:11px;color:rgba(239,231,210,.45);line-height:1.6;padding:4px 2px;}
  .cb-dir-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;appearance:none;background:rgba(14,24,31,.6);border:1px solid rgba(217,181,108,.22);border-radius:3px;color:var(--paper);font-family:inherit;padding:6px 8px;margin-bottom:5px;cursor:pointer;transition:all .15s;}
  .cb-dir-item b{font-size:12px;font-weight:700;color:rgba(245,230,200,.92);line-height:1.4;}
  .cb-dir-item .cb-dir-meta{font-size:10.5px;color:rgba(239,231,210,.55);}
  .cb-dir-item:hover{border-color:rgba(217,181,108,.75);}
  .cb-dir-item.active{border-color:var(--gold);background:rgba(150,108,38,.32);}
  .cb-dir-item.active b{color:#ffe6a3;}
  .cb-dir-item.done{opacity:.72;}
  .cb-page{min-width:0;}
  .cb-head{margin-bottom:6px;}
  .cb-title{font-size:17px;font-weight:700;color:#ffe6a3;letter-spacing:.06em;}
  .cb-meta{font-size:11.5px;color:rgba(239,231,210,.68);line-height:1.7;margin-top:2px;}
  .cb-step-t{font-size:12.5px;color:#8fd3de;font-weight:700;letter-spacing:.05em;margin:6px 0 4px;}
  .cb-step-t span{font-weight:normal;font-size:11px;color:rgba(239,231,210,.5);margin-left:4px;}
  .cb-lbl{font-size:11px;color:rgba(239,231,210,.62);margin-bottom:2px;}
  .cb-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;}
  .cb-clues{background:rgba(255,255,255,.035);border:1px solid rgba(217,181,108,.2);border-radius:3px;padding:6px 10px;max-height:120px;overflow-y:auto;margin-bottom:6px;}
  .cb-cols{display:grid;grid-template-columns:0.82fr 1.18fr;gap:10px;align-items:start;}
  .cb-btncol{display:flex;flex-direction:column;gap:5px;}
  .cb-opline{display:flex;align-items:center;gap:8px;border:1px solid rgba(217,181,108,.2);border-radius:3px;padding:5px 8px;margin-bottom:5px;background:rgba(255,255,255,.025);}
  @media (max-width:860px){.cb-wrap{grid-template-columns:1fr;} .cb-dir{position:static;max-height:170px;} .cb-cols{grid-template-columns:1fr;}}
  `;
  document.head.appendChild(st);
})();

/* ---------------- 旧入口全部改道统一卷宗（保持老接口兼容） ---------------- */
openCluesModal = function(){ _v11CaseMsg = ''; openCaseBook('main'); };
openDeduceModal = function(){ _v11CaseMsg = ''; openCaseBook('main'); };
openOppDetailModal = function(oppUid){ _v11CaseMsg = ''; openCaseBook('opp', oppUid); };

const _v11OpenCultModal = openCultModal;
openCultModal = function(tab){
  if (tab === 'jiyuan'){ _uiCultTab = 'jiyuan'; _v11CaseMsg = ''; openCaseBook('opps'); return; }
  _v11OpenCultModal(tab);
};
const _v11ToggleCultModal = toggleCultModal;
toggleCultModal = function(){
  if (activeModal === 'casebook'){ closeModal(); return; }
  _v11ToggleCultModal();
};

const _v11PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v11PrevInitMainline();
  if (window.__game){
    window.__game.openCaseBook = openCaseBook;
    window.__game.casebook = {
      open: openCaseBook,
      get sel(){ return _v11CaseSel; }
    };
  }
};
