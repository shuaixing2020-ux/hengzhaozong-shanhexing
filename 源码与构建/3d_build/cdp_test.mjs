const BASE = 'http://127.0.0.1:9333';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list;
for (let i = 0; i < 30; i++) {
  try { list = await (await fetch(BASE + '/json')).json(); if (list.length) break; } catch (e) {}
  await sleep(500);
}
const page = list.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const errors = []; const logs = [];
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 400));
  if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) logs.push(msg.params.type + ': ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
};
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result && r.result.exceptionDetails) return { EXC: r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) };
  return r.result && r.result.result ? r.result.result.value : r;
};
await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
await sleep(2500);
console.log('init:', await ev(`JSON.stringify({three: typeof THREE, canvas: !!document.querySelector('canvas'), loadingDisplay: getComputedStyle(document.getElementById('loading')).display, title: document.title})`));
console.log('palette click ->', await ev(`(()=>{const b=document.getElementById('btnPalette'); b.click(); return b.textContent + '|' + b.classList.contains('active');})()`));
await sleep(400);
console.log('rain click ->', await ev(`(()=>{const b=document.getElementById('btnRain'); b.click(); return b.classList.contains('active');})()`));
console.log('top view ->', await ev(`(()=>{document.querySelector('[data-view="top"]').click(); return document.getElementById('btnAuto').classList.contains('active');})()`));
console.log('focus lion ->', await ev(`(()=>{document.querySelector('[data-focus="lion"]').click(); return JSON.stringify({hidden: document.getElementById('infoCard').classList.contains('hidden'), title: document.getElementById('infoTitle').textContent, on: document.querySelector('[data-focus="lion"]').classList.contains('on')});})()`));
await sleep(1200);
// mouse click on center of canvas (gate area) after switch to front view
await ev(`document.querySelector('[data-view="front"]').click()`);
await sleep(1300);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 350 });
await sleep(300);
console.log('hover tooltip ->', await ev(`JSON.stringify({display: document.getElementById('tooltip').style.display, text: document.getElementById('tooltip').textContent})`));
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 720, y: 350, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 720, y: 350, button: 'left', clickCount: 1 });
await sleep(300);
console.log('click center ->', await ev(`JSON.stringify({hidden: document.getElementById('infoCard').classList.contains('hidden'), title: document.getElementById('infoTitle').textContent, desc: document.getElementById('infoDesc').textContent.slice(0, 30)})`));
// drag test
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 300, button: 'left', clickCount: 1 });
for (let k = 1; k <= 8; k++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700 + k * 20, y: 300 + k * 4, button: 'left', buttons: 1 }); await sleep(30); }
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 860, y: 332, button: 'left', clickCount: 1 });
// wheel zoom
await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 720, y: 400, deltaX: 0, deltaY: -300 });
await sleep(800);
console.log('errors:', JSON.stringify(errors));
console.log('console warn/err:', JSON.stringify(logs));
const shot = await send('Page.captureScreenshot', { format: 'png' });
const fs = await import('node:fs');
fs.writeFileSync('shot_after_interact.png', Buffer.from(shot.result.data, 'base64'));
console.log('screenshot saved');
ws.close();
