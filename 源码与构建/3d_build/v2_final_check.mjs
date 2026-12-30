import fs from 'node:fs';
const OUT_DIR = '/Users/yexing/Doubao/chats/2026-12-30/new-chat/3D地图与移动预览_v0.2';
const HTML_URL = 'file:///Users/yexing/Doubao/chats/2026-12-30/new-chat/衡照宗山河行_3D地图与移动_v0.2.html';
const targets = await (await fetch('http://127.0.0.1:9334/json')).json();
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let idSeq = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result); }
  else if (msg.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push('console.error: ' + msg.params.args.map(a => a.value || a.description).join(' '));
});
const send = (m, p = {}) => new Promise((resolve, reject) => { const id = ++idSeq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method: m, params: p })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval fail: ' + JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result.value;
}
async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${OUT_DIR}/${name}.png`, Buffer.from(r.data, 'base64')); console.log('shot', name); }
async function clickSel(sel) { return ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'MISSING ' + ${JSON.stringify(sel)}; e.click(); return 'ok'; })()`); }
async function mouseClick(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(40);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: HTML_URL + '?final=' + Date.now() });
for (let i = 0; i < 40; i++) { await sleep(300); if (await ev(`document.querySelectorAll('[data-lgpick]').length`) === 3) break; }
await sleep(600);
await shot('00_开局灵根三选一');
await clickSel('[data-lgpick="2"]');
await sleep(600);
console.log('灵根弹窗关闭 =', await ev(`!document.getElementById('eventRoot').classList.contains('show')`));

// 区域图
await shot('01_区域图水墨沙盘');

// 场景点地移动验证
await ev(`window.__game.setMode('scene')`);
await sleep(800);
const p0 = await ev(`({x: window.__game.player.x, z: window.__game.player.z})`);
await mouseClick(640, 640);
await sleep(3200);
const p1 = await ev(`({x: window.__game.player.x, z: window.__game.player.z})`);
console.log('真实鼠标点地位移 =', Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2));

// 山门正面构图（玩家靠近周师兄与山门正中，能看到山门楼与匾额）
await ev(`(() => { const g = window.__game; g.player.moving = false; g.player.x = 0.5; g.player.z = -1.2; g.camState.target.set(0.5, 2.2, -2.2); g.camState.theta = 0.08; g.camState.phi = 1.12; g.camState.radius = 15.5; })()`);
await sleep(1200);
await shot('02_山门场景_人物与山门楼');
// 玩家自由走回开阔处再截一张走位视角
await ev(`window.__game.movePlayerTo(-1.8, 1.8); null;`);
await sleep(1800);
await shot('03_山门实时走位');

// 对话与线索册
await ev(`(() => { const g = window.__game; g.player.x = -2.0; g.player.z = 2.6; g.openInteraction({kind:'npc',id:'zhou',label:'周师兄',scene:'gate'}); })()`);
await sleep(400);
await clickSel('[data-tact="0"]'); await sleep(200);
await clickSel('[data-tact="1"]'); await sleep(300);
await shot('04_周师兄对话搜证');
await clickSel('#modalClose');
await ev(`window.__game.saveGame(1); window.__game.state.clues.push('grass_offseason','invitation_ledger');`);
await clickSel('#btnClues'); await sleep(400);
await shot('05_木刻卷宗风线索册');
await clickSel('#modalClose');

// 推演台
await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('dir');`);
await sleep(500);
await shot('06_推演台龟甲初问');
await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('contra');`);
await sleep(400);
await ev(`window.__game.state.stats.sp = 100; window.__game.useTa('gap');`);
await sleep(1500);
const taOk = await ev(`(() => { const h = document.getElementById('modalBox').innerHTML; return !h.includes('trace') && !h.includes('痕迹 +') && !h.includes('class="bar"'); })()`);
console.log('推演台天机痕迹无数字/无进度条 =', taOk);

// 触发天意异象（雷云古树枯黄）干净截图（关掉弹窗直接看场景枯树与雷闪）
await ev(`(() => { const g = window.__game; document.getElementById('modalRoot').classList.remove('show'); document.getElementById('eventRoot').classList.remove('show'); g.state.trace = 5; })()`);
// 用正常 useTa 触发 omen5
await ev(`window.__game.closeModal(true); document.getElementById('eventRoot').classList.remove('show'); window.__game.state.trace = 4; window.__game.state.omen5 = false; window.__game.state.stats.sp = 100; window.__game.useTa('dir');`);
await sleep(700);
await shot('07_天意异象弹窗');
await ev(`document.querySelector('#eventBox button')?.click()`);
await sleep(300);

// 行程途中事件自动暂停
await ev(`window.__game.setMode('map'); window.__game.state.totalMinutes = 8*60;`);
await sleep(400);
await ev(`document.querySelector('[data-nodebtn="ravine"]').click(); true;`);
await sleep(300);
await clickSel('#btnGoTravel');
await ev(`window.__game.state.travel.speedMode = 'demo'; window.__game.state.speedMult = 10; window.__game.renderAllUI(); true;`);
for (let i = 0; i < 50; i++) {
  await sleep(300);
  if (await ev(`document.getElementById('eventRoot').classList.contains('show')`)) break;
}
console.log('途中事件触发暂停 =', await ev(`document.getElementById('eventRoot').classList.contains('show')`));
await shot('08_途中事件自动暂停');
await clickSel('[data-evopt="0"]'); await sleep(400);
await ev(`window.__game.finishTravelNow()`); await sleep(400);
await clickSel('#arriveOk'); await sleep(800);
console.log('到达后进入场景 =', await ev(`window.__game.state.mode === 'scene' && window.__game.state.currentNode === 'ravine'`));

// 断魂涧午时柔光柱构图（从石拱桥上看朱砂阵位与光柱）
await ev(`(() => { const g = window.__game; g.state.totalMinutes = 11*60 + 50; g.player.moving = false; g.player.x = 0.8; g.player.z = -3.6; g.camState.target.set(2.2, 1.5, -1.5); g.camState.theta = -0.55; g.camState.phi = 1.02; g.camState.radius = 15; })()`);
await sleep(1500);
await shot('09_断魂涧午时阳气');

// 百草堂构图（站在柜台前看百子柜、掌柜与药包纸）
await ev(`(() => { const g = window.__game; g.state.currentNode = 'market'; g.setMode('scene'); g.player.moving = false; g.player.x = -3.6; g.player.z = -0.4; g.camState.target.set(-4.8, 1.2, -0.4); g.camState.theta = 1.15; g.camState.phi = 1.02; g.camState.radius = 14.5; })()`);
await sleep(1500);
await shot('10_青梧坊百草堂');

// 百艺谱
await clickSel('#btnBaiyi'); await sleep(300);
await clickSel('[data-prac="jian"]'); await sleep(300);
await shot('11_百艺谱实做');
await clickSel('#modalClose');

// 立论·上上结算（按本轮真相选对手段与计策，午时窗口内）
await ev(`(() => {
  const g = window.__game, s = g.state;
  const map = { jia: {who:'zhou',want:'pick',how:'array', st:'jiang'}, yi: {who:'shop',want:'elixir',how:'swap', st:'lian'}, bing: {who:'wood',want:'yang',how:'bait', st:'jiang'} };
  const m = map[s.truthId];
  s.currentNode = m.st === 'lian' ? 'market' : 'ravine'; g.setMode('scene');
  s.totalMinutes = 11*60 + 5; s.clues = Array.from(new Set(s.clues.concat(['grass_offseason','invitation_ledger'])));
  s.deduction = { who: m.who, want: m.want, how: m.how };
  g.runPlot(m.st);
})()`);
await sleep(500);
console.log('上上结算标题 =', await ev(`document.querySelector('#modalBox h2')?.textContent`));
await shot('12_立论设局上上结算');

console.log('正文含 undefined =', await ev(`document.body.innerText.includes('undefined')`));
console.log('外部脚本/样式引用数量 =', await ev(`document.querySelectorAll('script[src],link[href]').length`));
console.log('ERRORS(' + errors.length + '):', errors.slice(0, 5));
ws.close(); process.exit(0);
