// v1.7 验收测试：漏洞复测修复
// ① 存读档刷主谋 → 呈案记录存存档槽外（读档保留指错/尝试次数、已结/作废，不能重复领奖；重开 +3 日才清账）
// ② 零证据蒙对 → 只结「中平」；大关只认「上吉」以上；中平已结可「重新立案（+3 日 · 换真相）」
// ③ 零局谱时 6 套真相正解零件本案内直接解锁（本案录得线索）；局谱只解锁跨案通用零件（b_warrant / t_gate / m_noon）
// ④ 试玩版构建时剔除 window.__game（autoPlan 等整组不存在），页面照常能开
// 另：两条点名测试 ——「存读档重试不得获利」「零局谱时六套真相都能拿上吉」
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.7';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.7.html';
const TRIAL_URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.7_试玩版.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);

const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}

async function boot(url) {
  await c.nav('about:blank', 400);
  await c.nav(url, 3500);
  for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(400); }
  if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
  await c.evaluate(`(() => { const g = window.__game; if (!g) return 0; try { g.guide && g.guide.skip && g.guide.skip(); } catch(e){} try { g.closeModal(true); } catch(e){} return 1; })()`);
  await sleep(200);
}

/* ============ 0. 调试版加载 ============ */
await boot(URL);
check('v1.7 调试版加载无运行时异常', c.errors.length === 0 && (await c.evaluate('(window.__errList||[]).length')) === 0 && !(await c.evaluate('window.__mlInitErr || window.__v17Err || ""')), [c.errors.slice(0, 3), await c.evaluate('JSON.stringify(window.__errList||[])')]);
c.errors.length = 0;

const tidy = () => c.evaluate(`(() => { const g = __game; try { g.closeModal(true); } catch(e){} try { g.closeEventModal && g.closeEventModal(); } catch(e){} try { const er = document.getElementById('eventRoot'); if (er) er.classList.remove('show'); } catch(e){} try { g.inspect && g.inspect.close && g.inspect.close(); } catch(e){} g.state.cult.injuryUntilMin = 0; g.state.stats.hp = 100; g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60; })()`);

/* ============ 1. 模块挂载与 v1.7 数据 ============ */
const m = await c.evaluate(`(() => {
  const g = __game, v17 = g.v17;
  const errs = [window.__v17Err, window.__v15GateErr, window.__mlInitErr].filter(Boolean);
  return {
    has: !!v17, keys: v17 ? Object.keys(v17).join(',') : '',
    common: v17 ? v17.commonParts().join(',') : '',
    hc: v17 ? v17.inCaseParts('huichao') : null,
    zx: v17 ? v17.inCaseParts('zhaoxin') : null,
    auto: typeof (g.v15 && g.v15.autoPlan),
    errs: errs
  };
})()`);
check('v1.7 模块挂载：__game.v17 接口齐全（ledger / inCaseParts / commonParts / clearAll …），调试版仍带 autoPlan',
  m.has && ['KEY','runId','ledger','clearAll','resetCase','apply','inCaseParts','commonParts','inCasePool','creditCount','gradeOk'].every(k => m.keys.split(',').includes(k)) && m.auto === 'function' && m.errs.length === 0, m.errs);
check('跨案通用零件 = 假执法符 b_warrant / 执法堂当值 t_gate / 午时 m_noon（只这 3 件靠局谱解锁）', m.common === 'b_warrant,t_gate,m_noon', m.common);
check('本案零件池：地火返潮 3 套真相正解并集 = 诱饵 3 / 放给谁 3 / 时机 3；照心壁 诱饵 3（clue/seal/herb）/ 放给谁 3 / 时机 3',
  m.hc && m.hc.bait.join(',') === 'b_array,b_herb,b_seal' && m.hc.tgt.join(',') === 't_self,t_victim,t_mate' && m.hc.tim.join(',') === 'm_night,m_before,m_after'
  && m.zx && m.zx.bait.join(',') === 'b_clue,b_seal,b_herb' && m.zx.tgt.join(',') === 't_self,t_mate,t_victim' && m.zx.tim.join(',') === 'm_night,m_after,m_handover', { hc: m.hc, zx: m.zx });

/* ============ 2. 漏洞① 存读档刷主谋 ============ */
await tidy();
// 2.1 存档 → 指错 → 读档 → 指错次数还在；再答对只按 0.6 折（×1.2 = 0.72 折）
const ld1 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.v17.clearAll();
  g.closeModal(true);
  g.state.realmIdx = 1; g.state.layer = 1; g.state.cult.injuryUntilMin = 0; g.state.money = 300; g.state.cult.ju = 0; g.state.cult.layerProgress = 0; g.state.cult.jing = 0;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao'), c = g.v13.CASES.huichao;
  const ev = { evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id };
  const wrongWho = c.whoOpts.find(o => o.v && o.v !== cu.id && o.v !== 'nobody').v;
  v.cases.huichao.judge = Object.assign({ who: wrongWho, want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.saveGame(7);
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  const afterWrong = { wrong: v.cases.huichao.wrongCount, att: v.cases.huichao.attempts, status: v.cases.huichao.status, money: g.state.money - 300, led: g.v17.ledger().huichao };
  const okLoad = g.loadGame(7); g.closeModal(true);
  const v2 = g.v13.ensure();   // 读档后 state 换了一个新对象，要重新取
  const afterLoad = { okLoad: okLoad, wrong: v2.cases.huichao.wrongCount, att: v2.cases.huichao.attempts, status: v2.cases.huichao.status, grade: v2.cases.huichao.grade, money: g.state.money - 300, ju: g.state.cult.ju || 0 };
  g.state.cult.injuryUntilMin = 0;
  v2.cases.huichao.judge = Object.assign({ who: cu.id, want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.v13.submitCase('huichao', 'plan');
  const cs2 = g.v13.ensure().cases.huichao;
  const afterRight = { grade: cs2.grade, status: cs2.status, att: cs2.attempts, wrong: cs2.wrongCount, money: g.state.money - 300, ju: g.state.cult.ju || 0, prog: g.state.cult.layerProgress || 0, led: g.v17.ledger().huichao };
  g.closeModal(true);
  return { afterWrong, afterLoad, afterRight };
})()`);
check('读档保留指错次数：存档(干净) → 指错1次(wrong=1/attempts=1) → 读档 → wrong=1、attempts=1（存档里原本是 0）',
  ld1.afterWrong.wrong === 1 && ld1.afterWrong.att === 1 && ld1.afterWrong.money === 0 && ld1.afterWrong.status === 'open' && ld1.afterWrong.led && ld1.afterWrong.led.wrongCount === 1
  && ld1.afterLoad.okLoad === true && ld1.afterLoad.wrong === 1 && ld1.afterLoad.att === 1 && ld1.afterLoad.status === 'open' && ld1.afterLoad.grade === '' && ld1.afterLoad.money === 0 && ld1.afterLoad.ju === 0, ld1);
check('存读档重试不得获利：读档后再答对 → 只按「第 2 次呈案 0.6 折 × 上上 1.2」= 0.72 折（局源 16 / 灵钱 24 / 进度 13），远少于一次答对（26 / 41 / 21.6）',
  ld1.afterRight.grade === 'shangshang' && ld1.afterRight.att === 2 && ld1.afterRight.wrong === 1 && ld1.afterRight.ju === 16 && ld1.afterRight.money === 24 && ld1.afterRight.prog === 13 && ld1.afterRight.ju < 26 && ld1.afterRight.money < 41 && ld1.afterRight.prog < 21.6, ld1.afterRight);

// 2.2 读 5 次档也躲不掉作废：第 2 次指错照样作废，作废记录也在槽外
await tidy();
const ld2 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.v17.clearAll(); g.closeModal(true);
  g.state.realmIdx = 1; g.state.layer = 1; g.state.cult.injuryUntilMin = 0; g.state.money = 300;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao'), c = g.v13.CASES.huichao;
  const ev = { evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id };
  const wrongs = c.whoOpts.map(o => o.v).filter(x => x && x !== cu.id && x !== 'nobody');
  v.cases.huichao.judge = Object.assign({ who: wrongs[0], want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.saveGame(7);
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  const w1 = { wrong: v.cases.huichao.wrongCount, status: v.cases.huichao.status };
  g.loadGame(7); g.closeModal(true);
  const v2 = g.v13.ensure();
  const l1 = { wrong: v2.cases.huichao.wrongCount, status: v2.cases.huichao.status };
  g.state.cult.injuryUntilMin = 0;
  v2.cases.huichao.judge = Object.assign({ who: wrongs[1], want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.v13.submitCase('huichao', 'plan');
  const txt = document.getElementById('modalBox') ? document.getElementById('modalBox').innerText : '';
  const csA = g.v13.ensure().cases.huichao;
  const w2 = { wrong: csA.wrongCount, status: csA.status, voidTxt: txt.indexOf('作废') >= 0, led: g.v17.ledger().huichao };
  g.closeModal(true);
  g.loadGame(7); g.closeModal(true);   // 再读回那份「干净存档」也照旧是作废
  const csB = g.v13.ensure().cases.huichao;
  const l2 = { status: csB.status, grade: csB.grade, wrong: csB.wrongCount };
  return { w1: w1, l1: l1, w2: w2, l2: l2, wrongs: wrongs };
})()`);
check('读档逃不掉作废：指错1次 → 读档(wrong=1) → 再指错另一个人 → wrong=2、status=void（弹窗写作废）；再读干净存档仍是 void',
  ld2.w1.wrong === 1 && ld2.l1.wrong === 1 && ld2.w2.wrong === 2 && ld2.w2.status === 'void' && ld2.w2.voidTxt && ld2.w2.led.voided === true && ld2.l2.status === 'void' && ld2.l2.grade === 'void' && ld2.l2.wrong === 2, ld2);

// 2.3 已结档回读不能重复领奖：结案前存档 → 上上领奖 → 读档 → 案已按记录记「已结」，再呈案一分不给
await tidy();
const ld3 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.v17.clearAll(); g.closeModal(true);
  g.state.realmIdx = 1; g.state.layer = 1; g.state.cult.injuryUntilMin = 0; g.state.money = 300; g.state.cult.ju = 0; g.state.cult.layerProgress = 0;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao');
  const ev = { evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id };
  v.cases.huichao.judge = Object.assign({ who: cu.id, want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.saveGame(7);
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  const first = { grade: v.cases.huichao.grade, ju: g.state.cult.ju || 0, money: g.state.money - 300, prog: g.state.cult.layerProgress || 0 };
  g.loadGame(7); g.closeModal(true);
  const v2 = g.v13.ensure();
  const afterLoad = { status: v2.cases.huichao.status, grade: v2.cases.huichao.grade, truth: v2.cases.huichao.truthId, ju: g.state.cult.ju || 0, money: g.state.money - 300, prog: g.state.cult.layerProgress || 0, led: g.v17.ledger().huichao };
  v2.cases.huichao.judge = Object.assign({ who: cu.id, want: cu.want, how: cu.how, plan: Object.assign({}, cu.plan) }, ev);
  g.v13.submitCase('huichao', 'plan');
  const again = { ju: g.state.cult.ju || 0, money: g.state.money - 300, prog: g.state.cult.layerProgress || 0, status: g.v13.ensure().cases.huichao.status };
  g.closeModal(true);
  return { first: first, afterLoad: afterLoad, again: again };
})()`);
check('已结档回读不得重复领奖：上上（局源 26 / 灵钱 41 / 进度 21.6）→ 读结案前存档 → 案照记录记「已结·上上」、奖励回到存档前；再呈案局源/灵钱/进度一分不增',
  ld3.first.grade === 'shangshang' && ld3.first.ju === 26 && ld3.first.money === 41 && ld3.afterLoad.status === 'solved' && ld3.afterLoad.grade === 'shangshang' && ld3.afterLoad.ju === 0 && ld3.afterLoad.money === 0 && ld3.afterLoad.prog === 0
  && ld3.afterLoad.led && ld3.afterLoad.led.solvedGrade === 'shangshang' && ld3.afterLoad.led.solvedTruth === 'huo'
  && ld3.again.ju === 0 && ld3.again.money === 0 && ld3.again.prog === 0 && ld3.again.status === 'solved', ld3);

/* ============ 3. 漏洞② 零证据蒙对不能过大关（大关只认上吉以上） ============ */
await tidy();
const gate1 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), out = {};
  g.v17.clearAll(); g.closeModal(true);
  g.state.realmIdx = 0; g.state.layer = 10; g.state.cult.layerProgress = 100; g.state.cult.ju = 900; g.state.cult.jing = 900; g.state.money = 500;
  ['gateJsFire','gateJsArray','gateJsXin','gateZifu'].forEach(k => { g.state.cult[k] = true; });
  g.state.truthId = 'jia'; g.state.clues = []; g.state.caseResolved = false; g.state.caseResult = null;
  v.cases.duanhun.status = 'open'; v.cases.duanhun.grade = ''; v.cases.duanhun.attempts = 0; v.cases.duanhun.wrongCount = 0; v.cases.duanhun.truthId = 'zhou';
  g.v13.addAllClues('duanhun');
  const cu = g.v13.culpritOf('duanhun');
  // 一条证据也不上槽，只猜中主谋 + 选对计策（午时）
  v.cases.duanhun.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: '', evWant: '', evHow: '' };
  g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60;
  g.v13.submitCase('duanhun', cu.best); g.closeModal(true);
  out.sub = { grade: v.cases.duanhun.grade, status: v.cases.duanhun.status };
  const c1 = g.breakthroughCheck();
  out.c1 = { ok: c1.ok, caseSolved: c1.caseSolved, caseGrade: c1.caseGrade, txt: String(c1.reason || ''), hasWhy: String(c1.reason || '').indexOf('须先以「上吉」以上了结主案一') >= 0, hasZhong: String(c1.reason || '').indexOf('中平') >= 0 };
  // 以「上吉」了结（直接改判模拟）→ 闸口放开
  v.cases.duanhun.grade = 'shangji';
  const c2 = g.breakthroughCheck();
  out.c2 = { ok: c2.ok, caseSolved: c2.caseSolved, stillBlocked: String(c2.reason || '').indexOf('须先以「上吉」以上了结') >= 0, reason: String(c2.reason || '').slice(0, 60) };
  return out;
})()`);
check('零证据蒙对：主案一不上证据、猜中主谋 → 「中平」结案（status=solved/grade=zhongping）', gate1.sub.grade === 'zhongping' && gate1.sub.status === 'solved', gate1.sub);
check('大关只认「上吉」以上：练气圆满 + 主案一仅「中平」→ breakthroughCheck.ok=false、caseSolved=false、caseGrade=zhongping，理由写明「须先以「上吉」以上了结主案一」+「中平」可重新立案',
  gate1.c1.ok === false && gate1.c1.caseSolved === false && gate1.c1.caseGrade === 'zhongping' && gate1.c1.hasWhy && gate1.c1.hasZhong, gate1.c1);
check('改判「上吉」后：caseSolved=true，不再报「须先以「上吉」以上了结」', gate1.c2.caseSolved === true && gate1.c2.stillBlocked === false, gate1.c2);

// 3.1 中平已结（地火返潮）→ 卷宗页出现「重新立案 · 换一套真相（+3 日）」按钮，真点一下：换真相、清呈案记录、+3 日
await tidy();
await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.v17.clearAll(); g.closeModal(true);
  g.state.realmIdx = 1; g.state.layer = 1; g.state.cult.injuryUntilMin = 0; g.state.money = 500; g.state.cult.ju = 0; g.state.cult.layerProgress = 0;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao');
  v.cases.huichao.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: '', evWant: '', evHow: '', plan: Object.assign({}, cu.plan) };
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  g.openCaseBook('huichao');
})()`); await sleep(450);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(450);
const zp = await c.evaluate(`(() => {
  const g = __game, mb = document.getElementById('modalBox'), v = g.v13.ensure();
  const btn = mb.querySelector('[data-v15restart]');
  const r = btn ? btn.getBoundingClientRect() : null;
  return { grade: v.cases.huichao.grade, status: v.cases.huichao.status, hasBtn: !!btn && r.width > 0, tip: mb.innerText.indexOf('「中平」只算勉强结案') >= 0, truth: v.cases.huichao.truthId, day: Math.floor(g.state.totalMinutes / 1440), led: g.v17.ledger().huichao };
})()`);
await sleep(150); await c.shot(OUTDIR + '/01_v17_中平已结_重新立案按钮.png');
await c.clickSelector('[data-v15restart]'); await sleep(700);
const zp2 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  return { status: v.cases.huichao.status, grade: v.cases.huichao.grade, attempts: v.cases.huichao.attempts, wrong: v.cases.huichao.wrongCount || 0, truth: v.cases.huichao.truthId, day: Math.floor(g.state.totalMinutes / 1440), led: g.v17.ledger().huichao || null };
})()`);
check('中平已结的卷宗页：「中平」只算勉强结案的提示 + 「重开此案 · 换一套真相（+3 日）」按钮可见', zp.grade === 'zhongping' && zp.status === 'solved' && zp.hasBtn && zp.tip && zp.led && zp.led.solvedGrade === 'zhongping', zp);
check('点「重新立案」：+3 日、换了一套真相（≠huo）、案子重开（attempts=0/wrong=0）、该案呈案记录清空',
  zp2.status === 'open' && zp2.grade === '' && zp2.attempts === 0 && zp2.wrong === 0 && zp2.truth !== zp.truth && zp2.day === zp.day + 3 && zp2.led === null, zp2);

/* ============ 4. 漏洞③ 零件：本案线索解锁 + 局谱只解锁跨案通用零件 ============ */
await tidy();
const pt1 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), v15 = g.v15, P = v15.PLAN_PARTS, pick = (sl, k) => P[sl].find(p => p.k === k);
  g.v17.clearAll(); g.state.cult.jup = {};
  g.v13.setTruth('huichao', 'huo');
  const U = (sl, k, cid) => v15.partUnlocked(pick(sl, k), cid);
  const zero = { credit: g.v17.creditCount('huichao'), b_array: U('bait','b_array','huichao'), b_herb: U('bait','b_herb','huichao'), b_seal: U('bait','b_seal','huichao'), t_self: U('tgt','t_self','huichao'), m_night: U('tim','m_night','huichao'), b_warrant: U('bait','b_warrant','huichao'), t_gate: U('tgt','t_gate','huichao'), m_noon: U('tim','m_noon','huichao') };
  g.v13.addAllClues('huichao');
  const clued = { credit: g.v17.creditCount('huichao'), b_array: U('bait','b_array','huichao'), b_herb: U('bait','b_herb','huichao'), b_seal: U('bait','b_seal','huichao'), t_victim: U('tgt','t_victim','huichao'), t_mate: U('tgt','t_mate','huichao'), m_before: U('tim','m_before','huichao'), m_after: U('tim','m_after','huichao'), b_warrant: U('bait','b_warrant','huichao'), t_gate: U('tgt','t_gate','huichao'), m_noon: U('tim','m_noon','huichao') };
  // 照心壁：录得线索也不解锁「不属于本案」的 b_array（照心壁三套真相不用它），但 b_herb 属照心壁池
  g.v13.setTruth('zhaoxin', 'liu'); g.v13.addAllClues('zhaoxin');
  const zx = { credit: g.v17.creditCount('zhaoxin'), b_array: U('bait','b_array','zhaoxin'), b_herb: U('bait','b_herb','zhaoxin'), b_seal: U('bait','b_seal','zhaoxin'), b_warrant: U('bait','b_warrant','zhaoxin') };
  // 局谱火候：array 识得(1) → m_noon；array 熟稔(2) → any tier2：b_warrant / t_gate
  g.v08.jupRecord('array', 'v17t:1');
  const j1 = { tier: g.v08.jupTier('array'), m_noon: U('tim','m_noon','zhaoxin'), b_warrant: U('bait','b_warrant','zhaoxin'), t_gate: U('tgt','t_gate','zhaoxin') };
  g.v08.jupRecord('array', 'v17t:2');
  const j2 = { tier: g.v08.jupTier('array'), any: v15.jupAnyTier(), m_noon: U('tim','m_noon','zhaoxin'), b_warrant: U('bait','b_warrant','zhaoxin'), t_gate: U('tgt','t_gate','zhaoxin'), b_array: U('bait','b_array','zhaoxin') };
  g.state.cult.jup = {};
  return { zero: zero, clued: clued, zx: zx, j1: j1, j2: j2 };
})()`);
check('零局谱 + 零线索：本案零件全锁（b_array/b_herb/b_seal 均 false），只有天生无锁的 t_self / m_night 可用',
  pt1.zero.credit === 0 && pt1.zero.b_array === false && pt1.zero.b_herb === false && pt1.zero.b_seal === false && pt1.zero.t_self === true && pt1.zero.m_night === true, pt1.zero);
check('本案录得线索（7 条实在线索）→ 本案零件直接解锁：b_array / b_herb / b_seal / t_victim / t_mate / m_before / m_after 全 true；通用件 b_warrant / t_gate / m_noon 仍 false',
  pt1.clued.credit >= 6 && pt1.clued.b_array && pt1.clued.b_herb && pt1.clued.b_seal && pt1.clued.t_victim && pt1.clued.t_mate && pt1.clued.m_before && pt1.clued.m_after && pt1.clued.b_warrant === false && pt1.clued.t_gate === false && pt1.clued.m_noon === false, pt1.clued);
check('按案分池：照心壁录得线索 → 属照心壁池的 b_herb / b_seal 解锁，不属于它的 b_array 不解锁（无局谱时）', pt1.zx.b_herb === true && pt1.zx.b_seal === true && pt1.zx.b_array === false && pt1.zx.b_warrant === false, pt1.zx);
check('局谱只解锁跨案通用零件：array 识得(1) → m_noon 解锁；熟稔(2)·any tier2 → b_warrant / t_gate 解锁（此前 tier1 时仍锁）', pt1.j1.m_noon === true && pt1.j1.b_warrant === false && pt1.j1.t_gate === false && pt1.j2.tier === 2 && pt1.j2.any === 2 && pt1.j2.b_warrant === true && pt1.j2.t_gate === true, { j1: pt1.j1, j2: pt1.j2 });

// 4.1 UI：零线索时下拉带 🔒「须本案录得线索，或…」；录得线索后解锁
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.cult.jup = {}; g.state.realmIdx = 1; g.state.layer = 1; g.v13.setTruth('huichao', 'huo'); g.openCaseBook('huichao'); })()`); await sleep(400);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(450);
const ui0 = await c.evaluate(`(() => { const o = Array.from(document.querySelectorAll('#v15Bait option')); const x = o.find(e => e.value === 'b_array'); return { dis: x ? x.disabled : null, txt: x ? x.textContent : '' }; })()`);
await sleep(150); await c.shot(OUTDIR + '/02_v17_零件_零线索带锁.png');
await c.evaluate(`(() => { const g = __game; g.v13.addAllClues('huichao'); g.openCaseBook('huichao'); })()`); await sleep(400);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(450);
const ui1 = await c.evaluate(`(() => { const o = Array.from(document.querySelectorAll('#v15Bait option')); const x = o.find(e => e.value === 'b_array'); const w = o.find(e => e.value === 'b_warrant'); const hint = document.getElementById('modalBox').innerText.indexOf('本案已录得线索') >= 0; return { dis: x ? x.disabled : null, txt: x ? x.textContent : '', wDis: w ? w.disabled : null, wTxt: w ? w.textContent : '', hint: hint }; })()`);
check('UI：零线索时 b_array 选项 disabled 且带 🔒「须本案录得线索，或须局谱…」；录得线索后 b_array 可选、b_warrant 仍锁（带 🔒）；说明文案写明两条解锁路',
  ui0.dis === true && ui0.txt.indexOf('🔒 须本案录得线索，或') >= 0 && ui1.dis === false && ui1.wDis === true && ui1.wTxt.indexOf('🔒') >= 0 && ui1.hint, { ui0: ui0, ui1: ui1 });
await sleep(150); await c.shot(OUTDIR + '/03_v17_零件_录得线索后本案解锁.png');

/* ============ 5. 零局谱时六套真相都能拿上吉（点名测试） ============ */
await tidy();
const six = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), v15 = g.v15, out = [];
  ['huichao', 'zhaoxin'].forEach(cid => {
    const cc = g.v13.CASES[cid];
    cc.culprits.forEach(cu => {
      g.v17.clearAll(); g.closeModal(true);
      g.state.cult.jup = {}; g.state.cult.injuryUntilMin = 0;
      g.state.realmIdx = cid === 'zhaoxin' ? 2 : 1; g.state.layer = 1;
      g.state.cult.ju = 0; g.state.cult.layerProgress = 0; g.state.cult.jing = 0; g.state.money = 500;
      g.v13.setTruth(cid, cu.id); g.v13.addAllClues(cid);
      const parts = ['bait', 'tgt', 'tim'].map(sl => v15.PLAN_PARTS[sl].find(p => p.k === cu.plan[sl]));
      const unlocked = parts.every(p => v15.partUnlocked(p, cid));
      const zeroJup = g.v15.jupAnyTier() === 0;
      v.cases[cid].judge = { who: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id, plan: Object.assign({}, cu.plan) };
      g.v13.submitCase(cid, 'plan'); g.closeModal(true);
      const cs = v.cases[cid];
      out.push({ cid: cid, cu: cu.id, parts: cu.plan.bait + '/' + cu.plan.tgt + '/' + cu.plan.tim, unlocked: unlocked, zeroJup: zeroJup, att: cs.attempts, grade: cs.grade, status: cs.status, ju: g.state.cult.ju || 0, prog: Math.round((g.state.cult.layerProgress || 0) * 10) / 10 });
    });
  });
  return out;
})()`);
check('零局谱时六套真相都能拿上吉：2 案 × 3 套真相，无任何局谱（jupAnyTier=0）、三格正解零件全可选 → 三格全对 + 三槽证据 → 6/6 上上、局源与进度都进账',
  six.length === 6 && six.every(x => x.zeroJup && x.unlocked && x.att === 1 && x.grade === 'shangshang' && x.status === 'solved' && x.ju > 0 && x.prog > 0), six);

/* ============ 6. 回归：test_v17 里顺带验一次大关三关（duanhun / huichao / zhaoxin 交「上吉」才放行） ============ */
const gates3 = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), out = [];
  const cfg = [ { r: 0, l: 10, cid: 'duanhun' }, { r: 1, l: 4, cid: 'huichao' }, { r: 2, l: 2, cid: 'zhaoxin' } ];
  cfg.forEach(x => {
    g.state.realmIdx = x.r; g.state.layer = x.l; g.state.cult.layerProgress = 100; g.state.cult.ju = 900; g.state.cult.jing = 900;
    ['gateJsFire','gateJsArray','gateJsXin','gateZifu'].forEach(k => { g.state.cult[k] = true; });
    v.cases[x.cid].status = 'solved'; v.cases[x.cid].grade = 'zhongping';
    const a = g.breakthroughCheck();
    v.cases[x.cid].grade = 'shangji';
    const b = g.breakthroughCheck();
    out.push({ cid: x.cid, zhongOk: a.ok, zhongSolved: a.caseSolved, zhongGrade: a.caseGrade, zhongTxt: String(a.reason||'').indexOf('中平') >= 0, jiOk: b.caseSolved, jiBlocked: String(b.reason||'').indexOf('须先以「上吉」以上了结') >= 0 });
  });
  return out;
})()`);
check('大关三关齐验：三桩主案「中平」都不放行（caseSolved=false、caseGrade=zhongping、提示中平可重新立案）；改「上吉」后 caseSolved=true 且不再拦',
  gates3.length === 3 && gates3.every(x => x.zhongOk === false && x.zhongSolved === false && x.zhongGrade === 'zhongping' && x.zhongTxt && x.jiOk === true && x.jiBlocked === false), gates3);

/* ============ 7. 漏洞④ 试玩版：构建时剔除 __game ============ */
await boot(URL);   // 先确认调试版在（autoPlan 在）
const dbgHas = await c.evaluate(`typeof window.__game + '/' + typeof (window.__game && window.__game.v15 && window.__game.v15.autoPlan)`);
check('调试版（验收用）：window.__game 存在，__game.v15.autoPlan 可调用', dbgHas === 'object/function', dbgHas);

c.errors.length = 0;
await boot(TRIAL_URL);
await sleep(400);
const trial = await c.evaluate(`(() => ({
  g: typeof window.__game,
  auto: typeof window.autoPlan,
  setTruthGlobal: typeof window.v13SetTruth,
  errs: (window.__errList || []).slice(0, 4),
  mlErr: window.__mlInitErr || '',
  pick: !!document.querySelector('[data-lgpick]') || document.body.innerText.length > 200,
  txtLen: document.body.innerText.length,
  hasTitle: document.body.innerText.indexOf('衡照宗') >= 0 || (document.title || '').indexOf('衡照宗') >= 0
}))()`);
check('试玩版构建时剔除 __game：window.__game === undefined（autoPlan / setTruth / addAllClues / renderOpt 整组不存在），页面照常载入无异常',
  trial.g === 'undefined' && trial.auto === 'undefined' && trial.setTruthGlobal === 'undefined' && trial.errs.length === 0 && trial.mlErr === '' && trial.pick && trial.hasTitle && c.errors.length === 0, { trial: trial, errors: c.errors.slice(0, 2) });

// 试玩版真点一下进入游戏，看主线/卷宗界面能不能起来（没有 __game 也能玩）
await c.evaluate(`(() => { const b = document.querySelector('[data-lgpick]'); if (b) b.click(); })()`); await sleep(900);
const trial2 = await c.evaluate(`(() => ({ errs: (window.__errList || []).length, txtLen: document.body.innerText.length, g: typeof window.__game, hasScene: !!document.querySelector('canvas'), body: document.body.innerText.slice(0, 40).replace(/\\n/g, ' ') }))()`);
await sleep(200); await c.shot(OUTDIR + '/04_v17_试玩版_无__game可进游戏.png');
check('试玩版点语言进入后仍无异常：canvas 在、界面文字在、__game 依旧 undefined', trial2.errs === 0 && trial2.txtLen > 200 && trial2.g === 'undefined' && trial2.hasScene, trial2);

check('全程无运行时异常（console errors = 0）', c.errors.length === 0, c.errors.slice(0, 3));

const passed = results.filter(r => r.ok).length;
console.log('\n=== v1.7: ' + passed + ' / ' + results.length + ' ===');
try { fs.writeFileSync(OUTDIR + '/test_v17_result.json', JSON.stringify({ when: new Date().toISOString(), passed, total: results.length, results, six, ld1, ld2, ld3, gate1, pt1 }, null, 1)); } catch (e) {}
if (passed !== results.length) console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name));
c.close();
process.exit(passed === results.length ? 0 : 1);
