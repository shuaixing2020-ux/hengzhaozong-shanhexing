import fs from 'node:fs';

const OUT_DIR = '/Users/yexing/Doubao/chats/2026-12-30/new-chat/3D地图与移动预览_v0.2';
const HTML_URL = 'file:///Users/yexing/Doubao/chats/2026-12-30/new-chat/衡照宗山河行_3D地图与移动_v0.2.html';

const targets = await (await fetch('http://127.0.0.1:9334/json')).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let idSeq = 0;
const pending = new Map();
const errors = [];
const warns = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push('EXC: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
  } else if (msg.method === 'Runtime.consoleAPICalled') {
    const text = (msg.params.args || []).map(a => a.value !== undefined ? String(a.value) : (a.description || '')).join(' ');
    if (msg.params.type === 'error') errors.push('console.error: ' + text.slice(0, 500));
    if (msg.params.type === 'warning' && !text.includes('GPU stall')) warns.push(text.slice(0, 200));
  }
});
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++idSeq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval fail: ' + JSON.stringify(r.exceptionDetails).slice(0, 800) + '\nEXPR: ' + expr.slice(0, 200));
  return r.result.value;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${OUT_DIR}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log('  [shot]', name);
}
async function clickSelector(sel) {
  return await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'MISSING:' + ${JSON.stringify(sel)}; el.click(); return 'ok'; })()`);
}
async function mouseClick(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(40);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
console.log('Navigating...');
await send('Page.navigate', { url: HTML_URL + '?t=' + Date.now() });
for (let i = 0; i < 40; i++) {
  await sleep(300);
  const ok = await ev('!!window.__game && document.getElementById("loading").style.display === "none"').catch(() => false);
  if (ok) break;
}
await sleep(1500);

// 1. 开局灵根
const lgCount = await ev(`document.querySelectorAll('[data-lgpick]').length`);
console.log('1. 灵根选项卡数量 =', lgCount);
await shot('00_开局灵根三选一');
await clickSelector('[data-lgpick="0"]');
await sleep(500);
console.log('   已选灵根:', await ev('window.__game.state.linggen.name'), 'eventRoot已关闭:', await ev(`!document.getElementById('eventRoot').classList.contains('show')`));

// 2. 区域图与脚力速度验证
const speedTest = await ev(`(() => {
  const g = window.__game;
  g.state.weather = 'rain'; g.state.layer = 1;
  const tLowRain = g.estimateRoute('gate', 'ravine').minutes;
  g.state.layer = 9;
  const tHighRain = g.estimateRoute('gate', 'ravine').minutes;
  g.state.weather = 'clear';
  const tHighClear = g.estimateRoute('gate', 'ravine').minutes;
  g.state.weather = 'rain'; g.state.layer = 6;
  return { tLowRain: Math.round(tLowRain), tHighRain: Math.round(tHighRain), tHighClear: Math.round(tHighClear) };
})()`);
console.log('2. 脚力测试（数字为预计耗时分钟）:', speedTest);
await shot('01_区域图水墨沙盘');

// 3. 点击 canvas 真实鼠标点地移动测试（进入山门）
await ev(`window.__game.setMode('scene')`);
await sleep(800);
const posBefore = await ev(`({x: window.__game.player.x, z: window.__game.player.z})`);
await mouseClick(620, 630); // 点击屏幕中下方地面
await sleep(2600);
const posAfter = await ev(`({x: window.__game.player.x, z: window.__game.player.z, moving: window.__game.player.moving})`);
console.log('3. 场景点地实时移动: 前', posBefore, '后', posAfter, '位移=', Math.hypot(posAfter.x - posBefore.x, posAfter.z - posBefore.z).toFixed(2));
await shot('02_山门场景_人物走位');

// 4. 走近 NPC 交互得线索（真实寻路逻辑）
await ev(`(() => { const g = window.__game; g.player.x = -2.0; g.player.z = 2.6; g.walkToInteract({kind:'npc', id:'zhou', label:'周师兄', scene:'gate'}); })()`);
for (let i = 0; i < 20; i++) {
  await sleep(300);
  if (await ev(`document.getElementById('modalRoot').classList.contains('show')`)) break;
}
const talkTitle = await ev(`document.querySelector('#modalBox h2')?.textContent || 'NO MODAL'`);
console.log('4. 自动靠近后弹出交互窗口:', talkTitle);
const minBefore = await ev('window.__game.state.totalMinutes');
await clickSelector('[data-tact="1"]'); // 观察袖口
await sleep(300);
const clues1 = await ev(`({clues: window.__game.state.clues.length, spentMin: Math.round(window.__game.state.totalMinutes - ${minBefore}), truth: window.__game.state.truthId})`);
console.log('   观察袖口结果:', clues1);
await shot('03_周师兄对话搜证');
await clickSelector('#modalClose');

// 5. 线索册卷宗风
await clickSelector('#btnClues');
await sleep(400);
console.log('5. 线索册 paper 类名:', await ev(`document.getElementById('modalBox').className`));
await shot('04_木刻卷宗风线索册');
await clickSelector('#modalClose');

// 6. 推演台与异象（天机痕迹无数字验证）
await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('dir');`);
await sleep(500);
await shot('05_推演台龟甲');
for (let i = 0; i < 4; i++) {
  await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('dir');`);
  await sleep(200);
}
await sleep(900); // 等异象弹窗延时触发
const omenState = await ev(`({eventOpen: document.getElementById('eventRoot').classList.contains('show'), text: document.getElementById('eventBox').innerText.slice(0, 50)})`);
console.log('6. 异象触发情况:', omenState);
await shot('06_天意异象_雷云与枯树');
// 关闭异象后重开推演台检查无 trace 数值
await ev(`document.getElementById('eventRoot').classList.remove('show')`);
await ev(`document.querySelector('#eventBox button')?.click()`);
await ev(`document.getElementById('eventRoot').classList.remove('show')`);
await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('contra');`);
await sleep(500);
const taHtml = await ev(`document.getElementById('modalBox').innerHTML`);
console.log('   推演台含 trace 字段?', taHtml.includes('trace'), '含进度条 bar?', taHtml.includes('class="bar"'));
await shot('07_推演台多次叩问后裂纹');
await clickSelector('#modalClose');

// 7. 行程移动：从山门去断魂涧，验证途中事件自动暂停
await ev(`window.__game.setMode('map'); window.__game.state.totalMinutes = 8*60;`);
await sleep(300);
await ev(`(() => { document.querySelector('[data-nodebtn="ravine"]').click(); })()`);
await sleep(200);
await clickSelector('#btnGoTravel');
await ev(`(() => { window.__game.state.travel.speedMode = 'demo'; window.__game.state.speedMult = 10; window.__game.renderAllUI(); })()`);
let evTriggered = false;
for (let i = 0; i < 60; i++) {
  await sleep(300);
  const st = await ev(`({ev: document.getElementById('eventRoot').classList.contains('show'), tr: !!window.__game.state.travel, prog: window.__game.state.travel ? window.__game.state.travel.progress : -1})`);
  if (i % 8 === 0) console.log('   行程进度采样', st);
  if (st.ev) { evTriggered = true; break; }
  if (!st.tr) break;
}
console.log('7. 途中事件自动暂停弹窗触发:', evTriggered);
if (evTriggered) {
  await shot('08_途中事件自动暂停');
  await clickSelector('[data-evopt="0"]');
  await sleep(500);
  console.log('   选完分支后 pausedEvent =', await ev(`window.__game.state.travel ? window.__game.state.travel.pausedEvent : 'arrived'`));
}
await ev(`window.__game.finishTravelNow && window.__game.finishTravelNow()`);
await sleep(500);
console.log('   到达后 currentNode =', await ev(`window.__game.state.currentNode`), 'mode =', await ev(`window.__game.state.mode`), 'time =', await ev(`window.__game.state.totalMinutes`));
await clickSelector('#arriveOk');
await sleep(800);
console.log('   点击走进场景后 mode =', await ev(`window.__game.state.mode`));

// 8. 午时阳气视觉 + 场景截图
await ev(`(() => { const g = window.__game; g.state.currentNode = 'ravine'; g.state.totalMinutes = 12*60; g.setMode('scene'); g.player.x = 1.3; g.player.z = -2.2; g.camState.theta = -0.35; g.camState.radius = 14; g.camState.phi = 1.08; })()`);
await sleep(1200);
await shot('09_断魂涧午时阳气光柱');

await ev(`(() => { const g = window.__game; g.state.currentNode = 'market'; g.setMode('scene'); g.player.x = -2.0; g.player.z = 1.5; g.camState.theta = -0.6; g.camState.radius = 15; })()`);
await sleep(1200);
await shot('10_青梧坊百草堂场景');

// 百艺实做测试
await ev(`window.__game.openBaiyiModal ? null : null; document.getElementById('btnBaiyi').click()`);
await sleep(300);
await clickSelector('[data-prac="jian"]');
await sleep(300);
console.log('百艺实做后面板含 undefined?', (await ev(`document.getElementById('modalBox').innerText`)).includes('undefined'));
await shot('11_百艺谱实做');
await clickSelector('#modalClose');

// 9. 存读档验证
const saveRes = await ev(`(() => {
  const g = window.__game;
  const truth0 = g.state.truthId, clues0 = g.state.clues.length;
  g.saveGame(1);
  g.state.layer = 2; g.state.clues = [];
  const ok = g.loadGame(1);
  return { ok, sameTruth: g.state.truthId === truth0, cluesRestored: g.state.clues.length === clues0, layerRestored: g.state.layer === 6 };
})()`);
console.log('9. 存读档结果:', saveRes);

// 10. 立论设局结算（走对本局真相的「将计就计」测试结算通路）
await ev(`(() => {
  const g = window.__game, s = g.state;
  const map = { jia: {who:'zhou',want:'pick',how:'array'}, yi: {who:'shop',want:'elixir',how:'swap'}, bing: {who:'wood',want:'yang',how:'bait'} };
  s.currentNode = 'ravine'; g.setMode('scene');
  s.totalMinutes = 11*60 + 10; // 11:10 入阵，布置 40 分 → 11:50 午时内
  s.clues = Array.from(new Set(s.clues.concat(['grass_offseason','invitation_ledger','noon_warning'])));
  s.deduction = map[s.truthId];
  g.runPlot('jiang');
})()`);
await sleep(500);
const plotRes = await ev(`document.querySelector('#modalBox h2')?.textContent`);
console.log('10. 立论·将计就计结算标题:', plotRes);
await shot('12_立论设局结算单');

// 残卷谜
await clickSelector('#modalClose').catch(()=>{});
await ev(`document.getElementById('modalRoot').classList.remove('show')`);
await clickSelector('#btnRiddle');
await sleep(200);
await ev(`document.getElementById('riddleInput').value = '三'; document.getElementById('riddleSubmit').click();`);
await sleep(200);
console.log('11. 残卷谜解开状态:', await ev(`window.__game.state.riddleSolved`));

console.log('\n=== ERRORS (' + errors.length + ') ===');
errors.slice(0, 15).forEach(e => console.log(e));
console.log('=== WARNS (' + warns.length + ') ===');
warns.slice(0, 8).forEach(w => console.log(w));
ws.close();
process.exit(0);
