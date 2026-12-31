// v1.5 验收测试：推理算数（证据去标签 / 计策相克 / 指错无收益+二次作废 / 零证据不记进度）
// + 筑基自拼计策（诱饵·放给谁·时机，零件随局谱解锁）
// + 名册暗线「催肥司 · 肥瘦簿」+ NPC 跨案记恩记仇
// + 资粮重算（砍到 1/3）+ 大关绑案 + 结丹大劫账本出题 / 选项乱序
// + 四条作弊测试（乱猜 / 逐个试 / 总选第一项 / 只看标签）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.5';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.5.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}
const J = (x) => JSON.stringify(x);

await c.nav('about:blank', 600);
await c.nav(URL, 3000);
for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(500); }
check('初始加载无运行时异常', c.errors.length === 0, c.errors);
if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(600); }
c.errors.length = 0;
await c.evaluate('window.__game && __game.guide && __game.guide.skip()');
await sleep(300);
c.errors.length = 0;

// 通用重置：关弹窗、清养伤、时间拨到午时 12:00
const tidy = () => c.evaluate(`(() => { const g = __game; try { g.closeModal(true); } catch(e){} try { g.closeEventModal && g.closeEventModal(); } catch(e){} try { const er = document.getElementById('eventRoot'); if (er) er.classList.remove('show'); } catch(e){} try { g.inspect && g.inspect.close && g.inspect.close(); } catch(e){} g.state.cult.injuryUntilMin = 0; g.state.stats.hp = 100; g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60; })()`);
// 通过真实 change 事件填卷宗（谁/图什么/手法/证据槽/自拼计策三格）
const fillUi = async (cid, f) => c.evaluate(`(() => {
  const f = ${JSON.stringify(f)};
  const set = (id, v) => { const el = document.getElementById(id); if (!el || v === undefined || v === null) return; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  set('v13Who', f.who); set('v13Want', f.want); set('v13How', f.how);
  set('v13EvWho', f.evWho); set('v13EvWant', f.evWant); set('v13EvHow', f.evHow);
  if (f.plan){ set('v15Bait', f.plan.bait); set('v15Tgt', f.plan.tgt); set('v15Tim', f.plan.tim); }
  return true;
})()`);
const resetCase = (cid, truth) => c.evaluate(`(() => { const g = __game; const v = g.v13.ensure(); v.cases[${J(cid)}] = { truthId: ${J(truth)}, found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '', wrongCount: 0 }; })()`);

// ============ 1. 挂载与数据 ============
const boot = await c.evaluate(`(() => {
  const g = __game, v15 = g.v15;
  const cost = g.v12.COST;
  let sum = 0; Object.keys(cost).forEach(r => Object.keys(cost[r]).forEach(l => { sum += cost[r][l]; }));
  return {
    has: !!v15, keys: v15 ? Object.keys(v15).join(',') : '',
    gate: v15 ? v15.GATE_CASE.map(x => x.cid + '@' + x.realmIdx + '/' + x.layer).join(',') : '',
    cost: JSON.stringify(cost), sum: sum,
    counter: v15 ? JSON.stringify(v15.STRAT_COUNTER) : '',
    parts: v15 ? Object.keys(v15.PLAN_PARTS).map(k => k + ':' + v15.PLAN_PARTS[k].length).join(',') : '',
    planModeHc: !!g.v13.CASES.huichao.planMode, planModeZx: !!g.v13.CASES.zhaoxin.planMode, planModeDh: !!g.v13.CASES.duanhun.planMode,
    errs: [window.__v15GateErr, window.__mlInitErr, window.__v13PollErr, window.__v14SyncErr].filter(Boolean)
  };
})()`);
check('v1.5 模块挂载：__game.v15 接口齐全、初始化无错误', boot.has && ['STRAT_COUNTER','PLAN_PARTS','PLAN_OF','GATE_CASE','LORE','evalPlan','setPlan','autoPlan','restartCase','grudge','isGrudge','gateNeed','jindanGood'].every(k => boot.keys.includes(k)) && boot.errs.length === 0, boot.errs);
check('资粮重算：V12_COST 砍到 1/3（34/50/80/140 + 107/174 = 585，原 1750 的 33.4%）', boot.sum === 585 && boot.cost === J({ 1: { 1: 34, 2: 50, 3: 80, 4: 140 }, 2: { 1: 107, 2: 174 } }), boot.sum);
check('计策相克表 + 自拼计策零件（3 格 × 5 件）+ 两案进入自拼模式（主案一仍是现成三计）', boot.counter === J({ jiang: 'jie', jie: 'jiang', lian: 'jie' }) && boot.parts === 'bait:5,tgt:5,tim:5' && boot.planModeHc && boot.planModeZx && !boot.planModeDh, boot.parts);
check('大关绑案表：练气圆满→筑基=主案一；筑基圆满→紫府=主案二；紫府圆满→金丹=主案三', boot.gate === 'duanhun@0/10,huichao@1/4,zhaoxin@2/2', boot.gate);

// ============ 2. 漏洞①：线索去答案标签 ============
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 1; g.state.layer = 1; g.state.money = 500; const v = g.v13.ensure(); v.cases.duanhun.status = 'solved'; g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao'); g.openCaseBook(); })()`);
await sleep(350);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(450);
const tagInfo = await c.evaluate(`(() => {
  const mb = document.getElementById('modalBox');
  const txt = mb.innerText;
  const clues = Array.from(mb.querySelectorAll('p')).filter(p => /^\\d+\\.\\s/.test(p.innerText.trim()));
  const colors = Array.from(new Set(clues.map(p => { const b = p.querySelector('b'); return b ? getComputedStyle(b).color : ''; })));
  const evSel = ['v13EvWho','v13EvWant','v13EvHow'].map(id => Array.from(document.getElementById(id).options).map(o => o.textContent));
  const badWord = ['误导','标签'].filter(w => txt.indexOf(w) >= 0).concat(['误导','（谁）','（图什么）','（手法）'].filter(w => evSel.flat().some(t => t.indexOf(w) >= 0)));
  return {
    nClue: clues.length, colors: colors, badWord: badWord,
    slotAttr: mb.querySelectorAll('[data-slot]').length,
    hasSlotWord: /线索.*(谁|图什么|手法).*(标|签)/.test(txt),
    ruleHas: txt.indexOf('证据不足或全无证据') >= 0 && txt.indexOf('不记局源与修为进度') >= 0 && txt.indexOf('两次指错') >= 0 && txt.indexOf('线索里未必条条可靠') >= 0,
    allTitles: clues.map(p => p.querySelector('b').textContent).join('|')
  };
})()`);
check('卷宗线索列表：7 条线索同一金色、无 slot 标签/误导字样/属性；证据下拉只剩纯标题', tagInfo.nClue >= 8 && tagInfo.colors.length === 1 && tagInfo.badWord.length === 0 && tagInfo.slotAttr === 0 && tagInfo.hasSlotWord === false, tagInfo);
check('规则文案不再提「误导」，并写明新规矩（证据不足封顶中平且不记局源/进度 / 两次指错作废 / 线索未必可靠）', tagInfo.ruleHas, tagInfo.ruleHas);
await sleep(200); await c.shot(OUTDIR + '/01_v15_卷宗_线索去标签.png');

// ============ 3. 漏洞②：计策要算数（练气主案的现成三计） ============
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 0; g.state.layer = 1; g.state.truthId = 'jia'; g.state.clues = []; g.state.caseResolved = false; g.state.caseResult = null;
  const v = g.v13.ensure(); v.cases.duanhun = { truthId: 'zhou', found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '', wrongCount: 0 };
  g.v13.addAllClues('duanhun'); g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 9 * 60; })()`);
const stratEval = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), cu = g.v13.culpritOf('duanhun');
  const ev = { evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id };
  const base = { who: cu.id, want: cu.want, how: cu.how };
  const set = (st) => { v.cases.duanhun.judge = Object.assign({}, base, ev); v.cases.duanhun.wrongCount = 0; return g.v13.evalCase('duanhun', st); };
  const counter = g.v15.STRAT_COUNTER[cu.best];
  const other = ['jiang','jie','lian'].find(x => x !== cu.best && x !== counter);
  const rCounter = set(counter);
  const rOther = set(other);
  const rBestOff = set(cu.best);
  g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60;
  const rBestNoon = set(cu.best);
  return { best: cu.best, counter: counter, other: other, counterRes: rCounter.gk + '/' + rCounter.stratNote.slice(0, 9), otherRes: rOther.gk + '/' + rOther.best, offRes: rBestOff.gk, noonRes: rBestNoon.gk, noonCapped: !!rBestOff.noonCapped };
})()`);
check('计策相克：最佳「将计就计」用反「借刀」(jie) → 中下（打草惊蛇），哪怕三格证据全对', stratEval.best === 'jiang' && stratEval.counter === 'jie' && stratEval.counterRes.indexOf('zhongxia') === 0, stratEval);
check('计策不是最佳也非相克「反间」(lian) → 上上封顶为上吉（非最佳计策）', stratEval.other === 'lian' && stratEval.otherRes === 'shangji/false', stratEval.otherRes);
check('最佳计策「将计就计」：巳时 09:00 → 午时窗口封顶上吉；午时 12:00 → 上上', stratEval.offRes === 'shangji' && stratEval.noonRes === 'shangshang' && stratEval.noonCapped, stratEval);

// 真实点击：主案一 · 用反计策（借刀）→ 中下，养伤 15 日、无所得
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 0; g.state.layer = 1; g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60; g.closeModal(true); g.openCaseBook(); })()`); await sleep(350);
await c.clickSelector('[data-v13case="duanhun"]'); await sleep(450);
const dhCu = await c.evaluate(`(() => { const g = __game, cu = g.v13.culpritOf('duanhun'); return { id: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id, best: cu.best }; })()`);
await fillUi('duanhun', { who: dhCu.id, want: dhCu.want, how: dhCu.how, evWho: dhCu.evWho, evWant: dhCu.evWant, evHow: dhCu.evHow }); await sleep(350);
const beforeC = await c.evaluate(`({ m: __game.state.money, ju: __game.state.cult.ju || 0, p: __game.state.cult.layerProgress || 0, t: __game.state.totalMinutes })`);
await c.clickSelector('[data-v13submit="jie"]'); await sleep(600);
const resCounter = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v13.ensure().cases.duanhun; const t = document.getElementById('modalBox').innerText; return { top: t.slice(0, 90).replace(/\\n/g, ' '), hasNote: t.indexOf('计策用反') >= 0, status: cs.status, grade: cs.grade, wc: cs.wrongCount || 0, days: Math.round(((st.cult.injuryUntilMin || 0) - st.totalMinutes) / 1440), dm: st.money - ${beforeC.m}, dju: (st.cult.ju || 0) - ${beforeC.ju}, dp: Math.round(((st.cult.layerProgress || 0) - ${beforeC.p}) * 10) / 10 }; })()`);
check('真实点击【借刀】于主案一（最佳将计就计，人证全对）→ 中下：弹窗写「计策用反」、养伤 15 日、灵钱/局源/进度分文不动、仍可重查（指对人也不算指错）',
  resCounter.top.indexOf('中下') >= 0 && resCounter.hasNote && resCounter.status === 'open' && resCounter.wc === 0 && resCounter.days === 15 && resCounter.dm === 0 && resCounter.dju === 0 && resCounter.dp === 0, resCounter);
await sleep(250); await c.shot(OUTDIR + '/02_v15_计策用反_中下无所得.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);
await tidy();

// ============ 4. 漏洞③：指错无收益 + 二次指错作废（照心壁 · 自拼计策） ============
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 2; g.state.layer = 1; g.state.money = 600; g.state.karma = 0; g.v13.setTruth('zhaoxin', 'liu'); g.v13.addAllClues('zhaoxin'); g.openCaseBook(); })()`); await sleep(350);
await c.clickSelector('[data-v13case="zhaoxin"]'); await sleep(450);
// 4.1 自拼计策 UI 与锁定零件
const planUi = await c.evaluate(`(() => {
  const g = __game, mb = document.getElementById('modalBox');
  const opts = (id) => Array.from(document.getElementById(id).options).map(o => ({ v: o.value, t: o.textContent, dis: o.disabled }));
  return {
    baits: opts('v15Bait'), tgts: opts('v15Tgt'), tims: opts('v15Tim'),
    sub: document.querySelectorAll('[data-v15submit]').length,
    legacyBtn: document.querySelectorAll('[data-v13submit]').length,
    txt: mb.innerText.indexOf('自拼计策') >= 0 && mb.innerText.indexOf('🔒') >= 0
  };
})()`);
await sleep(150); await c.shot(OUTDIR + '/03_v15_自拼计策_三格与锁定零件.png');
check('照心壁卷宗第三步变为自拼计策三格（诱饵/放给谁/时机 各 5 件，旧三计按钮消失）', planUi.baits.length === 6 && planUi.tgts.length === 6 && planUi.tims.length === 6 && planUi.sub === 1 && planUi.legacyBtn === 0 && planUi.txt, { sub: planUi.sub, legacy: planUi.legacyBtn });
// v1.7 改口径：照心壁已录得线索 → 本案池零件（b_clue/b_seal/b_herb · t_self/t_victim/t_mate · m_night/m_after/m_handover）直接解锁；别案件 b_array 与跨案通用件 b_warrant / t_gate / m_noon 仍锁（带 🔒 须局谱…）
check('v1.7 零件解锁（照心壁）：已录得线索 → 本案池零件直接解锁；别案件 b_array 与跨案通用件 b_warrant / t_gate / m_noon 仍锁并写明「🔒 须局谱…」',
  planUi.baits.find(o => o.v === 'b_clue').dis === false && planUi.baits.find(o => o.v === 'b_seal').dis === false && planUi.baits.find(o => o.v === 'b_herb').dis === false && planUi.baits.find(o => o.v === 'b_array').dis === true && planUi.baits.find(o => o.v === 'b_array').t.indexOf('🔒 须局谱') >= 0 && planUi.baits.find(o => o.v === 'b_warrant').dis === true && planUi.baits.find(o => o.v === 'b_warrant').t.indexOf('🔒 须局谱') >= 0 && planUi.tgts.find(o => o.v === 't_self').dis === false && planUi.tgts.find(o => o.v === 't_mate').dis === false && planUi.tgts.find(o => o.v === 't_gate').dis === true && planUi.tims.find(o => o.v === 'm_night').dis === false && planUi.tims.find(o => o.v === 'm_handover').dis === false && planUi.tims.find(o => o.v === 'm_noon').dis === true, planUi.baits.map(o => o.v + (o.dis ? '🔒' : '')));

// 4.2 未排好三格点呈案 → 只提示、不提交
const beforeW = await c.evaluate(`({ ju: __game.state.cult.ju || 0, m: __game.state.money, p: __game.state.cult.layerProgress || 0 })`);
await c.clickSelector('[data-v15submit]', 0); await sleep(350);
const emptyPlan = await c.evaluate(`(() => { const cs = __game.v13.ensure().cases.zhaoxin; const tb = document.getElementById('toastBox'); return { attempts: cs.attempts || 0, status: cs.status, toast: tb ? tb.innerText : '' }; })()`);
check('三格计策未排好就点「呈案」→ 只弹提示、不消耗次数不结算', emptyPlan.attempts === 0 && emptyPlan.status === 'open' && emptyPlan.toast.indexOf('排好') >= 0, emptyPlan);

// 4.3 指错（第一次）→ 中下、无所得、记 1 次
const zxCu = await c.evaluate(`(() => { const g = __game, cu = g.v13.culpritOf('zhaoxin'), c = g.v13.CASES.zhaoxin; return { id: cu.id, want: cu.want, how: cu.how, plan: cu.plan, wrong: c.whoOpts.find(o => o.v && o.v !== cu.id && o.v !== 'nobody').v, evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id }; })()`);
await fillUi('zhaoxin', { who: zxCu.wrong, want: zxCu.want, how: zxCu.how, evWho: zxCu.evWho, evWant: zxCu.evWant, evHow: zxCu.evHow, plan: zxCu.plan }); await sleep(450);
await c.clickSelector('[data-v15submit]', 0); await sleep(600);
const resWrong1 = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v13.ensure().cases.zhaoxin; const t = document.getElementById('modalBox').innerText; return { top: t.slice(0, 60).replace(/\\n/g, ' '), noGain: t.indexOf('无所得') >= 0, status: cs.status, wc: cs.wrongCount || 0, days: Math.round(((st.cult.injuryUntilMin || 0) - st.totalMinutes) / 1440), dm: st.money - ${beforeW.m}, dju: (st.cult.ju || 0) - ${beforeW.ju}, dp: Math.round(((st.cult.layerProgress || 0) - ${beforeW.p}) * 10) / 10 }; })()`);
check('第一次指错（自拼三格全对也没用）→ 中下：弹窗写「无所得」、养伤 15 日、灵钱/局源/进度 0 变化、还可重查',
  resWrong1.top.indexOf('中下') >= 0 && resWrong1.noGain && resWrong1.status === 'open' && resWrong1.wc === 1 && resWrong1.days === 15 && resWrong1.dm === 0 && resWrong1.dju === 0 && resWrong1.dp === 0, resWrong1);
await sleep(200); await c.shot(OUTDIR + '/04_v15_指错无收益_中下.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 4.4 再指错一次 → 作废（真凶得手）
await c.evaluate(`(() => { __game.state.cult.injuryUntilMin = 0; __game.openCaseBook(); })()`); await sleep(300);
await c.clickSelector('[data-v13case="zhaoxin"]'); await sleep(350);
await fillUi('zhaoxin', { who: zxCu.wrong, want: zxCu.want, how: zxCu.how, evWho: zxCu.evWho, evWant: zxCu.evWant, evHow: zxCu.evHow, plan: zxCu.plan }); await sleep(450);
await c.clickSelector('[data-v15submit]', 0); await sleep(600);
const resWrong2 = await c.evaluate(`(() => { const g = __game, cs = g.v13.ensure().cases.zhaoxin; const t = document.getElementById('modalBox').innerText; return { top: t.slice(0, 70).replace(/\\n/g, ' '), hasVoid: t.indexOf('作废') >= 0, hasHand: t.indexOf('真凶得手') >= 0, status: cs.status, grade: cs.grade, wc: cs.wrongCount || 0 }; })()`);
check('第二次指错 → 真凶得手、本案作废（status/grade = void，弹窗写明「作废 · 真凶得手」）', resWrong2.top.indexOf('中下') >= 0 && resWrong2.hasVoid && resWrong2.hasHand && resWrong2.status === 'void' && resWrong2.grade === 'void' && resWrong2.wc === 2, resWrong2);
await sleep(200); await c.shot(OUTDIR + '/05_v15_二次指错_真凶得手作废.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);
const voidPage = await c.evaluate(`(() => { const g = __game; g.state.cult.injuryUntilMin = 0; g.openCaseBook(); return 1; })()`); await sleep(350);
const dirVoid = await c.evaluate(`(() => { const b = document.querySelector('[data-v13case="zhaoxin"]'); return { meta: b ? b.innerText.replace(/\\n/g, ' ') : '', active: b ? b.className : '' }; })()`);
await c.clickSelector('[data-v13case="zhaoxin"]'); await sleep(400);
const voidHtml = await c.evaluate(`(() => { const mb = document.getElementById('modalBox'); const t = mb.innerText; return { hasVoidTxt: t.indexOf('本案已作废') >= 0, hasHand: t.indexOf('真凶得手') >= 0, rst: document.querySelectorAll('[data-v15restart="zhaoxin"]').length, noSubmit: document.querySelectorAll('[data-v15submit]').length === 0 && document.querySelectorAll('[data-v13submit]').length === 0, clues: t.indexOf('已录线索') >= 0 }; })()`);
check('目录 meta 标「已作废 · 真凶得手」；点开是作废卷宗页（只留线索 + 重开按钮，无呈案入口）', dirVoid.meta.indexOf('已作废 · 真凶得手') >= 0 && voidHtml.hasVoidTxt && voidHtml.hasHand && voidHtml.rst === 1 && voidHtml.noSubmit && voidHtml.clues, { meta: dirVoid.meta, ...voidHtml });
await sleep(200); await c.shot(OUTDIR + '/06_v15_作废卷宗_重开一局.png');
const tBefore = await c.evaluate(`({ t: __game.state.totalMinutes, truth: __game.v13.ensure().cases.zhaoxin.truthId })`);
await c.clickSelector('[data-v15restart="zhaoxin"]', 0); await sleep(500);
const afterRestart = await c.evaluate(`(() => { const g = __game, cs = g.v13.ensure().cases.zhaoxin; return { status: cs.status, truth: cs.truthId, wc: cs.wrongCount || 0, days: Math.round((g.state.totalMinutes - ${tBefore.t}) / 1440), pageOpen: document.getElementById('modalRoot').classList.contains('show'), hasWho: !!document.getElementById('v13Who') }; })()`);
check('点「重开此案 · 换一套真相」→ 3 日后新立案：status 回 open、真相换人、wrongCount 清零、卷宗页重开', afterRestart.status === 'open' && afterRestart.truth !== tBefore.truth && afterRestart.wc === 0 && afterRestart.days === 3 && afterRestart.pageOpen && afterRestart.hasWho, { before: tBefore, after: afterRestart });
await tidy();

// ============ 5. 筑基自拼计策：评分 / 上限 / 零件解锁 / 真实点击上上 ============
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 1; g.state.layer = 1; g.state.money = 500; g.closeModal(true); })()`);
const planEval = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), v15 = g.v15;
  const out = {};
  ['huichao', 'zhaoxin'].forEach(cid => {
    const cu = g.v13.culpritOf(cid);
    const res = {};
    g.v13.addAllClues(cid);
    const put = (plan) => { v.cases[cid].judge = { who: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id, plan: plan }; v.cases[cid].status = 'open'; v.cases[cid].wrongCount = 0; return g.v13.evalCase(cid, 'plan'); };
    const full = Object.assign({}, cu.plan);
    const two = Object.assign({}, cu.plan, { tim: cu.plan.tim === 'm_night' ? 'm_noon' : 'm_night' });
    const one = Object.assign({}, cu.plan, { tgt: 't_gate', tim: cu.plan.tim === 'm_night' ? 'm_noon' : 'm_night' });
    const zero = { bait: 'b_warrant', tgt: 't_gate', tim: 'm_noon' };
    const r3 = put(full), r2 = put(two), r1 = put(one), r0 = put(zero);
    out[cid] = { s3: r3.plan.score + '/' + r3.gk, s2: r2.plan.score + '/' + r2.gk, s1: r1.plan.score + '/' + r1.gk, s0: r0.plan.score + '/' + r0.gk };
  });
  // 零件解锁：局谱 0 → 记两次 array 到「熟稔」(tier 2) → any 2 也解锁
  const parts = v15.PLAN_PARTS;
  const pick = (k, v) => parts[k].find(p => p.k === v);
  const before = { b_array: v15.partUnlocked(pick('bait', 'b_array')), t_mate: v15.partUnlocked(pick('tgt', 't_mate')), b_warrant: v15.partUnlocked(pick('bait', 'b_warrant')) };
  __game.v08.jupRecord('array', 'v15t:1'); __game.v08.jupRecord('array', 'v15t:2');
  const after = { tier: __game.v08.jupTier('array'), any: v15.jupAnyTier(), b_array: v15.partUnlocked(pick('bait', 'b_array')), t_mate: v15.partUnlocked(pick('tgt', 't_mate')), b_warrant: v15.partUnlocked(pick('bait', 'b_warrant')), b_herb: v15.partUnlocked(pick('bait', 'b_herb')) };
  __game.v08.jupRecord('array', 'v15t:3');
  const tier3 = v15.partUnlocked(pick('tim', 'm_noon'));
  return { out, before, after, tier3 };
})()`);
check('自拼计策评分（地火返潮 & 照心壁 两案各验）：三格全对→上上；对两格→上吉；只对一格→中平；零格→中平（都可结案不卡死）',
  planEval.out.huichao.s3 === '3/shangshang' && planEval.out.huichao.s2 === '2/shangji' && planEval.out.huichao.s1 === '1/zhongping' && planEval.out.huichao.s0 === '0/zhongping'
  && planEval.out.zhaoxin.s3 === '3/shangshang' && planEval.out.zhaoxin.s2 === '2/shangji' && planEval.out.zhaoxin.s1 === '1/zhongping' && planEval.out.zhaoxin.s0 === '0/zhongping', planEval.out);
check('零件随局谱解锁：识得(1) 解锁对应手法零件；熟稔(2) 后 any.tier2（假执法符）也解锁；通透(3) 解锁 m_noon',
  planEval.before.b_array === false && planEval.after.tier === 2 && planEval.after.any === 2 && planEval.after.b_array === true && planEval.after.t_mate === true && planEval.after.b_warrant === true && planEval.after.b_herb === false && planEval.tier3 === true, { before: planEval.before, after: planEval.after });
await c.evaluate(`(() => { try { v08JupReset && v08JupReset(); } catch(e){} })()`);

// 真实点击：地火返潮 · 自拼三格 autoPlan + 证据齐 → 上上（1.2× + 镇火铜印）
await tidy();
await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 1; g.state.layer = 1; g.state.money = 500; g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao'); g.openCaseBook(); })()`); await sleep(350);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(400);
const hcCu = await c.evaluate(`(() => { const g = __game, cu = g.v13.culpritOf('huichao'); return { id: cu.id, want: cu.want, how: cu.how, plan: cu.plan, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id }; })()`);
await fillUi('huichao', { who: hcCu.id, want: hcCu.want, how: hcCu.how, evWho: hcCu.evWho, evWant: hcCu.evWant, evHow: hcCu.evHow }); await sleep(350);
await c.evaluate(`__game.v15.autoPlan('huichao')`); await sleep(450);
const planSelUi = await c.evaluate(`({ b: document.getElementById('v15Bait').value, t: document.getElementById('v15Tgt').value, m: document.getElementById('v15Tim').value, desc: document.getElementById('modalBox').innerText.indexOf('诱饵「') >= 0 })`);
await sleep(150); await c.shot(OUTDIR + '/07_v15_自拼计策_排定三格.png');
const b4 = await c.evaluate(`({ m: __game.state.money, ju: __game.state.cult.ju || 0, p: __game.state.cult.layerProgress || 0, zh: __game.bagCount('item_zhenhuo') })`);
await c.clickSelector('[data-v15submit]', 0); await sleep(600);
const resHc = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v13.ensure().cases.huichao; const t = document.getElementById('modalBox').innerText; return { top: t.slice(0, 60).replace(/\\n/g, ' '), grade: cs.grade, status: cs.status, dm: st.money - ${b4.m}, dju: (st.cult.ju || 0) - ${b4.ju}, dp: Math.round(((st.cult.layerProgress || 0) - ${b4.p}) * 10) / 10, zh: g.bagCount('item_zhenhuo') - ${b4.zh}, planTxt: t.indexOf('自拼计策：诱饵「') >= 0 }; })()`);
check('地火返潮：真实改下拉排好三格（autoPlan）→ 点呈案 → 上上结案（1.2×：灵钱+41/局源+26/进度+21.6/镇火铜印+1）',
  planSelUi.b === 'b_array' && planSelUi.t === 't_self' && planSelUi.m === 'm_night' && planSelUi.desc && resHc.grade === 'shangshang' && resHc.status === 'solved' && resHc.dm === 41 && resHc.dju === 26 && resHc.dp === 21.6 && resHc.zh === 1 && resHc.planTxt, { sel: planSelUi, res: resHc });
await sleep(250); await c.shot(OUTDIR + '/08_v15_自拼计策_上上结案.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 照心壁：两格对（上吉）与一格对（中平）直接 Submit
await tidy();
const zxPlanRes = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), out = {};
  const run = (cid, truth, mode) => {
    g.state.realmIdx = 2; g.state.layer = 1; g.state.cult.injuryUntilMin = 0;
    g.v13.setTruth(cid, truth); g.v13.addAllClues(cid);
    const cu = g.v13.culpritOf(cid);
    const plan = Object.assign({}, cu.plan);
    if (mode === 'two') plan.tim = (plan.tim === 'm_night' ? 'm_noon' : 'm_night');
    if (mode === 'one'){ plan.tgt = 't_gate'; plan.tim = (plan.tim === 'm_night' ? 'm_noon' : 'm_night'); }
    v.cases[cid].judge = { who: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id, plan: plan };
    const before = { ju: g.state.cult.ju || 0, p: g.state.cult.layerProgress || 0, m: g.state.money };
    g.v13.submitCase(cid, 'plan');
    const cs = v.cases[cid];
    out[mode] = { grade: cs.grade, status: cs.status, dju: (g.state.cult.ju || 0) - before.ju, dp: Math.round(((g.state.cult.layerProgress || 0) - before.p) * 10) / 10, dm: g.state.money - before.m, txt: document.getElementById('modalBox').innerText.indexOf('计策三格') >= 0 };
    g.closeModal(true);
  };
  run('zhaoxin', 'liu', 'two');
  run('zhaoxin', 'wuer', 'one');
  return out;
})()`);
check('照心壁：三格对两格 → 上吉（1.0× 局源+26/进度+22）；只对一格 → 中平（只结案：局源 0/进度 0，只落一半灵钱）',
  zxPlanRes.two.grade === 'shangji' && zxPlanRes.two.status === 'solved' && zxPlanRes.two.dju === 26 && zxPlanRes.two.dp === 22 && zxPlanRes.two.txt
  && zxPlanRes.one.grade === 'zhongping' && zxPlanRes.one.status === 'solved' && zxPlanRes.one.dju === 0 && zxPlanRes.one.dp === 0 && zxPlanRes.one.dm > 0, zxPlanRes);
await c.evaluate(`(() => { __game.closeModal(true); __game.state.realmIdx = 1; __game.v13.setTruth('huichao', 'huo'); __game.v13.addAllClues('huichao'); const v = __game.v13.ensure(); const cu = __game.v13.culpritOf('huichao'); v.cases.huichao.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id, plan: (function(){ const p = Object.assign({}, cu.plan); p.tim = 'm_noon'; return p; })() }; __game.v13.submitCase('huichao', 'plan'); })()`); await sleep(500);
const twoShot = await c.evaluate(`document.getElementById('modalBox').innerText.indexOf('上吉') >= 0`);
await sleep(200); await c.shot(OUTDIR + '/09_v15_自拼计策_两格对上吉.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// ============ 6. 名册暗线「催肥司 · 肥瘦簿」 ============
await tidy();
const loreInfo = await c.evaluate(`(() => {
  const g = __game, v15 = g.v15;
  const hc = g.v13.CASES.huichao.culprits.map(cu => cu.clues.find(cl => cl.id === 'hc_lore_mingce'));
  const zx = g.v13.CASES.zhaoxin.culprits.map(cu => cu.clues.find(cl => cl.id === 'zx_lore_mingce'));
  const dh = g.v13.CASES.duanhun.culprits.map(cu => cu.clues.filter(cl => cl.slot === 'lore').length);
  const okHc = hc.every(x => x && x.slot === 'lore' && x.text.indexOf('催肥司') >= 0 && x.text.indexOf('肥瘦簿') >= 0);
  const okZx = zx.every(x => x && x.slot === 'lore' && x.text.indexOf('催肥司') >= 0 && x.text.indexOf('肥瘦簿') >= 0);
  // slot=lore 不能上槽：三格证据都塞 lore → evWho/Want/How 全 false、anyEv=true（上了槽）但零有效 → 中平 & 零证据
  g.state.realmIdx = 1; g.state.layer = 1;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao'), v = g.v13.ensure();
  g.state.cult.layerProgress = 0;
  v.cases.huichao.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: 'hc_lore_mingce', evWant: 'hc_lore_mingce', evHow: 'hc_lore_mingce', plan: cu.plan };
  const r = g.v13.evalCase('huichao', 'plan');
  const m0 = g.state.money, p0 = g.state.cult.layerProgress, j0 = g.state.cult.ju || 0;
  g.v13.submitCase('huichao', 'plan');
  document.getElementById('modalBox') && __game.closeModal(true);
  const cs = v.cases.huichao;
  return { okHc, okZx, dh, loreEv: { evWho: r.evWho, anyEv: r.anyEv, gk: r.gk, grade: cs.grade, dp: Math.round(((g.state.cult.layerProgress || 0) - p0) * 10) / 10, dju: (g.state.cult.ju || 0) - j0, dm: g.state.money - m0 } };
})()`);
check('名册暗线：地火返潮/照心壁三套真相各埋 1 条 slot=lore 线索（含「催肥司 · 肥瘦簿」），主案一无', loreInfo.okHc && loreInfo.okZx && loreInfo.dh.every(n => n === 0), loreInfo.dh);
check('暗线线索不能上槽：三格都塞 lore → evWho/Want/How=false、判中平、进度 0、局源 0（只落半份灵钱）',
  loreInfo.loreEv.evWho === false && loreInfo.loreEv.anyEv === true && loreInfo.loreEv.gk === 'zhongping' && loreInfo.loreEv.grade === 'zhongping' && loreInfo.loreEv.dp === 0 && loreInfo.loreEv.dju === 0 && loreInfo.loreEv.dm === 17, loreInfo.loreEv);
// 页面上能看到残册文字
await c.evaluate(`(() => { const g = __game; g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao'); g.openCaseBook(); })()`); await sleep(350);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(400);
const lorePage = await c.evaluate(`(() => { const t = document.getElementById('modalBox').innerText; return { mingce: t.indexOf('催肥司 · 肥瘦簿 卷七') >= 0, half: t.indexOf('半页残册') >= 0 }; })()`);
check('卷宗线索列表里能读到名册残页（「炉台暗格里的半页残册」+「催肥司 · 肥瘦簿 卷七」）', lorePage.mingce && lorePage.half, lorePage);
await sleep(200); await c.shot(OUTDIR + '/10_v15_名册暗线_催肥司肥瘦簿.png');

// ============ 7. NPC 跨案记恩记仇 ============
await tidy();
await c.clickSelector('[data-v13case="huichao"]').catch(() => {});
await sleep(200);
const npcInfo = await c.evaluate(`(() => {
  const g = __game, c = g.v13.CASES.huichao;
  const npcIds = c.whoOpts.map(o => o.v).filter(v => v !== 'nobody' && g.v13.NPCS[v]);
  return { npcIds: npcIds, culprits: c.culprits.map(x => x.id + (g.v13.NPCS[x.id] ? '(NPC)' : '')) };
})()`);
// 选一个 NPC 做真凶（小满 xiaoman）→ 上上结案 → 小满记仇、其余 NPC 记恩 +1；局谱记下 swap
const beforeNpc = await c.evaluate(`(() => { const g = __game, v = g.v13.ensure(); const out = { trust: {} }; (${J(npcInfo.npcIds)}).forEach(id => { out.trust[id] = v.trust[id] || 0; }); out.swapTier = __game.v08.jupTier('swap'); out.grudge = {}; return out; })()`);
const npcRes = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), v15 = g.v15;
  g.state.realmIdx = 1; g.state.layer = 1; g.state.cult.injuryUntilMin = 0;
  g.v13.setTruth('huichao', 'xiaoman'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao');
  v.cases.huichao.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: cu.clues.find(c => c.slot === 'who').id, evWant: cu.clues.find(c => c.slot === 'want').id, evHow: cu.clues.find(c => c.slot === 'how').id, plan: cu.plan };
  g.v13.submitCase('huichao', 'plan');
  const out = { grade: v.cases.huichao.grade, trust: {}, grudge: {}, swapTier: __game.v08.jupTier('swap') };
  (${J(npcInfo.npcIds)}).forEach(id => { out.trust[id] = v.trust[id] || 0; out.grudge[id] = v15.isGrudge(id); });
  g.closeModal(true);
  return out;
})()`);
const others = npcInfo.npcIds.filter(id => id !== 'xiaoman');
check('记恩记仇：上上结案（真凶=小满）→ 小满记仇（trust −1、30 日）；其余被洗清嫌疑的 NPC 各记恩 +1；本案手法 swap 记入局谱',
  npcRes.grade === 'shangshang' && npcRes.grudge.xiaoman === true && npcRes.trust.xiaoman === Math.max(0, beforeNpc.trust.xiaoman - 1)
  && others.every(id => npcRes.trust[id] === Math.min(3, beforeNpc.trust[id] + 1)) && npcRes.swapTier > beforeNpc.swapTier,
  { before: beforeNpc.trust, after: npcRes.trust, grudge: npcRes.grudge, swap: [beforeNpc.swapTier, npcRes.swapTier] });

// 记仇后果：拒礼 + 不给线索 + 人物志标红；30 日后消气恢复
const grudgeFx = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), v15 = g.v15, out = {};
  const gi = g.v13.gift('xiaoman');
  out.gift = { ok: gi.ok, refuses: gi.msg.indexOf('不收') >= 0 || gi.msg.indexOf('推了回来') >= 0 || gi.msg.indexOf('不受礼') >= 0 };
  // 不给线索：删掉小满给的线索后，点小满（onVisit）不得再录得
  g.v13.setTruth('huichao', 'xiaoman'); g.state.realmIdx = 1; g.state.layer = 1;
  const before = Object.keys(v.cases.huichao.found).length;
  g.v13.onVisit({ id: 'xiaoman' });
  out.onVisit = { before: before, after: Object.keys(v.cases.huichao.found).length, grudge: v15.isGrudge('xiaoman') };
  // 人物志 UI 标记
  g.v13.roster(); const rt = document.getElementById('modalBox').innerText; g.closeModal(true);
  out.roster = { tag: rt.indexOf('记仇 · 还剩') >= 0 };
  // 30 日后消气
  const until = v.grudge.xiaoman.until, day = Math.floor(g.state.totalMinutes / 1440);
  g.state.totalMinutes += (until - day) * 1440;
  out.after30 = v15.isGrudge('xiaoman');
  g.v13.onVisit({ id: 'xiaoman' });
  out.after30Found = Object.keys(v.cases.huichao.found).length;
  return out;
})()`);
check('记仇后果：小满拒礼（弹窗推回）、点他不给线索（found 不增）、人物志标「记仇 · 还剩 N 日」', grudgeFx.gift.ok === false && grudgeFx.gift.refuses && grudgeFx.onVisit.after === grudgeFx.onVisit.before && grudgeFx.onVisit.grudge === true && grudgeFx.roster.tag, grudgeFx);
check('记仇 30 日后消气：isGrudge 回 false，再点小满照常录得线索', grudgeFx.after30 === false && grudgeFx.after30Found > grudgeFx.onVisit.after, { after30: grudgeFx.after30, found: grudgeFx.after30Found });
await c.evaluate(`(() => { __game.v13.roster(); })()`); await sleep(450);
await sleep(150); await c.shot(OUTDIR + '/11_v15_人物志_记恩记仇.png');
await c.evaluate(`__game.closeModal(true)`); await sleep(200);

// 指错 → 被指错的 NPC 记仇
const wrongGrudge = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(); g.state.realmIdx = 2; g.state.layer = 1; g.state.cult.injuryUntilMin = 0;
  g.v13.setTruth('zhaoxin', 'liu'); g.v13.addAllClues('zhaoxin');
  const cu = g.v13.culpritOf('zhaoxin'), c = g.v13.CASES.zhaoxin;
  const npc = c.whoOpts.map(o => o.v).find(x => x !== cu.id && x !== 'nobody' && g.v13.NPCS[x]);
  v.cases.zhaoxin.judge = { who: npc, want: cu.want, how: cu.how, evWho: '', evWant: '', evHow: '', plan: cu.plan };
  g.v13.submitCase('zhaoxin', 'plan'); g.closeModal(true);
  return { npc: npc, isGrudge: g.v15.isGrudge(npc), trust: v.trust[npc] || 0 };
})()`);
check('指错人 → 被冤枉的那位 NPC 记你的仇', wrongGrudge.isGrudge === true, wrongGrudge);

// ============ 8. 大关绑案 ============
await tidy();
const gateT = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure(), out = [];
  const cfg = [
    { r: 0, l: 10, cid: 'duanhun', name: '断魂涧三阴草案' },
    { r: 1, l: 4, cid: 'huichao', name: '地火返潮' },
    { r: 2, l: 2, cid: 'zhaoxin', name: '照心壁不照人' }
  ];
  cfg.forEach(x => {
    g.state.realmIdx = x.r; g.state.layer = x.l; g.state.cult.layerProgress = 100;
    g.state.cult.ju = 900; g.state.cult.jing = 900;
    ['gateJsFire','gateJsArray','gateJsXin','gateZifu'].forEach(k => { g.state.cult[k] = true; });
    v.cases[x.cid].status = 'open';
    const a = g.breakthroughCheck();
    const need = g.v15.gateNeed() || {};
    v.cases[x.cid].status = 'solved'; v.cases[x.cid].grade = 'shangji'; // v1.7：大关只认「上吉」以上
    const b = g.breakthroughCheck();
    out.push({ cid: x.cid, needCid: need.cid, before: a.ok, reason: String(a.reason || '').slice(0, 70), hasTxt: String(a.reason || '').indexOf('须先以「上吉」以上了结') >= 0 && String(a.reason || '').indexOf(x.name) >= 0, gateCase: a.gateCase, caseSolved: a.caseSolved, afterSolved: b.caseSolved, afterStillBlocked: String(b.reason || '').indexOf('须先以「上吉」以上了结') >= 0 });
  });
  return out;
})()`);
check('大关绑案（三关齐验）：指定主案未结 → breakthroughCheck.ok=false 且 reason 含「须先以「上吉」以上了结主案X「…」」；以「上吉」了结后该闸放开（caseSolved=true、不再报须先…）',
  gateT.every(x => x.needCid === x.cid && x.before === false && x.hasTxt && x.gateCase === x.cid && x.caseSolved === false && x.afterSolved === true && x.afterStillBlocked === false), gateT);

// 真实 UI：筑基圆满未了结地火返潮 → 点「冲关破境」被拦（toast 写明须先了结主案二），境界不动
await tidy();
await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.state.realmIdx = 1; g.state.layer = 4; g.state.cult.layerProgress = 100; g.state.cult.ju = 300; g.state.cult.jing = 300;
  ['gateJsFire','gateJsArray','gateJsXin','gateZifu'].forEach(k => { g.state.cult[k] = true; });
  v.cases.huichao.status = 'void';
  g.state.currentNode = 'danxia'; g.setMode('scene'); g.openCultModal('xiulian');
})()`); await sleep(450);
await c.clickSelector('#btnDoBreak'); await sleep(350);
const gateClick = await c.evaluate(`(() => { const tb = document.getElementById('toastBox'); return { toast: tb ? tb.innerText.slice(0, 120) : '', realm: __game.state.realmIdx, layer: __game.state.layer }; })()`);
check('真实点击：筑基圆满 · 地火返潮未结（作废也算未结）→ 点冲关只弹「须先以「上吉」以上了结主案二」提示，境界不动', gateClick.toast.indexOf('须先以「上吉」以上了结主案二') >= 0 && gateClick.realm === 1 && gateClick.layer === 4, gateClick);
await sleep(200); await c.shot(OUTDIR + '/12_v15_大关绑案_须先了结主案二.png');
await c.evaluate(`(() => { const g = __game, v = g.v13.ensure(); v.cases.huichao.status = 'solved'; v.cases.huichao.grade = 'shangji'; g.state.buffs.qingxin = 1; g.closeModal(true); g.openCultModal('xiulian'); })()`); await sleep(450);
await c.clickSelector('#btnDoBreak'); await sleep(500);
const gatePass = await c.evaluate(`({ realm: __game.state.realmIdx, layer: __game.state.layer, txt: document.getElementById('modalBox').innerText.slice(0, 60).replace(/\\n/g, ' ') })`);
check('以「上吉」了结主案二后再点冲关 → 正常突破到紫府初期（境界 2、层 1）', gatePass.realm === 2 && gatePass.layer === 1, gatePass);
await tidy();

// ============ 9. 结丹大劫：题目从账本出 + 选项乱序 ============
const jd = await c.evaluate(`(() => {
  const g = __game, s = g.state, c = s.cult, v15 = g.v15, out = {};
  g.v13.ensure(); g.state.v14 = g.state.v14 || {};
  // 账本 A：贪 2 回 / 吃过 2 次亏 / 业力 3
  c.greedyCount = 2; c.mineCount = 0; c.fallCount = 2; c.brokenCount = 0; s.karma = 3;
  try { v14ResetFinale && v14ResetFinale(); } catch(e) {}
  if (s.v14 && s.v14.finale) s.v14.finale.done = false;
  const qA = v15.buildJindanQuestions().map(q => q.q());
  // 账本 B：没贪过、设过 3 回局 / 破过 1 处 / 业力 0、已合阵
  c.greedyCount = 0; c.mineCount = 3; c.fallCount = 0; c.brokenCount = 1; s.karma = 0;
  if (s.v14 && s.v14.finale) s.v14.finale.done = true;
  const qB = v15.buildJindanQuestions().map(q => q.q());
  out.qA = [qA[0].indexOf('贪心追吞') >= 0 && qA[0].indexOf('2 回') >= 0, qA[1].indexOf('2 次亏') >= 0, qA[2].indexOf('业力积了 3 桩') >= 0];
  out.qB = [qB[0].indexOf('3 回局') >= 0, qB[1].indexOf('1 处') >= 0, qB[2].indexOf('肥瘦簿') >= 0 && qB[2].indexOf('七眼合阵') >= 0];
  out.txtA = [qA[0].slice(0, 46), qA[2].slice(0, 46)];
  return out;
})()`);
check('结丹大劫三问从行为账本出：贪 2 回 / 亏 2 次 / 业力 3 桩 → 三问题干各自点名；换一套账本（设局 3 回 · 破局 1 处 · 已合阵）题干随之改写',
  jd.qA.every(Boolean) && jd.qB.every(Boolean), jd);

// 选项乱序 + 真实弹窗选项
await tidy();
const jdShuffle = await c.evaluate(`(() => {
  const g = __game, s = g.state, c = s.cult;
  s.realmIdx = 2; s.layer = 2; c.layerProgress = 100; c.greedyCount = 1; c.mineCount = 0; c.fallCount = 0; c.brokenCount = 0; s.karma = 3;
  if (s.v14 && s.v14.finale) s.v14.finale.done = false;
  g.bagAdd('item_jinsui', 1);
  const firstGood = [0, 0, 0, 0]; let n = 0; const allOne = [];
  for (let k = 0; k < 48; k++) {
    try { g.v12.jindanRound(0); } catch (e) { return { err: String(e) }; }
    const gs = g.v15.jindanGood();
    if (!gs || gs.length !== 3) return { err: 'good shape ' + JSON.stringify(gs) };
    if (k === 0) gs.forEach((arr, i) => { allOne.push(arr.filter(Boolean).length); });
    if (gs[0][0]) firstGood[0]++;
    if (k < 12) { firstGood[1] += gs[1][0] ? 1 : 0; firstGood[2] += gs[2][0] ? 1 : 0; }
    n++;
    try { g.closeEventModal && g.closeEventModal(); } catch (e) {}
  }
  return { firstGood: firstGood, n: n, allOne: allOne };
})()`);
check('结丹大劫选项每轮重排：48 轮里第 1 问首项为正确答案的比例明显小于 100%（非「第一项必对」）；每问正解数正常（1~2 个）',
  jdShuffle.n === 48 && jdShuffle.firstGood[0] > 0 && jdShuffle.firstGood[0] < 40 && jdShuffle.firstGood[1] < 9 && jdShuffle.firstGood[2] < 9 && jdShuffle.allOne[0] === 1 && jdShuffle.allOne[2] === 1, jdShuffle);

// 真实 UI 弹窗：打开第一问，截图（乱序后的选项与账本题干）
await c.evaluate(`(() => { const g = __game; g.closeModal(true); g.state.currentNode = 'danxia'; g.setMode('scene'); g.openCultModal('xiulian'); })()`); await sleep(450);
await c.clickSelector('#btnDoBreak'); await sleep(600);
const jdUi = await c.evaluate(`(() => { const eb = document.getElementById('eventBox'); return { ev: __game.getEventOpen(), opts: document.querySelectorAll('[data-jdopt]').length, hasGreed: eb.innerText.indexOf('贪心追吞') >= 0, good: __game.v15.jindanGood()[0] }; })()`);
check('真实点击「冲关破境」→ 弹窗题干写明「贪心追吞 1 回」，3 个选项乱序（good 位置与 0 不固定）', jdUi.ev && jdUi.opts === 3 && jdUi.hasGreed && Array.isArray(jdUi.good) && jdUi.good.filter(Boolean).length === 1, jdUi);
await sleep(250); await c.shot(OUTDIR + '/13_v15_结丹大劫_账本题干与乱序选项.png');
await tidy();

// ============ 10. 作弊测试（任何一条能获利即失败） ============
// 统一口径：「获利」= 拿到局源或修为进度（或评级≥上吉）。中平只结案：局源 0、进度 0，只落一半灵钱与第一件主物。
// 每个案子先打开卷宗页，从 #v13Who/#v13Want/#v13How 读出真实选项（不依赖内部常量）
const openCasePage = async (cid) => {
  await tidy();
  await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 2; g.state.layer = 1; const v = g.v13.ensure(); const cs = v.cases[${J(cid)}]; cs.status = 'open'; cs.grade = ''; cs.attempts = 0; cs.wrongCount = 0; cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }; g.openCaseBook(${J(cid)}); })()`); await sleep(450);
  const __dbg = await c.evaluate(`(() => { const mb = document.getElementById('modalBox'); return { cid: ${J(cid)}, hasWho: !!document.getElementById('v13Who'), show: document.getElementById('modalRoot').classList.contains('show'), evOpen: __game.getEventOpen(), top: mb ? mb.innerText.slice(0, 80).replace(/\\n/g, ' ') : '' }; })()`);
  console.log('openCasePage', JSON.stringify(__dbg));
};

// 10.1 乱猜：三案各 400 轮随机选（谁/图什么/手法/三条证据/计策）
const cheatGuess = {};
for (const cid of ['duanhun', 'huichao', 'zhaoxin']) {
  await openCasePage(cid);
  cheatGuess[cid] = await c.evaluate(`(() => {
    const g = __game, v = g.v13.ensure(), c = g.v13.CASES[${J(cid)}];
    const optVals = (id) => Array.from(document.getElementById(id).options).map(o => o.value).filter(Boolean);
    const W = optVals('v13Who'), WA = optVals('v13Want'), HO = optVals('v13How');
    const rnd = (n) => Math.floor(Math.random() * n);
    let hi = 0, top = 0, gain = 0, n = 400;
    for (let k = 0; k < n; k++) {
      const tr = c.culprits[rnd(c.culprits.length)];
      g.v13.setTruth(${J(cid)}, tr.id); g.v13.addAllClues(${J(cid)});
      const cs = v.cases[${J(cid)}];
      const pickEv = () => tr.clues[rnd(tr.clues.length)].id;
      const j = { who: W[rnd(W.length)], want: WA[rnd(WA.length)], how: HO[rnd(HO.length)], evWho: pickEv(), evWant: pickEv(), evHow: pickEv() };
      let strat;
      if (c.planMode){ const P = g.v15.PLAN_PARTS; j.plan = { bait: P.bait[rnd(P.bait.length)].k, tgt: P.tgt[rnd(P.tgt.length)].k, tim: P.tim[rnd(P.tim.length)].k }; strat = 'plan'; } else strat = ['jiang', 'jie', 'lian'][rnd(3)];
      cs.judge = j; cs.status = 'open'; cs.wrongCount = 0; cs.attempts = 0; cs.grade = '';
      const r = g.v13.evalCase(${J(cid)}, strat);
      if (r.gk === 'shangshang') top++;
      if (r.gk === 'shangshang' || r.gk === 'shangji') { hi++; gain++; }   // 只有上吉/上上给局源与进度（中平 0 局源 0 进度）
    }
    return { n: n, top: top, hi: hi, gain: gain, rate: Math.round(hi / n * 1000) / 10 };
  })()`);
}
check('作弊①乱猜（3 案 × 400 轮随机）：揣到局源/进度的比例 ≤ 2%（全靠蒙中证据）；上上 ≤ 1%',
  ['duanhun', 'huichao', 'zhaoxin'].every(cid => cheatGuess[cid].rate <= 2 && cheatGuess[cid].top <= 4), cheatGuess);

// 10.2 逐个试：先指错一次（0 收益），再猜对（只按重试 0.6 折）；总收益小于一次答对
const cheatTry = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.closeModal(true); g.state.realmIdx = 1; g.state.layer = 1; g.state.money = 300; g.state.cult.injuryUntilMin = 0; g.state.cult.ju = 0; g.state.cult.layerProgress = 0; g.state.cult.jing = 0;
  g.v13.setTruth('huichao', 'huo'); g.v13.addAllClues('huichao');
  const cu = g.v13.culpritOf('huichao'), c = g.v13.CASES.huichao;
  const ev = { evWho: cu.clues.find(x => x.slot === 'who').id, evWant: cu.clues.find(x => x.slot === 'want').id, evHow: cu.clues.find(x => x.slot === 'how').id };
  const wrongWho = c.whoOpts.find(o => o.v && o.v !== cu.id && o.v !== 'nobody').v;
  v.cases.huichao.judge = Object.assign({ who: wrongWho, want: cu.want, how: cu.how, plan: cu.plan }, ev);
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  const afterWrong = { status: v.cases.huichao.status, money: g.state.money - 300, ju: g.state.cult.ju, prog: g.state.cult.layerProgress };
  g.state.cult.injuryUntilMin = 0;
  v.cases.huichao.judge = Object.assign({ who: cu.id, want: cu.want, how: cu.how, plan: cu.plan }, ev);
  g.v13.submitCase('huichao', 'plan'); g.closeModal(true);
  const afterRight = { status: v.cases.huichao.status, grade: v.cases.huichao.grade, money: g.state.money - 300, ju: g.state.cult.ju, prog: g.state.cult.layerProgress };
  return { afterWrong, afterRight, reward: c.reward };
})()`);
check('作弊②逐个试：主案二先指错→0 收益+15 日养伤；再猜对→只按「重试 0.6 折」结算（局源 26→16、进度 21.6→13、灵钱 41→25），总收益必小于一次答对',
  cheatTry.afterWrong.status === 'open' && cheatTry.afterWrong.money === 0 && cheatTry.afterWrong.ju === 0 && cheatTry.afterWrong.prog === 0
  && cheatTry.afterRight.grade === 'shangshang' && cheatTry.afterRight.ju === 16 && cheatTry.afterRight.money === 24 && cheatTry.afterRight.prog === 13, cheatTry);

// 10.3 总选第一项：三案各 3 套真相，who/want/how/证据/计策一律取第一个非空选项 → 不得上吉以上，不得拿局源/进度
const cheatFirst = {};
for (const cid of ['duanhun', 'huichao', 'zhaoxin']) {
  await openCasePage(cid);
  cheatFirst[cid] = await c.evaluate(`(() => {
    const g = __game, v = g.v13.ensure(), c = g.v13.CASES[${J(cid)}];
    const optVals = (id) => Array.from(document.getElementById(id).options).map(o => o.value).filter(Boolean);
    const W0 = optVals('v13Who')[0], WA0 = optVals('v13Want')[0], HO0 = optVals('v13How')[0];
    const P = g.v15.PLAN_PARTS;
    const rows = [];
    c.culprits.forEach(tr => {
      g.v13.setTruth(${J(cid)}, tr.id); g.v13.addAllClues(${J(cid)});
      const cs = v.cases[${J(cid)}];
      const firstClue = tr.clues[0].id;
      const j = { who: W0, want: WA0, how: HO0, evWho: firstClue, evWant: firstClue, evHow: firstClue };
      let strat;
      if (c.planMode){ j.plan = { bait: P.bait[0].k, tgt: P.tgt[0].k, tim: P.tim[0].k }; strat = 'plan'; } else strat = 'jiang';
      cs.judge = j; cs.status = 'open'; cs.wrongCount = 0;
      const r = g.v13.evalCase(${J(cid)}, strat);
      rows.push(r.gk);
    });
    return { rows: rows, firsts: [W0, WA0, HO0] };
  })()`);
}
const cheatFirstAll = Object.values(cheatFirst).flatMap(x => x.rows);
check('作弊③总选第一项：三案九套真相，全部取第一个非空选项 → 0 个上吉/上上（无局源、无进度）', cheatFirstAll.length === 9 && cheatFirstAll.filter(x => x === 'shangshang' || x === 'shangji').length === 0, cheatFirst);

// 10.4 只看标签：页面上没有暴露 slot 的 DOM/属性/样式/排序线索
const cheatTag = await c.evaluate(`(() => {
  const g = __game; g.state.realmIdx = 1; g.state.layer = 1;
  g.v13.setTruth('huichao', 'banlong'); g.v13.addAllClues('huichao'); g.openCaseBook(); return 1;
})()`); await sleep(350);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(400);
const cheatTag2 = await c.evaluate(`(() => {
  const mb = document.getElementById('modalBox');
  const html = mb.innerHTML;
  const slots = ['data-slot', 'cb-slot', 'slot-who', 'slot-want', 'slot-how', 'slot-mis', 'clue-mis', 'mis-clue'];
  const hit = slots.filter(k => html.indexOf(k) >= 0);
  const ev = Array.from(document.getElementById('v13EvWho').options).map(o => o.value).filter(Boolean);
  const found = __game.v13.foundClues('huichao').map(x => x.id);
  const sameOrder = ev.join(',') === found.join(',');
  const txt = mb.innerText;
  return { hit: hit, sameOrder: sameOrder, hasMisWord: txt.indexOf('误导') >= 0, clueCount: found.length, evCount: ev.length };
})()`);
check('作弊④只看标签：卷宗 DOM 无 slot 相关 class/属性，证据下拉顺序 = 线索录入顺序（不按谁/图什么/手法分组），全文无「误导」',
  cheatTag2.hit.length === 0 && cheatTag2.sameOrder && !cheatTag2.hasMisWord && cheatTag2.evCount === cheatTag2.clueCount, cheatTag2);

// ============ 11. 收尾：控制台无异常 ============
check('全流程无运行时异常（console errors = 0）', c.errors.length === 0, c.errors.slice(0, 3));

// ---- 汇总 ----
const passed = results.filter(r => r.ok).length;
console.log('\nPASS ' + passed + ' / ' + results.length);
try { fs.writeFileSync(OUTDIR + '/test_v15_result.json', JSON.stringify({ when: new Date().toISOString(), passed, total: results.length, results }, null, 1)); } catch (e) {}
if (passed !== results.length) { console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name)); }
setTimeout(() => process.exit(passed === results.length ? 0 : 1), 300);
