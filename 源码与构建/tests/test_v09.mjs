import { connectPage } from './cdp.mjs';
import fs from 'fs';
const OUTDIR = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v1.4/回归_v09';
try { fs.mkdirSync(OUTDIR, { recursive: true }); } catch(e) {}
const URL = 'file:///home/user/Doubao/chats/38462713461158402/衡照宗山河行/可玩版本/衡照宗山河行_3D地图与移动_v1.4.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}

await c.nav('about:blank', 800);
await c.nav(URL, 3000);
for (let i = 0; i < 40; i++) {
  const ready = await c.evaluate('!!document.querySelector("[data-lgpick]")');
  if (ready) break;
  await sleep(500);
}
check('初始加载无运行时异常', c.errors.length === 0, c.errors);
const evOpen = await c.evaluate('!!document.querySelector("[data-lgpick]")');
if (evOpen) { await c.clickSelector('[data-lgpick]', 0); await sleep(400); }
await sleep(250); await c.evaluate('window.__game && __game.guide && __game.guide.skip()');
c.errors.length = 0;
// v1.0 起同一个模板有 3 套内鬼：老用例按第 0 套（原内鬼）验回归
await c.evaluate('window.__v10BaseCastOnly = true');
const boot = await c.evaluate(`(() => {
  const s = __game.state; const x = __game.v09 || {};
  return { layer: s.layer, v09: Object.keys(x).length, err: window.__mlInitErr || null, errList: window.__errList || [] };
})()`);
check('v0.9 接口已挂 window.__game.v09', boot.v09 >= 10, boot.v09);
check('开局 layer 规范为 1（大关口径）', boot.layer === 1, boot.layer);
check('无初始化错误', !boot.err && boot.errList.length === 0, [boot.err, boot.errList]);

// ---- 1) 名称：练气不再报“第 N 层”，层数规范化 ----
const r1 = await c.evaluate(`(() => {
  const s = __game.state; const L = __game.layerFullLabel;
  const out = { a: L(0, 1), b: L(0, 2), c: L(0, 5), d: L(0, 8), e: L(0, 10), n: __game.nextLayerFullLabel(0, 1), n2: __game.nextLayerFullLabel(0, 4), n3: __game.nextLayerFullLabel(0, 7) };
  s.layer = 2; __game.ensureMainlineState(); out.norm2 = s.layer;
  s.layer = 6; __game.ensureMainlineState(); out.norm6 = s.layer;
  s.layer = 9; __game.ensureMainlineState(); out.norm9 = s.layer;
  s.layer = 1; __game.ensureMainlineState();
  return out;
})()`);
check('练气只报 4 大关（1/2→初期，5→中期，8→后期，10→圆满）', r1.a === '练气初期' && r1.b === '练气初期' && r1.c === '练气中期' && r1.d === '练气后期' && r1.e === '练气圆满', r1);
check('下一境 = 下一大关（1→中期，4→后期，7→圆满）', r1.n.includes('练气中期') && r1.n2.includes('练气后期') && r1.n3.includes('练气圆满'), [r1.n, r1.n2, r1.n3]);
check('旧层数（2/6/9）进 ensure 即归并到 1/4/7', r1.norm2 === 1 && r1.norm6 === 4 && r1.norm9 === 7, [r1.norm2, r1.norm6, r1.norm9]);

// ---- 2) 大关资粮：60 / 100 / 140 / 240，各半 ----
const r2 = await c.evaluate(`(() => {
  const f = __game.breakCostFor; return { a: f(0,1), b: f(0,4), c: f(0,7), d: f(0,10), e: f(0,2) };
})()`);
check('大关突破资粮 60/100/140/240（局源清修各半）', r2.a.juNeed === 30 && r2.b.juNeed === 50 && r2.c.juNeed === 70 && r2.d.juNeed === 120 && r2.e === null, r2);

// ---- 3) 初期→中期：进度满 + 资粮够 → 直接过（无卡点） ----
const r3 = await c.evaluate(`(() => {
  const s = __game.state, c = s.cult;
  s.realmIdx = 0; s.layer = 1; c.layerProgress = 100; c.ju = 200; c.jing = 200;
  const chk = __game.breakthroughCheck();
  const res = __game.applyLayerBreakthrough();
  return { ok: chk.ok, gate: chk.gateMissing || null, layer: s.layer, prog: c.layerProgress, ju: c.ju, jing: c.jing, resOk: res.ok, newLabel: res.newLabel };
})()`);
check('初期→中期：无卡点，划掉 30 局源 + 30 清修，直接跨到 layer 4', r3.ok === true && r3.resOk && r3.layer === 4 && r3.prog === 0 && r3.ju === 170 && r3.jing === 170 && r3.newLabel === '练气中期', r3);

// ---- 4) 中期→后期：缺传承卡点 ----
const r4 = await c.evaluate(`(() => {
  const s = __game.state, c = s.cult;
  s.layer = 4; c.layerProgress = 100; c.ju = 200; c.jing = 200; c.gateChuan = false;
  const chk = __game.breakthroughCheck();
  const res = __game.applyLayerBreakthrough();
  return { ok: chk.ok, gate: chk.gateMissing, reason: chk.reason, blocked: res.ok === false, layer: s.layer };
})()`);
check('中期→后期：进度资粮都够，仍被「卡点·缺传承」拦下', r4.ok === false && r4.gate === 'chuan' && r4.blocked && r4.layer === 4 && r4.reason.includes('缺传承'), r4);

await c.evaluate(`__game.openCultModal('xiulian')`);
await sleep(400);
const r4ui = await c.evaluate(`(() => { const box = document.getElementById('modalBox'); return { has: !!box.querySelector('#btnGateChuan'), txt: box.innerText.includes('卡点 · 缺传承'), bar: box.innerText.includes('本关进度 100%') }; })()`);
check('修行页出现「缺传承」卡点横条 + 套问传承按钮', r4ui.has && r4ui.txt && r4ui.bar, r4ui);
await c.shot(OUTDIR + '/01_缺传承卡点.png');

const r4b = await c.evaluate(`(() => {
  const s = __game.state; s.money = 100; const before = s.money; const ok = __game.v09.askChuan();
  const chk = __game.breakthroughCheck(); const res = __game.applyLayerBreakthrough();
  return { ok, spent: before - s.money, gate: s.cult.gateChuan, chkOk: chk.ok, layer: s.layer, ju: s.cult.ju, jing: s.cult.jing };
})()`);
check('花 35 灵钱套问传承 → 卡点解除 → 冲破到 layer 7（划 50/50）', r4b.ok === true && r4b.spent === 35 && r4b.gate === true && r4b.chkOk === true && r4b.layer === 7 && r4b.ju === 150 && r4b.jing === 150, r4b);

// ---- 5) 后期→圆满：缺感悟卡点 ----
const r5 = await c.evaluate(`(() => {
  const s = __game.state, c = s.cult;
  s.layer = 7; c.layerProgress = 100; c.ju = 300; c.jing = 300; c.gateGan = false; c.fallCount = 1; c.brokenCount = 2;
  const chk = __game.breakthroughCheck();
  return { ok: chk.ok, gate: chk.gateMissing, reason: chk.reason };
})()`);
check('后期→圆满：被「卡点·缺感悟」拦下', r5.ok === false && r5.gate === 'gan' && r5.reason.includes('缺感悟'), r5);
const r5b = await c.evaluate(`(() => {
  const s = __game.state; const ok = __game.v09.reviewGan(); const chk = __game.breakthroughCheck(); const res = __game.applyLayerBreakthrough();
  return { ok, gate: s.cult.gateGan, chkOk: chk.ok, layer: s.layer, ju: s.cult.ju, jing: s.cult.jing, label: __game.layerFullLabel(0, s.layer) };
})()`);
check('复盘旧局 → 卡点解除 → 冲破到练气圆满（layer 10，划 70/70）', r5b.ok === true && r5b.gate === true && r5b.chkOk === true && r5b.layer === 10 && r5b.ju === 230 && r5b.jing === 230 && r5b.label === '练气圆满', r5b);

// ---- 6) 圆满→筑基：缺资粮 + 护心丹，isZhuji，cost 240 ----
const r6 = await c.evaluate(`(() => {
  const s = __game.state, c = s.cult;
  s.layer = 10; c.layerProgress = 100; c.ju = 100; c.jing = 300;
  const chk1 = __game.breakthroughCheck();
  c.ju = 200; c.jing = 200;
  const chk2 = __game.breakthroughCheck();
  return { reason1: chk1.reason, ok2: chk2.ok, isZhuji: chk2.isZhuji, juNeed: chk2.cost.juNeed, jingNeed: chk2.cost.jingNeed, reason2: chk2.reason };
})()`);
check('圆满冲筑基：局源不足 → 报缺资粮；资粮够但无护心丹 → 报护心', r6.reason1.includes('局源资粮不足') && r6.ok2 === false && r6.isZhuji === true && r6.juNeed === 120 && r6.reason2.includes('护脉'), r6);

// ---- 7) 纯枯坐仍是死路（> 100 年） ----
const r7 = await c.evaluate(`(() => {
  const s = __game.state; s.realmIdx = 0; s.layer = 1; s.cult.layerProgress = 0;
  const e = __game.estimatePureMeditateYears();
  return { years: e.years, life: e.lifeRemain, enough: e.enough };
})()`);
check('纯枯坐到圆满仍需 >100 年（寿元来不及，必须破局）', r7.years >= 100 && r7.enough === false, r7);

// ---- 8) 进度收益：机缘上上 +45% / 主案上上 +50% ----
const r8 = await c.evaluate(`(() => {
  const s = __game.state, c = s.cult, TR = __game.v08._data.TRUTHS;
  s.realmIdx = 0; s.layer = 1; c.layerProgress = 0; c.injuryUntilMin = 0; c.ju = 0; c.jing = 0;
  // 主案上上
  s.truthId = 'jia'; s.caseResolved = false; s.currentNode = 'ravine'; s.clues = TR.jia.clues.slice();
  const day = Math.floor(s.totalMinutes / 1440); s.totalMinutes = day * 1440 + 11 * 60 - 20;
  s.deduction = { who: 'zhou', want: 'pick', how: 'array', evWho: 'cuff_cinnabar_a', evWant: 'invitation_ledger', evHow: 'array_lockyang' };
  __game.v08.runPlot('jiang');
  const afterPlot = Math.round(c.layerProgress * 10) / 10;
  __game.closeModal(true);
  // 机缘上上（带三格证据）
  c.layerProgress = 0;
  const opp = __game.spawnOpportunity('zicao', 0);
  opp.foundIdx = [0,1,2,3]; opp.extraClues = []; opp.skillsUsed = {};
  const v = __game.v08._data.OPP_TEMPLATES.find(t => t.tplId === 'zicao').variants[0];
  opp.judgement = { who: v.who, want: v.want, how: v.how, evWho: 'c0', evWant: 'c1', evHow: 'c3' };
  __game.runOppScheme(opp.uid, v.bestStrategy);
  const afterOpp = Math.round(c.layerProgress * 10) / 10;
  return { afterPlot, afterOpp, mult: __game.linggenCultMult ? __game.linggenCultMult() : null };
})()`);
check('主案上上 +50% 进度（×灵根系数）', r8.afterPlot >= 40 && r8.afterPlot <= 65, r8.afterPlot);
check('机缘上上 +45% 进度', r8.afterOpp >= 36 && r8.afterOpp <= 60, r8.afterOpp);

// ---- 9) 闭关吐纳速率按大关（初期 0.8%/月，圆满 0.1%/月） ----
const r9 = await c.evaluate(`(() => {
  const s = __game.state; s.layer = 1; const p1 = __game.meditateProfile(); s.layer = 10; const p10 = __game.meditateProfile();
  return { r1: p1.rate, r10: p10.rate };
})()`);
check('闭关吐纳：初期 0.8%/月，圆满 0.1%/月', r9.r1 === 0.8 && r9.r10 === 0.1, r9);

// ---- 10) 修行页总览（回初期，看无卡点文案） ----
await c.evaluate(`(() => { const s = __game.state; s.layer = 1; s.cult.layerProgress = 35; __game.openCultModal('xiulian'); })()`);
await sleep(400);
const r10ui = await c.evaluate(`(() => { const t = document.getElementById('modalBox').innerText; return { noGate: t.includes('练气初期 · 无卡点'), noLayerWord: !/第 [0-9]+ 层/.test(t), stage: t.includes('练气初期'), du:'', nian: t.includes('大案') }; })()`);
check('修行页：初期显示「无卡点」、不再出现“第 N 层”字样', r10ui.noGate && r10ui.noLayerWord && r10ui.nian, r10ui);
await c.shot(OUTDIR + '/02_大关总览_初期无卡点.png');

console.log('\n=== 汇总 ===');
const fails = results.filter(r => !r.ok);
console.log('PASS ' + (results.length - fails.length) + ' / ' + results.length + (fails.length ? ' | FAIL: ' + fails.map(f => f.name).join('; ') : ''));
if (c.errors.length) console.log('runtime errors:', c.errors.slice(0, 5));
c.close();
process.exit(fails.length ? 1 : 0);
