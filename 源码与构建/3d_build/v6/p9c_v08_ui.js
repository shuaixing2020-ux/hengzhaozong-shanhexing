/* =========================================================
   v0.8 可玩性优化 · 模块 C：界面层
   - 修行主面板新增「局谱」页签
   - 机缘卷宗：三格证据上槽（谁 / 图什么 / 手法各选一条线索）、局谱·通透一键了结
   - 主案立论：三格证据上槽
   - 养伤横幅 + 卧床静养按钮；邸报入口；暴露度（异象化，不显数值）
   ========================================================= */

/* ---------------- 1. 主面板（4 页签） ---------------- */
openCultModal = function(tab){
  ensureMainlineState();
  maintainOpportunityBoard();
  if (tab) _uiCultTab = tab;
  const activeTab = _uiCultTab;

  const tabsHtml = '<div style="display:flex;gap:8px;margin:10px 0 14px;flex-wrap:wrap;">' +
    '<button class="btn sm' + (activeTab === 'xiulian' ? ' gold' : '') + '" data-ctab="xiulian">修行冲关</button>' +
    '<button class="btn sm' + (activeTab === 'jiyuan' ? ' gold' : '') + '" data-ctab="jiyuan">机缘破局（破他人之局）</button>' +
    '<button class="btn sm' + (activeTab === 'mouren' ? ' gold' : '') + '" data-ctab="mouren">主动谋人（我做局）</button>' +
    '<button class="btn sm' + (activeTab === 'jupu' ? ' gold' : '') + '" data-ctab="jupu">局谱（看破一门学一门）</button>' +
    '<span style="flex:1"></span><span class="muted" style="font-size:11.5px;">按 6 开关本面板 · 按 Esc 关闭</span></div>';

  let body = '';
  if (activeTab === 'xiulian') body = renderCultXiuLianHtml();
  else if (activeTab === 'jiyuan') body = renderCultJiYuanHtml();
  else if (activeTab === 'jupu') body = renderCultJuPuHtml();
  else body = renderCultMouRenHtml();

  openModal('cult', '<h2>修行与破局 · 逆命资粮簿</h2>' + tabsHtml + body, function(){
    document.getElementById('modalBox').className = 'modal wide';
    bindCultModalEvents();
  });
};

/* ---------------- 2. 局谱页 ---------------- */
function renderCultJuPuHtml(){
  let h = '<p class="muted" style="margin-bottom:8px;">看破过的局不会白看：同一种手法，<b>带证据看破一次记「识得」</b>（图鉴记下手法与破绽）；<b>在另一套真相里再看破一次成「熟稔」</b>（这种手法成了你设局的零件，主动谋人 +2/种，封顶 +6）；<b>第三次成「通透」</b>（同类小局可一键了结，收益减半、零风险）。</p>';
  h += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">';
  V08_JUP_HOWS.forEach(function(def){
    const rec = v08JupRec(def.k);
    const tier = v08JupTier(def.k);
    const n = rec.truths.length;
    const tierNames = ['未见 · 尚未看破', '识得 · 图鉴已记', '熟稔 · 可作设局零件', '通透 · 可一键了结'];
    const color = tier >= 3 ? '#8fd0a5' : (tier === 2 ? '#f0cd7d' : (tier === 1 ? '#8fd3de' : 'rgba(239,231,210,.55)'));
    h += '<div class="dark-box" style="margin:0;border-color:' + (tier > 0 ? 'rgba(240,205,125,.45)' : 'rgba(217,181,108,.2)') + ';">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">' +
        '<b style="color:#f0cd7d;font-size:14px;">' + def.name + '</b>' +
        '<span class="tag" style="color:' + color + ';border-color:' + color + ';">' + tierNames[tier] + '</span></div>' +
      '<p class="muted" style="margin:4px 0;font-size:12px;line-height:1.65;">' + def.desc + '</p>' +
      '<p style="margin:4px 0;font-size:12px;line-height:1.65;color:' + (tier >= 1 ? '#e8c26a' : 'rgba(239,231,210,.4)') + ';">破绽要诀：' + (tier >= 1 ? def.flaw : '（看破一次后记入图鉴）') + '</p>' +
      '<p class="muted" style="margin:0;font-size:11.5px;">已看破 ' + n + ' 套真相' + (n ? '：' + rec.truths.join('、') : '') + '</p>' +
      '<div style="display:flex;gap:4px;margin-top:6px;">' +
        [0, 1, 2].map(function(i){
          return '<div style="flex:1;height:5px;border-radius:3px;background:' + (i < n ? color : 'rgba(255,255,255,.12)') + ';"></div>';
        }).join('') +
      '</div></div>';
  });
  h += '</div>';
  h += '<div class="dark-box" style="margin-top:10px;"><p style="margin:0;font-size:12.5px;">当前「设局零件」加成：<b style="color:#f0cd7d;">主动谋人结算 +' + v08JupPartsBonus() + '</b>（每有一种手法达「熟稔」+2，封顶 +6）</p></div>';
  return h;
}

/* ---------------- 3. 修行页：养伤横幅 ---------------- */
const _v05RenderXiuLian = renderCultXiuLianHtml;
renderCultXiuLianHtml = function(){
  let h = _v05RenderXiuLian();
  if (v08IsInjured()){
    const d = v08InjuryDaysLeft();
    h = '<div class="dark-box" style="border-color:#f08a78;background:rgba(240,138,120,.08);">' +
      '<p style="margin:0;color:#f08a78;"><b>【养伤中 · 还有 ' + d + ' 日】</b>' + (state.cult.injuryWhy || '伤势未愈') + '。养伤期间不能查探、反设局、谋人、主案立论与冲关，只可闭关吐纳、炼化清修、服丹，或卧床静养。</p>' +
      '<div style="text-align:right;margin-top:6px;"><button class="btn gold" id="btnRestHeal">卧床养伤 ' + d + ' 日（快进至伤愈，照扣寿元与宗门死线）</button></div></div>' + h;
  }
  return h;
};

/* ---------------- 4. 机缘页：邸报入口 + 暴露度（异象化，不露数值） ---------------- */
function v08ExposureText(){
  const t = (state.trace || 0) + (state.cult.heat || 0) * 2 + (state.karma || 0) * 2;
  if (t <= 1) return '风平浪静，没人多看你一眼。';
  if (t <= 5) return '街口有人多看了你两眼——有些风声起了。';
  if (t <= 12) return '暗处有眼睛盯着你的背影，你背后总有些发凉。';
  return '你走过的地方，总有人压低嗓子说话——异象频生，天机已把你圈了进去。';
}

const _v05RenderJiYuan = renderCultJiYuanHtml;
renderCultJiYuanHtml = function(){
  const h = _v05RenderJiYuan();
  const gzN = (state.cult.gazette || []).length;
  const bar = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
    '<span class="muted" style="font-size:12px;" data-detail="暴露度 = 天机痕迹 + 外门风声 + 业力，合并表现（不显数值）。">暴露度：' + v08ExposureText() + '</span>' +
    '<button class="btn sm" id="btnGazette">📰 邸报（' + gzN + '）</button></div>';
  return bar + h;
};

const _v05BindCult = bindCultModalEvents;
bindCultModalEvents = function(){
  _v05BindCult();
  const rh = document.getElementById('btnRestHeal');
  if (rh) rh.addEventListener('click', function(){ _uiLastCultMsg = v08RestHeal(); openCultModal('xiulian'); });
  const gz = document.getElementById('btnGazette');
  if (gz) gz.addEventListener('click', function(){ v08OpenGazetteModal(); });
};

/* ---------------- 5. 机缘卷宗：证据上槽 + 通透一键了结 ---------------- */
openOppDetailModal = function(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp) return;
  const pair = oppTplAndVariant(opp);
  const open = opp.status === 'open';
  const clues = oppAllCluesText(opp);
  const j = opp.judgement || { who: '', want: '', how: '' };
  if (j.evWho === undefined) j.evWho = '';
  if (j.evWant === undefined) j.evWant = '';
  if (j.evHow === undefined) j.evHow = '';
  opp.judgement = j;

  const optHtml = function(list, cur){
    return list.map(function(o){ return '<option value="' + o.v + '"' + (o.v === cur ? ' selected' : '') + '>' + o.t + '</option>'; }).join('');
  };
  const jComplete = !!(j.who && j.want && j.how);

  let html = '<h2>' + opp.title + '</h2>' +
    '<p class="muted">' + opp.tag + ' · 事发/交易地域：<b style="color:#f0cd7d;">' + opp.regionTxt + '</b>　当前你身处：' + NODES[state.currentNode].name + '（' + (state.currentNode === opp.region && state.mode === 'scene' ? '已在现场' : '点查探会自动按脚力赶路并扣时间') + '）' +
    (opp.expiresAt ? '　<span class="tag warn">风声剩 ' + Math.max(0, Math.ceil((opp.expiresAt - state.totalMinutes) / 1440)) + ' 日</span>' : '') + '</p>' +
    '<div class="dark-box" style="margin-bottom:10px;"><p style="margin:0;font-size:13.5px;line-height:1.9;">' + opp.intro + '</p></div>';

  if (_uiOppMsg){
    html += '<div class="dark-box" style="margin-bottom:10px;border-color:rgba(143,208,165,.4);"><p style="margin:0;font-size:12.5px;line-height:1.8;">' + _uiOppMsg + '</p></div>';
  }

  html += '<h4 style="color:var(--gold);margin:8px 0 5px;">本机缘查到的线索与观察（' + clues.length + ' 条）</h4><div class="dark-box" style="margin-bottom:10px;max-height:200px;overflow:auto;">';
  if (!clues.length){
    html += '<p class="muted" style="margin:0;">尚未查到实证线索。光靠听对方吹，是分辨不出大饼和刀子的——先去现场翻一翻、或用百艺验一验。</p>';
  } else {
    html += clues.map(function(c, i){ return '<p style="margin:4px 0;font-size:12.5px;line-height:1.7;">' + (i + 1) + '. ' + c + '</p>'; }).join('');
  }
  html += '</div>';

  if (!open){
    html += '<div class="dark-box" style="border-color:rgba(143,211,222,.4);"><p style="margin:0;color:#8fd3de;"><b>结案记录：</b>' + (opp.resultSummary || '此机缘已了结。') + '</p></div>' +
      '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="oppBackBtn">返回机缘榜（6）</button></div>';
    openModal('oppDetail', html, function(){
      document.getElementById('modalBox').className = 'modal wide';
      document.getElementById('oppBackBtn').addEventListener('click', function(){ openCultModal('jiyuan'); });
    });
    return;
  }

  // 立论区
  html += '<h4 style="color:var(--gold);margin:6px 0 5px;">你的研判立论（先想清楚谁得利、图什么，再去设反局）</h4>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;">' +
      '<div><div class="muted" style="margin-bottom:3px;">谁得利 / 谁收网</div><select class="sel" id="odWho" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_WHO, j.who) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">图谋什么</div><select class="sel" id="odWant" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_WANT, j.want) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">什么手法</div><select class="sel" id="odHow" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_HOW, j.how) + '</select></div>' +
    '</div>';

  // 证据上槽区
  const evList = v08OppEvidenceList(opp);
  const evOpt = function(cur){
    return '<option value="">— 未放证据 —</option>' + evList.map(function(e){
      const t = e.text.replace(/<[^>]+>/g, '').slice(0, 30) + '…';
      return '<option value="' + e.key + '"' + (e.key === cur ? ' selected' : '') + '>' + e.label + '：' + t + '</option>';
    }).join('');
  };
  html += '<div class="dark-box" style="margin-bottom:8px;border-color:rgba(143,211,222,.35);">' +
    '<div style="font-size:12.5px;color:#8fd3de;margin-bottom:4px;"><b>证据上槽（每格选一条支持你论断的线索）</b></div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
      '<div><div class="muted" style="margin-bottom:3px;">「谁」的证据</div><select class="sel" id="odEvWho" style="font-size:11.5px;padding:5px;">' + evOpt(j.evWho) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">「图什么」的证据</div><select class="sel" id="odEvWant" style="font-size:11.5px;padding:5px;">' + evOpt(j.evWant) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">「手法」的证据</div><select class="sel" id="odEvHow" style="font-size:11.5px;padding:5px;">' + evOpt(j.evHow) + '</select></div>' +
    '</div>' +
    '<p class="muted" style="margin:6px 0 0;font-size:11px;line-height:1.6;">猜对且证据支持 → 拿满该格分；猜对但没证据 → 只拿三分之一；三格全无证据 → 结果封顶「中平」；「谁」指错 → 封顶「中下」；指错还借刀 → 直接「下平」并被执法堂反查。每条线索只支持特定的“格 + 结论”，也有故意指向错处的误导线索。</p>' +
    '</div>';

  // 操作区
  html += '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:12px;align-items:start;">' +
    '<div class="dark-box" style="margin:0;">' +
      '<h4 style="margin:0 0 6px;color:var(--gold);font-size:13px;">第一步：查探与验明</h4>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn sm gold" id="opBtnInv">亲赴现场查探（自动赶路 + 线索）</button>' +
        '<button class="btn sm" id="opBtnGossip">花 2 灵钱去茶摊打听（原地耗 30 分钟）</button>' +
        '<button class="btn sm" id="opBtnSkill">百艺细验（丹 / 农 / 鉴 / 符眼力）</button>' +
        '<button class="btn sm" id="opBtnTa">叩问老龟 · 指个方向（神识 −12）</button>' +
      '</div>' +
    '</div>' +
    '<div class="dark-box" style="margin:0;">' +
      '<h4 style="margin:0 0 6px;color:var(--gold);font-size:13px;">第二步：作出抉择（后果自负）</h4>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button class="btn sm" id="opBtnDecline" data-detail="回绝永远安全，不花本钱也不掉血，但这条机缘里的资粮从此与你无关，寿元照样流逝。">回绝此事（安全）</button>' +
        '<button class="btn sm" id="opBtnDirect" data-detail="不作反局布置，直接按对方说的条件交易、吞下或取宝：若对方是真心出货/无主遗泽，你能直接收下宝货；若对方暗中设局，你可能会一头撞进他的收网阵里（随身护符与清心药力会自动护主）。">按对方条件直接办</button>' +
      '</div>' +
      '<div style="font-size:11.5px;color:var(--gold);margin-bottom:4px;">反设局 · 破他的谋划（须先立全三项研判' + (jComplete ? ' ✓' : ' ✗') + '）</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn sm gold" data-oprun="jiang"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>将计就计 · 假装上钩反收网</button>' +
        '<button class="btn sm" data-oprun="jie"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>借刀压局 · 借执法堂规矩截局</button>' +
        '<button class="btn sm" data-oprun="lian"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>反间联手 · 分化拉人做掉正主</button>' +
      '</div>' +
      (v08JupTier(j.how) >= 3 ? '<div style="margin-top:8px;"><button class="btn sm" id="opBtnQuick" style="width:100%;border-color:#8fd0a5;color:#8fd0a5;">局谱 · 通透：按此手法研判「一键了结」（收益减半，零风险）</button></div>' : '') +
      '<p class="muted" style="font-size:11px;margin:6px 0 0;">推演台与立论<b>不当场判你立论对错</b>，施行之后由行动结果见真章。</p>' +
    '</div>' +
  '</div>' +
  '<div style="text-align:right;margin-top:10px;"><button class="btn sm" id="oppBackBtn2">返回机缘列表</button></div>';

  openModal('oppDetail', html, function(){
    document.getElementById('modalBox').className = 'modal wide';
    ['Who', 'Want', 'How'].forEach(function(suf){
      document.getElementById('od' + suf).addEventListener('change', function(e){
        opp.judgement[suf.toLowerCase()] = e.target.value;
        openOppDetailModal(oppUid);
      });
    });
    ['EvWho', 'EvWant', 'EvHow'].forEach(function(suf){
      document.getElementById('od' + suf).addEventListener('change', function(e){
        const k = 'ev' + suf.slice(2);
        opp.judgement[k] = e.target.value;
        openOppDetailModal(oppUid);
      });
    });
    const rerenderWith = function(res){
      _uiOppMsg = (res && res.msg) ? res.msg : '';
      openOppDetailModal(oppUid);
    };
    document.getElementById('opBtnInv').addEventListener('click', function(){ rerenderWith(investigateOpp(oppUid)); });
    document.getElementById('opBtnGossip').addEventListener('click', function(){ rerenderWith(gossipOpp(oppUid)); });
    document.getElementById('opBtnSkill').addEventListener('click', function(){ rerenderWith(skillCheckOpp(oppUid)); });
    document.getElementById('opBtnTa').addEventListener('click', function(){ rerenderWith(askTurtleForOpp(oppUid)); });
    document.getElementById('opBtnDecline').addEventListener('click', function(){ declineOpp(oppUid); openCultModal('jiyuan'); });
    document.getElementById('opBtnDirect').addEventListener('click', function(){
      const r = directEngageOpp(oppUid);
      if (!r.ok){ toast(r.msg); return; }
      openModal('result', r.html, function(){
        document.getElementById('modalBox').className = 'modal wide';
        bindCloseCultButtons();
      });
    });
    document.querySelectorAll('[data-oprun]').forEach(function(b){
      b.addEventListener('click', function(){ if (!b.disabled) runOppScheme(oppUid, b.getAttribute('data-oprun')); });
    });
    const qb = document.getElementById('opBtnQuick');
    if (qb) qb.addEventListener('click', function(){ quickResolveOpp(oppUid); });
    document.getElementById('oppBackBtn2').addEventListener('click', function(){ openCultModal('jiyuan'); });
  });
};

/* ---------------- 6. 主案立论：证据上槽 ---------------- */
openDeduceModal = function(){
  const T = TRUTHS[state.truthId];
  const d = state.deduction || {};
  if (d.evWho === undefined) d.evWho = '';
  if (d.evWant === undefined) d.evWant = '';
  if (d.evHow === undefined) d.evHow = '';
  state.deduction = d;

  let html = '<h2>立论断 · 反设局</h2><p class="muted">系统<b>不当场判你立论对错</b>。定下【谁】【想要什么】【用什么手段】，再把手里支持它的线索<b>上槽</b>；现成计策（练气期你只会这几招）按成败结算；结算时你才知其真章。</p>';

  html += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0;">' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">谁（主谋 / 推手）</div><select class="sel" id="dWho"><option value="">— 尚未断定 —</option>' +
      DEDUCT_WHO.map(function(o){ return '<option value="' + o.v + '"' + (d.who === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">想要什么（动机）</div><select class="sel" id="dWant"><option value="">— 尚未断定 —</option>' +
      DEDUCT_WANT.map(function(o){ return '<option value="' + o.v + '"' + (d.want === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">用什么手段（手法）</div><select class="sel" id="dHow"><option value="">— 尚未断定 —</option>' +
      DEDUCT_HOW.map(function(o){ return '<option value="' + o.v + '"' + (d.how === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div></div>';

  // 证据上槽（主案线索）
  const evOptHtml = function(cur){
    return '<option value="">— 未放证据 —</option>' + state.clues.map(function(id){
      const c = CLUES[id];
      return '<option value="' + id + '"' + (id === cur ? ' selected' : '') + '>' + c.title + '</option>';
    }).join('');
  };
  html += '<div class="dark-box" style="border-color:rgba(143,211,222,.35);margin-bottom:8px;">' +
    '<div style="font-size:12.5px;color:#8fd3de;margin-bottom:4px;"><b>证据上槽（每格选一条支持你论断的线索）</b></div>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
      '<div><div class="muted" style="margin-bottom:3px;">「谁」的证据</div><select class="sel" id="dEvWho" style="font-size:12px;padding:5px;">' + evOptHtml(d.evWho) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">「图什么」的证据</div><select class="sel" id="dEvWant" style="font-size:12px;padding:5px;">' + evOptHtml(d.evWant) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">「手法」的证据</div><select class="sel" id="dEvHow" style="font-size:12px;padding:5px;">' + evOptHtml(d.evHow) + '</select></div>' +
    '</div>' +
    '<p class="muted" style="margin:6px 0 0;font-size:11px;line-height:1.6;">三格全无证据 → 结果封顶「中平」；证据链缺格 → 封顶「上吉」；「谁」指错 → 封顶「中下」；指错还借刀 → 直接「下平」，执法堂反查你。</p>' +
    '</div>';

  const jiangMin = Math.round(state.totalMinutes + 40);
  const inNoonAfter = (((jiangMin % 1440) + 1440) % 1440) >= 11 * 60 && (((jiangMin % 1440) + 1440) % 1440) <= 13 * 60;
  const fTime = formatTime(jiangMin);
  html += '<p class="muted">当前证据：<b style="color:#f0cd7d;">' + state.clues.length + ' 条线索</b>、百艺洞察 ' + state.insights.length + ' 条。当前时刻：' + formatTime(state.totalMinutes).full + '</p>';

  const cards = [
    { key: 'jiang', name: '计策一 · 将计就计', desc: '假装咬钩，抢在午时阳气正盛时先占生门，引设局人按原计划收网，让他自己入自己画的阵。' },
    { key: 'jie', name: '计策二 · 借刀', desc: '把“断魂涧藏重宝/邪阵”的风声用传讯符放给执法堂与巡夜修士，借宗门规矩与长老的眼睛来压人。' },
    { key: 'lian', name: '计策三 · 反间联手', desc: '给掌柜（或看似局内人的第三方）递一条假消息，点破他也被人当枪使，拉局中人反水联手对质。' }
  ];
  html += '<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">';
  cards.forEach(function(c){
    const st = plotStatusInfo(c.key);
    const cluesOk = state.clues.length >= st.minC;
    const canRun = st.placeOk && cluesOk && !!state.deduction.who;
    let extra = '';
    if (c.key === 'jiang') extra = '　预计布置入阵时刻：<b style="color:' + (inNoonAfter ? '#8fd0a5' : '#e8c26a') + ';">第' + fTime.day + '日 ' + fTime.clock + '</b>（' + (inNoonAfter ? '正在午时窗口内' : '不在午时 11–13 点窗口内，阳气弱') + '）';
    html += '<div class="dark-box" style="margin-bottom:0;"><div class="dt">' + c.name + '</div><p>' + c.desc + '</p>' +
      '<p class="muted">' + st.placeTxt + '（当前' + (st.placeOk ? '✓ 满足' : '✗ 不满足，需先切换场景') + '）· 需线索 ≥ ' + st.minC + ' 条（当前' + (cluesOk ? '✓' : '✗') + '）· 需先选【谁】' + extra + '</p>' +
      '<div style="text-align:right;margin-top:6px;"><button class="btn ' + (canRun ? 'gold' : '') + '" data-runplot="' + c.key + '"' + (canRun ? '' : ' disabled style="opacity:.45;cursor:not-allowed;"') + '>定计并施行</button></div></div>';
  });
  html += '</div>';
  if (state.caseResult){
    html += '<p class="muted" style="margin-top:10px;">本局上次结算：' + state.caseResult.gradeName + '（可继续搜证再试，或点下方开新局）。</p>' +
      '<button class="btn sm" id="dedNextCase">重开一局新案（重抽真相）</button>';
  }
  openModal('deduce', html, function(){
    ['Who', 'Want', 'How'].forEach(function(suffix){
      document.getElementById('d' + suffix).addEventListener('change', function(e){
        state.deduction[suffix.toLowerCase()] = e.target.value;
        openDeduceModal();
      });
    });
    ['EvWho', 'EvWant', 'EvHow'].forEach(function(suffix){
      document.getElementById('d' + suffix).addEventListener('change', function(e){
        state.deduction['ev' + suffix.slice(2)] = e.target.value;
        openDeduceModal();
      });
    });
    document.querySelectorAll('[data-runplot]').forEach(function(b){
      b.addEventListener('click', function(){ if (!b.disabled) runPlot(b.dataset.runplot); });
    });
    const nb = document.getElementById('dedNextCase');
    if (nb) nb.addEventListener('click', function(){ closeModal(true); startNextCase(); });
  });
};

/* ---------------- 7. HUD：养伤标记 ---------------- */
const _v08PrevUpdatePlayerHud = updatePlayerHud;
updatePlayerHud = function(){
  _v08PrevUpdatePlayerHud();
  try {
    const d = v08InjuryDaysLeft();
    const rl = document.getElementById('phRealm');
    if (d > 0 && rl && rl.textContent.indexOf('养伤') < 0){
      rl.textContent = rl.textContent + ' · 养伤' + d + '日';
      rl.style.color = '#f08a78';
    }
  } catch (e) {}
};

/* ---------------- 8. 初始化挂钩：把 v0.8 的新接口挂到 window.__game ---------------- */
const _v05InitMainlineV05 = initMainlineV05;
initMainlineV05 = function(){
  _v05InitMainlineV05();
  if (window.__game){
    Object.assign(window.__game, {
      v08: {
        calcOppSchemeScore: calcOppSchemeScore,
        evalOppEvidence: v08EvalOppEvidence,
        oppEvidenceList: v08OppEvidenceList,
        quickResolveOpp: quickResolveOpp,
        jupTier: v08JupTier,
        jupRecord: v08JupRecord,
        applyInjury: v08ApplyInjury,
        injuryDaysLeft: v08InjuryDaysLeft,
        restHeal: v08RestHeal,
        tick: v08Tick,
        expireOpp: v08ExpireOpp,
        openGazette: v08OpenGazetteModal,
        prepareXinmo: v08PrepareXinmoQuestions,
        openDeduceModal: openDeduceModal,
        runPlot: runPlot,
        renderCultJuPuHtml: renderCultJuPuHtml,
        exposureText: v08ExposureText,
        _data: { OPP_TEMPLATES: OPP_TEMPLATES, V08_OPP_TAGS: V08_OPP_TAGS, V08_MAIN_TAGS: V08_MAIN_TAGS, TRUTHS: TRUTHS, V08_JUP_HOWS: V08_JUP_HOWS, V08_FAKE_CLUES: V08_FAKE_CLUES }
      }
    });
  }
};
