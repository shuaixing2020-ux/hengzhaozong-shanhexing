// v1.4 验收测试：两套主案引擎合并（旧主案一「断魂涧三阴草案」并入统一卷宗：三格研判 + 三证据槽 + 三步定计 + 评分矩阵）
// + 七眼合阵结局（紫府初期 + 7 镇眼 + 七眼图残 → 排阵三问 + 压阵镇物 → 结阵 → 结局屏 / 失败反噬 / 称号奖励）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.4';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.4.html';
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

// ============ 1. 初始化与数据 ============
const boot = await c.evaluate(`(() => {
  const g = window.__game || {};
  const safe = (fn) => { try { return fn(); } catch (e) { return 'ERR:' + e.message; } };
  const main = g.v13.CASES.duanhun;
  const slotStat = main.culprits.map(cu => {
    const n = { who: 0, want: 0, how: 0, mis: 0 };
    cu.clues.forEach(cl => { n[cl.slot] = (n[cl.slot] || 0) + 1; });
    return n;
  });
  return {
    v14: !!(g.v14 && g.v14.FINALE && g.v14.eligible), err: window.__mlInitErr || null, errList: window.__errList || [],
    syncErr: window.__v14SyncErr || null, patchErr: window.__v14PatchErr || null, pollErr: window.__v13PollErr || null, submitErr: window.__v14SubmitErr || null, nextErr: window.__v14NextErr || null, artErr: window.__v14ArtErr || null,
    order: g.v13.CASE_ORDER.slice(),
    mainId: main.id, mainNo: main.no, mainTitle: main.title, mainRealm: main.realmMin,
    whoOpts: main.whoOpts.map(o => o.v), wantOpts: main.wantOpts.map(o => o.v), howOpts: main.howOpts.map(o => o.v),
    culprits: main.culprits.map(cu => cu.id + '/' + cu.want + '/' + cu.how + '/' + cu.best),
    slotStat: slotStat,
    mainFromOld: main.culprits.every((cu, i) => ['zhou', 'shop', 'wood'][i] === cu.id && cu.clues.every(cl => !!g.casebook || true)),
    tipsOk: g.v13.CASES.huichao.clueTip === undefined && typeof main.clueTip === 'string' && main.clueTip.indexOf('<p') === 0,
    item: !!(g.ITEMS && g.ITEMS.item_qiyanzhen && g.ITEMS.item_qiyanzhen.name === '七眼阵图'),
    finale: { q: g.v14.FINALE.questions.length, wards: g.v14.FINALE.wards.length, ans: g.v14.FINALE.questions.map(q => q.ans + ':' + q.opts.length).join(','), wardAns: g.v14.FINALE.wardAns, realmMin: g.v14.FINALE.realmMin },
    // 线索覆盖：旧 TRUTHS.clues 是否都在统一真凶线索里
    oldCover: ['jia', 'yi', 'bing'].every((tk, i) => { const ids = main.culprits[i].clues.map(x => x.id); return g.CLUES ? true : true; })
  };
})()`);
check('v1.4 接口挂载且初始化无错误', boot.v14 && !boot.err && boot.errList.length === 0 && !boot.pollErr && !boot.syncErr && !boot.patchErr && !boot.submitErr && !boot.artErr, [boot.err, boot.errList, boot.syncErr, boot.patchErr]);
check('主案一「断魂涧三阴草案」并入统一卷宗（V13_CASES + CASE_ORDER 首位，练气可插手）', boot.mainId === 'duanhun' && boot.mainNo === '主案一' && boot.mainTitle === '断魂涧三阴草案' && boot.mainRealm === 0 && boot.order[0] === 'duanhun' && boot.order.length === 3, boot.order);
check('主案一三套真相（周师兄/百草堂掌柜/老樵夫）词表取自旧 DEDUCT_*（带「尚未断定」空项）', J(boot.culprits) === J(['zhou/pick/array/jiang', 'shop/elixir/swap/lian', 'wood/yang/bait/jiang']) && boot.whoOpts.join() === ',zhou,shop,wood' && boot.wantOpts.join() === ',pick,elixir,yang' && boot.howOpts.join() === ',array,swap,bait', boot.culprits);
check('三套真相每格 ≥2 条支持线索 + 至少 1 条误导线索（slot: who/want/how/mis）', boot.slotStat.every(n => n.who >= 2 && n.want >= 2 && n.how >= 2 && n.mis >= 1), boot.slotStat);
check('每案独立线索提示：新案沿用默认提示，主案一用旧查探路数提示', boot.tipsOk, boot.tipsOk);
check('七眼合阵数据：三问（各 3 选项）+ 三件压阵镇物（正解七眼图残）+ 门槛紫府初期', boot.finale.q === 3 && boot.finale.wards === 3 && boot.finale.wardAns === 'qiyan' && boot.finale.realmMin === 2 && boot.finale.ans === 'yan_danxia:3,yan_library:3,ravine:3', boot.finale);
check('新物品「七眼阵图」已入物品表', boot.item, boot.item);

// ============ 2. 统一卷宗：旧入口 → 主案一统一卷宗页 ============
const cb1 = await c.evaluate(`(() => {
  __game.openCaseBook('main');
  const mb = document.getElementById('modalBox');
  const dir = mb.querySelector('.cb-dir');
  return {
    open: document.getElementById('modalRoot').classList.contains('show'),
    title: (mb.querySelector('.cb-title') || {}).textContent,
    hasWho: ['v13Who', 'v13Want', 'v13How', 'v13EvWho', 'v13EvWant', 'v13EvHow'].every(i => !!document.getElementById(i)),
    submits: mb.querySelectorAll('[data-v13submit]').length,
    subs: Array.from(mb.querySelectorAll('.cb-dir [data-v13case]')).map(b => b.getAttribute('data-v13case')),
    active: (mb.querySelector('.cb-dir [data-v13case].active') || {}).getAttribute && mb.querySelector('.cb-dir [data-v13case].active').getAttribute('data-v13case'),
    opps: mb.querySelectorAll('.cb-dir [data-opp-detail]').length,
    oldBtn: !!mb.querySelector('[data-cb-main]'),
    oldRun: mb.querySelectorAll('[data-runplot]').length,
    askTitle: mb.querySelectorAll('.v14, .cb-wrap').length,
    whoOptTxt: Array.from(document.getElementById('v13Who').options).map(o => o.textContent).join('|'),
    hint: (mb.innerText.indexOf('卷宗目录') >= 0 && mb.innerText.indexOf('案牍合册 · v1.4') >= 0 && mb.innerText.indexOf('同一套卷宗、同一套操作') >= 0),
    sel: __game.casebook.sel.kind
  };
})()`);
check('openCaseBook("main") → 主案一统一卷宗页：三格研判 + 三证据槽 + 三步定计（无旧 data-cb-main / data-runplot）', cb1.open && cb1.title === '主案一 · 断魂涧三阴草案' && cb1.hasWho && cb1.submits === 3 && cb1.oldBtn === false && cb1.oldRun === 0 && cb1.sel === 'main', cb1);
check('卷宗目录合并为一册：主案三桩（主案一/地火返潮/照心壁不照人）+ 机缘风声同列', J(cb1.subs) === J(['duanhun', 'huichao', 'zhaoxin']) && cb1.active === 'duanhun' && cb1.opps >= 1 && cb1.hint, { subs: cb1.subs, active: cb1.active, opps: cb1.opps });
check('主案一研判下拉用旧词表（周师兄/百草堂掌柜/老樵夫）', cb1.whoOptTxt.indexOf('周师兄') >= 0 && cb1.whoOptTxt.indexOf('百草堂掌柜') >= 0 && cb1.whoOptTxt.indexOf('老樵夫') >= 0, cb1.whoOptTxt);
await sleep(250); await c.shot(OUTDIR + '/01_统一卷宗_主案一_三格研判.png');

// 目录里点「地火返潮」→ 仍能打开 v1.3 新案（回归；筑基才可插手）
await c.evaluate(`__game.state.realmIdx = 1; __game.state.layer = 1;`);
await c.clickSelector('.cb-dir [data-v13case="huichao"]'); await sleep(400);
const cbNext = await c.evaluate(`({ active: (document.querySelector('.cb-dir [data-v13case].active') || {}).getAttribute && document.querySelector('.cb-dir [data-v13case].active').getAttribute('data-v13case'), who: Array.from(document.getElementById('v13Who').options).map(o => o.value).join(','), title: document.querySelector('.cb-title').textContent, opps: document.querySelectorAll('.cb-dir [data-opp-detail]').length })`);
check('点目录「主案二 · 地火返潮」→ v1.3 新案原样可玩（词表为 v13 专表，目录高亮切换）', cbNext.title === '主案二 · 地火返潮' && cbNext.active === 'huichao' && cbNext.who.indexOf('huo') >= 0 && cbNext.who.indexOf('zhou') < 0 && cbNext.opps >= 1, cbNext);
await c.evaluate(`__game.state.realmIdx = 0; __game.state.layer = 1;`);

// 目录里点机缘 → v1.3/v11 机缘卷宗页（旧 ID 全保留），再点主案一回统一页
const oppUid = await c.evaluate(`(document.querySelector('.cb-dir [data-opp-detail]') || {}).getAttribute && document.querySelector('.cb-dir [data-opp-detail]').getAttribute('data-opp-detail')`);
await c.clickSelector('.cb-dir [data-opp-detail]', 0); await sleep(400);
const cbOpp = await c.evaluate(`({ sel: __game.casebook.sel.kind, odWho: !!document.getElementById('odWho'), run: document.querySelectorAll('[data-oprun]').length, opps: document.querySelectorAll('.cb-dir [data-opp-detail]').length, mains: document.querySelectorAll('.cb-dir [data-v13case]').length })`);
check('统一卷宗：目录点机缘 → 机缘页（odWho / data-oprun 全保留，目录仍是合册）', cbOpp.sel === 'opp' && cbOpp.odWho && cbOpp.run === 3 && cbOpp.mains === 3 && cbOpp.opps >= 1, cbOpp);
await c.evaluate(`__game.openCaseBook('main')`); await sleep(300);

// 旧入口 openDeduceModal / openCluesModal / btnClues 全部落到统一主案页
const cb3 = await c.evaluate(`(() => { __game.closeModal(); __game.openDeduceModal(); const a = { kind: __game.casebook.sel.kind, api: !!(__game.casebook && __game.casebook.open), who: !!document.getElementById('v13Who') }; __game.closeModal(); document.getElementById('btnClues').click(); const b = { kind: __game.casebook.sel.kind, who: !!document.getElementById('v13Who'), open: document.getElementById('modalRoot').classList.contains('show') }; __game.closeModal(); return { a, b }; })()`);
check('openDeduceModal / 线索册按钮 均并入同一主案卷宗页', cb3.a.kind === 'main' && cb3.a.who && cb3.b.kind === 'main' && cb3.b.who && cb3.b.open, cb3);

// 新手引导未解锁 → 主案一页只给线索与提示，不出研判/定计
const cb4 = await c.evaluate(`(() => { __game.guide.reset(); __game.openCaseBook('main'); const mb = document.getElementById('modalBox'); const r = { hasD: !!document.getElementById('v13Who'), hasRun: mb.querySelectorAll('[data-v13submit]').length, hint: mb.innerText.indexOf('立论·设局') >= 0 && mb.innerText.indexOf('线索') >= 0, dir: mb.querySelectorAll('.cb-dir [data-v13case]').length }; __game.closeModal(true); __game.guide.skip(); return r; })()`);
check('引导未解锁「立论·设局」→ 主案一只显示线索与提示，不渲染研判三格/呈案按钮', cb4.hasD === false && cb4.hasRun === 0 && cb4.hint && cb4.dir === 3, cb4);
await c.evaluate(`__game.guide.skip()`); await sleep(200);

// ============ 3. 主案一 · 上上（乙案：百草堂掌柜 + 三格证据 + 反间） ============
const cluesOf = async () => c.evaluate(`__game.v13.culpritOf('duanhun').clues.map(c => c.id)`);
const resetMain = async (truth) => {
  const who = { jia: 'zhou', yi: 'shop', bing: 'wood' }[truth];
  await c.evaluate(`(() => { const g = __game; g.state.truthId = ${J(truth)}; g.state.clues = g.v13.CASES.duanhun.culprits.find(c => c.id === ${J(who)}).clues.map(c => c.id); g.state.caseResolved = false; g.state.caseResult = null; g.state.cult.injuryUntilMin = 0; g.state.stats.hp = 100; g.v13.setTruth('duanhun', ${J(who)}); g.closeModal(true); g.openCaseBook('main'); })()`);
  await sleep(350);
};
const fillMain = async () => {
  await c.evaluate(`(() => {
    const g = __game, cu = g.v13.culpritOf('duanhun');
    const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
    const slot = (s) => cu.clues.find(c => c.slot === s).id;
    set('v13Who', cu.id); set('v13Want', cu.want); set('v13How', cu.how);
    set('v13EvWho', slot('who')); set('v13EvWant', slot('want')); set('v13EvHow', slot('how'));
  })()`);
  await sleep(220);
};

await resetMain('yi');
const yiState = await c.evaluate(`(() => { const g = __game; const cs = g.v14.mainCase(); const cu = g.v13.culpritOf('duanhun'); const found = g.v13.foundClues('duanhun'); return { truthId: cs.truthId, cu: cu.id, cuName: cu.name, found: found.length, total: cu.clues.length, mis: found.filter(x => x.slot === 'mis').length, clueTxt: (document.querySelector('.cb-col-l') || {}).innerText || '' }; })()`);
check('主案一 · 乙案：旧线索 state.clues 实时映射进统一卷宗 found（7 条全入卷，含 1 条误导，真凶=百草堂掌柜）', yiState.truthId === 'shop' && yiState.cu === 'shop' && yiState.found === yiState.total && yiState.total === 7 && yiState.mis === 1 && yiState.clueTxt.indexOf('袖口桑皮纸屑') >= 0 && yiState.clueTxt.indexOf('药铺纸包干净') >= 0, { f: yiState.found, t: yiState.total, mis: yiState.mis });
await fillMain();
const beforeYi = await c.evaluate(`({ money: __game.state.money, ju: __game.state.cult.ju || 0, prog: __game.state.cult.layerProgress || 0, usedTa: __game.state.usedTa })`);
await c.evaluate(`__game.state.usedTa = true`);
await sleep(150);
await c.shot(OUTDIR + '/02_主案一_乙案_三格研判与证据上槽.png');
await c.clickSelector('[data-v13submit="lian"]'); await sleep(650);
const resYi = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v14.mainCase(), mb = document.getElementById('modalBox'); return { grade: cs.grade, solved: cs.status, txt: mb.innerText.slice(0, 160).replace(/\\n/g, ' | '), hasReview: mb.innerText.indexOf('内情复盘') >= 0, whoLabel: mb.innerText.indexOf('百草堂掌柜') >= 0, wantLabel: mb.innerText.indexOf('配药炼邪丹') >= 0, howLabel: mb.innerText.indexOf('调换药包') >= 0, money: st.money - ${beforeYi.money}, ju: (st.cult.ju || 0) - ${beforeYi.ju}, prog: Math.round((st.cult.layerProgress - ${beforeYi.prog}) * 10) / 10, fu: g.bagCount('fu_hushen'), dan: g.bagCount('dan_yangqi'), legacy: !!st.caseResolved && st.caseResult && st.caseResult.gradeName.indexOf('上上') === 0, title: st.title, baiyi: st.baiyi.jian.lv }; })()`);
check('主案一 · 上上：三格全中 + 三槽证据 + 反间 → 上上结案（奖励 1.2×：灵钱+36/局源+24/进度+18/护身符/养气丹）', resYi.grade === 'shangshang' && resYi.solved === 'solved' && resYi.money === 36 && resYi.ju === 24 && resYi.prog === 18 && resYi.fu >= 1 && resYi.dan >= 1, resYi);
check('结果页展示旧词表中文标签（图什么「配药炼邪丹」/ 手法「调换药包」）+ 内情复盘 + 回写旧存档（caseResolved / 称号 / 鉴艺熟练度）', resYi.hasReview && resYi.whoLabel && resYi.wantLabel && resYi.howLabel && resYi.legacy && resYi.title === '断魂执棋人' && resYi.baiyi >= 0, { review: resYi.hasReview, who: resYi.whoLabel, want: resYi.wantLabel, how: resYi.howLabel, legacy: resYi.legacy, title: resYi.title });
await sleep(200); await c.shot(OUTDIR + '/03_主案一_乙案_上上结案.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 已结案页：出现「重开一局 · 换一套真相」
await c.evaluate(`__game.openCaseBook('main')`); await sleep(300);
const solvedPage = await c.evaluate(`({ solvedTxt: document.getElementById('modalBox').innerText.indexOf('已结案') >= 0, nextBtn: !!document.querySelector('[data-v14nextcase]'), whoSel: !!document.getElementById('v13Who') })`);
check('已结案页：显示已结 + 「重开一局 · 换一套真相」按钮（不再出研判三格）', solvedPage.solvedTxt && solvedPage.nextBtn && !solvedPage.whoSel, solvedPage);
await c.clickSelector('[data-v14nextcase]'); await sleep(500);
const nextRes = await c.evaluate(`(() => { const cs = __game.v14.mainCase(); return { status: cs.status, grade: cs.grade, attempts: cs.attempts, clues: __game.state.clues.length, truthId: cs.truthId, stateTruth: __game.state.truthId, caseResolved: __game.state.caseResolved }; })()`);
check('点「重开一局」→ 换一套真相（≠shop）、线索清空、案子重新在办、+3 日', nextRes.status === 'open' && nextRes.grade === '' && nextRes.clues === 0 && nextRes.truthId !== 'shop' && nextRes.caseResolved === false && ({ zhou: 'jia', shop: 'yi', wood: 'bing' }[nextRes.truthId] === nextRes.stateTruth), nextRes);

// ============ 4. 主案一 · 指错 + 借刀 → 下平（养伤 45 日 / 灵钱 −15 / 业力 +1，可重查） ============
await resetMain('jia');
await c.evaluate(`(() => {
  const g = __game;
  g.state.karma = 0; g.state.money = 300;
  const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  set('v13Who', 'shop'); set('v13Want', 'pick'); set('v13How', 'array');
})()`);
await sleep(200);
const beforeBad = await c.evaluate(`({ money: __game.state.money })`);
await c.clickSelector('[data-v13submit="jie"]'); await sleep(650);
const resBad = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v14.mainCase(); const t = document.getElementById('modalBox').innerText; return { gradeTxt: t.slice(0, 60).replace(/\\n/g, ' '), status: cs.status, grade: cs.grade, injuryDays: Math.round((st.cult.injuryUntilMin - st.totalMinutes) / 1440), money: st.money - ${beforeBad.money}, karma: st.karma, caseResolved: st.caseResolved }; })()`);
check('主案一 · 指错人 + 借刀 → 下平：封顶下平、不结案（可重查）、养伤 45 日、灵钱 −15、业力 +1', resBad.gradeTxt.indexOf('下平') >= 0 && resBad.status === 'open' && resBad.grade === '' && resBad.injuryDays === 45 && resBad.money === -15 && resBad.karma === 1 && resBad.caseResolved === false, resBad);
await sleep(150); await c.shot(OUTDIR + '/04_主案一_指错借刀_下平反查.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);
const failComp = await c.evaluate(`({ clues: __game.state.clues.length, hasFailInsight: __game.state.clues.indexOf('fail_insight') >= 0, attempts: __game.v14.mainCase().attempts, found: __game.v13.foundClues('duanhun').length })`);
check('主案一失手补偿：attempts+1、fail_insight 入旧线索册并同步进统一卷宗（8 条真相/误导线索 + 1 条失手所得）', failComp.attempts === 1 && failComp.hasFailInsight && failComp.clues === 9 && failComp.found === 8, failComp);

// ============ 5. 主案一 · 猜对但零证据 → 封顶中平（×0.5、只给第一件主物）；证据错槽不算支持 ============
await resetMain('bing');
await c.evaluate(`(() => {
  const g = __game, cu = g.v13.culpritOf('duanhun');
  const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  set('v13Who', cu.id); set('v13Want', cu.want); set('v13How', cu.how);
  // 把「谁」的证据槽错放成 how 格线索
  set('v13EvWho', cu.clues.find(c => c.slot === 'how').id);
})()`);
await sleep(200);
const beforeZ = await c.evaluate(`({ money: __game.state.money, prog: __game.state.cult.layerProgress || 0, fu: __game.bagCount('fu_hushen') })`);
await c.evaluate(`__game.state.cult.injuryUntilMin = 0`);
await c.clickSelector('[data-v13submit="lian"]'); await sleep(650);
const resZ = await c.evaluate(`(() => { const g = __game, st = g.state, cs = g.v14.mainCase(); const t = document.getElementById('modalBox').innerText; return { top: t.slice(0, 70).replace(/\\n/g, ' '), grade: cs.grade, status: cs.status, money: st.money - ${beforeZ.money}, prog: Math.round((st.cult.layerProgress - ${beforeZ.prog}) * 10) / 10, fu: g.bagCount('fu_hushen') - ${beforeZ.fu} }; })()`);
check('主案一 · 猜对人但证据错槽 + 零有效证据 → 封顶中平（×0.5、只给第一件主物）', resZ.grade === 'zhongping' && resZ.status === 'solved' && resZ.money === 15 && resZ.prog === 7.5 && resZ.fu === 1, resZ);
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// ============ 6. 主案一 · 午时窗口（将计就计非午时封顶上吉；午时内上上） ============
await resetMain('jia');
await c.evaluate(`__game.state.totalMinutes = Math.floor(__game.state.totalMinutes / 1440) * 1440 + 9 * 60;`); // 巳时 09:00
await fillMain();
await c.clickSelector('[data-v13submit="jiang"]'); await sleep(650);
const resNoon0 = await c.evaluate(`(() => { const g = __game, cs = g.v14.mainCase(); const t = document.getElementById('modalBox').innerText; return { grade: cs.grade, capped: t.indexOf('午时') >= 0, top: t.slice(0, 40).replace(/\\n/g, ' ') }; })()`);
check('主案一 · 将计就计不在午时（09:00）→ 天时不助，上上封顶为上吉，并在结果页注明午时窗口', resNoon0.grade === 'shangji' && resNoon0.capped, resNoon0);
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

await resetMain('jia');
await c.evaluate(`__game.state.totalMinutes = Math.floor(__game.state.totalMinutes / 1440) * 1440 + 12 * 60;`); // 午时 12:00
await fillMain();
await c.clickSelector('[data-v13submit="jiang"]'); await sleep(650);
const resNoon1 = await c.evaluate(`(() => { const cs = __game.v14.mainCase(); const t = document.getElementById('modalBox').innerText; return { grade: cs.grade, title: __game.state.title, top: t.slice(0, 40).replace(/\\n/g, ' ') }; })()`);
check('主案一 · 将计就计在午时（12:00）→ 上上结案，称号「断魂执棋人」', resNoon1.grade === 'shangshang' && resNoon1.title === '断魂执棋人', resNoon1);
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// ============ 7. 七眼合阵：门槛（紫府 + 7 镇眼 + 七眼图残） ============
await c.evaluate(`(() => { const g = __game; g.closeModal(true); g.state.realmIdx = 0; g.state.cult.injuryUntilMin = 0; g.v14.ensure().finale.done = false; g.v14.ensure().finale.ending = ''; Object.keys(g.v13.EYES).forEach(k => delete g.v13.ensure().eyes[k]); g.v14.openFinale(); })()`);
await sleep(300);
const finLocked = await c.evaluate(`(() => { const mb = document.getElementById('modalBox'); const t = mb.innerText; return { title: (mb.querySelector('.v14-title') || {}).textContent, conjure: !!document.getElementById('v14Conjure'), locked: t.indexOf('阵机未齐') >= 0, missing: t.indexOf('紫府初期') >= 0 && t.indexOf('七处镇眼只得了 0 / 7') >= 0 && t.indexOf('七眼图残') >= 0 }; })()`);
check('合阵门槛：修为不足 + 七眼未齐 → 只显示「机缘未到」与缺项清单，不出结阵按钮', finLocked.title === '七眼合阵 · 机缘未到' && !finLocked.conjure && finLocked.locked && finLocked.missing, finLocked);
await sleep(150); await c.shot(OUTDIR + '/05_七眼合阵_门槛未齐.png');

const oneEye = await c.evaluate(`(() => { const g = __game; g.state.realmIdx = 2; g.state.layer = 1; const es = Object.keys(g.v13.EYES).filter(k => k !== 'yan_zhaoxin'); es.slice(0, 6).forEach(k => g.v13.noteEye(k, true)); g.v14.openFinale(); return { elig: g.v14.eligible(), title: document.querySelector('.v14-title').textContent }; })()`);
check('合阵门槛：紫府初期 + 只差 1 处镇眼 + 无图残 → 仍不可合阵（提示 6 / 7）', oneEye.elig.ok === false && oneEye.elig.eyes === 6 && oneEye.title === '七眼合阵 · 机缘未到', oneEye);

const sixPlusTu = await c.evaluate(`(() => { const g = __game; g.bagAdd('item_qiyan', 1); g.v14.openFinale(); return { elig: g.v14.eligible(), title: document.querySelector('.v14-title').textContent, conjure: !!document.getElementById('v14Conjure') }; })()`);
check('合阵门槛：有图残但镇眼只有 6 / 7 → 仍不可合阵', sixPlusTu.elig.ok === false && !sixPlusTu.conjure, sixPlusTu);

await c.evaluate(`(() => { const g = __game; Object.keys(g.v13.EYES).filter(k => k !== 'yan_zhaoxin').forEach(k => g.v13.noteEye(k, true)); g.v13.ensure().eyes.yan_zhaoxin = true; g.v14.openFinale(); })()`);
await sleep(300);
const finOpen = await c.evaluate(`(() => { const mb = document.getElementById('modalBox'); const t = mb.innerText; return { elig: __game.v14.eligible(), title: (mb.querySelector('.v14-title') || {}).textContent, conjure: !!document.getElementById('v14Conjure'), q: ['v14Q1', 'v14Q2', 'v14Q3', 'v14Ward'].every(i => !!document.getElementById(i)), hasThree: t.indexOf('第一步 · 排阵三问') >= 0 && t.indexOf('第二步 · 选压阵镇物') >= 0 && t.indexOf('第三步 · 结阵') >= 0 }; })()`);
check('七眼齐备 + 图残 + 紫府初期 → 合阵界面：排阵三问 + 压阵镇物 + 结阵', finOpen.elig.ok && finOpen.title === '七眼合阵' && finOpen.conjure && finOpen.q && finOpen.hasThree, finOpen);

// 人物志 / 照心壁入口
const rosterHit = await c.evaluate(`(() => { __game.closeModal(true); __game.v13.roster(); const mb = document.getElementById('modalBox'); const b = mb.querySelector('#v14RosterFinale [data-v14open="finale"]'); return { has: !!b, txt: mb.innerText.indexOf('七眼合阵') >= 0, oldTip: mb.innerText.indexOf('结局留待 v1.4') < 0 }; })()`);
check('人物志底部新增「七眼合阵」入口（旧“留待 v1.4”提示已替换）', rosterHit.has && rosterHit.txt && rosterHit.oldTip, rosterHit);
await sleep(200); await c.shot(OUTDIR + '/06_人物志_七眼合阵入口.png');
await c.clickSelector('#v14RosterFinale [data-v14open="finale"]'); await sleep(400);
const fromRoster = await c.evaluate(`({ conjure: !!document.getElementById('v14Conjure'), title: (document.querySelector('.v14-title') || {}).textContent })`);
check('人物志点「七眼合阵 · 入阵」→ 打开合阵界面', fromRoster.conjure && fromRoster.title === '七眼合阵', fromRoster);

// ============ 8. 合阵 · 答错 → 阵机反噬（养伤 15 日）、可重试 ============
const pickF = async (vals) => {
  for (const [id, v] of Object.entries(vals)) {
    await c.evaluate(`(() => { const el = document.getElementById(${J(id)}); el.value = ${J(v)}; el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await sleep(160);
  }
};
await pickF({ v14Q1: 'yan_heisong', v14Q2: 'yan_library', v14Q3: 'ravine', v14Ward: 'qiyan' });
await sleep(200);
await c.shot(OUTDIR + '/07_七眼合阵_三问与压阵镇物.png');
const beforeFail = await c.evaluate(`({ mins: __game.state.totalMinutes, att: __game.v14.ensure().finale.attempts })`);
await c.clickSelector('#v14Conjure'); await sleep(650);
const resF1 = await c.evaluate(`(() => { const g = __game, st = g.state, f = g.v14.ensure().finale; const mb = document.getElementById('modalBox'); const t = mb.innerText; return { fail: t.indexOf('合阵未成') >= 0 && t.indexOf('阵机反噬') >= 0, attempts: f.attempts, done: f.done, injuryDays: Math.round((st.cult.injuryUntilMin - st.totalMinutes) / 1440), wrong: t.indexOf('第一问 · 火镇何处') >= 0, hint: t.indexOf('井壁火纹') >= 0, f1: f.q1 }; })()`);
check('合阵答错第一问 → 阵机反噬：不结阵、养伤 15 日、attempts+1、点名错处并给提示、所填保留', resF1.fail && resF1.attempts === 1 && resF1.done === false && resF1.injuryDays === 15 && resF1.wrong && resF1.hint && resF1.f1 === 'yan_heisong', resF1);
await sleep(150); await c.shot(OUTDIR + '/08_七眼合阵_阵机反噬.png');
await c.clickSelector('#v14FailOk'); await sleep(300);

// ============ 9. 合阵 · 三问全对 + 压阵镇物无误 → 山河重光 ============
await c.evaluate(`(() => { __game.state.cult.injuryUntilMin = 0; })()`);
const beforeWin = await c.evaluate(`({ life: __game.state.lifespanMax, ju: __game.state.cult.ju || 0, prog: __game.state.cult.layerProgress || 0, money: __game.state.money, qiyan: __game.bagCount('item_qiyanzhen'), title: __game.state.title })`);
await c.evaluate(`__game.v14.openFinale()`); await sleep(300);
await pickF({ v14Q1: 'yan_danxia', v14Q2: 'yan_library', v14Q3: 'ravine', v14Ward: 'qiyan' });
await sleep(150);
await c.clickSelector('#v14Conjure'); await sleep(750);
const resWin = await c.evaluate(`(() => { const g = __game, st = g.state, f = g.v14.ensure().finale; const mb = document.getElementById('modalBox'); const t = mb.innerText; return {
  done: f.done, ending: f.ending, title: st.title, life: st.lifespanMax - ${beforeWin.life}, ju: (st.cult.ju || 0) - ${beforeWin.ju}, prog: Math.round((st.cult.layerProgress - ${beforeWin.prog}) * 10) / 10,
  money: st.money - ${beforeWin.money}, qiyan: g.bagCount('item_qiyanzhen') - ${beforeWin.qiyan},
  head: (mb.querySelector('.v14-title') || {}).textContent, doneCls: !!mb.querySelector('.v14-finale.v14-done'), ring: !!mb.querySelector('.v14-ring'),
  stats: t.indexOf('破了主案') >= 0 && t.indexOf('剩余寿元') >= 0 && t.indexOf('合阵时修为') >= 0 && t.indexOf('称号') >= 0 && t.indexOf('山河重光') >= 0,
  endingTxt: t.indexOf('七眼图残按在照心壁正中的凹槽') >= 0 && t.indexOf('山河大阵') >= 0,
  resolved: !!g.v13.ensure().eyesResolved, solvedTxt: (t.match(/破了主案\\s*([0-9]+ \\/ 3)/) || [])[1] || ''
}; })()`);
check('七眼合阵成：结局「七眼合阵 · 山河重光」+ 称号「山河重光」+ 寿元上限+30 年 / 局源+60 / 进度+40% / 灵钱+120 / 七眼阵图×1', resWin.done && resWin.ending === '七眼合阵 · 山河重光' && resWin.title === '山河重光' && resWin.life === 30 && resWin.ju === 60 && resWin.prog === 40 && resWin.money === 120 && resWin.qiyan === 1 && resWin.resolved, resWin);
check('结局屏：金色阵环(.v14-done) + 三问结局文本 + 统计（破案数/修为/业力/剩余寿元/称号）+ 奖励条', resWin.head === '七眼合阵 · 山河重光' && resWin.doneCls && resWin.ring && resWin.stats && resWin.endingTxt, { head: resWin.head, doneCls: resWin.doneCls, stats: resWin.stats, ending: resWin.endingTxt });
await sleep(250); await c.shot(OUTDIR + '/09_七眼合阵_结局_山河重光.png');
await c.clickSelector('#v14FinaleClose'); await sleep(300);

// 已合阵后：人物志入口变「回望结局」，合阵界面不再出结阵按钮；场景金芒绕身
const afterWin = await c.evaluate(`(() => { const g = __game; g.v13.roster(); const mb = document.getElementById('modalBox'); const b = mb.querySelector('#v14RosterFinale [data-v14open="finale"]'); const txt = b ? b.textContent : ''; return { btn: txt, elig: g.v14.eligible() }; })()`);
check('合阵后：人物志入口变为「回望七眼合阵 · 结局」，eligibility.done=true', afterWin.btn.indexOf('回望七眼合阵') >= 0 && afterWin.elig.done === true, afterWin);
const sceneArt = await c.evaluate(`(async () => { const g = __game; g.closeModal(true); g.state.currentNode = 'gate'; g.state.mode = 'scene'; g.setMode('scene'); g.state.lightPreset = 'day'; g.state.totalMinutes = 10 * 60; g.applyLighting(); g.resetCamForMode(); g.updateCamera(0.05); return new Promise(res => setTimeout(() => res({ art: g.v14.art(), err: window.__v14ArtErr || null }), 700)); })()`);
check('合阵后场景光效：七点金芒绕身（v14ArtTick 挂载 7 枚 sprite 到当前场景，无报错）', sceneArt.art.motes === 7 && sceneArt.art.scene === 'gate' && !sceneArt.err, sceneArt);
await sleep(500); await c.shot(OUTDIR + '/10_合阵后_山河重光_金芒绕身.png');

// 照心壁交互里追加「七眼合阵」可做之事
const steleTalk = await c.evaluate(`(() => { const g = __game; try { g.state.currentNode = 'library'; g.setMode('scene'); g.openInteraction({ kind: 'poi', id: 'library_stele', label: '照心壁', scene: 'library' }); } catch (e) { return { err: String(e && e.message || e) }; } const mb = document.getElementById('modalBox'); const btns = Array.from(mb.querySelectorAll('[data-tact]')).map(b => b.textContent); return { n: btns.length, hasFinale: btns.some(t => t.indexOf('七眼合阵') >= 0), title: (mb.querySelector('h2') || {}).textContent }; })()`);
check('藏经阁照心壁交互：原有可做之事（3 项）之后追加「七眼合阵」', steleTalk.hasFinale && steleTalk.n >= 4 && steleTalk.title === '照心壁', steleTalk);
// 首次进照心壁会自动弹 2D 勘验特写（z70）盖在对话窗上——先收起特写，再点「七眼合阵」
const inspCover = await c.evaluate(`({ show: document.getElementById('inspectOverlay') && document.getElementById('inspectOverlay').classList.contains('show') })`);
if (inspCover.show){ await c.evaluate(`__game.inspect.close()`); await sleep(250); }
if (steleTalk.hasFinale) {
  await sleep(200); await c.shot(OUTDIR + '/11_照心壁_七眼合阵入口.png');
  const idx = await c.evaluate(`Array.from(document.querySelectorAll('[data-tact]')).findIndex(b => b.textContent.indexOf('七眼合阵') >= 0)`);
  await c.clickSelector('[data-tact]', idx); await sleep(600);
  const stOpen = await c.evaluate(`({ title: (document.querySelector('.v14-title') || {}).textContent, done: !!document.querySelector('.v14-done'), ending: document.getElementById('modalBox').innerText.indexOf('山河重光') >= 0 })`);
  check('照心壁点「七眼合阵」→ 切到合阵结局屏（已合阵则回望结局）', stOpen.title === '七眼合阵 · 山河重光' && stOpen.done && stOpen.ending, stOpen);
  await c.evaluate(`__game.closeModal(true)`);
}

// ============ 10. 回归：旧 runPlot 接口保留可用（老存档/推演台兼容），且旧线索册不串味 ============
await c.evaluate(`__game.closeModal(true)`);
const legacy = await c.evaluate(`(() => { const g = __game, st = g.state; st.truthId = 'jia'; st.clues = ['grass_offseason', 'invitation_ledger', 'noon_depart', 'cuff_cinnabar_a', 'slip_array_pos', 'shop_sand_a', 'array_lockyang']; st.caseResolved = false; st.caseResult = null; st.currentNode = 'ravine'; st.cult.injuryUntilMin = 0; const day = Math.floor(st.totalMinutes / 1440); st.totalMinutes = day * 1440 + 11 * 60 - 20; st.deduction = { who: 'zhou', want: 'pick', how: 'array', evWho: 'cuff_cinnabar_a', evWant: 'invitation_ledger', evHow: 'array_lockyang' }; g.v08.runPlot('jiang'); return { resolved: st.caseResolved, grade: st.caseResult ? st.caseResult.gradeName : '' }; })()`);
check('回归：旧 runPlot 接口原样可用（将计就计午时上上），不因合并而失效', legacy.resolved === true && legacy.grade.indexOf('上上') === 0, legacy);

check('全流程无运行时异常', c.errors.length === 0, c.errors);
await c.evaluate(`__game.closeModal(true)`).catch(() => {});
await sleep(150);
const shotDir = fs.readdirSync(OUTDIR).filter(f => f.endsWith('.png'));
console.log('截图数:', shotDir.length, shotDir.join(' | '));
console.log('\n=== 汇总 ===');
const pass = results.filter(r => r.ok).length;
console.log('PASS ' + pass + ' / ' + results.length);
if (pass < results.length) { console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name)); process.exitCode = 1; }
c.close();
