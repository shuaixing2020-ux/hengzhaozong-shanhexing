import fs from 'node:fs';
const OUT_DIR = '/Users/yexing/Doubao/chats/2026-12-30/new-chat/3D地图与移动预览_v0.4';
const HTML_URL = 'file:///Users/yexing/Doubao/chats/2026-12-30/new-chat/%E8%A1%A1%E7%85%A7%E5%AE%97%E5%B1%B1%E6%B2%B3%E8%A1%8C_3D%E5%9C%B0%E5%9B%BE%E4%B8%8E%E7%A7%BB%E5%8A%A8_v0.4.html';

const targets = await (await fetch('http://127.0.0.1:9339/json')).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const p = new Map(); const errors = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async ex => {
  const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true });
  if (r.result.exceptionDetails) return { __err: r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text };
  return r.result.result?.value;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${OUT_DIR}/${name}`, Buffer.from(r.result.data, 'base64'));
}
async function key(k, code, downUp = true) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code });
  if (downUp) await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code });
}
async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y) });
  await sleep(40);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 });
  await sleep(25);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 });
}
async function moveMouse(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y) });
  await sleep(120);
}
async function clickElemReal(sel) {
  const r = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({block:'nearest'}); const b = el.getBoundingClientRect(); const cx = b.left+b.width/2, cy = b.top+b.height/2; const topEl = document.elementFromPoint(cx, cy); return { x: cx, y: cy, disabled: !!el.disabled, hitSelfOrChild: el === topEl || el.contains(topEl) }; })()`);
  if (!r || r.disabled || !r.hitSelfOrChild) return { ok: false, r };
  await clickAt(r.x, r.y);
  await sleep(180);
  return { ok: true, r };
}
let fails = 0, total = 0;
function check(name, ok, detail) {
  total++; if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail !== undefined ? ' | ' + JSON.stringify(detail).slice(0, 320) : ''));
}

await send('Page.enable'); await send('Runtime.enable');
await send('Page.bringToFront');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: HTML_URL + '?v04=' + Date.now() });
for (let i = 0; i < 50; i++) { await sleep(300); if (await ev(`document.querySelectorAll('[data-lgpick]').length`) === 3) break; }
check('开局正常加载并弹出灵根三选一（无启动崩溃）', await ev(`document.querySelectorAll('[data-lgpick]').length`) === 3);
await clickElemReal('[data-lgpick="2"]');
check('开局选灵根进入游戏', await ev(`!document.getElementById('modalRoot').classList.contains('show') && !window.__game.getEventOpen()`));
await sleep(800);

// 面板快捷键 + 常驻状态面板
await key('9', 'Digit9'); await sleep(150);
check('按 9 全部展开', await ev(`Object.values(window.__game.panelVis).every(Boolean)`));
await key('0', 'Digit0'); await sleep(150);
check('按 0 全部收起', await ev(`Object.values(window.__game.panelVis).every(v => !v) && getComputedStyle(document.getElementById('leftPanel')).display === 'none'`));
const hudCheck = await ev(`(() => {
  const hud = document.getElementById('playerHud');
  const cs = getComputedStyle(hud);
  return { vis: cs.display !== 'none' && hud.getBoundingClientRect().height > 50, hp: document.getElementById('phValHp').textContent, mp: document.getElementById('phValMp').textContent, sp: document.getElementById('phValSp').textContent, txt: hud.innerText };
})()`);
check('按 0 全收后生命/法力/神识常驻面板仍然显示且有数值', hudCheck && hudCheck.vis && hudCheck.txt.includes('气血') && hudCheck.txt.includes('法力') && hudCheck.txt.includes('神识'), hudCheck);
await key('1', 'Digit1'); await key('3', 'Digit3'); await key('4', 'Digit4'); await sleep(80);
check('按 1/3/4 分别打开对应模块', await ev(`window.__game.panelVis.m1 && window.__game.panelVis.m3 && window.__game.panelVis.m4 && !window.__game.panelVis.m2 && !window.__game.panelVis.m5`));
await key('2', 'Digit2'); await key('5', 'Digit5'); await sleep(80);
check('按 2/5 分别打开对应模块', await ev(`window.__game.panelVis.m2 && window.__game.panelVis.m5`));
await key('0', 'Digit0'); await sleep(100);

// Q/E 旋转
for (const mode of ['map', 'scene']) {
  await ev(`window.__game.setMode('${mode}'); true;`); await sleep(200);
  const th0 = await ev(`window.__game.camState.theta`);
  await key('q', 'KeyQ', false); await sleep(380);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'q', code: 'KeyQ' });
  const thQ = await ev(`window.__game.camState.theta`);
  await key('e', 'KeyE'); await sleep(60);
  const thE = await ev(`window.__game.camState.theta`);
  check(`${mode} 模式 Q/E 键盘旋转生效`, thQ > th0 + 0.15 && thE < thQ - 0.05, { th0, thQ, thE });
}

// ========== 1. 丝滑走路测试（起步加速 / 末端减速 / 键盘长按连续与松键缓停） ==========
await ev(`(() => { const g = window.__game; g.setMode('map'); g.state.currentNode = 'gate'; g.setMode('scene'); g.collapseAllPanels(); g.player.x = 0; g.player.z = 5.0; g.player.vel = 0; g.player.kbVx = 0; g.player.kbVz = 0; })()`);
await sleep(200);
const kbCurve = await ev(`(() => {
  const g = window.__game;
  const kd = new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true });
  window.dispatchEvent(kd);
  const vels = [], zs = [];
  for (let i = 0; i < 40; i++){ g.updatePlayer(0.016); if (i % 5 === 0) vels.push(Math.round(g.player.vel * 100) / 100); zs.push(g.player.z); }
  const zDown = zs[zs.length - 1];
  const ku = new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true });
  window.dispatchEvent(ku);
  const velsStop = [];
  for (let i = 0; i < 45; i++){ g.updatePlayer(0.016); if (i % 6 === 0) velsStop.push(Math.round(g.player.vel * 100) / 100); }
  return { vels, zStart: 5.0, zDown, velsStop, stillMovingFlag: g.player.moving };
})()`);
// 场景镜头 theta 初值大约 0.6 或 0，按 w 是镜头前方，位移应 > 1m；vel 起步递增；松键 vel 递减到近 0
const vEarly = kbCurve.vels[1], vLate = kbCurve.vels[4], vStopMid = kbCurve.velsStop[2], vStopEnd = kbCurve.velsStop[6];
check('WASD 长按连续移动且起步有渐进加速（非瞬移跳格）', Math.abs(kbCurve.zDown - kbCurve.zStart) > 1.2 && vEarly < vLate && vEarly > 0, { kbCurve });
check('松开 WASD 后平滑减速停稳（非急停）', vStopMid < vLate && vStopEnd <= vStopMid && kbCurve.velsStop[kbCurve.velsStop.length - 1] < 0.3, kbCurve.velsStop);

const pathCurve = await ev(`(() => {
  const g = window.__game;
  g.player.x = -1.5; g.player.z = 5.5; g.player.vel = 0; g.player.moving = false; g.player.pending = null;
  g.movePlayerTo(-1.5, -1.2);
  const vels = []; let maxJump = 0, prevV = 0;
  for (let i = 0; i < 400; i++){
    g.updatePlayer(0.016);
    vels.push(g.player.vel);
    if (i > 0) maxJump = Math.max(maxJump, Math.abs(g.player.vel - prevV));
    prevV = g.player.vel;
    if (!g.player.moving && g.player.vel < 0.03) break;
  }
  return { v0: vels[1], vPeak: Math.max(...vels), vEnd: vels[vels.length - 3], maxJump, steps: vels.length, stillMoving: g.player.moving, endPos: [g.player.x, g.player.z] };
})()`);
check('点地寻路自动起步加速 + 终点柔和减速且平滑无速度突变', pathCurve.vPeak > 2.2 && pathCurve.v0 < pathCurve.vPeak && pathCurve.vEnd < pathCurve.vPeak && pathCurve.maxJump < 0.5 && !pathCurve.stillMoving, pathCurve);

// ========== 2. 时辰天色流转 + 晴天光影 + 灯笼白天熄灭 ==========
const skyRes = await ev(`(() => {
  const g = window.__game;
  g.setMode('map'); g.state.currentNode = 'gate'; g.setMode('scene');
  g.state.weather = 'clear'; g.state.lightPreset = 'auto';
  const sample = (min) => {
    g.state.totalMinutes = min;
    g.applyLighting();
    let maxInt = 0, halosVisible = 0;
    g.lanternRecords.forEach(L => { if (L.light) maxInt = Math.max(maxInt, L.light.intensity); if (L.halo && L.halo.visible) halosVisible++; });
    return { min, top: (function(){ const sm = g.scene.children.find(function(o){ return o.material && o.material.uniforms && o.material.uniforms.topColor; }); return sm ? sm.material.uniforms.topColor.value.getHexString() : 'none'; })(), fog: (g.scene.fog && g.scene.fog.color) ? g.scene.fog.color.getHexString() : '', dirInt: Math.round(g.dirLight.intensity * 100) / 100, lanF: Math.round(g.getLanternFactor() * 1000) / 1000, maxLampInt: Math.round(maxInt * 100) / 100, halosVisible, lanternEm: Math.round(g.MAT.lantern.emissiveIntensity * 1000) / 1000, fireEm: Math.round(g.MAT.fireGlow.emissiveIntensity * 100) / 100 };
  };
  return [sample(0), sample(390), sample(540), sample(720), sample(732), sample(1080), sample(1200), sample(1290)];
})()`);
const noonS = skyRes[3], nightS = skyRes[0], duskS = skyRes[5], nightLantern = skyRes[7], slightShift = skyRes[4];
check('晴天午时 12:00 有明亮日光且所有灯笼彻底熄灭（灯源=0、自发光=0、光晕隐藏）', noonS.dirInt > 2.5 && noonS.lanF === 0 && noonS.maxLampInt === 0 && noonS.halosVisible === 0 && noonS.lanternEm === 0, noonS);
check('炉火/烛火材质白天不随灯笼熄灭（独立常亮材质）', noonS.fireEm > 1.5, { fireEm: noonS.fireEm });
check('十二时辰天色连续流转（子夜/晨光/正午/黄昏/入夜天空色各不相同）', new Set(skyRes.map(s => s.top)).size >= 5 && noonS.top !== nightS.top && noonS.top !== duskS.top, skyRes.map(s => [s.min, s.top]));
check('相邻 12 分钟天色平滑插值（不是死档位）', noonS.top !== slightShift.top || noonS.dirInt !== slightShift.dirInt, { noon: noonS.top, noon12: slightShift.top });
check('夜晚子时灯笼全亮（点光源 >0、自发光 >0、光晕可见）', nightLantern.lanF > 0.9 && nightLantern.maxLampInt > 4 && nightLantern.halosVisible > 0, nightLantern);

// 真实按钮点「晴」与「时辰 ⇥」
await ev(`(() => { const g = window.__game; g.state.totalMinutes = 660; g.applyLighting(); })()`);
await clickElemReal('[data-weather="clear"]');
const tBeforeBtn = await ev(`window.__game.state.totalMinutes`);
await clickElemReal('#btnLight');
const btnRes = await ev(`({ t: window.__game.state.totalMinutes, txt: document.getElementById('btnLight').textContent })`);
check('真实点击「晴」与「时辰 ⇥」按钮跳转时辰并更新按钮文字', btnRes.t > tBeforeBtn && btnRes.txt.includes('⇥'), { before: tBeforeBtn, after: btnRes });

// ========== 3. 17 个交互点 + 真实鼠标标签/3D 本体 ==========
const expectedH2 = {
  'npc:zhou': '周师兄', 'npc:elder': '值守老执事', 'poi:lion_base': '石狮底座刻痕', 'poi:pine_ribbon': '古松红绳',
  'npc:shop': '药铺掌柜', 'npc:clerk': '药铺伙计', 'poi:market_paper': '柜上的药包纸',
  'poi:market_ledger': '百草堂流水账册', 'poi:market_dan': '炼丹房 · 三足丹炉', 'poi:market_fu': '街角符摊', 'poi:market_herb': '街角药材摊',
  'npc:wood': '老樵夫', 'boss:ravine_array': '朱砂阵位环', 'poi:ravine_herb': '幽蓝三阴草', 'poi:ravine_knife': '柴棚与柴刀'
};
let pass17 = 0; const failDetail = [];
for (const scene of ['gate', 'market', 'ravine']) {
  await ev(`window.__game.setMode('map'); window.__game.state.currentNode = '${scene}'; window.__game.state.totalMinutes = 600; window.__game.state.weather = 'clear'; window.__game.setMode('scene'); window.__game.collapseAllPanels(); true;`);
  await sleep(100);
  const keys = await ev(`Object.keys(window.__game.SCENES['${scene}'].interactById)`);
  for (const ik of keys) {
    const r = await ev(`(() => {
      const g = window.__game, ik = '${ik}', rec = g.SCENES['${scene}'].interactById[ik], sp = g.SCENES['${scene}'].spawn;
      g.closeModal(true);
      g.player.x = sp[0]; g.player.z = sp[1]; g.player.moving = false; g.player.pending = null; g.player.path = []; g.player.vel = 0;
      g.walkToInteract(rec.info);
      for (let steps = 0; steps < 900; steps++) { if (g.getActiveModal()) break; g.updatePlayer(0.05); }
      const root = document.getElementById('modalRoot');
      return { shown: root.classList.contains('show'), h2: root.querySelector('h2') ? root.querySelector('h2').textContent : '', undef: root.innerText.includes('undefined') };
    })()`);
    const okH2 = ik === 'poi:meditate' ? (r && r.h2.includes('吐纳蒲团')) : (r && r.h2 === expectedH2[ik]);
    if (r && r.shown && okH2 && !r.undef) pass17++; else failDetail.push({ ik, r });
  }
}
check('17/17 交互点从出生点自动走位全部弹出正确窗口', pass17 === 17, { pass17, failDetail });

async function realClickLabel(sceneKey, labelText, expectedModalH2, shotName, openM4) {
  await ev(`(() => { const g = window.__game; g.closeModal(true); g.setMode('map'); g.state.currentNode = '${sceneKey}'; g.collapseAllPanels(); ${openM4 ? 'g.panelVis.m4 = true;' : ''} g.state.weather = 'clear'; g.state.totalMinutes = 660; g.setMode('scene'); })()`);
  await sleep(700);
  const pos = await ev(`window.__game.labelScreenPos('${sceneKey}', ${JSON.stringify(labelText)})`);
  const inVp = pos && pos.x > 10 && pos.x < 1430 && pos.y > 10 && pos.y < 890;
  let pre = null;
  if (inVp) {
    pre = await ev(`(() => { const p = ${JSON.stringify(pos)}; const el = document.elementFromPoint(Math.round(p.x), Math.round(p.y)); const hit = window.__game.raycastInteractAt(Math.round(p.x), Math.round(p.y)); return { tag: el && el.tagName, hitLabel: hit && hit.label }; })()`);
    await clickAt(pos.x, pos.y);
  }
  await sleep(100);
  const after = await ev(`(() => { const g = window.__game; for (let i = 0; i < 900; i++) { if (g.getActiveModal()) break; g.updatePlayer(0.05); } return { h2: document.querySelector('#modalBox h2')?.textContent || '', shown: document.getElementById('modalRoot').classList.contains('show') }; })()`);
  const ok = inVp && pre && pre.tag === 'CANVAS' && pre.hitLabel === labelText && after.shown && after.h2 === expectedModalH2;
  check(`真实鼠标点标签「${labelText}」→ 精确弹出「${expectedModalH2}」`, ok, { pos, pre, after });
  if (shotName) { await sleep(450); await shot(shotName); }
  await ev(`window.__game.closeModal(true)`);
}
await realClickLabel('market', '柜上药包纸', '柜上的药包纸', null, true);
await realClickLabel('market', '丹炉 · 炼丹实做', '炼丹房 · 三足丹炉', null, true);
await realClickLabel('gate', '石狮底座刻痕', '石狮底座刻痕', null, false);
await realClickLabel('ravine', '朱砂阵位', '朱砂阵位环', null, false);

async function realClickMesh(sceneKey, idv, expectedH2Str) {
  await ev(`(() => { const g = window.__game; g.closeModal(true); g.setMode('map'); g.state.currentNode = '${sceneKey}'; g.setMode('scene'); g.collapseAllPanels(); })()`);
  await sleep(800);
  const info = await ev(`(() => {
    const g = window.__game, S = g.SCENES['${sceneKey}'];
    const meshes = [];
    S.interactables.forEach(grp => grp.traverse(o => {
      if (o.isMesh && o.userData.interact && o.userData.interact.id === '${idv}' && !o.userData.isProxyHit && (!o.material || o.material.opacity !== 0)) meshes.push(o);
    }));
    for (const m of meshes) {
      g.camera.updateMatrixWorld();
      const pos = m.getWorldPosition(new g.camera.position.constructor());
      const pr = g.projectToScreen(pos.x, pos.y, pos.z);
      if (!(pr.x > 10 && pr.x < 1430 && pr.y > 10 && pr.y < 890)) continue;
      const el = document.elementFromPoint(Math.round(pr.x), Math.round(pr.y));
      const hit = g.raycastInteractAt(Math.round(pr.x), Math.round(pr.y));
      if (el && el.tagName === 'CANVAS' && hit && hit.id === '${idv}') return { x: pr.x, y: pr.y };
    }
    return { fail: true };
  })()`);
  if (info && !info.fail) await clickAt(info.x, info.y);
  await sleep(100);
  const after = await ev(`(() => { const g = window.__game; for (let i = 0; i < 900; i++) { if (g.getActiveModal()) break; g.updatePlayer(0.05); } return { h2: document.querySelector('#modalBox h2')?.textContent || '', shown: document.getElementById('modalRoot').classList.contains('show') }; })()`);
  check(`真实鼠标点 3D 本体（${idv}）→ 精确弹出「${expectedH2Str}」`, info && !info.fail && after.shown && after.h2 === expectedH2Str, { info, after });
  await ev(`window.__game.closeModal(true)`);
}
await realClickMesh('market', 'market_paper', '柜上的药包纸');
await realClickMesh('market', 'market_dan', '炼丹房 · 三足丹炉');

const closedR = await ev(`(() => {
  const g = window.__game; g.closeModal(true);
  g.state.totalMinutes = Math.floor(g.state.totalMinutes/1440)*1440 + 1410;
  g.openInteraction({ kind:'npc', id:'shop', label:'药铺掌柜', scene:'market' });
  const h1 = document.querySelector('#modalBox h2')?.textContent;
  document.querySelector('[data-tact="0"]').click();
  const h2 = document.querySelector('#modalBox h2')?.textContent;
  g.closeModal(true); g.state.totalMinutes = 600;
  g.openInteraction({ kind:'poi', id:'market_dan', label:'丹炉', scene:'market' });
  document.querySelector('[data-tact="0"]').click();
  const isBaiyi = g.getActiveModal() === 'baiyi';
  g.closeModal(true);
  return { h1, h2, isBaiyi };
})()`);
check('药铺打烊天亮恢复营业 + 丹炉第0按钮进百艺面板', closedR.h1.includes('打烊') && closedR.h2 === '药铺掌柜' && closedR.isBaiyi, closedR);

// ========== 4. 背包、穿戴、负重、服用丹药、存读档 ==========
await key('b', 'KeyB'); await sleep(200);
const bagOpenR = await ev(`({ modal: window.__game.getActiveModal(), imgs: document.querySelectorAll('#modalBox img').length, hasSlots: document.body.innerText.includes('身体携带') })`);
check('按 B 键打开行囊与身体穿戴界面（含生图物品图标与七槽）', bagOpenR.modal === 'bag' && bagOpenR.imgs >= 5 && bagOpenR.hasSlots, bagOpenR);
await ev(`window.__game.closeModal()`);

const carryRes = await ev(`(() => {
  const g = window.__game, s = g.state;
  // 清空背包测基础负重
  const oldBag = JSON.parse(JSON.stringify(s.bag));
  s.bag = [];
  const c0 = g.calcCarry(), sp0 = g.calcSpeed({}).eff;
  // 加 70 斤干柴（单重约 3.5？按 ITEMS.mat_wood.w 动态计算）
  const wPer = g.ITEMS.mat_wood.w;
  g.bagAdd('mat_wood', Math.ceil(45 / wPer));
  const c1 = g.calcCarry(), sp1 = g.calcSpeed({}).eff;
  g.bagAdd('mat_wood', Math.ceil(110 / wPer));
  const c2 = g.calcCarry(), sp2 = g.calcSpeed({}).eff;
  s.bag = oldBag;
  return { c0, c1, c2, sp0, sp1, sp2 };
})()`);
check('真实负重联动脚力（轻装 → 超半载 → 超重过载逐级减速）', carryRes.sp0 > carryRes.sp1 && carryRes.sp1 > carryRes.sp2 && carryRes.c2.pct > 100, carryRes);

const eqRes = await ev(`(() => {
  const g = window.__game, s = g.state;
  g.bagAdd('hat_douli', 1);
  const beforeBagHat = g.bagCount('hat_douli');
  const msg = g.equipItemTo('hat_douli', 'head');
  const afterBagHat = g.bagCount('hat_douli');
  const visHat = s.equip.head === 'hat_douli';
  const uMsg = g.unequipItem('head');
  const backHat = g.bagCount('hat_douli');
  return { msg, uMsg, beforeBagHat, afterBagHat, visHat, backHat };
})()`);
check('斗笠穿戴到头部槽与卸下均真实增减背包物品', eqRes.visHat && eqRes.beforeBagHat === 1 && eqRes.afterBagHat === 0 && eqRes.backHat === 1, eqRes);

const useDanR = await ev(`(() => {
  const g = window.__game, s = g.state;
  s.stats.hp = 60;
  g.bagAdd('dan_yangqi', 1);
  const n0 = g.bagCount('dan_yangqi');
  const msg = g.useItem('dan_yangqi');
  const n1 = g.bagCount('dan_yangqi');
  const hp1 = s.stats.hp;
  // 服清心护脉丹
  g.bagAdd('dan_qingxin', 1);
  g.useItem('dan_qingxin');
  return { n0, n1, hp1, qingxin: s.buffs.qingxin, msg };
})()`);
check('服用养气丹真实扣背包恢复气血 + 服清心丹获得护脉增益', useDanR.n1 === useDanR.n0 - 1 && useDanR.hp1 > 60 && useDanR.qingxin > 0, useDanR);

// 存读档不复活已消耗物品、不丢穿戴
const saveLoadR = await ev(`(() => {
  const g = window.__game, s = g.state;
  s.bag = [{ id: 'dan_yangqi', n: 3 }];
  g.bagRemove('dan_yangqi', 3); // 全部用完
  g.bagAdd('hat_douli', 1); g.equipItem('hat_douli');
  s.money = 7;
  g.saveGame(9);
  // 存档后故意改动状态
  g.bagAdd('dan_yangqi', 20); s.money = 999; g.unequipItem('head');
  const okLoad = g.loadGame(9);
  return { okLoad, yangqiAfterLoad: g.bagCount('dan_yangqi'), money: g.state.money, equipHead: g.state.equip.head };
})()`);
check('存读档精确还原背包（用光物品不复活）、穿戴槽与灵钱', saveLoadR.okLoad && saveLoadR.yangqiAfterLoad === 0 && saveLoadR.money === 7 && saveLoadR.equipHead === 'hat_douli', saveLoadR);

// ========== 5. 炼丹/画符真实扣料产出（确定性成功与失败两分支） ==========
const craftRes = await ev(`(() => {
  const g = window.__game, s = g.state;
  const out = {};
  // 炼丹必成
  s.bag = [{ id: 'herb_chen', n: 5 }, { id: 'mat_paper', n: 10 }, { id: 'mat_cinnabar', n: 10 }];
  s.stats.sp = 100; s.stats.mp = 100;
  const origRand = Math.random;
  Math.random = () => 0.001;
  const herb0 = g.bagCount('herb_chen'), yang0 = g.bagCount('dan_yangqi');
  g.craftRecipe('r_yangqi', { addWood: false });
  out.succConsumedHerb = (herb0 - g.bagCount('herb_chen')) === 1;
  out.succGainPill = (g.bagCount('dan_yangqi') - yang0) >= 1;

  // 炼丹必败产药渣不产丹
  Math.random = () => 0.999;
  const herb1 = g.bagCount('herb_chen'), yang1 = g.bagCount('dan_yangqi'), jiao0 = g.bagCount('dan_jiao');
  g.craftRecipe('r_yangqi', { addWood: false });
  out.failConsumedHerb = (herb1 - g.bagCount('herb_chen')) === 1;
  out.failNoPill = (g.bagCount('dan_yangqi') - yang1) === 0;
  out.failJiao = (g.bagCount('dan_jiao') - jiao0) === 1;

  // 画护身符、传讯符、破煞符必成
  Math.random = () => 0.001;
  s.stats.sp = 100; s.stats.mp = 100;
  g.craftRecipe('r_hushen', {});
  g.craftRecipe('r_chuanxun', {});
  s.stats.sp = 100; s.stats.mp = 100;
  g.craftRecipe('r_posha', {});
  out.hushen = g.bagCount('fu_hushen');
  out.chuanxun = g.bagCount('fu_chuanxun');
  out.posha = g.bagCount('fu_posha');
  Math.random = origRand;

  // 佩戴护身符 vs 仅放背包护身符：下下结局护命对比
  s.lifespanLostDays = 0; s.stats.hp = 60;
  const htmlNoEquip = g.applyPlotItemSynergy('lian', 'xiaxia'); // 只在背包不在身上 → 不自动触发护命
  out.noWearHp = s.stats.hp;
  g.equipItemTo('fu_hushen', 'waist');
  s.lifespanLostDays = 45; s.stats.hp = 15;
  const htmlWear = g.applyPlotItemSynergy('lian', 'xiaxia');
  out.wearConsumedFu = s.equip.waist === null;
  out.wearHp = s.stats.hp;
  out.wearLostDays = s.lifespanLostDays;
  out.wearTextOk = htmlWear.includes('赤金真火') && htmlNoEquip === '';

  // 午时破煞符冲阵
  g.state.currentNode = 'ravine'; g.state.mode = 'scene'; g.state.totalMinutes = 1440 + 720; // 第2日午时
  g.openInteraction({ kind: 'boss', id: 'ravine_array', label: '朱砂阵位', scene: 'ravine' });
  const allBtns = [...document.querySelectorAll('#modalBox [data-tact]')];
  const poshaBtn = allBtns.find(b => b.textContent.includes('破煞符'));
  const posha0 = g.bagCount('fu_posha'), ins0 = s.insights.length, cl0 = s.clues.length;
  if (poshaBtn) poshaBtn.click();
  out.poshaBtnFound = !!poshaBtn;
  out.poshaUsed = posha0 - g.bagCount('fu_posha') === 1;
  out.poshaNewInfo = (s.insights.length > ins0) || (s.clues.length > cl0);
  g.closeModal(true);
  return out;
})()`);
check('炼丹真实扣料：成功产丹入包、失败产焦糊药渣且不白扣材料', craftRes.succConsumedHerb && craftRes.succGainPill && craftRes.failConsumedHerb && craftRes.failNoPill && craftRes.failJiao, craftRes);
check('画符真实产符入包（护身符/传讯符/破煞符）', craftRes.hushen >= 1 && craftRes.chuanxun >= 1 && craftRes.posha >= 1, craftRes);
check('护身符必须佩戴才生效：下下立论自燃救命（护气血38、折寿由45日降为12日）', craftRes.noWearHp === 60 && craftRes.wearConsumedFu && craftRes.wearHp === 38 && craftRes.wearLostDays === 12 && craftRes.wearTextOk, { hp: craftRes.wearHp, lost: craftRes.wearLostDays, consumed: craftRes.wearConsumedFu, txtOk: craftRes.wearTextOk });
check('破煞符在断魂涧真实冲阵消耗并产出阵理证据/洞察', craftRes.poshaBtnFound && craftRes.poshaUsed && craftRes.poshaNewInfo, { found: craftRes.poshaBtnFound, used: craftRes.poshaUsed, newInfo: craftRes.poshaNewInfo });

// 午时阳气无防护扣神识 + 护身符佩戴免疫
const noonYangTest = await ev(`(() => {
  const g = window.__game, s = g.state;
  g.state.currentNode = 'ravine'; g.state.mode = 'scene'; g.state.totalMinutes = 1440 + 725; // 午时正中
  s.buffs.biyang = 0; s.buffs.qingxin = 0; s.equip.waist = null; s.equip.chest = null;
  s.stats.sp = 80;
  const h1 = g.applyRavineYangEffect();
  const spAfterBare = s.stats.sp;
  s.equip.waist = 'fu_hushen';
  const h2 = g.applyRavineYangEffect();
  const spAfterCharm = s.stats.sp;
  s.equip.waist = null;
  s.buffs.qingxin = 1;
  const h3 = g.applyRavineYangEffect();
  return { spAfterBare, spAfterCharm, qingxinLeft: s.buffs.qingxin, ok1: h1.includes('神识'), ok2: h2.includes('护身符'), ok3: h3.includes('清心护脉') };
})()`);
check('午时阳气侵体（裸身无防护扣神识 / 佩戴护符免疫 / 丹药护脉消耗抵消）', noonYangTest.spAfterBare === 76 && noonYangTest.spAfterCharm === 76 && noonYangTest.qingxinLeft === 0 && noonYangTest.ok1 && noonYangTest.ok2 && noonYangTest.ok3, noonYangTest);

// 商店购买货架真实购买与灵钱扣除
const shopBuyR = await ev(`(() => {
  const g = window.__game, s = g.state;
  s.money = 30; g.openShopModal('yaopu');
  const m0 = s.money, h0 = g.bagCount('herb_chen');
  const btn = document.querySelector('#modalBox [data-buy="yaopu:0"]');
  btn.click();
  const r1 = { mSpent: m0 - s.money, gained: g.bagCount('herb_chen') - h0 };
  s.money = 0;
  btn.click();
  const r2 = { mNow: s.money, gainedAgain: g.bagCount('herb_chen') - h0 - r1.gained };
  g.closeModal(true);
  return { r1, r2 };
})()`);
check('百草堂货架真实扣灵钱发货、灵钱不足拒绝交易', shopBuyR.r1.mSpent === 3 && shopBuyR.r1.gained === 1 && shopBuyR.r2.mNow === 0 && shopBuyR.r2.gainedAgain === 0, shopBuyR);

// 悬停详情浮层测试（真实鼠标移入与移出）
await ev(`(() => { const g = window.__game; g.closeModal(true); g.collapseAllPanels(); })()`);
await sleep(200);
const hpRect = await ev(`(() => { const b = document.getElementById('phRowHp').getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2 }; })()`);
await moveMouse(hpRect.x, hpRect.y);
const popShow = await ev(`(() => { const p = document.getElementById('detailPop'); return { disp: getComputedStyle(p).display, txt: p.innerText.slice(0, 20) }; })()`);
await moveMouse(720, 860);
await sleep(120);
const popHide = await ev(`getComputedStyle(document.getElementById('detailPop')).display`);
check('鼠标移到状态卡浮出详情浮层、移开自动隐藏（注解平时不占屏）', popShow.disp === 'block' && popShow.txt.length > 4 && popHide === 'none', { popShow, popHide });

// ========== 立论真实流回归 ==========
await ev(`(() => {
  const g = window.__game;
  g.state.clues = []; g.state.insights = [];
  g.state.currentNode = 'gate'; g.state.totalMinutes = 600;
  const t1 = [{ kind:'poi', id:'lion_base', label:'石狮底座', scene:'gate' }, { kind:'poi', id:'pine_ribbon', label:'古松红绳', scene:'gate' }];
  for (const t of t1) for (let k = 0; k < 2; k++) {
    g.openInteraction(t);
    const btns = [...document.querySelectorAll('#modalBox [data-tact]')].filter(b => !b.disabled && !b.textContent.includes('蒲团') && !b.textContent.includes('等候') && !b.textContent.includes('买'));
    if (btns[0]) btns[0].click();
    g.closeModal(true);
  }
  g.state.currentNode = 'market';
  const t2 = [{ kind:'poi', id:'market_paper', label:'药包纸', scene:'market' }, { kind:'poi', id:'market_ledger', label:'流水账册', scene:'market' }];
  for (const t of t2) for (let k = 0; k < 2; k++) {
    g.openInteraction(t);
    const btns = [...document.querySelectorAll('#modalBox [data-tact]')].filter(b => !b.disabled && !b.textContent.includes('开炉') && !b.textContent.includes('炼丹'));
    if (btns[0]) btns[0].click();
    g.closeModal(true);
  }
})()`);
const cl = await ev(`window.__game.state.clues`);
await clickElemReal('#btnDeduce');
check('真实鼠标打开立论窗口（线索=' + cl.length + '）', await ev(`document.getElementById('modalRoot').classList.contains('show') && document.querySelectorAll('[data-runplot]').length === 3`), { clues: cl });
await ev(`(() => { const w = document.getElementById('dWho'); w.value = w.options[1].value; w.dispatchEvent(new Event('change')); })()`);
await sleep(100);
const pr = await clickElemReal(cl.length >= 3 ? '[data-runplot="jie"]' : '[data-runplot="lian"]');
await sleep(200);
check('真实鼠标选论断并点「定计并施行」完成结算出评级', pr.ok && await ev(`!!window.__game.state.caseResult && document.getElementById('modalRoot').classList.contains('show')`), { grade: await ev(`window.__game.state.caseResult && window.__game.state.caseResult.gradeName`) });
await ev(`window.__game.closeModal(true)`);

// ========== 截图（多角度美术验收） ==========
// 截图辅助：清空右上角 toast，保证画面干净
async function cleanToasts(){ await ev(`(() => { const b = document.getElementById('toastBox'); if (b) b.innerHTML = ''; })()`); await sleep(120); }

// 1. 晴天午时山门全景（完整重檐歇山顶、斗拱、铜鹤、石灯、广场红灯笼熄灭、主角青袍）
await ev(`(() => {
  const g = window.__game;
  g.closeModal && g.closeModal(true);
  g.collapseAllPanels();
  g.state.weather = 'clear'; g.state.totalMinutes = 1440 + 705;
  g.state.money = 18; g.state.stats.hp = 88; g.state.stats.mp = 80; g.state.stats.sp = 78;
  g.unequipItem && g.unequipItem('head');
  g.applyLighting(); g.setMode('map'); g.state.currentNode = 'gate'; g.setMode('scene');
  g.player.x = 0; g.player.z = 3.8; g.playerGroup.position.set(0, 0, 3.8);
  g.playerGroup.rotation.y = 0;
  g.camState.theta = 0.14; g.camState.phi = 1.18; g.camState.radius = 25.5; g.updateCamera(1);
})()`);
await sleep(900); await cleanToasts();
await shot('01_晴天午时_山门重檐铜鹤与灯笼全熄.png');

// 2. 黄昏酉时晚霞（灯笼初上）
await ev(`(() => { const g = window.__game; g.state.totalMinutes = 1440 + 1095; g.applyLighting(); g.camState.theta = -0.28; g.camState.phi = 1.18; g.camState.radius = 23.5; g.updateCamera(1); })()`);
await sleep(700); await cleanToasts();
await shot('02_晴天酉时黄昏_晚霞天色与灯笼初亮.png');

// 3. 夜晚亥时朱红灯笼全亮
await ev(`(() => { const g = window.__game; g.state.totalMinutes = 1440 + 1285; g.applyLighting(); g.camState.theta = 0.16; g.camState.phi = 1.19; g.camState.radius = 23; g.updateCamera(1); })()`);
await sleep(700); await cleanToasts();
await shot('03_夜晚亥时_朱红灯笼高挂夜色.png');

// 4. 晴天坊市丹炉与街景（调整视角避开前景屋檐遮挡）
await ev(`(() => {
  const g = window.__game; g.setMode('map'); g.state.currentNode = 'market';
  g.state.weather = 'clear'; g.state.totalMinutes = 1440 + 680; g.setMode('scene');
  g.collapseAllPanels(); g.player.x = 3.2; g.player.z = 2.6; g.playerGroup.position.set(3.2, 0, 2.6);
  g.camState.theta = -0.62; g.camState.phi = 1.12; g.camState.radius = 18.5; g.updateCamera(1);
})()`);
await sleep(900); await cleanToasts();
await shot('04_晴天坊市_Sculta青铜丹炉与青石街景.png');

// 5. 断魂涧群峰封口与朱砂阵（玩家戴斗笠）
await ev(`(() => {
  const g = window.__game; g.setMode('map'); g.state.currentNode = 'ravine';
  g.state.weather = 'clear'; g.state.totalMinutes = 1440 + 900; g.setMode('scene');
  g.collapseAllPanels();
  if (g.bagCount('hat_douli') === 0) g.bagAdd('hat_douli', 1);
  if (g.state.equip.head !== 'hat_douli') g.equipItemTo('hat_douli', 'head');
  g.player.x = 0.6; g.player.z = 1.8; g.playerGroup.position.set(0.6, 0, 1.8);
  g.camState.theta = 0.32; g.camState.phi = 1.17; g.camState.radius = 21; g.updateCamera(1);
})()`);
await sleep(900); await cleanToasts();
await shot('05_晴天申时_断魂涧群峰封口与朱砂阵.png');

// 6. 区域山河大地图全景
await ev(`(() => { const g = window.__game; g.closeModal && g.closeModal(true); g.setMode('map'); g.collapseAllPanels(); g.updateCamera(1); })()`);
await sleep(900); await cleanToasts();
await shot('06_区域山河地图_全景与节点连线.png');

// 7. 行囊穿戴界面 + 真实鼠标悬停物品浮层详情
await ev(`(() => {
  const g = window.__game;
  ['dan_yangqi','dan_qingxin','dan_biyang','fu_hushen','fu_chuanxun','fu_posha','mat_cinnabar','mat_wood','mat_paper'].forEach(function(id){ g.bagAdd(id, 2); });
  g.state.money = 26; g.state.stats.hp = 88; g.state.stats.mp = 80; g.state.stats.sp = 78;
  g.openBagModal();
})()`);
await sleep(500); await cleanToasts();
const cardPt = await ev(`(() => {
  const cards = Array.from(document.querySelectorAll('#modalBox [data-detail]'));
  const target = cards.find(el => el.textContent.indexOf('清心护脉丹') >= 0);
  if (!target) return null;
  target.scrollIntoView({ block: 'center' });
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width * 0.5), y: Math.round(r.top + 24) };
})()`);
if (cardPt) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cardPt.x, y: cardPt.y });
  await sleep(450);
  const popVis = await ev(`(() => { const p = document.getElementById('detailPop'); return p ? getComputedStyle(p).display : 'none'; })()`);
  check('行囊内真实鼠标悬停物品卡弹出详情浮层且位于弹窗之上', popVis === 'block', popVis);
}
await shot('07_行囊穿戴_专属生图图标与悬停详情浮层.png');

// 8. 百艺谱：专属图标 + 顶部实做结果 + 正确整数成功率
await ev(`(() => {
  const g = window.__game;
  g.bagAdd('herb_chen', 6); g.bagAdd('mat_wood', 4); g.bagAdd('mat_cinnabar', 6); g.bagAdd('mat_paper', 6);
  g.state.stats.mp = 90; g.state.stats.sp = 90; g.state.money = 26;
  g.state.baiyi.dan.lv = 1; g.state.baiyi.dan.pts = 35;
  g.state.baiyi.fu.lv = 1; g.state.baiyi.fu.pts = 28;
  g.craftRecipe('r_yangqi', { addWood: true });
  document.getElementById('baiyiClose2') && document.getElementById('baiyiClose2').click();
  document.querySelectorAll('.close').forEach(c => c.click());
})()`);
await sleep(300);
// 打开百艺谱（走顶栏按钮）
await ev(`(() => { const b = document.getElementById('btnBaiyi') || Array.from(document.querySelectorAll('button')).find(x => x.textContent.trim() === '百艺谱'); if (b) b.click(); else window.__game.openBaiyiModal(); })()`);
await sleep(600); await cleanToasts();
const rateClean = await ev(`(() => {
  const txt = document.getElementById('modalBox').textContent;
  const m = txt.match(/成功率约\s*([0-9.]+)%/g) || [];
  return { samples: m.slice(0, 5), noLongFloat: m.every(s => !s.includes('99999') && s.length < 14) };
})()`);
check('百艺谱成功率显示为整洁整数百分比（无浮点尾巴）', rateClean.noLongFloat && rateClean.samples.length > 0, rateClean);
await shot('08_百艺谱_专属丹符图标与顶部实做结果.png');

check('新增 13 张专属道具图标全部内联可加载', await ev(`(() => {
  const must = ['ico_robe','ico_hat','ico_pack','ico_jade','ico_mirror','ico_wood','ico_ash','ico_pill_jade','ico_pill_gold','ico_fu_red','ico_fu_gold','ico_stone','ico_paper'];
  return must.every(k => typeof GEN_IMG[k] === 'string' && GEN_IMG[k].indexOf('data:image') === 0);
})()`));

console.log('\nV0.4 SUMMARY: ' + (total - fails) + '/' + total + ' PASS, fails=' + fails + ', runtimeErrors=' + errors.length);
if (errors.length) console.log('RUNTIME ERRORS:', errors.slice(0, 5));
try { ws.close(); } catch (e) {}
process.exit(0);
