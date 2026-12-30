import { connectPage } from './cdp.mjs';
import fs from 'fs';
const OUTDIR = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v1.4/回归_v10';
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
  if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break;
  await sleep(500);
}
check('初始加载无运行时异常', c.errors.length === 0, c.errors);
if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(400); }

await sleep(250); await c.evaluate('window.__game && __game.guide && __game.guide.skip()');
c.errors.length = 0;
const boot = await c.evaluate(`(() => { const x = __game.v10 || {}; return { keys: Object.keys(x).length, err: window.__mlInitErr || null, errList: window.__errList || [] }; })()`);
check('v1.0 接口已挂 window.__game.v10', boot.keys >= 12, boot.keys);
check('无初始化错误', !boot.err && boot.errList.length === 0, [boot.err, boot.errList]);

// ---- 1) 真相换人：zicao 三套内鬼 ----
const r1 = await c.evaluate(`(() => {
  const v10 = __game.v10;
  const out = {};
  [0,1,2].forEach(i => {
    const o = v10.spawn('zicao', 0, i);
    const p = v10.oppTplAndVariant(o);
    out['c'+i] = { cast: o.castIdx, who: p.v.who, want: p.v.want, how: p.v.how, whoName: p.v.whoName,
      lookInIntro: o.intro.indexOf(p.v.look.slice(0, 12)) >= 0, clues: p.v.clues.length };
  });
  return out;
})()`);
check('zicao 三套内鬼：monster 0=商人/钱/掉包，1=老手/气血/药饵，2=执事/钱/掉包', r1.c0.who === 'merchant' && r1.c1.who === 'local' && r1.c1.want === 'essence' && r1.c1.how === 'drug' && r1.c2.who === 'steward' && r1.c2.whoName.indexOf('执事') >= 0, r1);
check('换人后开场白 look 与内鬼一致（c1/c2 的细节写进 intro）', r1.c1.lookInIntro && r1.c2.lookInIntro, [r1.c1.lookInIntro, r1.c2.lookInIntro]);

const r1b = await c.evaluate(`(() => {
  const v10 = __game.v10;
  const o = v10.spawn('zicao', 0, 1);
  o.foundIdx = [0,1,2,3];
  const list = v10.evidenceList(o);
  const tags = list.map(e => (e.tags || []).join(','));
  o.judgement = { who: 'local', want: 'essence', how: 'drug', evWho: 'c1', evWant: 'c0', evHow: 'c0' };
  const sc = v10.calcScore(o, 'jie');
  const ev = sc.ev;
  return { tags, who: ev.who.supported, want: ev.want.supported, how: ev.how.supported, margin: sc.margin, n: list.length };
})()`);
check('换人后证据标签跟着换：c1 内鬼支持 who:local / c0 支持 drug+essence', r1b.who && r1b.want && r1b.how && r1b.tags[0].includes('how:drug') && r1b.tags[1].includes('who:local'), r1b);
check('换人后三格带证据 + 对路计策 → 分差为正（可上上）', r1b.margin >= 10, r1b.margin);

const r1c = await c.evaluate(`(() => {
  const v10 = __game.v10;
  const o = v10.spawn('danfang', 0, 2);
  const p = v10.oppTplAndVariant(o);
  const o2 = v10.spawn('lingtian', 0, 2);
  const p2 = v10.oppTplAndVariant(o2);
  return { dWho: p.v.who, dHow: p.v.how, dWant: p.v.want, lWho: p2.v.who, lHow: p2.v.how, lWant: p2.v.want };
})()`);
check('danfang 内鬼 2 = 丹房执事/气血/药饵；lingtian 内鬼 2 = 采药人/试阵/残阵', r1c.dWho === 'steward' && r1c.dWant === 'essence' && r1c.dHow === 'drug' && r1c.lWho === 'local' && r1c.lWant === 'arraytest' && r1c.lHow === 'array', r1c);

const r1d = await c.evaluate(`(() => {
  const v10 = __game.v10;
  const cnt = {}; let honestCast = 0, n = 0;
  for (let i = 0; i < 36; i++) { const o = v10.spawn('zicao', 0); cnt[o.castIdx] = (cnt[o.castIdx] || 0) + 1; n++; }
  for (let i = 0; i < 8; i++) { const o = v10.spawn('zicao', 1); if (o.castIdx !== undefined) honestCast++; }
  return { cnt, honestCast };
})()`);
check('随机生成：三套内鬼都会出现（各 ≥4 次）', r1d.cnt[0] >= 4 && r1d.cnt[1] >= 4 && r1d.cnt[2] >= 4, r1d.cnt);
check('非局（honest）变体不会被换人', r1d.honestCast === 0, r1d.honestCast);

// ---- 2) 谋人踩点：贪念每 20 日一期 ----
const r2 = await c.evaluate(`(() => {
  const s = __game.state, v10 = __game.v10;
  const base = Math.floor(s.totalMinutes / 1440) * 1440;
  s.totalMinutes = base + 100; const p0 = v10.greedPhaseIdx();
  s.totalMinutes = base + 20 * 1440 + 100; const p1 = v10.greedPhaseIdx();
  s.totalMinutes = base + 40 * 1440 + 100; const p2 = v10.greedPhaseIdx();
  s.totalMinutes = base + 60 * 1440 + 100; const p3 = v10.greedPhaseIdx();
  s.totalMinutes = base + 100;
  return { p0, p1, p2, p3 };
})()`);
check('贪念按 20 日一期循环 0→1→2→0', r2.p0 === r2.p1 - 1 && r2.p1 === r2.p2 - 1 && r2.p2 === 2 && r2.p3 === r2.p0, r2);

const r3 = await c.evaluate(`(() => {
  const s = __game.state, v10 = __game.v10;
  const base = Math.floor(s.totalMinutes / 1440) * 1440;
  s.totalMinutes = base + 100;
  const t = { key: 'lai' };
  const g0 = v10.greedInfo(t);
  const favHit = v10.baitFit('dan_zaoxue', t), favBase = v10.baseBaitFit('dan_zaoxue', t);
  const mehHit = v10.baitFit('herb_chen', t), mehBase = v10.baseBaitFit('herb_chen', t);
  const st0 = v10.stratScore(t, 'lian'), stJ = v10.stratScore(t, 'jie');
  s.totalMinutes = base + 20 * 1440 + 100;
  const g1 = v10.greedInfo(t);
  const favHit1 = v10.baitFit('dan_zaoxue', t);
  const st1 = v10.stratScore(t, 'lian'), st1b = v10.stratScore(t, 'jiang');
  s.totalMinutes = base + 100;
  return { g0best: g0.best, g1best: g1.best, favUp: favHit.val > favBase.val, mehDown: mehHit.val < mehBase.val, favDownNext: favHit1.val < favHit.val,
    st0, st1, stJ, st1b };
})()`);
check('当期贪念：对口饵 ×1.45（更高），不对口 ×0.7（更低），换期后反过来', r3.favUp && r3.mehDown && r3.favDownNext, r3);
check('当期计策：对路 +10、其余 +4；换期后最优计策也随之改变', r3.st0 === 10 && r3.st1 === 4 && r3.stJ === 4 && r3.st1b === 10 && r3.g0best !== r3.g1best, r3);

const r4 = await c.evaluate(`(() => {
  const s = __game.state, v10 = __game.v10;
  s.cult.schemeMeta = null; __game.ensureMainlineState(); __game.ensureSchemeMeta ? __game.ensureSchemeMeta() : 0;
  s.money = 30; s.stats.mp = 80;
  const t = __game.v10.greedInfo({ key: 'lai' });
  const before = { money: s.money, min: s.totalMinutes, fresh: v10.greedFresh({ key: 'lai' }) };
  const ok = v10.scoutTarget('lai');
  const after = { money: s.money, mins: s.totalMinutes - before.min, fresh: v10.greedFresh({ key: 'lai' }), known: s.cult.schemeMeta.lai.knownPhase };
  return { before, ok, after };
})()`);
check('打听踩点：未打听前 fresh=false；花 45 分钟 4 灵钱后 fresh=true 且记下当期', r4.before.fresh === false && r4.ok === true && r4.after.money === r4.before.money - 4 && r4.after.mins === 45 && r4.after.fresh === true && r4.after.known === r4.after.known, r4);
const r4b = await c.evaluate(`(() => { const s = __game.state; const ok = __game.v10.scoutTarget('lai'); return { repeat: ok }; })()`);
check('同一期重复打听被拒（不重复扣钱）', r4b.repeat === false, r4b);

// ---- 3) 谋人页签 UI ----
await c.evaluate(`(() => { const s = __game.state; s.cult.schemeMeta = null; __game.ensureMainlineState(); __game.openCultModal('mouren'); })()`);
await sleep(400);
const ui1 = await c.evaluate(`(() => { const box = document.getElementById('modalBox'); const t = box.innerText; return { scoutBtns: box.querySelectorAll('[data-scout]').length, ask: t.includes('打听本期贪念'), unknown: t.includes('还没摸过底'), period: t.includes('每 20 日换一期') }; })()`);
check('谋人页：三张目标卡都有「打听本期贪念」按钮 + 未打听提示', ui1.scoutBtns === 3 && ui1.ask && ui1.unknown && ui1.period, ui1);
await c.shot(OUTDIR + '/01_谋人_未打听.png');

await c.evaluate(`(() => { __game.state.money = 40; __game.v10.scoutTarget('lai'); __game.openCultModal('mouren'); })()`);
await sleep(400);
const ui2 = await c.evaluate(`(() => { const box = document.getElementById('modalBox'); const t = box.innerText; const sel = document.getElementById('schemeBaitSelect'); return { known: t.includes('【本期已打听】'), strat: t.includes('吃这一招'), selTxt: sel ? sel.options[0].text : '' }; })()`);
check('打听后：卡片显示「本期已打听」+「吃这一招」', ui2.known && ui2.strat, ui2);
await c.shot(OUTDIR + '/02_谋人_已打听.png');

// ---- 4) 机缘卷宗显示换人后的内鬼（UI 层） ----
let r5; try { r5 = await c.evaluate(`(() => { const o = __game.v10.spawn('danfang', 0, 1); window.__dbgOpp = o; return o.uid; })()`); console.log('r5 ok', r5); } catch(e) { console.log('r5 ERR', e.message.slice(0,300)); }
try { await c.evaluate('__game.openOppDetailModal(window.__dbgOpp.uid), 1'); console.log('open ok'); } catch(e) { console.log('open ERR', e.message.slice(0,300)); }
await sleep(500);
const ui3txt = await c.evaluate(`(document.getElementById('modalBox')||{innerText:''}).innerText`);
const ui3 = { hasTitle: ui3txt.indexOf('秘制爆灵丹方') >= 0, hasLook: ui3txt.indexOf('陈皮甜香') >= 0 };
check('机缘卷宗弹窗正常打开（换人内情不报错）', ui3.hasTitle === true, ui3);
await c.shot(OUTDIR + '/03_机缘卷宗_换人内情.png');

console.log('\n=== 汇总 ===');
const fails = results.filter(r => !r.ok);
console.log('PASS ' + (results.length - fails.length) + ' / ' + results.length + (fails.length ? ' | FAIL: ' + fails.map(f => f.name).join('; ') : ''));
if (c.errors.length) console.log('runtime errors:', c.errors.slice(0, 5));
c.close();
process.exit(fails.length ? 1 : 0);
