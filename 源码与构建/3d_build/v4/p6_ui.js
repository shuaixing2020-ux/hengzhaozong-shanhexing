/* =========================================================
   10. UI 渲染、弹窗、拾取交互、主循环与初始化
   ========================================================= */
(function injectExtraStyles(){
  const st = document.createElement('style');
  st.textContent = `
    .modal.paper{--ink:#2b1d10;}
    .modal.paper .muted{color:#6b553b;}
    .modal.paper .dark-box{background:rgba(255,250,236,.6);border-color:rgba(122,86,44,.42);}
    .modal.paper .dark-box p{color:#2b1d10;}
    .modal.paper .dark-box p b,.modal.paper p b{color:#5b231a;}
    .modal.paper .btn{background:rgba(122,86,44,.12);border-color:#7a5a34;color:#2b1d10;}
    .modal.paper .btn.gold{background:#7a2b1f;border-color:#7a2b1f;color:#f6ecd4;}
    .modal.paper .tag{color:#5b231a;border-color:rgba(122,43,31,.45);}
    .muted{color:rgba(239,231,210,.62);font-size:12px;line-height:1.65;}
    .lg-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:10px;}
    @media(max-width:760px){.lg-cards{grid-template-columns:1fr;}}
    .lg-card{background:rgba(255,255,255,.04);border:1px solid rgba(217,181,108,.3);border-radius:5px;padding:12px;display:flex;flex-direction:column;gap:6px;}
    .lg-card h3{margin:0;font-size:16px;color:var(--gold);font-family:"Songti SC",serif;}
    input.riddle-input, select.sel{width:100%;background:rgba(255,255,255,.07);border:1px solid rgba(217,181,108,.4);color:#f3ead4;padding:8px 10px;border-radius:4px;font-size:14px;font-family:inherit;}
    .modal.paper input.riddle-input{background:rgba(255,255,255,.75);border-color:#8b6c44;color:#2b1d10;}
    .range-row{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px;}
    .range-row input[type=range]{flex:1;accent-color:#d9b56c;}
    .step-btn{padding:1px 7px;font-size:12px;}
    a.link{color:var(--gold);text-decoration:underline;cursor:pointer;}
  `;
  document.head.appendChild(st);
})();

let eventOpen = false;
const heldKeys = Object.create(null);
function isTypingFocus(){ const a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)); }
let lastBaiyiResult = '尚未开炉。在下方选一方丹方或符方点「开炉炼丹 / 挥毫画符」，成品会真实落入你的行囊，并在这里写明得失与剧情线索。';
let lastPlotPreview = '';

function isTimeFrozen(){
  return activeModal !== null || eventOpen;
}

function hideTooltip(){ const t = document.getElementById('tooltip'); if (t) t.style.display = 'none'; }
function openModal(type, html, onMount, paper){
  hideTooltip();
  activeModal = type;
  const root = document.getElementById('modalRoot');
  const box = document.getElementById('modalBox');
  box.className = (type === 'char' || type === 'deduce' || type === 'ta') ? 'modal wide' : (paper ? 'modal paper' : 'modal');
  if (paper && type === 'char') box.className = 'modal wide paper';
  box.innerHTML = '<button class="close" id="modalClose" title="关闭">×</button>' + html;
  root.classList.add('show');
  document.getElementById('modalClose').addEventListener('click', function(){ closeModal(); });
  if (onMount) onMount();
  renderHUD();
}
function closeModal(silent){
  activeModal = null;
  document.getElementById('modalRoot').classList.remove('show');
  if (!silent) renderAllUI();
}
function openEventModal(html, onMount){
  hideTooltip();
  eventOpen = true;
  const root = document.getElementById('eventRoot');
  const box = document.getElementById('eventBox');
  box.innerHTML = html;
  root.classList.add('show');
  if (onMount) onMount();
  renderHUD();
}
function closeEventModal(){
  eventOpen = false;
  document.getElementById('eventRoot').classList.remove('show');
  if (state.travel) state.travel.pausedEvent = false;
  renderAllUI();
}

/* ---------------- HUD ---------------- */
function renderHUD(){
  const placeEl = document.getElementById('placeBadge');
  const timeEl = document.getElementById('timeBadge');
  const simEl = document.getElementById('simState');
  const ft = formatTime(state.totalMinutes);
  if (state.travel){
    placeEl.textContent = '赶路 · ' + NODES[state.travel.from].name + ' → ' + NODES[state.travel.to].name;
  } else {
    placeEl.textContent = (state.mode === 'map' ? '区域图 · 衡照山河沙盘' : '场景 · ' + NODES[state.currentNode].name);
  }
  const noonStr = (state.mode === 'scene' && state.currentNode === 'ravine' && !state.travel)
    ? '｜午时阳气 ' + noonStrengthLabel(state.totalMinutes) : '';
  timeEl.textContent = ft.full + noonStr;
  if (state.travel){
    simEl.textContent = state.travel.pausedEvent ? '已暂停 · 途中事件处理中' : (state.travel.userPaused ? '已暂停赶路' : ('行程快进 · ' + state.speedMult + 'x'));
    simEl.className = 'pill ' + (state.travel.pausedEvent || state.travel.userPaused ? 'warn' : 'ok');
  } else if (isTimeFrozen()){
    simEl.textContent = '已暂停 · 翻阅中';
    simEl.className = 'pill warn';
  } else if (state.mode === 'map'){
    simEl.textContent = '区域图 · 时间静止（移动才耗时）';
    simEl.className = 'pill ok';
  } else {
    simEl.textContent = '场景实时 1:1（×' + state.speedMult + '）';
    simEl.className = 'pill ' + (state.speedMult === 0 ? 'warn' : 'ok');
  }

  document.getElementById('btnMode').textContent = state.mode === 'map' ? ('进入场景：' + NODES[state.currentNode].name) : '返回区域图';
  document.getElementById('btnLight').textContent = shichenName(state.totalMinutes) + ' ⇥';

  document.querySelectorAll('[data-weather]').forEach(function(b){ b.classList.toggle('active', b.dataset.weather === state.weather); });
  document.querySelectorAll('[data-speed]').forEach(function(b){ b.classList.toggle('active', parseFloat(b.dataset.speed) === state.speedMult); });

  document.getElementById('bottomHint').textContent = state.travel
    ? '赶路中：Q/E 转视角 · 1–5 开关面板（3 行程 / 4 记事）· 9 全展 · 0 全收'
    : (state.mode === 'map'
      ? '左键点节点/路线选目的地（再点启程）· 拖拽或滚轮调视角 · Q/E 转视角 · 1–5 面板 · 9/0 全展/全收'
      : '左键点物靠近互动 · WASD 长按连续走位 · Q/E 转视角 · B 行囊穿戴 · 1–5 面板 · 9/0 全展/全收');

  // 线索按钮上的数量角标（直接更新文字）
  document.getElementById('btnClues').textContent = '线索册（' + state.clues.length + '）';
  if (typeof updatePlayerHud === 'function') updatePlayerHud();
}

/* ---------------- 面板模块化（1–5 / 9 全展 / 0 全收） ---------------- */
const PANEL_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5'];
let panelVis = { m1: false, m2: false, m3: true, m4: false, m5: false };

function npcAttTagsHtml(){
  const attWords = { zhou: '周师兄', shop: '药铺掌柜', wood: '老樵夫', elder: '值守执事' };
  let s = '';
  ['zhou', 'shop', 'wood', 'elder'].forEach(function(k){
    const a = state.npcAtt[k];
    const word = a >= 2 ? '恩重' : (a === 1 ? '友善' : (a <= -2 ? '深戒' : (a === -1 ? '生疑' : '平淡')));
    s += '<span class="tag">' + attWords[k] + '·' + word + '</span>';
  });
  return s;
}

function noonCountdownText(){
  const dayBase = Math.floor(state.totalMinutes / 1440) * 1440;
  const minOfDay = ((state.totalMinutes % 1440) + 1440) % 1440;
  const target = minOfDay < 11 * 60 ? dayBase + 11 * 60 : (minOfDay < 13 * 60 ? dayBase + 13 * 60 : dayBase + 1440 + 11 * 60);
  const diff = Math.max(0, Math.round(target - state.totalMinutes));
  const hrs = Math.floor(diff / 60), remMin = diff % 60;
  const prefix = minOfDay >= 11 * 60 && minOfDay < 13 * 60 ? '午时阳气正盛，距未时（窗口结束）' : '距下一个午时初（11:00）';
  const durTxt = (hrs > 0 ? hrs + ' 小时 ' : '') + remMin + ' 分';
  return prefix + '还有 <b>' + durTxt + '</b>（共 ' + diff + ' 分钟）';
}

function taskEventHtml(showYang){
  let out = '<div class="sec-title" style="font-size:12.5px;color:var(--gold);letter-spacing:.1em;">任务与事件 <span style="font-size:11px;font-weight:normal;color:rgba(239,231,210,.55);letter-spacing:0;">按 4 开关</span></div>';
  out += '<div class="dark-box" style="padding:8px;margin-bottom:6px;"><div class="dt">断魂涧邀约 · 第 1 日午时（11:00–13:00）</div>' +
    '<p style="margin:3px 0;">有人邀你去断魂涧采三阴草。日头越毒，涧底阳气越盛，也越容易被人借力做局。</p>' +
    '<p class="muted" id="m4NoonCd" style="margin-top:4px;">' + noonCountdownText() + '</p></div>';
  if (showYang){
    const ns = Math.round(noonStrength(state.totalMinutes) * 100);
    out += '<div class="dark-box" style="margin-bottom:6px;padding:8px;"><p style="margin:2px 0;">午时阳气强度：<b id="ravineYangTxt" style="color:#f0cd7d;">' + ns + '%</b>（' + noonStrengthLabel(state.totalMinutes) + '）</p><div class="bar" style="margin-top:4px;"><i id="ravineYangBar" style="width:' + Math.max(3, ns) + '%;background:linear-gradient(90deg,#d89a3a,#ffe49a);"></i></div></div>';
  }
  const last4 = state.clues.slice(-4).reverse();
  out += '<div class="dark-box" style="padding:8px;margin-bottom:6px;"><p style="margin:0 0 4px;">已收集线索：<b style="color:#f0cd7d;">' + state.clues.length + '</b> 条</p>' +
    (last4.length ? '<div>' + last4.map(function(id){ return '<span class="tag">' + (CLUES[id] ? CLUES[id].title : id) + '</span>'; }).join('') + '</div>' : '<p class="muted" style="margin:2px 0;">尚无实证。建议先去山门找周师兄、值守执事问话，或去百草堂看药包纸。</p>') +
    '<div style="margin-top:5px;"><button class="btn sm" data-qopen="clues">翻开木刻卷宗线索册</button></div></div>';
  out += '<div style="margin:2px 0 4px;">' + npcAttTagsHtml() + '</div>';
  out += '<p class="muted" style="margin-top:4px;">推演台状态：' + turtleStageText() + '（天机痕迹只观象，不显数）</p>';
  return out;
}

function quickPanelHtml(){
  const items = [
    ['clues', '线索卷宗'], ['ta', '推演台·龟甲'],
    ['baiyi', '百艺谱'], ['deduce', '立论 · 设局'],
    ['riddle', '残卷谜'], ['save', '存档 / 读档']
  ];
  let out = '<div class="sec-title" style="font-size:12.5px;color:var(--gold);letter-spacing:.1em;">功能面板 <span style="font-size:11px;font-weight:normal;color:rgba(239,231,210,.55);letter-spacing:0;">按 5 开关</span></div>';
  out += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">';
  items.forEach(function(it){
    out += '<button class="btn" data-qopen="' + it[0] + '" style="padding:9px 6px;font-size:12.5px;">' + it[1] + '</button>';
  });
  out += '</div>';
  out += '<p class="muted" style="margin-top:6px;">翻阅册页、推演、立论期间时间自动冻结，不会错过午时。</p>';
  return out;
}

function bindQuickOpenButtons(box){
  box.querySelectorAll('[data-qopen]').forEach(function(b){
    b.addEventListener('click', function(){
      const k = b.dataset.qopen;
      if (k === 'clues') openCluesModal();
      else if (k === 'ta') openTaModal();
      else if (k === 'baiyi') openBaiyiModal();
      else if (k === 'deduce') openDeduceModal();
      else if (k === 'riddle') openRiddleModal();
      else if (k === 'save') openSaveModal();
    });
  });
}

function applyPanelVisibility(){
  const lp = document.getElementById('charPanel'), rp = document.getElementById('contextPanel');
  PANEL_ORDER.forEach(function(m){
    [lp, rp].forEach(function(root){
      if (!root) return;
      root.querySelectorAll('[data-mod="' + m + '"]').forEach(function(el){
        el.style.display = panelVis[m] ? 'block' : 'none';
      });
    });
  });
  const leftHas = lp && Array.from(lp.querySelectorAll('[data-mod]')).some(function(el){ return el.style.display !== 'none'; });
  const rightHas = rp && Array.from(rp.querySelectorAll('[data-mod]')).some(function(el){ return el.style.display !== 'none'; });
  document.getElementById('leftPanel').style.display = leftHas ? '' : 'none';
  document.getElementById('rightPanel').style.display = rightHas ? '' : 'none';
  document.querySelectorAll('#panelDock [data-pmod]').forEach(function(b){
    b.classList.toggle('active', !!panelVis[b.dataset.pmod]);
  });
}

function setAllPanels(val){
  PANEL_ORDER.forEach(function(m){ panelVis[m] = val; });
  applyPanelVisibility();
}
function expandAllPanels(){ setAllPanels(true); }
function collapseAllPanels(){ setAllPanels(false); }

function buildPanelDock(){
  const st = document.createElement('style');
  st.textContent = `
  #panelDock{position:fixed;left:50%;bottom:46px;transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:center;max-width:min(97vw,1280px);padding:5px 7px;flex-wrap:nowrap;background:rgba(8,15,21,.88);border:1px solid rgba(217,181,108,.38);border-radius:6px;box-shadow:0 6px 22px rgba(0,0,0,.42);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}
  #panelDock .dock-btn{appearance:none;border:1px solid rgba(217,181,108,.28);background:rgba(20,31,40,.88);color:var(--paper);font-family:inherit;font-size:12px;padding:4px 9px;border-radius:3px;cursor:pointer;transition:all .15s;white-space:nowrap;}
  #panelDock .dock-btn:hover{border-color:var(--gold);color:#ffefc8;}
  #panelDock .dock-btn.active{background:rgba(150,108,38,.62);border-color:var(--gold);color:#fff0c8;font-weight:700;}
  #panelDock .dock-sep{width:1px;height:18px;background:rgba(217,181,108,.3);margin:0 3px;}
  `;
  document.head.appendChild(st);
  const d = document.createElement('div');
  d.id = 'panelDock';
  const btns = [
    ['m1', '1 道基灵根', '人物属性、境界气血法力神识、灵根与洗髓（按 1 开关）'],
    ['m2', '2 脚力移动', '脚力乘区、大境界层数、负重与带人速度调节（按 2 开关）'],
    ['m3', '3 行程目标', '区域图路线行程 / 场景内可交互目标导航（按 3 开关）'],
    ['m4', '4 任务事件', '主线任务、午时窗口倒计时、线索摘要与 NPC 态度（按 4 开关）'],
    ['m5', '5 功能面板', '线索册、推演台、百艺、立论、残卷谜、存读档入口（按 5 开关）']
  ];
  d.innerHTML = btns.map(function(b){ return '<button class="dock-btn" data-pmod="' + b[0] + '" title="' + b[2] + '">' + b[1] + '</button>'; }).join('') +
    '<span class="dock-sep"></span>' +
    '<button class="dock-btn" id="dockExpandAll" title="展开全部面板（快捷键 9）">全部展开</button>' +
    '<button class="dock-btn" id="dockCollapseAll" title="收起全部面板，只看干净 3D 画面（快捷键 0）">全部收起</button>' +
    '<span class="dock-sep"></span>' +
    '<button class="dock-btn" id="dockRotL" title="向左旋转视角（快捷键 Q，长按连续旋转）">Q ⟲</button>' +
    '<button class="dock-btn" id="dockRotR" title="向右旋转视角（快捷键 E，长按连续旋转）">⟳ E</button>' +
    '<span class="dock-sep"></span>' +
    '<button class="dock-btn" id="dockBag" style="border-color:rgba(240,205,125,.7);color:#ffe6a3;font-weight:700;" title="打开行囊与身体穿戴（快捷键 B）：查看背包物品、穿戴护符/药篓/斗笠、服用丹药">🎒 行囊 B</button>';
  document.body.appendChild(d);
  d.addEventListener('pointerdown', function(e){ e.stopPropagation(); });
  d.addEventListener('click', function(e){ e.stopPropagation(); });
  d.querySelectorAll('[data-pmod]').forEach(function(b){
    b.addEventListener('click', function(){
      const m = b.dataset.pmod;
      panelVis[m] = !panelVis[m];
      applyPanelVisibility();
    });
  });
  document.getElementById('dockExpandAll').addEventListener('click', expandAllPanels);
  document.getElementById('dockCollapseAll').addEventListener('click', collapseAllPanels);
  document.getElementById('dockRotL').addEventListener('click', function(){ camState.theta += 0.35; });
  document.getElementById('dockRotR').addEventListener('click', function(){ camState.theta -= 0.35; });
  document.getElementById('dockBag').addEventListener('click', function(){ openBagModal(); });
}

/* ---------------- 左栏：角色 / 脚力卡 ---------------- */
function renderCharPanel(){
  const box = document.getElementById('charPanel');
  const sp = calcSpeed({ terrainMod: (state.mode === 'scene' && state.currentNode !== 'gate' ? -0.3 : 0) });
  const hp = Math.round(state.stats.hp), mp = Math.round(state.stats.mp), spt = Math.round(state.stats.sp);
  const lg = state.linggen;
  const maxLifeNow = state.lifespanMax - state.lifespanLostDays / 360;

  let html = '<div class="sec-title" style="font-size:13px;color:var(--gold);letter-spacing:.1em;margin-bottom:6px;">外门弟子 · 道基</div>';
  html += '<div class="card-line">境界：<b style="color:#f0cd7d;">' + REALMS[state.realmIdx].name + ' ' + state.layer + ' 层</b>（寿元上限 ' + maxLifeNow.toFixed(1) + ' 年）</div>';
  html += '<div class="bar-row"><span class="lbl">气血</span><div class="bar"><i style="width:' + hp + '%;background:#e06452;"></i></div><span>' + hp + '</span></div>';
  html += '<div class="bar-row"><span class="lbl">法力</span><div class="bar"><i style="width:' + mp + '%;background:#4d9de0;"></i></div><span>' + mp + '</span></div>';
  html += '<div class="bar-row"><span class="lbl">神识</span><div class="bar"><i style="width:' + spt + '%;background:#9d7be0;"></i></div><span>' + spt + '</span></div>';

  // 灵根与洗髓
  html += '<div class="sec-title" style="font-size:13px;color:var(--gold);letter-spacing:.1em;margin:10px 0 5px;">灵根与因果</div>';
  if (lg){
    html += '<div class="dark-box" style="padding:8px;margin-bottom:6px;"><p style="margin:2px 0;"><b style="color:#f0cd7d;">' + lg.tier + ' · ' + lg.name + '</b></p>' +
      '<p style="margin:2px 0;font-size:11.5px;">元素：' + lg.elements.join(' · ') + '｜修速效率 ' + lg.eff + '</p>' +
      '<p style="margin:2px 0;font-size:11.5px;">脚力修正：' + (lg.speedBonus ? '+' + Math.round(lg.speedBonus * 100) + '%' : '无加成') + '</p></div>';
  } else {
    html += '<div class="dark-box" style="padding:8px;margin-bottom:6px;"><p style="margin:0;">尚未选定灵根（可随时重选或洗髓）。</p><div style="margin-top:5px;"><button class="btn sm gold" id="cpPickLg">择灵根</button></div></div>';
  }
  html += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px;">' +
    (lg ? '<button class="btn sm" id="cpWash">洗髓换根（寿元上限 −5%）</button>' : '') +
    '<span class="muted">功德 ' + state.merit + ' · 业力 ' + state.karma + '</span></div>';
  if (state.lifespanLostDays > 0) html += '<div class="card-line" style="color:#f08a78;">累计折损寿元：' + state.lifespanLostDays + ' 日</div>';

  // m1 附注快捷键提示
  html += '<div class="muted" data-detail="按 1 开关本栏（道基与灵根）· 按 2 看脚力乘区 · 按 4 看任务事件 · 按 5 看快捷功能 · 按 9 全部展开 · 按 0 全部收起。气血、法力、神识已固定在左上方常驻状态卡显示，收起面板也不会消失。" style="margin-top:6px;font-size:11px;cursor:help;">按 1–5 开关分栏 · 按 0 收起后上方状态栏仍在</div>';

  // 脚力与速度影响（m2 独立模块）
  let html2 = '<div class="sec-title" style="font-size:12.5px;color:var(--gold);letter-spacing:.1em;">脚力与移动属性 <span style="font-size:11px;font-weight:normal;color:rgba(239,231,210,.55);letter-spacing:0;">按 2 开关</span></div>';
  html2 += '<div class="dark-box" style="padding:8px;margin-bottom:6px;">';
  html2 += '<p style="margin:2px 0;">有效脚力：<b style="color:#f0cd7d;">' + sp.eff + ' 里/时辰</b></p>';
  if (state.mode === 'scene') html2 += '<p style="margin:2px 0;">场景步速：' + sceneMoveSpeed().toFixed(2) + ' 格/秒</p>';
  sp.factors.slice(1).forEach(function(f){
    html2 += '<div class="card-line" style="font-size:11px;line-height:1.5;"><span style="color:rgba(239,231,210,.6);">' + f.k + '：</span>' + f.v + '</div>';
  });
  html2 += '<div class="range-row" style="white-space:nowrap;margin-top:5px;"><span style="flex:none;">大境界</span><select class="sel" id="realmSelect" style="padding:2px 4px;font-size:11.5px;">' +
    REALMS.map(function(r, i){ return '<option value="' + i + '"' + (i === state.realmIdx ? ' selected' : '') + '>' + r.name + '</option>'; }).join('') + '</select><span style="flex:none;margin-left:6px;">层数</span><button class="btn sm step-btn" id="layerMinus">−</button><b style="width:18px;text-align:center;">' + state.layer + '</b><button class="btn sm step-btn" id="layerPlus">+</button></div>';
  const cwNow = (typeof calcCarry === 'function') ? calcCarry() : { total: 0, cap: 60, pct: 0 };
  html2 += '<div class="dark-box" style="padding:7px;margin-top:6px;"><div style="display:flex;justify-content:space-between;font-size:11.5px;"><span>真实负重</span><b style="color:#f0cd7d;">' + cwNow.total + ' / ' + cwNow.cap + ' 斤（' + cwNow.pct + '%）</b></div><div class="bar" style="margin:5px 0;"><i style="width:' + Math.min(100, cwNow.pct) + '%;background:' + (cwNow.pct > 100 ? '#e06452' : '#7ec8a8') + ';"></i></div><button class="btn sm gold" id="openBagFromM2" style="width:100%;">行囊与穿戴（B）</button></div>';
  html2 += '<div class="range-row"><span>带人 ' + uiMods.companions + ' 人</span><input type="range" id="compSlider" min="0" max="3" step="1" value="' + uiMods.companions + '"></div>';
  html2 += '</div>';
  html2 += '<p class="muted">修为越高、层数越高脚力越快；负重、带人、雨雪山道都会拖慢速度。</p>';

  box.innerHTML = '<div data-mod="m1">' + html + '</div><div data-mod="m2">' + html2 + '</div>';
  applyPanelVisibility();

  const bPick = document.getElementById('cpPickLg');
  if (bPick) bPick.addEventListener('click', function(){ openLinggenModal(false, ''); });
  const bWash = document.getElementById('cpWash');
  if (bWash) bWash.addEventListener('click', function(){
    openEventModal('<h2>洗髓确认</h2><div class="dark-box"><p style="font-size:13.5px;line-height:1.9;">洗髓一次将：寿元上限 <b>−5%</b>（当前 ' + state.lifespanMax + ' → ' + (Math.round(state.lifespanMax * 0.95 * 10) / 10) + '），业力 <b>+1</b>。<br>境界与已定证 / 已学百艺不变，重随机三组灵根供你择一。灵根不影响推理能力。</p></div><div style="display:flex;gap:10px;justify-content:flex-end;"><button class="btn" id="washNo">作罢</button><button class="btn gold" id="washYes">确认洗髓</button></div>', function(){
      document.getElementById('washNo').addEventListener('click', closeEventModal);
      document.getElementById('washYes').addEventListener('click', function(){ closeEventModal(); washMarrow(); });
    });
  });
  document.getElementById('layerMinus').addEventListener('click', function(){ state.layer = Math.max(1, state.layer - 1); afterSpeedChange(); });
  document.getElementById('layerPlus').addEventListener('click', function(){ state.layer = Math.min(9, state.layer + 1); afterSpeedChange(); });
  document.getElementById('realmSelect').addEventListener('change', function(e){ state.realmIdx = parseInt(e.target.value, 10); afterSpeedChange(); });
  const bOB2 = document.getElementById('openBagFromM2');
  if (bOB2) bOB2.addEventListener('click', function(){ openBagModal(); });
  document.getElementById('compSlider').addEventListener('input', function(e){ uiMods.companions = parseInt(e.target.value, 10); afterSpeedChange(); });
}
function afterSpeedChange(){
  refreshMapTimeLabels(); updateMapHighlights(); renderCharPanel();
  if (!state.travel) renderRightPanel();
  renderHUD();
}
function updateTravelSpeedLive(){ refreshMapTimeLabels(); updateMapHighlights(); }

/* ---------------- 右栏：地图行程 / 场景导航 ---------------- */
function renderRightPanel(){
  const box = document.getElementById('contextPanel');
  if (state.travel && state.travel.running){ renderTravelPanel(box); return; }

  if (state.mode === 'map'){
    const cur = state.currentNode;
    if (uiSelDest === cur || NODES[uiSelDest] === undefined){
      uiSelDest = Object.keys(NODES).find(function(k){ return k !== cur; });
    }
    const dest = uiSelDest;
    const est = estimateRoute(cur, dest);
    const arrMin = state.totalMinutes + est.minutes;
    const w = windowStatus(arrMin, state.totalMinutes);
    const f = est.route;

    let m3 = '<div style="font-size:13px;color:var(--gold);letter-spacing:.1em;margin-bottom:6px;">行程与路线导航 <span style="font-size:11px;color:rgba(239,231,210,.55);font-weight:normal;">按 3 开关</span></div>';
    m3 += '<div class="card-line">当前所在：<b style="color:#f0cd7d;">' + NODES[cur].name + '</b>（' + NODES[cur].sub + '）</div>';
    m3 += '<div style="display:flex;gap:6px;margin:8px 0;flex-wrap:wrap;">' +
      Object.keys(NODES).map(function(k){ return '<button class="btn sm' + (k === dest ? ' gold' : '') + '" data-nodebtn="' + k + '">' + NODES[k].name + '</button>'; }).join('') + '</div>';
    m3 += '<div class="dark-box" style="margin-top:6px;"><div class="dt">前往 ' + NODES[dest].name + ' · 路线：' + f.terrainType + '</div>' +
      '<p>' + f.desc + '</p>' +
      '<p>路程：<b>' + f.dist + ' 里</b>　地形：' + (f.terrainMod * 100) + '%　天气：' + WEATHER_INFO[state.weather].name + '</p>' +
      '<p>有效脚力：<b style="color:#f0cd7d;">' + est.sp.eff + ' 里/时辰</b>（按 2 看脚力乘区）</p>' +
      '<p>预计耗时：<b style="color:#f0cd7d;">' + formatDur(est.minutes) + '</b></p>' +
      '<p>预计到达：<b>' + formatTime(arrMin).full + '</b>　<span class="tag ' + w.tagCls + '">' + w.label + '</span></p></div>';
    m3 += '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button class="btn gold" id="btnGoTravel" style="flex:1;">启程前往</button>' +
      '<button class="btn" id="btnGoInstant" title="立即抵达目的地，途中事件自动按稳妥分支结算">立即到达</button></div>';
    m3 += '<div style="margin-top:8px;"><button class="btn sm" id="btnEnterCur" style="width:100%;">走进当前所在场景：' + NODES[cur].name + '</button></div>';

    box.innerHTML = '<div data-mod="m3">' + m3 + '</div><div data-mod="m4">' + taskEventHtml(false) + '</div><div data-mod="m5">' + quickPanelHtml() + '</div>';
    applyPanelVisibility();
    box.querySelectorAll('[data-nodebtn]').forEach(function(b){
      b.addEventListener('click', function(){
        const k = b.dataset.nodebtn;
        if (k === state.currentNode){ setMode('scene'); toast('已进入当前所在场景：' + NODES[k].name); return; }
        uiSelDest = k; updateMapHighlights(); renderRightPanel();
      });
    });
    document.getElementById('btnGoTravel').addEventListener('click', function(){ startTravel(dest, false); });
    document.getElementById('btnGoInstant').addEventListener('click', function(){ startTravel(dest, true); });
    document.getElementById('btnEnterCur').addEventListener('click', function(){ setMode('scene'); });
    bindQuickOpenButtons(box);
    updateMapHighlights();
  } else {
    const k = state.currentNode, info = NODES[k];
    let m3 = '<div style="font-size:13px;color:var(--gold);letter-spacing:.1em;margin-bottom:4px;">场景导航 · ' + info.name + ' <span style="font-size:11px;color:rgba(239,231,210,.55);font-weight:normal;">按 3 开关</span></div>';
    m3 += '<div class="card-line" style="color:rgba(239,231,210,.8);">' + info.desc + '</div>';
    m3 += '<div style="font-size:12px;color:var(--gold);margin:9px 0 5px;">可交互目标（点名称或 3D 标签皆自动走过去）：</div>';
    Object.keys(SCENES[k].interactById).forEach(function(ik){
      const rec = SCENES[k].interactById[ik];
      m3 += '<button class="btn sm" data-walkto="' + ik + '" style="display:block;width:100%;text-align:left;margin-bottom:5px;padding:7px 10px;">' +
        '<span style="color:' + (rec.info.kind === 'npc' ? '#9ee8f5' : (rec.info.kind === 'boss' ? '#ff9f8d' : '#f6d48a')) + ';">●</span> ' + rec.info.label + '</button>';
    });
    m3 += '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button class="btn sm" id="scTravelOut">去别的区域</button><button class="btn sm" id="scMeditate">打坐 / 等到午时</button></div>';

    box.innerHTML = '<div data-mod="m3">' + m3 + '</div><div data-mod="m4">' + taskEventHtml(k === 'ravine') + '</div><div data-mod="m5">' + quickPanelHtml() + '</div>';
    applyPanelVisibility();
    box.querySelectorAll('[data-walkto]').forEach(function(b){
      b.addEventListener('click', function(){
        const rec = SCENES[k].interactById[b.dataset.walkto];
        if (rec) walkToInteract(rec.info);
      });
    });
    document.getElementById('scTravelOut').addEventListener('click', function(){ setMode('map'); toast('已展开山河图，点击目的地即可安排行程'); });
    document.getElementById('scMeditate').addEventListener('click', function(){ openInteraction({ kind: 'poi', id: 'meditate', label: '吐纳蒲团', scene: 'gate' }); });
    bindQuickOpenButtons(box);
  }
}

function renderTravelPanel(box){
  const tr = state.travel;
  const r = ROUTES[tr.key];
  const estTot = tr.traveledMinutes / Math.max(0.001, tr.progress);
  const doneDist = Math.round(tr.progress * tr.dist);
  const remainMin = Math.max(0, estTot - tr.traveledMinutes);
  let rateTxt = tr.speedMode === 'realtime' ? ('场景实时（现实 1 秒 = 游戏 1 秒）× ' + state.speedMult) : (tr.speedMode === 'book' ? ('书规原速（1x 下现实 1 秒 = ' + ['1 日', '5 日', '1 个月', '3 个月', '1 年'][state.realmIdx] + '）× ' + state.speedMult) : ('原型演示速（现实 1 秒 = 游戏 60 分钟）× ' + state.speedMult));

  let m3 = '<div style="font-size:13px;color:var(--gold);letter-spacing:.1em;margin-bottom:6px;">行程进行中（快进表） <span style="font-size:11px;color:rgba(239,231,210,.55);font-weight:normal;">按 3 开关</span></div>' +
    '<div class="dark-box"><div class="dt">' + NODES[tr.from].name + ' → ' + NODES[tr.to].name + '</div>' +
    '<p>地形：' + r.terrainType + '（修正 ' + (r.terrainMod * 100) + '%）· 天气：' + WEATHER_INFO[state.weather].name + '</p>' +
    '<p>已行 <b style="color:#f0cd7d;" id="trDistTxt">' + doneDist + '</b> / ' + tr.dist + ' 里（<span id="trPctTxt">' + Math.round(tr.progress * 100) + '</span>%）</p>' +
    '<div class="bar" style="height:10px;margin:6px 0;"><i id="trProgressBar" style="width:' + Math.round(tr.progress * 100) + '%;background:linear-gradient(90deg,#b98a2e,#f4d278);"></i></div>' +
    '<p>当前时刻：<b id="trTimeTxt">' + formatTime(state.totalMinutes).full + '</b></p>' +
    '<p>预计剩余：<b id="trEtaTxt">' + formatDur(remainMin) + '</b></p>' +
    '<p>抵达预估：<b id="trArrTxt">' + formatTime(tr.startTotalMin + estTot + tr.extraMinutes).clock + '</b>　<span class="tag ' + windowStatus(tr.startTotalMin + estTot + tr.extraMinutes, tr.startTotalMin).tagCls + '">' + windowStatus(tr.startTotalMin + estTot + tr.extraMinutes, tr.startTotalMin).label + '</span></p>' +
    '<p class="muted" style="margin-top:4px;">推进模式：' + rateTxt + '</p></div>';

  m3 += '<div style="font-size:12px;color:var(--gold);margin:6px 0;">推进尺度（顶部 1x/2x/5x/10x 亦可调）：</div>' +
    '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;">' +
    '<button class="btn sm' + (tr.speedMode === 'demo' ? ' gold' : '') + '" data-tspeed="demo">原型演示速（1 现实秒 = 1 游戏小时）</button>' +
    '<button class="btn sm' + (tr.speedMode === 'realtime' ? ' gold' : '') + '" data-tspeed="realtime">场景实时尺度（1 现实秒 = 游戏 1 秒）</button>' +
    '<button class="btn sm' + (tr.speedMode === 'book' ? ' gold' : '') + '" data-tspeed="book">书规原速（' + REALMS[state.realmIdx].name + '：1 秒 = ' + (REALMS[state.realmIdx].dayMinPerSec / 60) + ' 时辰）</button></div>';

  m3 += '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
    '<button class="btn" id="trPauseBtn" style="flex:1;">' + (tr.userPaused ? '继续赶路' : '暂停赶路') + '</button>' +
    '<button class="btn gold" id="trInstantBtn" style="flex:1;">立即到达</button></div>';

  const m4 = '<div class="sec-title" style="font-size:12.5px;color:var(--gold);letter-spacing:.1em;">途中事件与窗口 <span style="font-size:11px;color:rgba(239,231,210,.55);font-weight:normal;">按 4 开关</span></div>' +
    '<div class="dark-box" id="trNotesBox" style="max-height:180px;overflow-y:auto;margin-bottom:6px;">' +
    (tr.notes.length ? tr.notes.map(function(n){ return '<p>· ' + n + '</p>'; }).join('') : '<p class="muted">一路暂且平静。途中事件触发时会自动暂停并弹出分支，不会悄悄略过。</p>') + '</div>' +
    '<p class="muted" id="m4NoonCd">' + noonCountdownText() + '</p>';

  box.innerHTML = '<div data-mod="m3">' + m3 + '</div><div data-mod="m4">' + m4 + '</div><div data-mod="m5">' + quickPanelHtml() + '</div>';
  applyPanelVisibility();
  box.querySelectorAll('[data-tspeed]').forEach(function(b){
    b.addEventListener('click', function(){ tr.speedMode = b.dataset.tspeed; renderRightPanel(); });
  });
  document.getElementById('trPauseBtn').addEventListener('click', function(){ tr.userPaused = !tr.userPaused; renderRightPanel(); renderHUD(); });
  document.getElementById('trInstantBtn').addEventListener('click', function(){ finishTravelNow(); });
  bindQuickOpenButtons(box);
}

function updateTravelLiveDom(){
  const tr = state.travel;
  if (!tr) return;
  const bar = document.getElementById('trProgressBar');
  if (!bar) return;
  const estTot = tr.traveledMinutes / Math.max(0.001, tr.progress);
  const doneDist = Math.round(tr.progress * tr.dist);
  const remainMin = Math.max(0, estTot - tr.traveledMinutes);
  bar.style.width = Math.round(tr.progress * 100) + '%';
  document.getElementById('trDistTxt').textContent = doneDist;
  document.getElementById('trPctTxt').textContent = Math.round(tr.progress * 100);
  document.getElementById('trTimeTxt').textContent = formatTime(state.totalMinutes).full;
  document.getElementById('trEtaTxt').textContent = formatDur(remainMin);
}

function renderAllUI(){
  renderHUD();
  renderCharPanel();
  renderRightPanel();
  applyPanelVisibility();
}

/* ---------------- 灵根弹窗 ---------------- */
function getLegacyKey(){
  if (state.inheritedLegacy) return null;
  try { return localStorage.getItem('hz_legacy_baiyi'); } catch (e) { return null; }
}
function openLinggenModal(isWash, noteHtml){
  let html = '<h2>先天灵根 · 三择一' + (isWash ? '（洗髓重随）' : '') + '</h2>';
  if (noteHtml) html += '<div class="dark-box" style="border-color:rgba(143,208,165,.5);">' + noteHtml + '</div>';
  html += '<p class="muted">灵根决定修速效率、脚力加成与百艺亲和，<b>绝不决定推理能力</b>——断魂涧的局，杂灵根一样能破。相生搭配已标在下方。</p>';
  html += '<div class="lg-cards">';
  state.linggenOptions.forEach(function(lg, i){
    html += '<div class="lg-card"><h3>' + lg.name + '</h3>' +
      '<div><span class="tag warn">' + lg.tier + '</span></div>' +
      '<p style="font-size:12px;margin:0;">五行：' + lg.elements.join('、') + '<br>' + lg.cycle + '</p>' +
      '<p style="font-size:12px;margin:0;">修速效率 ×' + lg.eff + '｜脚力 ' + (lg.speedBonus ? '+' + Math.round(lg.speedBonus * 100) + '%' : '无加成') + '<br>百艺亲和：' + lg.craft + '</p>' +
      '<p class="muted" style="margin:0;font-size:11.5px;">' + lg.note + '</p>' +
      '<button class="btn gold" data-lgpick="' + i + '" style="margin-top:auto;">选定此灵根</button></div>';
  });
  html += '</div>';
  const legacyKey = getLegacyKey();
  if (legacyKey && BAIYI_DEF.some(function(b){ return b.key === legacyKey; })){
    const nm = BAIYI_DEF.find(function(b){ return b.key === legacyKey; }).name;
    html += '<div class="dark-box" style="margin-top:12px;border-color:rgba(143,208,165,.55);"><p>检测到上一周目留下的定证道基：<b>【' + nm + '艺】宗师 · 永驻巅峰</b>（可跨周目继承一门）。</p><button class="btn sm gold" id="btnInheritLegacy">继承【' + nm + '艺】</button></div>';
  }
  html += '<p class="muted" style="margin-top:10px;">本次开局：' + state.linggenOptions.map(function(x){ return x.tier + '「' + x.name + '」'; }).join('、') + '</p>';
  openEventModal(html, function(){
    document.querySelectorAll('[data-lgpick]').forEach(function(b){
      b.addEventListener('click', function(){ selectLinggen(parseInt(b.dataset.lgpick, 10)); });
    });
    const ib = document.getElementById('btnInheritLegacy');
    if (ib) ib.addEventListener('click', function(){ inheritLegacy(legacyKey); ib.outerHTML = '<span class="tag ok">已继承定证之艺</span>'; });
  });
}

/* ---------------- 线索册（木刻卷宗风） ---------------- */
function openCluesModal(){
  const ft = formatTime(state.totalMinutes);
  let html = '<h2>卷宗 · 断魂涧三阴草案</h2><p style="font-size:13px;color:#5b231a;">衡照宗外门案牍摘录 · 当前录于 ' + ft.full + '</p>';
  html += '<div class="dark-box"><p><b>已知约局：</b>第 1 日午时（11:00–13:00）赴断魂涧。第 1 日辰时（08:00）启程时尚有余裕，但因地形与天气，脚程未必由你。</p></div>';
  html += '<h4>已录线索（' + state.clues.length + ' 条）</h4>';
  if (!state.clues.length){
    html += '<p style="font-size:13px;">卷宗还空着。不妨去：① 山门前观察<b>周师兄袖口</b>、查<b>值守老执事</b>的名簿；② 去青梧坊<b>百草堂</b>翻包药纸与账册、找伙计套话；③ 去<b>断魂涧</b>看三阴草、柴棚柴刀与朱砂阵位。</p>';
  } else {
    html += '<div style="max-height:46vh;overflow-y:auto;padding-right:4px;">';
    state.clues.forEach(function(id, i){
      const c = CLUES[id];
      if (!c) return;
      html += '<div class="dark-box" style="margin-bottom:7px;"><p><b style="color:#7a2b1f;">卷之 ' + (i + 1) + ' · [' + c.tag + '] ' + c.title + '</b></p><p style="font-size:12.5px;">' + c.text + '</p></div>';
    });
    html += '</div>';
  }
  if (state.insights.length){
    html += '<h4>百艺额外洞察（非通关必需，属多知道的一点）</h4><div class="dark-box">' + state.insights.map(function(s){ return '<p>· ' + s + '</p>'; }).join('') + '</div>';
  }
  html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;flex-wrap:wrap;gap:8px;">' +
    '<span style="font-size:12px;color:#6b553b;">旁注：天机异象与人心恩仇，此册皆不记数，只记形迹。</span>' +
    '<button class="btn gold" id="clueToDeduce">带着这些线索去「立论 · 设局」</button></div>';
  openModal('clues', html, function(){
    document.getElementById('clueToDeduce').addEventListener('click', function(){ openDeduceModal(); });
  }, true);
}

/* ---------------- 推演台：只画龟甲异象，不暴露任何数值 ---------------- */
function openTaModal(){
  let html = '<h2>推演台 · 缺角老龟甲</h2><p class="muted">它嘴碎，但从不说假话；只会指方向、指矛盾、指缺口——<b>永远不会直接替你写凶手是谁</b>。每次开口，耗神识，也耗一点你自己看不见的东西。</p>';
  html += '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:10px 0;">' +
    '<canvas id="turtleCanvas" width="230" height="220" style="background:#0b141b;border-radius:6px;border:1px solid rgba(217,181,108,.25);"></canvas>' +
    '<div style="flex:1;min-width:230px;">' +
      '<div class="dark-box" style="margin-bottom:8px;"><p style="color:#f0cd7d;"><b>龟甲当前异象</b></p><p>' + turtleStageText() + '</p><p style="font-size:12px;color:rgba(239,231,210,.72);">' +
        (state.trace === 0 ? '壳面温润光洁，只缺了当年在溪边磕掉的那一角。' :
         state.trace <= 2 ? '掌心能觉出一点微热，像揣了块晒过太阳的鹅卵石。' :
         state.trace <= 5 ? '热气往上钻，壳面新添了几道浅纹。窗外的天，似乎比刚才阴了一点。' :
         '龟甲烫得几乎拿不住，裂纹里泛着暗红。你总觉得头顶的云压得比旁处低。') + '</p></div>' +
      '<div class="muted">天机痕迹不可视、不计量。若它开始发烫生裂，你自会知道。</div>' +
    '</div></div>';
  if (state.lastTaText){
    html += '<h4>老龟方才说的（' + (state.lastTaLevel || '') + '）</h4><div class="dark-box" style="border-color:rgba(217,181,108,.55);"><p style="font-size:13.5px;color:#f5e6c8;line-height:1.95;">' + state.lastTaText + '</p></div>';
  }
  html += '<h4>叩问龟甲（消耗神识）</h4><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
    Object.keys(TA_LEVELS).forEach ? '' : '';
  ['dir', 'contra', 'gap'].forEach(function(k){
    const lv = TA_LEVELS[k];
    const cleanHint = String(lv.hint).replace(/[（(]，?\s*痕迹\s*[+＋]\s*\d+\s*[)）]/g, '').replace(/，?\s*痕迹\s*[+＋]\s*\d+/g, '');
    html += '<button class="btn" data-ta="' + k + '" style="padding:10px 8px;text-align:left;"><div style="color:var(--gold);font-weight:700;">' + lv.name + '</div><div class="muted" style="margin-top:4px;">耗神识 ' + lv.sp + '<br>' + cleanHint + '</div></button>';
  });
  html += '</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:8px;">' +
    '<button class="btn sm" id="taSuppress">耗 1 点功德压一压龟甲热意（现有功德 ' + state.merit + '）</button>' +
    '<span class="muted">可全程不用它 · 不用它通关者自有名号</span></div>';
  openModal('ta', html, function(){
    drawTurtleShell(document.getElementById('turtleCanvas'));
    document.querySelectorAll('[data-ta]').forEach(function(b){
      b.addEventListener('click', function(){ useTa(b.dataset.ta); });
    });
    document.getElementById('taSuppress').addEventListener('click', function(){ suppressTrace(); });
  });
}

/* ---------------- 百艺谱 ---------------- */
function openBaiyiModal(highlightKey){
  const keysOrder = ['dan', 'fu', 'jian', 'nong', 'zhen', 'qi', 'kui'];
  const byKey = {}; BAIYI_DEF.forEach(function(b){ byKey[b.key] = b; });
  const placeTag = { dan: '坊市三足丹炉 / 丹房', fu: '街角符摊 / 任何安静处', jian: '百草堂 / 药材摊前辨药', nong: '断魂涧药田采植' };
  let html = '<h2 data-detail="熟练度靠实做积累，跨大档需突破与感悟；百艺给你的是额外洞察与实物产出，不会替你直接断案。鼠标停在下方任意配方卡上可查看丹方原理与剧情用途。">百艺谱 · 烟火人间皆修行</h2>';
  html += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:rgba(239,231,210,.72);margin:4px 0 8px;">' +
    '<span>碎灵钱 <b style="color:#f0cd7d;">' + (state.money || 0) + '</b> 枚 · 炼丹/画符会真实消耗行囊材料，产出实物进背包</span>' +
    '<button class="btn sm" id="baiyiOpenBag">查看行囊材料</button></div>';
  html += '<div id="baiyiResultTop" style="margin:6px 0 10px;"><h4 style="margin:2px 0 4px;">最近一次实做结果</h4><div class="dark-box" id="baiyiResult" style="margin-bottom:4px;border-color:rgba(217,181,108,.45);background:rgba(217,181,108,.06);"><p style="font-size:12.5px;margin:2px 0;">' + (lastBaiyiResult || '尚未开炉。在下方选一方丹方或符方点「开炉炼丹 / 挥毫画符」，成品会真实落入你的行囊，并在这里写明得失与剧情线索。') + '</p></div></div>';
  html += '<div style="display:flex;flex-direction:column;gap:8px;margin:8px 0;">';
  keysOrder.forEach(function(k){
    const def = byKey[k], b = state.baiyi[k];
    if (!def || !b) return;
    const isHi = (k === highlightKey);
    html += '<div class="dark-box" data-detail="' + escAttr(def.name + '艺 · ' + (def.note || '') + '（实做地点参考：' + (placeTag[k] || def.place || '相应场所') + '）') + '" style="' + (isHi ? 'border-color:#f0cd7d;background:rgba(217,181,108,.09);' : '') + 'margin-bottom:0;">';
    if (b.lv < 0){
      html += '<div style="display:flex;justify-content:space-between;align-items:center;"><b style="color:rgba(239,231,210,.55);">' + def.name + ' 艺</b><span class="tag">未入门 · 只列名</span></div>';
    } else {
      const titleStr = def.titles[b.lv] || '';
      html += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;"><div><b style="color:#f0cd7d;font-size:14.5px;">' + def.name + ' · ' + LEVEL_NAMES[b.lv] + '</b> <span class="tag">' + titleStr + '</span>' + (b.certified ? '<span class="tag ok">已定证 · 永驻巅峰</span>' : '') + '</div><span style="font-size:12px;color:rgba(239,231,210,.8);">' + (b.lv >= 4 ? '宗师圆满 100 / 100' : ('熟练 ' + b.pts + ' / 100')) + '</span></div>' +
        '<div class="bar" style="margin:5px 0;"><i style="width:' + (b.lv >= 4 ? 100 : b.pts) + '%;background:linear-gradient(90deg,#9b6d25,#f0cd7d);"></i></div>';

      // 真实配方卡（丹 / 符 / 鉴）
      const recs = RECIPES.filter(function(r){ return r.baiyi === k && !(k === 'dan' && b.lv < 0); });
      if (recs.length){
        html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:7px;margin-top:6px;">';
        recs.forEach(function(rec){
          const outD = ITEMS[rec.outId];
          const rInfo = recipeRateInfo(rec, { addWood: false });
          const rWood = recipeRateInfo(rec, { addWood: true });
          let inHtml = '';
          if (rec.inputs && rec.inputs.length){
            inHtml = rec.inputs.map(function(inp){
              const have = bagCount(inp.id), need = inp.n;
              const ok = have >= need;
              return '<span style="color:' + (ok ? '#8fd0a5' : '#e88372') + ';font-size:11px;margin-right:7px;">' + ITEMS[inp.id].name + ' ' + have + '/' + need + '</span>';
            }).join('');
          } else {
            inHtml = '<span style="font-size:11px;color:#8fd0a5;">无需消耗材料（只需时间与心力）</span>';
          }
          html += '<div class="card" style="padding:8px;margin:0;background:rgba(12,22,30,.65);" data-detail="' + escAttr(outD.name + '：' + outD.desc + '\n【' + rec.name + '】' + rec.desc + '（需神识 ' + rec.sp + '、法力 ' + rec.mp + '，耗时 ' + rec.time + ' 分钟）') + '">' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<img src="' + iconUrl(outD.icon) + '" style="width:38px;height:38px;border-radius:6px;object-fit:cover;border:1px solid rgba(217,181,108,.42);flex:none;' + (outD.iconStyle || '') + '" alt=""/>' +
              '<div style="flex:1;min-width:0;"><div style="font-size:12.5px;font-weight:700;color:#f5e6c8;">' + rec.name + (rec.outN > 1 ? ' ×' + rec.outN : '') + '</div>' +
              '<div style="font-size:10.5px;color:rgba(239,231,210,.58);">' + rec.time + ' 分钟 · 神识' + rec.sp + '/法力' + rec.mp + '</div></div>' +
            '</div>' +
            '<div style="margin-top:5px;min-height:18px;">' + inHtml + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:5px;flex-wrap:wrap;">' +
              (rec.wood ? '<label style="font-size:11px;color:rgba(239,231,210,.75);cursor:pointer;"><input type="checkbox" data-woodbox="' + rec.id + '"' + (bagCount('mat_wood') > 0 ? ' checked' : '') + '>添柴(+8%)</label>' : '<span></span>') +
              '<span style="font-size:11.5px;color:#f0cd7d;" data-ratetxt="' + rec.id + '" data-r0="' + Math.round(rInfo.rate * 100) + '" data-rw="' + Math.round(rWood.rate * 100) + '">成功率约 ' + Math.round(rInfo.rate * 100) + '%</span>' +
            '</div>' +
            '<div style="margin-top:6px;display:flex;gap:5px;">' +
              '<button class="btn sm gold" data-craft="' + rec.id + '" style="flex:1;">' + (k === 'fu' ? '挥毫画符' : (k === 'jian' ? '动手辨药' : '开炉炼丹')) + '</button>' +
            '</div></div>';
        });
        html += '</div>';
      }
      if (def.op){
        html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;" data-detail="「动手实做」按基础方快速练习一次；「观摩悟道」耗时 2 时辰向行家请教，提升熟练度或冲击跨级突破。">' +
          '<button class="btn sm" data-prac="' + k + '">基础练习（在' + def.place + '）</button>' +
          '<button class="btn sm" data-observe="' + k + '">观摩悟道（2 时辰）</button></div>';
      }
    }
    html += '</div>';
  });
  html += '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;flex-wrap:wrap;gap:8px;">' +
    '<span class="muted" style="font-size:11px;">传承印：' + (getLegacyKey() ? '【' + BAIYI_DEF.find(function(b){ return b.key === getLegacyKey(); }).name + '】' : '无') + '</span>' +
    '<div style="display:flex;gap:8px;"><button class="btn sm" id="baiyiToBag2">打开行囊</button><button class="btn sm gold" id="baiyiClose2">收起百艺谱</button></div></div>';

  openModal('baiyi', html, function(){
    document.querySelectorAll('[data-woodbox]').forEach(function(cb){
      cb.addEventListener('change', function(){
        const rid = cb.dataset.woodbox;
        const span = document.querySelector('[data-ratetxt="' + rid + '"]');
        if (span){
          const v = cb.checked ? span.dataset.rw : span.dataset.r0;
          span.textContent = '成功率约 ' + v + '%';
        }
      });
    });
    document.querySelectorAll('[data-craft]').forEach(function(btn){
      btn.addEventListener('click', function(){
        const rid = btn.dataset.craft;
        const cb = document.querySelector('[data-woodbox="' + rid + '"]');
        const addWood = cb ? cb.checked : false;
        lastBaiyiResult = craftRecipe(rid, { addWood: addWood }) || '';
        const rec = RECIPES.find(function(r){ return r.id === rid; });
        openBaiyiModal(rec ? rec.baiyi : highlightKey);
        renderHUD();
      });
    });
    document.querySelectorAll('[data-prac]').forEach(function(btn){
      btn.addEventListener('click', function(){
        lastBaiyiResult = practiceBaiyi(btn.dataset.prac) || '';
        if (activeModal !== 'baiyi') return;
        openBaiyiModal(btn.dataset.prac);
      });
    });
    document.querySelectorAll('[data-observe]').forEach(function(btn){
      btn.addEventListener('click', function(){
        lastBaiyiResult = observeLearnBaiyi(btn.dataset.observe) || '';
        openBaiyiModal(btn.dataset.observe);
      });
    });
    document.getElementById('baiyiOpenBag').addEventListener('click', openBagModal);
    document.getElementById('baiyiToBag2').addEventListener('click', openBagModal);
    document.getElementById('baiyiClose2').addEventListener('click', function(){ closeModal(); });
  });
  document.getElementById('modalBox').classList.add('wide');
}

/* ---------------- 立论 · 设局 ---------------- */
function plotStatusInfo(key){
  if (key === 'jiang') return { minC: 2, placeTxt: '需身处断魂涧现场', placeOk: state.currentNode === 'ravine' && state.mode === 'scene' && !state.travel };
  if (key === 'jie') return { minC: 3, placeTxt: '可发传讯符，任意地点可行', placeOk: true };
  return { minC: 2, placeTxt: '需在坊市或断魂涧当面递话', placeOk: (state.currentNode === 'market' || state.currentNode === 'ravine') && state.mode === 'scene' && !state.travel };
}
function openDeduceModal(){
  const T = TRUTHS[state.truthId]; // 仅内部校验用，界面绝不泄露
  let html = '<h2>立论断 · 反设局</h2><p class="muted">系统<b>不当场判你立论对错</b>。定下【谁】【想要什么】【用什么手段】后，现成计策（练气期你只会这几招）按成败结算；结算时你才知其真章。</p>';

  html += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0;">' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">谁（主谋 / 推手）</div><select class="sel" id="dWho"><option value="">— 尚未断定 —</option>' +
      DEDUCT_WHO.map(function(o){ return '<option value="' + o.v + '"' + (state.deduction.who === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">想要什么（动机）</div><select class="sel" id="dWant"><option value="">— 尚未断定 —</option>' +
      DEDUCT_WANT.map(function(o){ return '<option value="' + o.v + '"' + (state.deduction.want === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>' +
    '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:4px;">用什么手段（手法）</div><select class="sel" id="dHow"><option value="">— 尚未断定 —</option>' +
      DEDUCT_HOW.map(function(o){ return '<option value="' + o.v + '"' + (state.deduction.how === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div></div>';

  const jiangMin = Math.round(state.totalMinutes + 40);
  const inNoonAfter = jiangMin >= 11 * 60 && jiangMin <= 13 * 60;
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
        const field = suffix.toLowerCase();
        state.deduction[field] = e.target.value;
        openDeduceModal(); // 重绘按钮可用状态与预计入阵时刻
      });
    });
    document.querySelectorAll('[data-runplot]').forEach(function(b){
      b.addEventListener('click', function(){ if (!b.disabled) runPlot(b.dataset.runplot); });
    });
    const nb = document.getElementById('dedNextCase');
    if (nb) nb.addEventListener('click', function(){ closeModal(true); startNextCase(); });
  });
}

/* ---------------- 残卷谜 ---------------- */
function openRiddleModal(){
  let html = '<h2>' + RIDDLE.code + ' · ' + RIDDLE.title + '</h2>' +
    '<p class="muted">残卷谜是局外小机关：猜对得背景线索与名号，<b>不给寿元、也不泄主线凶手</b>。</p>' +
    '<div class="dark-box"><p style="font-size:14px;line-height:2;">' + RIDDLE.text + '</p></div>';
  if (state.riddleSolved){
    html += '<div class="dark-box" style="border-color:#7a2b1f;"><p style="color:#7a2b1f;"><b>此残卷已解（答案：三）。</b>奖励已收入卷宗：背景线索「残卷所载之古」与称号「尺步量山」。</p></div>';
  } else {
    html += '<div id="riddleHint" style="margin:8px 0;"></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px;"><input class="riddle-input" id="riddleInput" placeholder="写下你的答案（数字或汉字均可）" /><button class="btn gold" id="riddleSubmit">解谜</button><button class="btn" id="riddleHintBtn">讨一句提示</button></div>' +
      '<p id="riddleMsg" style="margin-top:8px;font-size:13px;"></p>';
  }
  openModal('riddle', html, function(){
    const sb = document.getElementById('riddleSubmit');
    if (!sb) return;
    sb.addEventListener('click', function(){
      const v = document.getElementById('riddleInput').value;
      if (submitRiddleAnswer(v)){ openRiddleModal(); renderAllUI(); }
      else document.getElementById('riddleMsg').textContent = '嗯……差了一点意思。想想「两个时辰一个刻度、一日十二支」怎么折成三倍，或点「讨一句提示」。';
    });
    document.getElementById('riddleInput').addEventListener('keydown', function(e){ if (e.key === 'Enter') sb.click(); });
    document.getElementById('riddleHintBtn').addEventListener('click', function(){
      document.getElementById('riddleHint').innerHTML = '<div class="dark-box"><p>' + RIDDLE.hint + '</p></div>';
    });
  }, true);
}

/* ---------------- 角色详情 / 存读档弹窗 ---------------- */
function openCharModal(){
  const lg = state.linggen;
  let html = '<h2>角色小传与修行</h2>';
  html += '<div class="dark-box"><p>姓名：外门弟子（玩家）　年龄：' + ageYears().toFixed(1) + ' 岁　寿元上限：' + state.lifespanMax + ' 年</p>' +
    '<p>境界：' + REALMS[state.realmIdx].name + ' ' + state.layer + ' 层（可在左栏试玩调节层数与大境界，观察脚力变化）</p>' +
    '<p>灵根：' + (lg ? (lg.tier + '「' + lg.name + '」' + lg.elements.join('')) : '未定') + '</p>' +
    '<p>百艺定证传承：' + (getLegacyKey() ? '已存有上一世定证之艺，可在洗髓/重选灵根时继承。' : '尚无（任一百艺练至宗师即自动定证并留印）') + '</p></div>';
  html += '<div class="dark-box"><p>功德：' + state.merit + ' 点（可用来压下龟甲异象）　业力：' + state.karma + '</p>' +
    '<p class="muted">某些看不见摸不着的“天意账”，不在生死簿上写数字，只在你身边的雷云、枯树、发烫的旧物上露脸。</p></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
    '<button class="btn gold" id="cmLinggen">查看 / 重选灵根</button>' +
    (lg ? '<button class="btn" id="cmWash">洗髓一次（寿元上限 −5%、业力 +1）</button>' : '') + '</div>';
  openModal('char', html, function(){
    document.getElementById('cmLinggen').addEventListener('click', function(){ openLinggenModal(false, '重选灵根不消耗洗髓代价（试玩便利）。'); });
    const wb = document.getElementById('cmWash');
    if (wb) wb.addEventListener('click', function(){
      const old = state.lifespanMax;
      closeModal(true);
      openEventModal('<h2>确认洗髓？</h2><div class="dark-box"><p>寿元上限 ' + old + ' → ' + (Math.round(old * 0.95 * 10) / 10) + '（−5%），业力 +1。百艺与已定证成果保留。</p></div><div style="display:flex;gap:10px;justify-content:flex-end;"><button class="btn" id="cwN">取消</button><button class="btn gold" id="cwY">洗髓</button></div>', function(){
        document.getElementById('cwN').addEventListener('click', closeEventModal);
        document.getElementById('cwY').addEventListener('click', function(){ closeEventModal(); washMarrow(); });
      });
    });
  });
}

function openSaveModal(){
  let html = '<h2>存读档 · 案卷封存</h2><p class="muted">存档记录当前真相（读档不会重抽真相）、时间、脚力、线索、百艺与灵根。赶路途中不可存档，以保证抵达状态干净。</p>';
  [1, 2].forEach(function(slot){
    html += '<div class="dark-box" style="display:flex;justify-content:space-between;align-items:center;"><b>本地卷宗 · 第 ' + slot + ' 槽</b><div style="display:flex;gap:8px;"><button class="btn sm gold" data-save="' + slot + '">存入此槽</button><button class="btn sm" data-load="' + slot + '">' + (hasSave(slot) ? '读取此槽' : '读取（空）') + '</button></div></div>';
  });
  html += '<div class="dark-box"><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn sm" id="expSave">导出存档 JSON</button><label class="btn sm" style="cursor:pointer;">从 JSON 导入<input type="file" id="impSave" accept=".json,application/json" style="display:none;"></label></div></div>';
  openModal('save', html, function(){
    document.querySelectorAll('[data-save]').forEach(function(b){ b.addEventListener('click', function(){ saveGame(parseInt(b.dataset.save, 10)); openSaveModal(); }); });
    document.querySelectorAll('[data-load]').forEach(function(b){ b.addEventListener('click', function(){ loadGame(parseInt(b.dataset.load, 10)); }); });
    document.getElementById('expSave').addEventListener('click', exportSaveJson);
    document.getElementById('impSave').addEventListener('change', function(e){ if (e.target.files[0]) importSaveJsonFile(e.target.files[0]); });
  });
}

/* =========================================================
   11. 相机控制、射线拾取与主循环
   ========================================================= */
const camState = { theta: 0.0, phi: 0.72, radius: 46, target: new THREE.Vector3(0, 1, 0), minR: 20, maxR: 85 };
function resetCamForMode(){
  if (state.mode === 'map'){
    camState.phi = 0.62; camState.radius = 58; camState.minR = 22; camState.maxR = 90;
    camState.target.set(0, 1, 2); camState.theta = -0.58;
  } else {
    camState.phi = 0.86; camState.radius = 21; camState.minR = 6; camState.maxR = 38;
    camState.theta = (state.currentNode === 'market' ? 0.12 : (state.currentNode === 'ravine' ? -0.32 : 0.05));
    camState.target.copy(sceneDesiredTarget());
  }
}
function sceneDesiredTarget(){
  const b = SCENES[state.currentNode].bounds;
  const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  const desired = new THREE.Vector3(player.x * 0.78 + cx * 0.22, 1.2, player.z * 0.78 + cz * 0.22);
  // 侧栏开合自动避障：只开右侧栏时镜头向右偏（场景在屏幕上左移避开右栏）；只开左侧栏时反向
  const rightOpen = !!(panelVis.m4 || panelVis.m5);
  const leftOpen = !!(panelVis.m1 || panelVis.m2);
  let k = 0;
  if (rightOpen && !leftOpen) k = 1;
  else if (leftOpen && !rightOpen) k = -1;
  if (k !== 0){
    const amt = camState.radius * 0.15 * k;
    desired.x += Math.cos(camState.theta) * amt;
    desired.z += -Math.sin(camState.theta) * amt;
  }
  return desired;
}
function updateCamera(dt){
  if (state.mode === 'scene' && !(state.travel)){
    const desired = sceneDesiredTarget();
    camState.target.lerp(desired, 1 - Math.exp(-dt * 6));
  }
  const sp = Math.sin(camState.phi), cp = Math.cos(camState.phi);
  const x = camState.target.x + camState.radius * sp * Math.sin(camState.theta);
  const y = camState.target.y + camState.radius * cp;
  const z = camState.target.z + camState.radius * sp * Math.cos(camState.theta);
  camera.position.set(x, y, z);
  camera.lookAt(camState.target);
}

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pDown = false, pMoved = false, lastPX = 0, lastPY = 0, downButton = 0, downTime = 0;

function setRayFromEvent(ev){
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
}

function findUserDataUp(obj, key){
  let o = obj;
  while (o){
    if (o.userData && o.userData[key]) return o.userData[key];
    o = o.parent;
  }
  return null;
}

function findSceneInteract(ev){
  if (state.mode !== 'scene' || state.travel) return null;
  setRayFromEvent(ev);
  const k = state.currentNode, S = SCENES[k];
  const targets = S.interactables.concat(S.hitMeshes, S.markers);
  const hits = raycaster.intersectObjects(targets, true);
  // 文字标签 Sprite 优先（即使背后有较大的透明热区圆柱，点标签一定点中对应目标）
  for (let i = 0; i < hits.length; i++){
    if (hits[i].object && hits[i].object.isSprite){
      const sInfo = findUserDataUp(hits[i].object, 'interact');
      if (sInfo) return sInfo;
    }
  }
  // 真实可见模型优先于前景透明代理热区柱（防止站在前面的大热区柱挡住所点的丹炉/药包纸本体）
  for (let i = 0; i < hits.length; i++){
    const o = hits[i].object;
    let isProxy = false, p = o;
    while (p){ if (p.userData && p.userData.isProxyHit){ isProxy = true; break; } p = p.parent; }
    if (isProxy) continue;
    const info = findUserDataUp(o, 'interact');
    if (info) return info;
  }
  for (let i = 0; i < hits.length; i++){
    const info = findUserDataUp(hits[i].object, 'interact');
    if (info) return info;
  }
  return null;
}

function handlePick(ev){
  if (eventOpen) return;
  setRayFromEvent(ev);
  if (state.mode === 'map'){
    const hits = raycaster.intersectObjects(mapRoot.children, true);
    for (let i = 0; i < hits.length; i++){
      const nd = findUserDataUp(hits[i].object, 'mapNode');
      if (nd){
        if (nd === state.currentNode){
          setMode('scene'); toast('进入当前所在场景：' + NODES[nd].name);
        } else if (uiSelDest === nd){
          startTravel(nd, false);
        } else {
          uiSelDest = nd; updateMapHighlights(); renderRightPanel();
          toast('已选中目的地：' + NODES[nd].name + '（再点一次或点右栏「启程前往」出发）');
        }
        return;
      }
      const rk = findUserDataUp(hits[i].object, 'routeKey');
      if (rk){
        const r = ROUTES[rk];
        const other = (r.a === state.currentNode) ? r.b : r.a;
        uiSelDest = other; updateMapHighlights(); renderRightPanel();
        toast('已选中 ' + NODES[other].name + ' 方向路线');
        return;
      }
    }
  } else {
    if (activeModal) return;
    const info = findSceneInteract(ev);
    if (info){ walkToInteract(info); return; }
    const groundHits = raycaster.intersectObject(SCENES[state.currentNode].walkPlane, false);
    if (groundHits.length){
      const p = groundHits[0].point;
      movePlayerTo(p.x, p.z);
    } else {
      const fallbackPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05), fallbackPt)){
        movePlayerTo(fallbackPt.x, fallbackPt.z);
      }
    }
  }
}

renderer.domElement.addEventListener('pointerdown', function(e){
  pDown = true; pMoved = false; lastPX = e.clientX; lastPY = e.clientY; downButton = e.button; downTime = performance.now();
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch (err) {}
});
renderer.domElement.addEventListener('pointermove', function(e){
  const tooltip = document.getElementById('tooltip');
  if (pDown){
    const dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    if (Math.abs(dx) + Math.abs(dy) > 4) pMoved = true;
    if (pMoved){
      camState.theta -= dx * 0.0055;
      camState.phi = clamp(camState.phi - dy * 0.0045, 0.22, 1.38);
    }
    lastPX = e.clientX; lastPY = e.clientY;
    tooltip.style.display = 'none';
    return;
  }
  // 悬停提示（节流）
  const now = performance.now();
  if (now - (handlePick._lastHover || 0) < 75) return;
  handlePick._lastHover = now;
  if (activeModal || eventOpen){ tooltip.style.display = 'none'; return; }

  if (state.mode === 'map'){
    setRayFromEvent(e);
    const hits = raycaster.intersectObjects(mapRoot.children, true);
    let tip = '';
    for (let i = 0; i < hits.length && !tip; i++){
      const nd = findUserDataUp(hits[i].object, 'mapNode');
      if (nd){
        tip = '<b>' + NODES[nd].name + '</b><br>' + (nd === state.currentNode ? '当前所在 · 点击进入场景' : '点击选中目的地 · 再点一次启程前往');
      } else {
        const rk = findUserDataUp(hits[i].object, 'routeKey');
        if (rk){ const r = ROUTES[rk]; tip = '<b>' + r.terrainType + ' · ' + r.dist + ' 里</b><br>' + r.desc; }
      }
    }
    if (tip){ tooltip.innerHTML = tip; tooltip.style.display = 'block'; tooltip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px'; tooltip.style.top = (e.clientY + 14) + 'px'; renderer.domElement.style.cursor = 'pointer'; }
    else { tooltip.style.display = 'none'; renderer.domElement.style.cursor = 'default'; }
  } else {
    const info = findSceneInteract(e);
    if (info){
      tooltip.innerHTML = '<b>' + info.label + '</b><br>点击自动走近并交互';
      tooltip.style.display = 'block'; tooltip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px'; tooltip.style.top = (e.clientY + 14) + 'px';
      renderer.domElement.style.cursor = 'pointer';
    } else { tooltip.style.display = 'none'; renderer.domElement.style.cursor = 'default'; }
  }
});
renderer.domElement.addEventListener('pointerup', function(e){
  if (pDown && !pMoved && downButton === 0){ handlePick(e); }
  pDown = false;
  try { renderer.domElement.releasePointerCapture(e.pointerId); } catch (err) {}
});
renderer.domElement.addEventListener('wheel', function(e){
  e.preventDefault();
  camState.radius = clamp(camState.radius * (1 + e.deltaY * 0.001), camState.minR, camState.maxR);
}, { passive: false });
renderer.domElement.addEventListener('contextmenu', function(e){ e.preventDefault(); });

window.addEventListener('resize', function(){
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------- 顶部按钮与快捷键绑定 ---------------- */
function bindToolbar(){
  document.getElementById('btnMode').addEventListener('click', function(){
    if (state.travel && state.travel.running){ toast('赶路途中不能进入场景，请抵达后再进入'); return; }
    setMode(state.mode === 'map' ? 'scene' : 'map');
  });
  document.getElementById('btnCharSheet').addEventListener('click', openCharModal);
  document.getElementById('btnSave').addEventListener('click', openSaveModal);
  document.getElementById('btnClues').addEventListener('click', openCluesModal);
  document.getElementById('btnTa').addEventListener('click', openTaModal);
  document.getElementById('btnBaiyi').addEventListener('click', function(){ openBaiyiModal(); });
  document.getElementById('btnDeduce').addEventListener('click', openDeduceModal);
  document.getElementById('btnRiddle').addEventListener('click', openRiddleModal);
  document.getElementById('btnLight').addEventListener('click', function(){
    const curAbs = state.totalMinutes;
    const nextAbs = (Math.floor((curAbs - 60) / 120) + 1) * 120 + 60;
    state.totalMinutes = nextAbs;
    state.lightPreset = 'auto';
    applyLighting(); renderHUD();
    const hh = String(Math.floor(nextAbs / 60) % 24).padStart(2, '0'), mm = String(nextAbs % 60).padStart(2, '0');
    toast('时辰流转至 ' + shichenName(nextAbs) + '（' + hh + ':' + mm + '）' + (state.weather === 'clear' ? '，晴天光影与灯笼随之变化' : '（当前非晴天，可点「晴」看晴空光影）'));
  });
  document.querySelectorAll('[data-weather]').forEach(function(b){
    b.addEventListener('click', function(){
      state.weather = b.dataset.weather;
      applyLighting(); refreshMapTimeLabels(); updateMapHighlights(); renderAllUI();
      toast('天象转为「' + WEATHER_INFO[state.weather].name + '」，脚力修正 ' + (WEATHER_INFO[state.weather].mod ? (WEATHER_INFO[state.weather].mod * 100 + '%') : '无') + '，已重算行程耗时');
    });
  });
  document.querySelectorAll('[data-speed]').forEach(function(b){
    b.addEventListener('click', function(){
      state.speedMult = parseFloat(b.dataset.speed);
      renderHUD();
    });
  });
  window.addEventListener('keydown', function(e){
    if (isTypingFocus()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = (e.key || '').toLowerCase();
    heldKeys[k] = true;
    if (e.key === 'Escape'){
      if (activeModal) closeModal();
      else if (state.mode === 'scene'){ player.moving = false; player.pending = null; player.pendingPos = null; player.path = []; player.vel = 0; player.kbVx = 0; player.kbVz = 0; }
      return;
    }
    if (!e.repeat && k === 'b'){
      if (activeModal === 'bag') closeModal();
      else if (!eventOpen) openBagModal();
      return;
    }
    if (k === 'q' || k === 'e'){
      if (!e.repeat) camState.theta += (k === 'q' ? 0.16 : -0.16);
      return;
    }
    if (!e.repeat && k >= '1' && k <= '5'){
      const mod = 'm' + k;
      panelVis[mod] = !panelVis[mod];
      applyPanelVisibility();
      return;
    }
    if (!e.repeat && k === '9'){ expandAllPanels(); return; }
    if (!e.repeat && k === '0'){ collapseAllPanels(); return; }
    // WASD / 方向键连续平滑移动由 updatePlayer(dt) 按 heldKeys 驱动（此处仅防方向键滚动页面）
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0 && !activeModal) e.preventDefault();
  });
  window.addEventListener('keyup', function(e){ heldKeys[(e.key || '').toLowerCase()] = false; });
  window.addEventListener('blur', function(){ for (const kk in heldKeys) heldKeys[kk] = false; });
}

// 收集 NPC 立绘骨架以便待机呼吸
const npcRigs = {};
function collectNpcRigs(){
  Object.keys(SCENES).forEach(function(k){
    const arr = [];
    SCENES[k].group.traverse(function(o){ if (o.userData && o.userData.rig) arr.push(o.userData.rig); });
    npcRigs[k] = arr;
  });
}

/* ---------------- 主循环与启动 ---------------- */
function startMainLoop(){
  let last = performance.now(), t = 0, uiTick = 0;
  function frame(now){
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now; t += dt;

    // 行程推进（地图时间流动）
    if (state.travel && state.travel.running && !isTimeFrozen()) updateTravel(dt);

    // 场景内实时层时间：1x = 现实 1 秒 ≈ 游戏 1 秒（非动作时刻按实时微流）
    if (!isTimeFrozen() && state.mode === 'scene' && !state.travel && state.speedMult > 0){
      state.totalMinutes += dt * state.speedMult / 60; // dt 秒折合游戏分钟：现实 60 秒 = 游戏 60 分钟? 1秒=1分钟需 /60
      // 口径：1x 下现实 1 秒 = 游戏 1 秒 = 1/60 游戏分钟 → 上式 dt*speedMult/60 即为 1/60 游戏分钟/现实秒 ✓
    }

    if (!isTypingFocus()){
      let qr = 0;
      if (heldKeys['q']) qr += 1;
      if (heldKeys['e']) qr -= 1;
      if (qr !== 0) camState.theta += qr * 2.1 * dt;
    }
    updatePlayer(dt);
    updateCamera(dt);
    if (mapRoot.visible) updateMapTokenPos();

    // 标记浮动动画
    if (state.mode === 'scene'){
      const mk = SCENES[state.currentNode].markers;
      for (let i = 0; i < mk.length; i++){
        const m = mk[i];
        m.position.y = m.userData.baseY + Math.sin(t * 2 + m.userData.phase) * 0.14;
        if (m.userData.gem) m.userData.gem.rotation.y = t * 1.5;
      }
      const rigs = npcRigs[state.currentNode] || [];
      for (let i = 0; i < rigs.length; i++) animateRig(rigs[i], false, 0, t + i * 1.7, false, dt, 0);
      if (state.currentNode === 'ravine') updateNoonVisual(state.totalMinutes, dt, t);
    }

    // 雨滴跟随镜头与灯笼闪烁
    if (rain.visible){
      updateRain(dt);
      rain.position.x = camState.target.x; rain.position.z = camState.target.z;
    }
    updateLanterns(t, dt);
    if (danFireLightRef) danFireLightRef.intensity = 5.2 + Math.sin(t * 9.3) * 0.45 + Math.sin(t * 15.7) * 0.25;

    // 雷闪衰减
    if (lightningAlpha > 0){
      lightningAlpha = Math.max(0, lightningAlpha - dt * 1.4);
      document.getElementById('lightning').style.opacity = lightningAlpha.toFixed(3);
    }

    uiTick += dt;
    if (uiTick > 0.3){
      uiTick = 0;
      applyLighting();
      renderHUD();
      const cdEl = document.getElementById('m4NoonCd');
      if (cdEl) cdEl.innerHTML = noonCountdownText();
      if (state.travel && state.travel.running) updateTravelLiveDom();
      if (state.mode === 'scene' && state.currentNode === 'ravine'){
        const yTxt = document.getElementById('ravineYangTxt'), yBar = document.getElementById('ravineYangBar');
        if (yTxt && yBar){ const nsNow = Math.round(noonStrength(state.totalMinutes) * 100); yTxt.textContent = nsNow + '%'; yBar.style.width = Math.max(3, nsNow) + '%'; }
      }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// 暴露只读/调试入口供自动化测试使用（不影响玩家）

/* ---------------- 常驻人物状态面板（按 0 收起所有分栏时依然常驻） ---------------- */
function buildPlayerHud(){
  if (document.getElementById('playerHud')) return;
  const box = document.createElement('div');
  box.id = 'playerHud';
  box.innerHTML =
    '<div class="ph-head">' +
      '<img id="phAvatar" alt="主角"/>' +
      '<div class="ph-meta"><div class="ph-name">外门弟子 · <b id="phRealm">练气 3 层</b></div>' +
      '<div class="ph-sub"><span id="phMoney">灵钱 18</span> · <span id="phLife">寿元 64</span></div></div>' +
      '<button class="ph-bag" id="phBagBtn" data-detail="打开行囊与身体穿戴（快捷键 B）：管理背包、穿戴护符斗笠药篓、服用丹药">行囊<br/>B</button>' +
    '</div>' +
    '<div class="ph-row" id="phRowHp" data-detail="气血（生命）：气血过低会重伤虚弱，归零将陷入昏迷。服用养气丹、草药或静养可恢复。">' +
      '<span class="ph-lbl" style="color:#f08a78;">气血</span><div class="ph-bar"><i id="phBarHp" style="background:linear-gradient(90deg,#a33224,#e06452);"></i></div><span class="ph-val" id="phValHp">100</span></div>' +
    '<div class="ph-row" id="phRowMp" data-detail="法力：炼丹控火、画符注灵与施法都要消耗法力。服用丹药或吐纳打坐可恢复。">' +
      '<span class="ph-lbl" style="color:#7cc0ff;">法力</span><div class="ph-bar"><i id="phBarMp" style="background:linear-gradient(90deg,#2669a8,#4d9de0);"></i></div><span class="ph-val" id="phValMp">100</span></div>' +
    '<div class="ph-row" id="phRowSp" data-detail="神识：洞察线索、画符定神与推演天机消耗神识。午时阳气侵体会折损神识，香炉静心与吐纳可回复。">' +
      '<span class="ph-lbl" style="color:#c3a6ff;">神识</span><div class="ph-bar"><i id="phBarSp" style="background:linear-gradient(90deg,#6546ad,#a886e8);"></i></div><span class="ph-val" id="phValSp">100</span></div>' +
    '<div class="ph-foot" id="phFootRow" data-detail="身体状态与护佑增益：佩戴在身上的丹符与丹药护体会在此列出（背包里没穿戴的护命符不会自动挡劫）。">' +
      '<span id="phBuffs">身无护佑</span><span id="phLoadMini">负重 0%</span></div>';
  document.body.appendChild(box);
  document.getElementById('phAvatar').src = GEN_IMG.face_player || '';
  document.getElementById('phBagBtn').addEventListener('click', function(e){ e.stopPropagation(); openBagModal(); });
}

function updatePlayerHud(){
  const box = document.getElementById('playerHud');
  if (!box) return;
  const st = state.stats;
  const hp = Math.round(st.hp), mp = Math.round(st.mp), sp = Math.round(st.sp);
  const rl = document.getElementById('phRealm'); if (rl) rl.textContent = REALMS[state.realmIdx].name + ' ' + state.layer + ' 层';
  const mn = document.getElementById('phMoney'); if (mn) mn.textContent = '灵钱 ' + (state.money || 0);
  const lf = document.getElementById('phLife'); if (lf) lf.textContent = '寿元 ' + Math.max(1, (state.lifespanMax - state.lifespanLostDays / 360)).toFixed(1) + '年';
  [['Hp', hp, hp], ['Mp', mp, mp], ['Sp', sp, sp]].forEach(function(a){
    const b = document.getElementById('phBar' + a[0]), v = document.getElementById('phVal' + a[0]);
    if (b) b.style.width = clamp(a[1], 0, 100) + '%';
    if (v) v.textContent = String(a[2]);
  });
  const buffs = [];
  if (state.buffs){ if (state.buffs.biyang > 0) buffs.push('避阳×' + state.buffs.biyang); if (state.buffs.qingxin > 0) buffs.push('清心×' + state.buffs.qingxin); }
  if (state.equip && (state.equip.waist === 'fu_hushen' || state.equip.chest === 'fu_hushen')) buffs.push('护符随身');
  if (hasItemTotal('incense')) buffs.push('香炉伴身');
  const bf = document.getElementById('phBuffs');
  if (bf){ bf.textContent = buffs.length ? buffs.join(' · ') : '身无护佑'; bf.style.color = buffs.length ? '#f0cd7d' : 'rgba(239,231,210,.5)'; }
  if (typeof calcCarry === 'function'){
    const cw = calcCarry();
    const ld = document.getElementById('phLoadMini');
    if (ld){ ld.textContent = '负重 ' + cw.pct + '%'; ld.style.color = cw.pct > 50 ? '#e8b64c' : 'rgba(239,231,210,.65)'; }
  }
}

/* ---------------- 悬停详情浮层（隐藏注解、鼠标移到卡片才显示） ---------------- */
(function initDetailPop(){
  const pop = document.createElement('div');
  pop.id = 'detailPop';
  document.body.appendChild(pop);
  let curEl = null;
  function positionPop(el){
    const r = el.getBoundingClientRect();
    pop.style.display = 'block';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = r.right + 10, y = r.top + 4;
    if (x + pw > window.innerWidth - 8) x = Math.max(8, r.left - pw - 10);
    if (x + pw > window.innerWidth - 8) x = Math.max(8, window.innerWidth - pw - 8);
    if (y + ph > window.innerHeight - 8) y = Math.max(8, window.innerHeight - ph - 8);
    pop.style.left = Math.round(x) + 'px';
    pop.style.top = Math.round(y) + 'px';
  }
  document.addEventListener('pointerover', function(e){
    let el = e.target && e.target.closest ? e.target.closest('[data-detail]') : null;
    // 自动把原生 title 迁移成悬停浮层，消灭浏览器自带黄框
    if (!el && e.target && e.target.closest){
      const tEl = e.target.closest('[title]');
      if (tEl && tEl.getAttribute('title')){
        tEl.setAttribute('data-detail', tEl.getAttribute('title'));
        tEl.removeAttribute('title');
        el = tEl;
      }
    } else if (el && el.hasAttribute('title')) {
      el.removeAttribute('title');
    }
    if (!el){ curEl = null; pop.style.display = 'none'; return; }
    curEl = el;
    pop.innerHTML = el.getAttribute('data-detail') || '';
    positionPop(el);
  }, true);
  document.addEventListener('pointerout', function(e){
    if (!curEl) return;
    const to = e.relatedTarget;
    if (to && curEl.contains(to)) return;
    curEl = null; pop.style.display = 'none';
  }, true);
  document.addEventListener('pointerdown', function(){ curEl = null; pop.style.display = 'none'; }, true);
})();

buildPlayerHud();

window.__game = {
  get state(){ return state; },
  player: player,
  camera: camera,
  SCENES: SCENES,
  closeModal: closeModal,
  closeEventModal: closeEventModal,
  openBaiyiModal: openBaiyiModal,
  camState: camState,
  calcSpeed: calcSpeed,
  estimateRoute: estimateRoute,
  startTravel: startTravel,
  finishTravelNow: finishTravelNow,
  setMode: setMode,
  openInteraction: openInteraction,
  useTa: useTa,
  practiceBaiyi: practiceBaiyi,
  runPlot: runPlot,
  submitRiddleAnswer: submitRiddleAnswer,
  saveGame: saveGame,
  loadGame: loadGame,
  movePlayerTo: movePlayerTo,
  walkToInteract: walkToInteract,
  updatePlayer: updatePlayer,
  findNavPath: findNavPath,
  renderAllUI: renderAllUI,
  applyPanelVisibility: applyPanelVisibility,
  expandAllPanels: expandAllPanels,
  collapseAllPanels: collapseAllPanels,
  panelVis: panelVis,
  getActiveModal: function(){ return activeModal; },
  getEventOpen: function(){ return eventOpen; },
  applyLighting: applyLighting,
  updateLanterns: updateLanterns,
  lanternRecords: lanternRecords,
  MAT: MAT,
  scene: scene,
  dirLight: dirLight,
  ITEMS: ITEMS,
  RECIPES: RECIPES,
  bagAdd: bagAdd,
  bagRemove: bagRemove,
  bagCount: bagCount,
  useItem: useItem,
  equipItem: equipItem,
  equipItemTo: equipItemTo,
  unequipItem: unequipItem,
  dropItem: dropItem,
  calcCarry: calcCarry,
  maxCarryWeight: maxCarryWeight,
  realLoadPct: realLoadPct,
  craftRecipe: craftRecipe,
  recipeRateInfo: recipeRateInfo,
  openBagModal: openBagModal,
  openShopModal: openShopModal,
  openBaiyiModal: openBaiyiModal,
  openDeduceModal: openDeduceModal,
  buildScultaModel: buildScultaModel,
  shichenName: shichenName,
  syncEquipVisuals: syncEquipVisuals,
  playerGroup: playerGroup,
  getLanternFactor: function(){ return lanternFactorCur; },
  updateCamera: updateCamera,
  resetCamForMode: resetCamForMode,
  camera: camera,
  applyPlotItemSynergy: applyPlotItemSynergy,
  applyRavineYangEffect: applyRavineYangEffect,
  raycastInteractAt: function(sx, sy){ return findSceneInteract({ clientX: sx, clientY: sy }); },
  projectToScreen: function(x, y, z){
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, z: v.z };
  },
  labelScreenPos: function(sceneKey, labelText){
    let found = null;
    SCENES[sceneKey].hitMeshes.forEach(function(o){ if (o.isSprite && o.userData.interact && o.userData.interact.label === labelText) found = o; });
    if (!found) return null;
    camera.updateMatrixWorld();
    const v = new THREE.Vector3();
    found.getWorldPosition(v);
    v.project(camera);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
  },
  mapLabelScreenPos: function(nodeKey){
    camera.updateMatrixWorld();
    let lab = null;
    mapNodeGroups[nodeKey].children.forEach(function(o){ if (o.isSprite && typeof o.userData.setText === 'function' && !lab) lab = o; });
    if (!lab) return null;
    const v = new THREE.Vector3();
    lab.getWorldPosition(v); v.project(camera);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
  },
  hitMapAt: function(sx, sy){
    pointerNDC.x = (sx / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(sy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(mapRoot.children, true);
    for (let i = 0; i < hits.length; i++){
      const nd = findUserDataUp(hits[i].object, 'mapNode');
      if (nd) return { mapNode: nd };
      const rk = findUserDataUp(hits[i].object, 'routeKey');
      if (rk) return { routeKey: rk };
    }
    return null;
  }
};

// 初始化场景模型（必须在所有数据常量定义完毕后）
buildMapRoot();
buildGateScene();
buildMarketScene();
buildRavineScene();
collectNpcRigs();
bindToolbar();
buildPanelDock();
state.currentNode = 'gate';
setMode('map');
applyLighting();
renderAllUI();
startMainLoop();

// 隐藏 loading（直接 display:none 保证无头截图也干净），随后弹开局灵根三选一
setTimeout(function(){
  const ld = document.getElementById('loading');
  if (ld) ld.style.display = 'none';
  openLinggenModal(false, '');
}, 250);

})();
</script>
</body>
</html>
