/* =========================================================
   8. 游戏状态、时间、脚力、移动与逻辑
   ========================================================= */
function rollLinggenOptions(){
  const pool = LINGGEN_POOL.slice();
  const out = [];
  while (out.length < 3 && pool.length){
    // 天灵根权重低一点：把 index 7 放后加权
    let idx = Math.floor(Math.random() * (pool.length - 1));
    if (Math.random() < 0.12) idx = pool.length - 1;
    const item = pool.splice(idx, 1)[0];
    if (item) out.push(item);
  }
  return out;
}

function createInitialState(){
  const truths = ['jia', 'yi', 'bing'];
  const baiyi = {
    dan:  { lv: 1, pts: 45, tries: 0, certified: false },
    fu:   { lv: 0, pts: 15, tries: 0, certified: false },
    jian: { lv: 1, pts: 42, tries: 0, certified: false },
    nong: { lv: 0, pts: 10, tries: 0, certified: false },
    zhen: { lv: -1, pts: 0, tries: 0, certified: false },
    qi:   { lv: -1, pts: 0, tries: 0, certified: false },
    kui:  { lv: -1, pts: 0, tries: 0, certified: false }
  };
  return {
    mode: 'map',
    currentNode: 'gate',
    totalMinutes: 8 * 60, // 第1日辰时 08:00
    speedMult: 1,
    prevSpeedMult: 1,
    weather: 'clear',
    lightPreset: 'auto',
    money: 18,
    bag: [
      { id: 'dan_yangqi', n: 2 },
      { id: 'herb_chen', n: 3 },
      { id: 'mat_paper', n: 4 },
      { id: 'mat_cinnabar', n: 2 },
      { id: 'tool_knife', n: 1 }
    ],
    equip: { robe: 'robe_outer', head: null, neck: 'token', waist: 'gourd', chest: 'turtle', hand: null, back: 'pack_cloth' },
    buffs: { biyang: 0, qingxin: 0 },
    realmIdx: 0,
    layer: 6,
    startAge: 17,
    lifespanMax: 120,
    lifespanLostDays: 0,
    karma: 0,
    merit: 2,
    linggen: null,
    linggenOptions: rollLinggenOptions(),
    stats: { hp: 88, mp: 80, sp: 78 },
    baiyi: baiyi,
    truthId: truths[Math.floor(Math.random() * 3)], // 开局锁定，读档不变
    caseNum: 1,
    caseResolved: false,
    caseResult: null,
    clues: [],
    insights: [],
    npcAtt: { zhou: 0, shop: 0, wood: 0, elder: 0 },
    trace: 0,
    omen5: false,
    omen10: false,
    usedTa: false,
    deduction: { who: '', want: '', how: '' },
    riddleSolved: false,
    title: null,
    flags: { markedByPatrol: false, introDone: false, herbPicked: 0, herbTasted: false, nextDanBonus: 0 },
    journeyCount: 0,
    posX: 0, posZ: 2.6,
    travel: null
  };
}

let state = createInitialState();
const uiMods = { loadPct: 0, companions: 0 }; // 负重比例 / 带人数
let uiSelDest = 'market';                     // 区域图当前选中的目的地
let activeModal = null;                        // 当前普通弹窗类型
const MEM_SAVES = {};
let lightningAlpha = 0;
let withered = false;

/* ---------------- 时间工具 ---------------- */
function pad2(n){ return (n < 10 ? '0' : '') + n; }
function formatTime(min){
  min = Math.round(min);
  const day = Math.floor(min / 1440) + 1;
  const mDay = ((min % 1440) + 1440) % 1440;
  const branchIdx = Math.floor(((mDay + 60) % 1440) / 120);
  const branchStart = ((branchIdx * 120 - 60) + 1440) % 1440;
  const into = (mDay - branchStart + 1440) % 1440;
  const ke = Math.floor(into / 15);
  const hh = Math.floor(mDay / 60), mm = mDay % 60;
  return { day: day, shichen: SHICHEN[branchIdx] + '时', ke: KE_NAME[ke] + '刻', clock: pad2(hh) + ':' + pad2(mm), full: '第' + day + '日 ' + SHICHEN[branchIdx] + '时·' + KE_NAME[ke] + '刻（' + pad2(hh) + ':' + pad2(mm) + '）' };
}
function formatDur(min){
  min = Math.max(1, Math.round(min / 5) * 5);
  if (min < 120){
    return Math.floor(min / 15) > 0 && min % 15 === 0 ? (Math.floor(min/15) + ' 刻') : (min + ' 分钟');
  }
  const sc = Math.floor(min / 120);
  const ke = Math.round((min - sc * 120) / 15);
  const h = (min / 60);
  return sc + ' 时辰' + (ke > 0 ? ' ' + ke + ' 刻' : '') + '（约 ' + (Math.round(h*10)/10) + ' 小时）';
}
// 午时阳气窗口：11:00 – 13:00（第1日为邀约约定窗口）
function nextWindowAfter(min){
  const dayBase = Math.floor(min / 1440) * 1440;
  let start = dayBase + 11 * 60;
  if (min > dayBase + 13 * 60) start += 1440;
  return { start: start, end: start + 120 };
}
function windowStatus(arrMin, refMin){
  refMin = (refMin === undefined) ? state.totalMinutes : refMin;
  // 判断相对「下一个午时窗口」的关系：提前 / 窗口内 / 已过窗
  const w = nextWindowAfter(Math.min(refMin, arrMin) - 1);
  // 以 refMin 所在的窗口为基准判断
  const base = Math.floor(refMin / 1440) * 1440;
  let s = base + 11 * 60, e = base + 13 * 60;
  if (refMin > e) { s += 1440; e += 1440; }
  if (arrMin < s) return { key: 'early', label: '提前到 · 可候午时阳气', tagCls: 'ok' };
  if (arrMin <= e) return { key: 'in', label: '赶得上午时窗口（11:00–13:00）', tagCls: 'warn' };
  return { key: 'late', label: '错过当日午时（需等次日）', tagCls: 'bad' };
}
function ageYears(){
  const livedDays = state.totalMinutes / 1440;
  return state.startAge + livedDays / 360 + state.lifespanLostDays / 360;
}

/* ---------------- 脚力与速度计算（§十二） ---------------- */
function calcSpeed(opts){
  opts = opts || {};
  const weather = opts.weather || state.weather;
  const realLp = (typeof realLoadPct === 'function') ? realLoadPct() : uiMods.loadPct;
  const loadPct = (opts.loadPct !== undefined) ? opts.loadPct : realLp;
  const comp = (opts.companions !== undefined) ? opts.companions : uiMods.companions;
  const terrainMod = (opts.terrainMod !== undefined) ? opts.terrainMod : 0;

  const realmBase = REALMS[state.realmIdx].speed;
  const base = realmBase * (1 + 0.03 * (state.layer - 1)); // 每小层 +3%
  const lgBonus = state.linggen ? (state.linggen.speedBonus || 0) : 0;
  const mSpirit = 1 + lgBonus;
  const mTerrain = 1 + terrainMod;
  const mWeather = 1 + WEATHER_INFO[weather].mod;
  const mLoad = loadPct > 100 ? Math.max(0.35, 0.8 - (loadPct - 100) / 110) : (loadPct > 50 ? 0.8 : 1.0);
  const mComp = 1 - 0.1 * comp;
  const eff = Math.max(1, Math.round(base * mSpirit * mTerrain * mWeather * mLoad * mComp * 10) / 10);

  return {
    base: Math.round(base * 10) / 10,
    eff: eff,
    mSpirit: mSpirit, mTerrain: mTerrain, mWeather: mWeather, mLoad: mLoad, mComp: mComp,
    factors: [
      { k: '基础脚力', v: realmBase + ' 里/时辰（' + REALMS[state.realmIdx].name + '）' },
      { k: '修为层数', v: state.layer + ' 层（+' + ((state.layer - 1) * 3) + '%）' },
      { k: '灵根/功法', v: (lgBonus ? '+' + Math.round(lgBonus * 100) + '%' : '无修正') },
      { k: '地形路况', v: (terrainMod ? (Math.round(terrainMod * 100) + '%') : '平地/官道 0%') },
      { k: '天气', v: WEATHER_INFO[weather].name + '（' + (WEATHER_INFO[weather].mod ? Math.round(WEATHER_INFO[weather].mod * 100) + '%' : '0%') + '）' },
      { k: '负重', v: loadPct > 100 ? ('超重过载！脚力大减（' + loadPct + '%）') : (loadPct > 50 ? ('超半载 −20%（负重率 ' + loadPct + '%）') : ('负重率 ' + loadPct + '% · 轻装自如')) },
      { k: '同行带人', v: comp === 0 ? '独行' : (comp + ' 人（−' + comp * 10 + '%）') }
    ]
  };
}
function estimateRoute(from, to){
  const key = getRouteKey(from, to);
  const r = ROUTES[key];
  const sp = calcSpeed({ terrainMod: r.terrainMod });
  const minutes = r.dist / sp.eff * 120; // 1 时辰 = 120 分钟
  return { key: key, route: r, sp: sp, minutes: minutes };
}
function sceneMoveSpeed(){
  const sp = calcSpeed({ terrainMod: state.currentNode === 'ravine' ? -0.3 : 0 }).eff;
  const base = 3.1 * Math.pow(sp / 30, 0.42);
  const terr = state.currentNode === 'ravine' ? 0.88 : 1.0;
  return clamp(base * terr, 1.8, 11);
}

/* ---------------- 提示 / 线索 / 日志 ---------------- */
function toast(msg, isClue){
  const box = document.getElementById('toastBox');
  const el = document.createElement('div');
  el.className = 'toast' + (isClue ? ' clue' : '');
  el.textContent = msg;
  box.appendChild(el); /*toastCapGuard*/ (function(){const tb=document.getElementById('toastBox'); while(tb && tb.children.length>3) tb.removeChild(tb.firstChild);})();
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, isClue ? 4800 : 3400);
}
function addClue(id, source){
  if (!CLUES[id]) return false;
  if (state.clues.includes(id)) return false;
  state.clues.push(id);
  toast('收入线索册：' + CLUES[id].title, true);
  return true;
}
function addInsight(text){
  if (!state.insights.includes(text)){
    state.insights.push(text);
    toast('百艺洞察：' + text, true);
  }
}
function spendMinutes(min){
  state.totalMinutes += min;
  // 法力神识随时间缓慢自然恢复
  state.stats.mp = clamp(state.stats.mp + min * 0.05, 0, 100);
  state.stats.sp = clamp(state.stats.sp + min * 0.035, 0, 100);
}

/* ---------------- 模式切换（区域图 <-> 场景图） ---------------- */
function setMode(mode, opts){
  if (typeof hideTooltip === 'function') hideTooltip();
  opts = opts || {};
  state.mode = mode;
  mapRoot.visible = (mode === 'map');
  Object.keys(SCENES).forEach(function(k){ SCENES[k].group.visible = (mode === 'scene' && k === state.currentNode); });
  playerGroup.visible = (mode === 'scene');
  if (mode === 'map'){
    updateMapTokenPos();
  } else {
    // 进入场景：按当前角色所在区域显示，设置落点
    if (!opts.keepPos){
      const sp = SCENES[state.currentNode].spawn;
      player.x = sp[0]; player.z = sp[1];
    }
    player.moving = false; player.pending = null;
    playerGroup.position.set(player.x, 0, player.z);
    state.posX = player.x; state.posZ = player.z;
  }
  resetCamForMode();
  if (typeof updateCamera === 'function') updateCamera(1);
  applyLighting();
  updateMapHighlights();
  renderAllUI();
}

function updateMapTokenPos(){
  if (state.travel){
    const tr = state.travel;
    const rv = routeVisuals[tr.key];
    if (rv){
      const forward = (rv && ROUTES[tr.key].a === tr.from);
      const t = forward ? tr.progress : (1 - tr.progress);
      const p = rv.curve.getPointAt(clamp(t, 0, 1));
      mapToken.position.set(p.x, p.y + 0.08, p.z);
    }
    return;
  }
  const p = NODE_MAP_POS[state.currentNode];
  mapToken.position.set(p.x + 1.8, p.y + 0.05, p.z + 2.3);
}

function updateMapHighlights(){
  Object.keys(routeVisuals).forEach(function(k){
    const rv = routeVisuals[k];
    const sel = state.travel ? (state.travel.key === k) : (uiSelDest && getRouteKey(state.currentNode, uiSelDest) === k);
    rv.mat.emissiveIntensity = sel ? 0.95 : 0.2;
    rv.mat.opacity = sel ? 1.0 : 0.65;
    rv.timeLabel.visible = !!sel && !state.travel;
    rv.group.visible = true;
  });
  refreshMapTimeLabels();
}
function refreshMapTimeLabels(){
  Object.keys(routeVisuals).forEach(function(k){
    const rv = routeVisuals[k];
    const r = ROUTES[k];
    const est = estimateRoute(r.a, r.b);
    const sc = Math.floor(est.minutes / 120), ke = Math.max(1, Math.round((est.minutes - sc * 120) / 15));
    // 简洁明了的耗时文本：X 时辰 Y 刻
    const keReal = Math.round((est.minutes - sc * 120) / 15);
    const label = r.terrainType + ' · 约 ' + (sc > 0 ? sc + '时辰' : '') + (keReal > 0 ? keReal + '刻' : '');
    rv.timeLabel.userData.setText(label);
  });
}

/* ---------------- 行程快进（区域间移动） ---------------- */
function startTravel(to, immediate){
  if (state.travel && state.travel.running){ toast('已在赶路途中'); return; }
  if (to === state.currentNode){ toast('你已经在「' + NODES[to].name + '」了'); return; }
  const est = estimateRoute(state.currentNode, to);
  const poolIds = ['road_basket', 'talisman_msg', state.weather === 'rain' ? 'rain_mud' : 'tea_stall', 'watch_patrol'];
  // 每趟排 2 个不重复的途中事件（按趟数轮转组合）
  const n = state.journeyCount++;
  const ids = [poolIds[n % 4], poolIds[(n + 2) % 4]];

  state.travel = {
    from: state.currentNode, to: to, key: est.key, dist: est.route.dist,
    effSpeed: est.sp.eff, baseMinutes: est.minutes, extraMinutes: 0,
    traveledMinutes: 0, progress: 0, startTotalMin: state.totalMinutes,
    running: true, pausedEvent: false, speedMode: est.minutes < 120 ? 'realtime' : 'demo',
    events: ids.map(function(id, i){ return { at: i === 0 ? 0.34 : 0.72, id: id, done: false }; }),
    notes: []
  };
  if (immediate){ finishTravelNow(); return; }
  closeModal(true);
  setMode('map');
  state.speedMult = 1;
  document.querySelectorAll('[data-speed]').forEach(function(b){ b.classList.toggle('active', b.dataset.speed === '1'); });
  updateMapTokenPos();
  updateMapHighlights();
  renderRightPanel(); renderHUD();
  toast('启程前往「' + NODES[to].name + '」，预计耗时 ' + formatDur(est.minutes));
}

function travelRatePerSec(){
  const tr = state.travel;
  if (!tr) return 0;
  if (tr.speedMode === 'realtime') return (1/60) * state.speedMult;        // <1 时辰：场景实时 1 秒 = 游戏 1 秒（折合 1/60 游戏分钟）
  if (tr.speedMode === 'book') return REALMS[state.realmIdx].dayMinPerSec * state.speedMult; // 书规原速：1x 按境界快进表
  return 60 * state.speedMult; // 原型演示速率：1x = 现实 1 秒推进 60 游戏分钟（可切书规原速）
}

function updateTravel(dt){
  const tr = state.travel;
  if (!tr || !tr.running || tr.pausedEvent || tr.userPaused) return;
  const rate = travelRatePerSec();
  if (rate <= 0) return;
  tr.traveledMinutes += rate * dt;
  tr.progress = clamp(tr.traveledMinutes / tr.baseMinutes, 0, 1);
  state.totalMinutes = tr.startTotalMin + tr.traveledMinutes + tr.extraMinutes;

  // 触发到点的途中事件（自动暂停）
  for (let i = 0; i < tr.events.length; i++){
    const e = tr.events[i];
    if (!e.done && tr.progress >= e.at){
      e.done = true;
      tr.pausedEvent = true;
      openTravelEvent(e.id, false);
      break;
    }
  }
  if (tr.progress >= 1) completeArrival();
}

function chooseTravelOption(evId, optIndex, isInstant){
  const ev = TRAVEL_EVENTS[evId];
  const opt = ev.options[optIndex];
  const note = opt.act();
  if (state.travel) state.travel.extraMinutes += (opt.min || 0);
  if (!isInstant){ state.totalMinutes += (opt.min || 0); spendMinutes(0); }
  return (note || '') + (opt.min ? '（额外耗时 ' + opt.min + ' 分钟）' : '');
}

function openTravelEvent(evId, isInstant){
  const ev = TRAVEL_EVENTS[evId];
  const text = (typeof ev.text === 'function') ? ev.text() : ev.text;
  let html = '<h2>' + ev.title + '</h2><p class="muted" style="margin-bottom:10px;">行程已自动暂停 · 游戏时间不会在弹窗期间流逝</p>';
  html += '<div class="dark-box"><p style="font-size:14px;line-height:1.9;">' + text + '</p></div>';
  html += '<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">';
  ev.options.forEach(function(o, i){
    html += '<button class="btn lg" data-evopt="' + i + '">' + o.label + '</button>';
  });
  html += '</div>';
  openEventModal(html, function(){
    document.querySelectorAll('[data-evopt]').forEach(function(b){
      b.addEventListener('click', function(){
        const idx = parseInt(b.dataset.evopt, 10);
        const note = chooseTravelOption(evId, idx, isInstant);
        if (state.travel){ state.travel.notes.push(ev.title + '：' + note); }
        closeEventModal();
        toast(note);
        renderAllUI();
      });
    });
  });
}

function finishTravelNow(){
  const tr = state.travel;
  if (!tr) return;
  // 立即到达也照常结算途中事件（自动选择稳妥且拿线索的默认分支）
  const notes = [];
  tr.events.forEach(function(e){
    if (e.done) return;
    e.done = true;
    let optIdx = 0;
    if (e.id === 'road_basket' && state.clues.includes('basket_clue')) optIdx = 1;
    const evObj = TRAVEL_EVENTS[e.id];
    const note = chooseTravelOption(e.id, optIdx, true);
    tr.extraMinutes += (evObj.options[optIdx].min || 0);
    notes.push(evObj.title.replace('途中 · ', '') + ' → ' + note);
  });
  tr.traveledMinutes = tr.baseMinutes;
  tr.progress = 1;
  state.totalMinutes = tr.startTotalMin + tr.baseMinutes + tr.extraMinutes;
  completeArrival(notes);
}

function completeArrival(notes){
  const tr = state.travel;
  if (!tr) return;
  const to = tr.to, from = tr.from;
  const est = tr.baseMinutes, real = tr.traveledMinutes + tr.extraMinutes;
  state.travel = null;
  state.currentNode = to;
  state.speedMult = 1;
  const w = windowStatus(state.totalMinutes);
  document.querySelectorAll('[data-speed]').forEach(function(b){ b.classList.toggle('active', b.dataset.speed === '1'); });

  let extraHtml = '';
  const allNotes = (tr.notes || []).concat(notes || []);
  if (allNotes.length){
    extraHtml = '<h4>途中记事</h4><div class="dark-box">' + allNotes.map(function(n){ return '<p>· ' + n + '</p>'; }).join('') + '</div>';
  }
  const ft = formatTime(state.totalMinutes);
  const noonTxt = (to === 'ravine') ? '<p><b>午时阳气：</b>当前时辰阳气强度约为鼎盛时的 ' + Math.round(noonStrength(state.totalMinutes) * 100) + '%（阳越盛，阵越活）。</p>' : '';
  const html = '<h2>抵达 · ' + NODES[to].name + '</h2>' +
    '<div class="dark-box"><p>从「' + NODES[from].name + '」到此共行 ' + tr.dist + ' 里。</p>' +
    '<p>预计耗时：' + formatDur(est) + '　实际耗时：' + formatDur(real) + (real > est + 5 ? '（途中耽搁 +' + Math.round(real - est) + ' 分钟）' : '') + '</p>' +
    '<p>到达时间：' + ft.full + '　<span class="tag ' + w.tagCls + '">' + w.label + '</span></p>' + noonTxt + '</div>' + extraHtml +
    '<div style="text-align:right;margin-top:14px;"><button class="btn gold lg" id="arriveOk">走进「' + NODES[to].name + '」</button></div>';
  openModal('arrive', html, function(){
    document.getElementById('arriveOk').addEventListener('click', function(){
      closeModal(true);
      state.mode = 'scene';
      setMode('scene');
      toast('已进入「' + NODES[to].name + '」场景');
    });
  });
}

/* ---------------- 场景内实时走位与碰撞 ---------------- */
const playerGroup = createPerson({ robe: 0x2d6e75, trim: 0xd8b15c, pack: true, scale: 1.05 });
scene.add(playerGroup);
playerGroup.visible = false;
const player = { x: 0, z: 2.6, tx: 0, tz: 2.6, moving: false, phase: 0, facing: 0, pending: null, pendingPos: null, pendingTriggerR: 2.2, path: [], pathIdx: 0, walkTime: 0, wpTime: 0, stuckT: 0, vel: 0, moveBlend: 0, kbVx: 0, kbVz: 0 };
playerGroup.position.set(player.x, 0, player.z);

// 点击落点涟漪
const moveRipple = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 32), new THREE.MeshBasicMaterial({ color: 0xf0c86a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
moveRipple.rotation.x = -Math.PI / 2; moveRipple.visible = false; scene.add(moveRipple);
let rippleT = 0;

function resolveScenePos(key, x, z){
  const b = SCENES[key].bounds;
  x = clamp(x, b.minX + 0.3, b.maxX - 0.3); z = clamp(z, b.minZ + 0.3, b.maxZ - 0.3);
  const obs = SCENES[key].obstacles;
  for (let pass = 0; pass < 4; pass++){
    for (let i = 0; i < obs.length; i++){
      const o = obs[i], dx = x - o.x, dz = z - o.z;
      const d = Math.sqrt(dx*dx + dz*dz), minD = o.r + 0.36;
      if (d < minD){
        if (d < 0.0001){ x += minD; } else { x = o.x + dx / d * minD; z = o.z + dz / d * minD; }
        x = clamp(x, b.minX + 0.3, b.maxX - 0.3); z = clamp(z, b.minZ + 0.3, b.maxZ - 0.3);
      }
    }
  }
  return { x: x, z: z };
}

/* A* 网格寻路（0.4m 格，静态缓存） */
const NAV_CELL = 0.4;
const navGrids = {};

function isPointBlocked(key, x, z, pad){
  const b = SCENES[key].bounds;
  const inset = Math.max(0.3, pad || 0.3);
  if (x < b.minX + inset || x > b.maxX - inset || z < b.minZ + inset || z > b.maxZ - inset) return true;
  const obs = SCENES[key].obstacles;
  for (let i = 0; i < obs.length; i++){
    const o = obs[i], dx = x - o.x, dz = z - o.z, rr = o.r + (pad || 0.3);
    if (dx*dx + dz*dz < rr*rr) return true;
  }
  return false;
}

function getNavGrid(key){
  if (navGrids[key]) return navGrids[key];
  const b = SCENES[key].bounds;
  const minX = b.minX + 0.3, minZ = b.minZ + 0.3;
  const cols = Math.max(1, Math.floor((b.maxX - b.minX - 0.6) / NAV_CELL));
  const rows = Math.max(1, Math.floor((b.maxZ - b.minZ - 0.6) / NAV_CELL));
  const g = new Uint8Array(cols * rows);
  for (let gz = 0; gz < rows; gz++){
    for (let gx = 0; gx < cols; gx++){
      const x = minX + (gx + 0.5) * NAV_CELL, z = minZ + (gz + 0.5) * NAV_CELL;
      g[gz * cols + gx] = isPointBlocked(key, x, z, 0.36) ? 0 : 1;
    }
  }
  navGrids[key] = { minX: minX, minZ: minZ, cols: cols, rows: rows, g: g };
  return navGrids[key];
}

function worldToNavCell(nav, x, z){
  return [
    clamp(Math.floor((x - nav.minX) / NAV_CELL), 0, nav.cols - 1),
    clamp(Math.floor((z - nav.minZ) / NAV_CELL), 0, nav.rows - 1)
  ];
}
function navCellOpen(nav, gx, gz){
  return gx >= 0 && gx < nav.cols && gz >= 0 && gz < nav.rows && nav.g[gz * nav.cols + gx] === 1;
}
function nearestOpenNavCell(nav, gx, gz){
  if (navCellOpen(nav, gx, gz)) return [gx, gz];
  for (let r = 1; r <= 12; r++){
    for (let dz = -r; dz <= r; dz++){
      for (let dx = -r; dx <= r; dx++){
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        if (navCellOpen(nav, gx + dx, gz + dz)) return [gx + dx, gz + dz];
      }
    }
  }
  return [gx, gz];
}
function segClearNav(key, x0, z0, x1, z1){
  const d = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(1, Math.ceil(d / 0.15));
  for (let i = 1; i <= steps; i++){
    const t = i / steps;
    if (isPointBlocked(key, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.38)) return false;
  }
  return true;
}

function findNavPath(key, sx, sz, tx, tz){
  const nav = getNavGrid(key);
  const s0 = worldToNavCell(nav, sx, sz), t0 = worldToNavCell(nav, tx, tz);
  const sc = nearestOpenNavCell(nav, s0[0], s0[1]), tc = nearestOpenNavCell(nav, t0[0], t0[1]);
  const cols = nav.cols, total = cols * nav.rows;
  const startIdx = sc[1] * cols + sc[0], goalIdx = tc[1] * cols + tc[0];
  const gScore = new Float32Array(total); gScore.fill(Infinity);
  const came = new Int32Array(total); came.fill(-1);
  const closed = new Uint8Array(total);
  // 二叉最小堆
  const heap = [];
  function hPush(idx, f){ heap.push([f, idx]); let i = heap.length - 1; while (i > 0){ const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p; } }
  function hPop(){ const top = heap[0], last = heap.pop(); if (heap.length){ heap[0] = last; let i = 0; while (true){ let l = i*2+1, r = l+1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m; } } return top[1]; }
  function hCost(cx, cz){ const dx = Math.abs(cx - tc[0]), dz = Math.abs(cz - tc[1]); return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz); }
  gScore[startIdx] = 0; hPush(startIdx, hCost(sc[0], sc[1]));
  const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  let found = false, guard = 0;
  while (heap.length && guard++ < 12000){
    const cur = hPop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goalIdx){ found = true; break; }
    const cx = cur % cols, cz = Math.floor(cur / cols);
    for (let k = 0; k < 8; k++){
      const dx = dirs[k][0], dz = dirs[k][1], nx = cx + dx, nz = cz + dz;
      if (!navCellOpen(nav, nx, nz)) continue;
      if (dx !== 0 && dz !== 0 && (!navCellOpen(nav, cx + dx, cz) || !navCellOpen(nav, cx, cz + dz))) continue;
      const ni = nz * cols + nx;
      if (closed[ni]) continue;
      const ng = gScore[cur] + dirs[k][2];
      if (ng < gScore[ni]){
        gScore[ni] = ng; came[ni] = cur;
        hPush(ni, ng + hCost(nx, nz) * 1.02);
      }
    }
  }
  if (!found) return null;
  const rev = [];
  let cur = goalIdx;
  while (cur !== -1){
    const cx = cur % cols, cz = Math.floor(cur / cols);
    rev.push({ x: nav.minX + (cx + 0.5) * NAV_CELL, z: nav.minZ + (cz + 0.5) * NAV_CELL });
    if (cur === startIdx) break;
    cur = came[cur];
  }
  rev.reverse();
  if (rev.length) rev.shift(); // 去掉当前所在格中心，直接朝下一折点走
  if (!isPointBlocked(key, tx, tz, 0.36)) rev.push({ x: tx, z: tz });
  // 视线拉直（string pulling）
  const out = [];
  let anchor = { x: sx, z: sz }, i = 0;
  while (i < rev.length){
    let far = i;
    for (let j = rev.length - 1; j > i; j--){
      if (segClearNav(key, anchor.x, anchor.z, rev[j].x, rev[j].z)){ far = j; break; }
    }
    out.push(rev[far]);
    anchor = rev[far];
    i = far + 1;
  }
  return out;
}

function pathLengthFrom(path, sx, sz){
  if (!path) return Infinity;
  let d = 0, px = sx, pz = sz;
  for (let i = 0; i < path.length; i++){ d += Math.hypot(path[i].x - px, path[i].z - pz); px = path[i].x; pz = path[i].z; }
  return d;
}

function firePendingInteract(){
  const info = player.pending;
  player.pending = null; player.pendingPos = null;
  player.moving = false; player.path = []; player.pathIdx = 0;
  player.vel = 0; player.moveBlend = 0; player.kbVx = 0; player.kbVz = 0;
  playerGroup.position.set(player.x, 0, player.z);
  if (info) openInteraction(info);
}

function movePlayerTo(x, z, pendingInfo, pendingPos, opts){
  if (state.mode !== 'scene') return;
  const r = resolveScenePos(state.currentNode, x, z);
  let path = (opts && opts.path) || findNavPath(state.currentNode, player.x, player.z, r.x, r.z);
  if (!path || !path.length) path = [{ x: r.x, z: r.z }];
  player.path = path; player.pathIdx = 0;
  player.tx = path[0].x; player.tz = path[0].z;
  player.moving = true; player.stuckT = 0; player.walkTime = 0; player.wpTime = 0;
  player.pending = pendingInfo || null; player.pendingPos = pendingPos || null;
  player.pendingTriggerR = (opts && opts.triggerR) || 2.2;
  const rp = pendingPos || [r.x, r.z];
  moveRipple.position.set(rp[0], 0.06, rp[1]);
  moveRipple.visible = true; rippleT = 0.8;
}

function walkToInteract(info){
  if (state.mode !== 'scene'){ openInteraction(info); return; }
  const key = state.currentNode;
  const rec = SCENES[key].interactById[info.kind + ':' + info.id];
  if (!rec){ openInteraction(info); return; }
  const tx = rec.pos[0], tz = rec.pos[1];
  // 目标周围多圈候选站位，按 A* 实际路径长度选最优可达点（避开碰撞圆心）
  const radii = [1.25, 1.7, 2.2, 2.85, 3.5];
  const baseAng = Math.atan2(player.z - tz, player.x - tx);
  const cands = [];
  for (let ri = 0; ri < radii.length; ri++){
    for (let k = 0; k < 24; k++){
      const a = baseAng + k * (Math.PI * 2 / 24);
      const cx = tx + Math.cos(a) * radii[ri], cz = tz + Math.sin(a) * radii[ri];
      if (isPointBlocked(key, cx, cz, 0.4)) continue;
      const dTarget = Math.hypot(cx - tx, cz - tz);
      const dPlayer = Math.hypot(cx - player.x, cz - player.z);
      cands.push({ x: cx, z: cz, dTarget: dTarget, h: dPlayer * 0.8 + dTarget * 0.5 });
    }
  }
  cands.sort(function(a, b){ return a.h - b.h; });
  let best = null;
  const limit = Math.min(cands.length, 18);
  for (let i = 0; i < limit; i++){
    const c = cands[i];
    const p = findNavPath(key, player.x, player.z, c.x, c.z);
    if (!p) continue;
    const cost = pathLengthFrom(p, player.x, player.z) + c.dTarget * 0.6;
    if (!best || cost < best.cost) best = { c: c, path: p, cost: cost };
    if (i >= 5 && best && best.cost < 2.5) break;
  }
  if (best){
    const trigR = Math.max(2.1, best.c.dTarget + 0.85);
    movePlayerTo(best.c.x, best.c.z, info, [tx, tz], { path: best.path, triggerR: trigR });
  } else {
    // 退化兜底：仍直接朝目标移动，且靠终点保底触发确保必弹窗
    movePlayerTo(tx, tz, info, [tx, tz], { triggerR: 3.4 });
  }
}

function updatePlayer(dt){
  dt = clamp(dt || 0.016, 0.001, 0.12);
  // 落点涟漪衰减
  if (rippleT > 0){
    rippleT -= dt;
    moveRipple.material.opacity = Math.max(0, rippleT * 1.3);
    moveRipple.scale.setScalar(1 + (0.8 - rippleT) * 1.5);
    if (rippleT <= 0) moveRipple.visible = false;
  }
  if (state.mode !== 'scene') return;
  const rig = playerGroup.userData.rig;
  if (!playerGroup.userData.auraRing){
    const ringGeo = new THREE.RingGeometry(0.52, 0.68, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fe8d2, transparent: true, opacity: 0.55, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.04;
    playerGroup.add(ring);
    playerGroup.userData.auraRing = ring;
  }
  const tNow = performance.now() / 1000;

  if (activeModal || eventOpen){
    player.vel = 0; player.kbVx = 0; player.kbVz = 0;
    player.moveBlend += (0 - player.moveBlend) * (1 - Math.exp(-dt * 12));
    animateRig(rig, false, player.phase, tNow, false, dt, player.moveBlend);
    return;
  }

  // 键盘 WASD / 方向键连续平滑输入（镜头相对方向）
  let ix = 0, iz = 0;
  if (typeof heldKeys !== 'undefined'){
    const th = camState.theta;
    const fx = -Math.sin(th), fz = -Math.cos(th), rx = Math.cos(th), rz = -Math.sin(th);
    if (heldKeys['w'] || heldKeys['arrowup']){ ix += fx; iz += fz; }
    if (heldKeys['s'] || heldKeys['arrowdown']){ ix -= fx; iz -= fz; }
    if (heldKeys['d'] || heldKeys['arrowright']){ ix += rx; iz += rz; }
    if (heldKeys['a'] || heldKeys['arrowleft']){ ix -= rx; iz -= rz; }
  }
  const iLen = Math.hypot(ix, iz);
  const spd = sceneMoveSpeed();

  if (iLen > 0.01){
    // 玩家手动接管：打断自动寻路与待触发交互
    ix /= iLen; iz /= iLen;
    if (player.moving || player.pending){ player.moving = false; player.path = []; player.pathIdx = 0; player.pending = null; player.pendingPos = null; }
    const tvx = ix * spd, tvz = iz * spd;
    const kAcc = 1 - Math.exp(-dt * 14);
    player.kbVx += (tvx - player.kbVx) * kAcc;
    player.kbVz += (tvz - player.kbVz) * kAcc;
    const curSpd = Math.hypot(player.kbVx, player.kbVz);
    const np = resolveScenePos(state.currentNode, player.x + player.kbVx * dt, player.z + player.kbVz * dt);
    const moved = Math.hypot(np.x - player.x, np.z - player.z);
    player.x = np.x; player.z = np.z;
    player.phase += moved * 4.6;
    if (curSpd > 0.15){
      const targetFacing = Math.atan2(player.kbVx, player.kbVz);
      let diff = targetFacing - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * (1 - Math.exp(-dt * 14));
    }
    player.vel = curSpd;
    const targetBlend = clamp(curSpd / 2.4, 0, 1.1);
    player.moveBlend += (targetBlend - player.moveBlend) * (1 - Math.exp(-dt * 12));
  } else {
    // 松开键盘时平滑收住键盘余速
    player.kbVx *= Math.exp(-dt * 16); player.kbVz *= Math.exp(-dt * 16);

    // 靠近交互目标立即触发
    if (player.pending && player.pendingPos){
      const d0 = Math.hypot(player.x - player.pendingPos[0], player.z - player.pendingPos[1]);
      if (d0 <= player.pendingTriggerR){ firePendingInteract(); return; }
    }

    if (player.moving){
      player.walkTime += dt; player.wpTime += dt;
      if (player.pathIdx >= player.path.length){ player.moving = false; }
      else {
        let wp = player.path[player.pathIdx];
        let dx = wp.x - player.x, dz = wp.z - player.z;
        let dist = Math.hypot(dx, dz);
        // 近路点提前切点 + 下一路点平滑预转向（lookahead steering，消除硬折角）
        let aimX = dx, aimZ = dz;
        if (player.pathIdx + 1 < player.path.length){
          const nxt = player.path[player.pathIdx + 1];
          if (dist < 0.38 || (dist < 1.5 && segClearNav(state.currentNode, player.x, player.z, nxt.x, nxt.z))){
            if (dist < 0.34){
              player.pathIdx++; player.wpTime = 0;
              wp = player.path[player.pathIdx];
              dx = wp.x - player.x; dz = wp.z - player.z; dist = Math.hypot(dx, dz);
              aimX = dx; aimZ = dz;
            } else {
              const w = clamp(1 - dist / 1.5, 0, 0.7);
              const l1 = Math.max(0.0001, dist), l2 = Math.max(0.0001, Math.hypot(nxt.x - player.x, nxt.z - player.z));
              aimX = (dx / l1) * (1 - w) + ((nxt.x - player.x) / l2) * w;
              aimZ = (dz / l1) * (1 - w) + ((nxt.z - player.z) / l2) * w;
            }
          }
        }
        // 终点末端平滑减速停靠
        const lastLeg = (player.pathIdx >= player.path.length - 1);
        const targetVel = lastLeg ? (spd * clamp(dist / 1.25, 0.12, 1)) : spd;
        const maxDv = (targetVel > player.vel ? 13 : 17) * dt;
        player.vel += clamp(targetVel - player.vel, -maxDv, maxDv);
        if (player.vel < 0.01) player.vel = 0;

        const step = Math.min(dist, player.vel * dt);
        if (step > 0.0001 && dist > 0.0001){
          const al = Math.max(0.0001, Math.hypot(aimX, aimZ));
          const mx = aimX / al, mz = aimZ / al;
          const np = resolveScenePos(state.currentNode, player.x + mx * step, player.z + mz * step);
          const moved = Math.hypot(np.x - player.x, np.z - player.z);
          player.x = np.x; player.z = np.z;
          if (moved < step * 0.2) player.stuckT += dt; else player.stuckT = 0;
          player.phase += moved * 4.6;
          const targetFacing = Math.atan2(mx, mz);
          let diff = targetFacing - player.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.facing += diff * (1 - Math.exp(-dt * 13));
        }
        if (dist < 0.12 || player.wpTime > 3.2){
          player.pathIdx++; player.wpTime = 0;
        }
      }
      if (player.stuckT > 0.9){
        player.stuckT = 0;
        if (player.pending){ playerGroup.position.set(player.x, 0, player.z); firePendingInteract(); return; }
      }
      if (player.pathIdx >= player.path.length || player.walkTime > 26){
        player.moving = false;
        if (player.pending){ playerGroup.position.set(player.x, 0, player.z); firePendingInteract(); return; }
      }
      if (player.pending && player.pendingPos){
        const d1 = Math.hypot(player.x - player.pendingPos[0], player.z - player.pendingPos[1]);
        if (d1 <= player.pendingTriggerR){ firePendingInteract(); return; }
      }
    } else {
      // 非寻路非键盘时的惯性余滑停稳
      if (player.vel > 0.02){
        const stepV = player.vel * dt;
        const mx = Math.sin(player.facing), mz = Math.cos(player.facing);
        const np = resolveScenePos(state.currentNode, player.x + mx * stepV, player.z + mz * stepV);
        const moved = Math.hypot(np.x - player.x, np.z - player.z);
        player.x = np.x; player.z = np.z; player.phase += moved * 4.6;
        player.vel = Math.max(0, player.vel - 18 * dt);
      } else player.vel = 0;
    }

    const targetBlend = clamp(player.vel / 2.4, 0, 1.1);
    player.moveBlend += (targetBlend - player.moveBlend) * (1 - Math.exp(-dt * 12));
  }

  playerGroup.position.set(player.x, 0, player.z);
  playerGroup.rotation.y = player.facing;
  state.posX = player.x; state.posZ = player.z;
  animateRig(rig, player.moveBlend > 0.06, player.phase, tNow, false, dt, player.moveBlend);
}

/* ---------------- 推演台：天机残器与异象 ---------------- */
function turtleStageText(){
  const t = state.trace;
  if (t <= 0) return '龟甲温凉 · 卦象「小吉」';
  if (t <= 1) return '龟甲微温 · 卦象「平」';
  if (t <= 3) return '龟甲发烫 · 卦象「微凶」';
  if (t <= 6) return '裂纹新生 · 卦象「凶」';
  if (t <= 9) return '焦纹蔓延 · 卦象「大凶」';
  return '赤纹如烙 · 卦象「天视其侧」';
}
function drawTurtleShell(canvasEl){
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  ctx.clearRect(0, 0, W, H);
  const t = state.trace;
  const cx = W / 2, cy = 104, rx = 96, ry = 76;
  const heat = clamp(t / 10, 0, 1);
  // 外层甲缘
  ctx.fillStyle = '#4d3822';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx + 6, ry + 6, 0, 0, Math.PI * 2); ctx.fill();
  // 甲壳主面（随发烫转赤褐）
  const grad = ctx.createRadialGradient(cx - 14, cy - 18, 8, cx, cy, rx);
  grad.addColorStop(0, 'rgb(' + Math.round(212 + 20*heat) + ',' + Math.round(180 - 34*heat) + ',' + Math.round(128 - 48*heat) + ')');
  grad.addColorStop(0.7, 'rgb(' + Math.round(176 + 28*heat) + ',' + Math.round(140 - 50*heat) + ',' + Math.round(92 - 40*heat) + ')');
  grad.addColorStop(1, '#7d5c37');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#3a2816'; ctx.stroke();

  // 甲片格网：中线 + 肋线，画成占卜用的鳞甲列
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(70,45,22,0.62)'; ctx.lineWidth = 2.2;
  for (let c = -2; c <= 2; c++){
    const x0 = cx + c * 34;
    ctx.beginPath(); ctx.moveTo(x0, cy - ry);
    ctx.quadraticCurveTo(x0 + c * 6, cy, x0, cy + ry); ctx.stroke();
  }
  for (let r = -1; r <= 1; r++){
    const y0 = cy + r * 40;
    ctx.beginPath(); ctx.moveTo(cx - rx, y0);
    ctx.quadraticCurveTo(cx, y0 + r * 5, cx + rx, y0); ctx.stroke();
  }
  // 钻凿的圆窝与契刻线（商周甲骨特征）
  ctx.fillStyle = 'rgba(85,52,25,0.32)';
  const pits = [[-32,-38],[32,-38],[-32,0],[32,0],[-32,38],[32,38]];
  pits.forEach(function(p){
    ctx.beginPath(); ctx.ellipse(cx + p[0], cy + p[1], 5, 7, 0, 0, Math.PI*2); ctx.fill();
  });
  // 卜兆分叉刻纹（随使用次数增多）
  const marks = Math.min(12, 3 + t);
  ctx.strokeStyle = heat > 0.5 ? 'rgba(110,20,10,0.85)' : 'rgba(58,34,16,0.85)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < marks; i++){
    const mx = cx + ((i % 3) - 1) * 32 + ((i * 7) % 9 - 4);
    const my = cy + (Math.floor(i / 3) - 1.5) * 26;
    ctx.beginPath(); ctx.moveTo(mx - 7, my - 4); ctx.lineTo(mx + 5, my + 2); ctx.lineTo(mx + 10, my + 9); ctx.stroke();
  }
  // 裂纹（只画出来，不写数字）
  const cracks = Math.min(10, Math.max(0, t - 1));
  ctx.strokeStyle = heat > 0.5 ? 'rgba(92,14,8,0.88)' : 'rgba(50,28,12,0.8)';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < cracks; i++){
    const a = (i * 2.399) % (Math.PI * 2);
    let x = cx + Math.cos(a) * 10, y = cy + Math.sin(a) * 8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 1; k <= 4; k++){
      x += Math.cos(a + k * 0.85 * (i % 2 ? 1 : -1)) * 13;
      y += Math.sin(a + k * 0.6) * 11;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 右上方缺角（天机残器标志）
  ctx.fillStyle = '#0b141b';
  ctx.beginPath(); ctx.moveTo(cx + 42, cy - ry - 8); ctx.lineTo(cx + rx + 10, cy - ry*0.72); ctx.lineTo(cx + rx + 10, cy - 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a2816'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 42, cy - ry - 6); ctx.lineTo(cx + rx, cy - 20); ctx.stroke();

  // 底部卦象文字带（独立区域，不压壳）
  ctx.fillStyle = 'rgba(217,181,108,0.1)';
  ctx.fillRect(14, H - 32, W - 28, 26);
  ctx.strokeStyle = 'rgba(217,181,108,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(14, H - 32, W - 28, 26);
  ctx.fillStyle = heat > 0.6 ? '#ff9b85' : '#e8c878';
  ctx.font = '700 14px "Songti SC","STSong",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(turtleStageText(), cx, H - 19);
}

function useTa(level){
  const lv = TA_LEVELS[level];
  if (state.stats.sp < lv.sp){ toast('神识不足（需 ' + lv.sp + '），先打坐或歇脚恢复神识'); return; }
  state.usedTa = true;
  state.stats.sp = clamp(state.stats.sp - lv.sp, 0, 100);
  state.trace += lv.trace;
  state.lastTaText = TRUTHS[state.truthId].ta[level];
  state.lastTaLevel = lv.name;
  openTaModal();

  // 天意异象（只在达到阈值时触发，不提前告知阈值数值）
  if (state.trace >= 5 && !state.omen5){
    state.omen5 = true;
    setTimeout(function(){ triggerOmen5(); }, 450);
  } else if (state.trace >= 10 && !state.omen10){
    state.omen10 = true;
    setTimeout(function(){ triggerOmen10(); }, 450);
  }
  renderAllUI();
}

function triggerOmen5(){
  lightningAlpha = 0.9;
  applyWither();
  openEventModal(
    '<h2>异象 · 雷云压宗，古木枯黄</h2>' +
    '<div class="dark-box"><p style="font-size:14px;line-height:2;">没有下雨，头顶却滚过一串贴着屋脊的闷雷。</p>' +
    '<p style="font-size:14px;line-height:2;">你怀里的龟甲忽然烫得吓人，壳缝里透出一丝暗红。门外传来弟子惊呼——山门旁那棵两百年的老松，叶子正在以肉眼可见的速度发黄、打卷。</p>' +
    '<p style="color:#e8c26a;">卦象不知吉凶。你只知道：用它的次数，已经不只是“省脑子”那么简单了。</p></div>' +
    '<div style="text-align:right;"><button class="btn gold lg" id="omenOk">把龟甲塞进怀里，继续</button></div>',
    function(){ document.getElementById('omenOk').addEventListener('click', function(){ closeEventModal(); }); }
  );
}

function triggerOmen10(){
  lightningAlpha = 1.0;
  openEventModal(
    '<h2>天意查探 · 有人朝这边看了一眼</h2>' +
    '<div class="dark-box"><p style="font-size:14px;line-height:2;">后山方向毫无征兆地劈下一道紫色惊雷，雨幕被照成惨白。下一瞬，一股冰凉的庞大神识掠过外门广场，像潮水漫过碎石滩，在你头顶停了半息。</p>' +
    '<p style="font-size:14px;line-height:2;">龟甲在你掌心里轻轻发抖——它在害怕。一位长老的神识，已经扫到了你住的这片院子附近。</p></div>' +
    '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">' +
    (state.merit >= 1 ? '<button class="btn gold lg" id="omenMerit">耗 1 点功德压下异象（现有功德 ' + state.merit + '）</button>' : '') +
    '<button class="btn danger lg" id="omenBear">硬扛过去（折损寿元与元气，被长老留意）</button>' +
    '</div>',
    function(){
      const mb = document.getElementById('omenMerit');
      if (mb) mb.addEventListener('click', function(){
        state.merit -= 1; state.trace = Math.max(0, state.trace - 3);
        closeEventModal(); toast('功德入体，头顶那片阴云无声散了。'); renderAllUI();
      });
      document.getElementById('omenBear').addEventListener('click', function(){
        state.lifespanLostDays += 30; state.stats.hp = clamp(state.stats.hp - 18, 15, 100); state.npcAtt.elder -= 2;
        closeEventModal(); toast('你扛过了这一遭，但长老的小册上多了你的名字。'); renderAllUI();
      });
    }
  );
}

function suppressTrace(){
  if (state.merit < 1){ toast('功德不足'); return; }
  state.merit -= 1; state.trace = Math.max(0, state.trace - 2);
  toast('一缕暖金功德化入龟甲，滚烫与裂纹的热意退了几分。');
  openTaModal(); renderAllUI();
}

function applyWither(){
  withered = true;
  Object.keys(SCENES).forEach(function(k){
    SCENES[k].group.traverse(function(o){
      if (o.userData && o.userData.crownMats){
        o.userData.crownMats.forEach(function(m){ m.color.setHex(0x6c5b2e); });
      }
    });
  });
}
