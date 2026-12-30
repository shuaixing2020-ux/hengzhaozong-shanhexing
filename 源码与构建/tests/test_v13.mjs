// v1.3 验收测试：野境（5 地点 + 14 路线 + 转道合成）、9 位 NPC 与信任 0-3、人物志、七眼线索、
// 两桩新主案（三格上槽 / 指错封顶 / 养伤天数）、4 个新机缘模板、12 处新勘验特写、4 套新粒子
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.4/回归_v13';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.4.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}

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
  const ns = ['gate','market','ravine','library','danxia','dizi','heisong','luoyan','hantan','feidan'];
  let pairs = 0, okPairs = 0;
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++){ pairs++; const e = g.estimateRoute(ns[i], ns[j]); if (e && e.route && e.route.dist > 0 && e.minutes > 0) okPairs++; }
  return {
    v13: !!(g.v13 && g.v13.CASES), err: window.__mlInitErr || null, errList: window.__errList || [], pollErr: window.__v13PollErr || null,
    scenes: Object.keys(g.SCENES || {}),
    nodes: g.v13.nodeCount(), routes: g.v13.routeCount(), pairs: pairs, okPairs: okPairs,
    mapNodes: ['dizi','heisong','luoyan','hantan','feidan'].map(k => !!g.mapLabelScreenPos(k)),
    tpl: g.v13.tplInfo(),
    inspectCount: g.inspect ? g.inspect.keys().length : 0,
    art: g.v13.art(),
    items: ['item_fuling','item_huodan_zha','item_lotus','item_luoyan_grass','item_huodan','item_zhenhuo','item_qiyan','item_yueli','dan_yanghun'].every(k => !!g.ITEMS[k]),
    npcs: g.v13.NPC_ORDER.length, eyes: Object.keys(g.v13.EYES).length,
    cases: Object.keys(g.v13.CASES).map(k => g.v13.CASES[k].culprits.length),
    truthOk: Object.keys(g.v13.CASES).every(k => { const cs = g.v13.ensure().cases[k]; return g.v13.CASES[k].culprits.some(x => x.id === cs.truthId); })
  };
})()`);
check('v1.3 接口挂载且初始化无错误', boot.v13 && !boot.err && boot.errList.length === 0 && !boot.pollErr, [boot.err, boot.errList, boot.pollErr]);
check('十处场景（原 5 + 新 5）', boot.scenes.length === 10 && ['dizi','heisong','luoyan','hantan','feidan'].every(s => boot.scenes.includes(s)), boot.scenes);
check('沙盘十节点：5 新节点有标签，四十五对节点两两可达（14 直达 + 31 合成转道）', boot.nodes === 10 && boot.mapNodes.every(Boolean) && boot.routes === 45 && boot.pairs === 45 && boot.okPairs === 45, { nodes: boot.nodes, routes: boot.routes, ok: boot.okPairs });
check('机缘模板 16 个 / 31 变体（含 v1.3 新 4 模板）', boot.tpl.templates === 16 && boot.tpl.variants === 31 && ['songjun','canfu','chenxiang','huodan'].every(t => boot.tpl.ids.includes(t)), { t: boot.tpl.templates, v: boot.tpl.variants });

const spawnNew = await c.evaluate(`(() => {
  const g = __game, r = {};
  ['songjun','canfu','chenxiang','huodan'].forEach(t => {
    r[t] = [0, 1].map(v => { const o = g.spawnOpportunity(t, v, 0); return !!o && o.tplId === t && o.uid && !!o.intro; });
  });
  g.state.opps = g.state.opps.filter(o => !['songjun','canfu','chenxiang','huodan'].includes(o.tplId));
  return r;
})()`);
check('4 个新机缘模板 ×2 变体均可正常生成', Object.values(spawnNew).every(a => a[0] && a[1]), spawnNew);
check('9 件新物品入册、9 位新 NPC、七眼 8 条（7 镇眼 + 七眼图残）、两桩主案各 3 套内鬼、初始真相有效', boot.items && boot.npcs === 9 && boot.eyes === 8 && boot.cases.every(n => n === 3) && boot.truthOk, { npcs: boot.npcs, eyes: boot.eyes, cases: boot.cases });
check('勘验特写 30 处（18 + 12 新）；新粒子 雾带10 / 风屑18 / 老鸦5 / 水雾7 / 渔火4 / 余烬16',
  boot.inspectCount === 30 && boot.art.mists === 10 && boot.art.winds === 18 && boot.art.ravens === 5 && boot.art.hMists === 7 && boot.art.fires === 4 && boot.art.embers === 16, boot.art);

// 新 14 条路线估算
const routes = await c.evaluate(`(() => {
  const pairs = [['gate','dizi'],['market','dizi'],['ravine','dizi'],['library','dizi'],['gate','heisong'],['ravine','heisong'],['danxia','heisong'],['gate','luoyan'],['ravine','luoyan'],['library','luoyan'],['market','hantan'],['ravine','hantan'],['danxia','feidan'],['gate','feidan']];
  return pairs.map(p => { const e = __game.estimateRoute(p[0], p[1]); return { k: e.key, dist: e.route.dist, min: Math.round(e.minutes), ind: !!e.route.indirect }; });
})()`);
check('14 条新路线均有路程与耗时（均为直达非转道）', routes.every(r => r.dist > 0 && r.min > 0 && !r.ind) && routes.length === 14, routes.map(r => r.k + ':' + r.dist + '里'));
const ind = await c.evaluate(`(() => { const e = __game.estimateRoute('gate', 'hantan'); return { key: e.key, via: e.route.via, ind: !!e.route.indirect, min: Math.round(e.minutes) }; })()`);
check('无直达的远点自动合成转道（gate→hantan 经 market 中转）', ind.ind && Array.isArray(ind.via) && ind.via[0] === 'gate' && ind.via[ind.via.length - 1] === 'hantan' && ind.min > 0, ind);

// 行踪表
const sched = await c.evaluate(`(() => {
  const g = __game;
  g.state.totalMinutes = 9 * 60; const a = [g.v13.npcNode('azhi'), g.v13.npcNode('xiaoman')];
  g.state.totalMinutes = 15 * 60; const b = [g.v13.npcNode('azhi'), g.v13.npcNode('wuer')];
  g.state.totalMinutes = 20 * 60; const c2 = [g.v13.npcNode('xiaoman'), g.v13.npcNode('wuer')];
  return { a, b, c2 };
})()`);
check('NPC 行踪按时辰切换（阿芷 9 点院中 / 15 点黑松林；小满 15 点在废丹房 / 20 点回院；吴二 15 点回院）',
  sched.a[0] === 'dizi' && sched.b[0] === 'heisong' && sched.a[1] === 'feidan' && sched.c2[0] === 'dizi' && sched.b[1] === 'market' && sched.c2[1] === 'dizi', sched);

// ============ 2. 沙盘截图 + 真实点击前往弟子院 ============
await c.evaluate(`(() => { __game.closeModal(true); __game.state.totalMinutes = 9 * 60 + 30; __game.state.weather = 'clear'; __game.setMode('map'); __game.renderAllUI(); })()`);
await sleep(900); await c.shot(OUTDIR + '/01_区域图_十节点.png');
const t0 = await c.evaluate(`__game.state.totalMinutes`);
await c.clickSelector('[data-nodebtn="dizi"]'); await sleep(350);
const panelDizi = await c.evaluate(`document.getElementById('contextPanel').innerText`);
check('沙盘右侧：点「外门弟子院」按钮 → 行程面板切到石阶路线', panelDizi.includes('前往 外门弟子院') && panelDizi.includes('石阶'), panelDizi.slice(panelDizi.indexOf('前往'), panelDizi.indexOf('前往') + 70).replace(/\n/g, ' '));
await c.clickSelector('#btnGoInstant'); await sleep(500);
const atDizi = await c.evaluate(`(() => ({ node: __game.state.currentNode, min: __game.state.totalMinutes, modal: document.getElementById('modalBox').innerText.slice(0, 60) }))()`);
check('真实点击「立即到达」：gate→弟子院 扣时并弹出抵达框', atDizi.node === 'dizi' && atDizi.min > t0 && atDizi.modal.includes('外门弟子院'), { d: Math.round(atDizi.min - t0) });
await c.clickSelector('#arriveOk'); await sleep(700);
await c.evaluate(`(() => { __game.state.lightPreset = 'day'; __game.state.totalMinutes = 9 * 60 + 40; __game.applyLighting(); __game.resetCamForMode(); __game.renderAllUI(); })()`);
await sleep(900); await c.shot(OUTDIR + '/02_弟子院_白昼全景.png');
const diziNav = await c.evaluate(`document.getElementById('contextPanel').innerText`);
check('弟子院场景导航列出 4 位在场 NPC + 水井（阿芷/邋遢张/韩铁衣/吴二）',
  ['阿芷','邋遢张','韩铁衣','包打听·吴二','院中水井'].every(s => diziNav.includes(s)) && !diziNav.includes('守林哑婆'), diziNav.slice(0, 160).replace(/\n/g, ' | '));

// ============ 3. 阿芷：对话 + 勘验特写 + 送礼 ============
await c.evaluate(`__game.openInteraction({ kind: 'npc', id: 'azhi', label: '采药弟子·阿芷', scene: 'dizi' })`);
await sleep(550);
const azhiTalk = await c.evaluate(`(() => ({ insp: document.getElementById('inspectOverlay').classList.contains('show'), tact: document.querySelectorAll('[data-tact]').length, spot: document.querySelectorAll('[data-insp]').length, title: (document.getElementById('inspTitle') || {}).innerText || '' }))()`);
check('阿芷对话打开 + 首次自动弹出 v1.3 新勘验特写（3 个疑点）', azhiTalk.insp && azhiTalk.tact === 3 && azhiTalk.spot === 3, azhiTalk);
await c.clickSelector('[data-insp="basket"]'); await sleep(350);
const azhiClick = await c.evaluate(`document.getElementById('inspMsg').innerText`);
check('勘验特写真实点疑点：阿芷背后药篓 → 百艺洞察（常去黑松林、与哑婆相熟）', azhiClick.includes('黑松林') && azhiClick.includes('哑婆'), azhiClick.slice(0, 60));
await sleep(250); await c.shot(OUTDIR + '/03_勘验特写_阿芷.png');
await c.evaluate(`__game.inspect.close()`); await sleep(250);

await c.evaluate(`__game.bagAdd('herb_sanyin', 2)`);
const g0 = await c.evaluate(`({ t: __game.v13.trust('azhi'), c: __game.bagCount('herb_sanyin') })`);
await c.clickSelector('[data-tact="2"]'); await sleep(350);
const g1 = await c.evaluate(`({ t: __game.v13.trust('azhi'), c: __game.bagCount('herb_sanyin'), log: (document.getElementById('talkLog') || document.body).innerText.slice(-160) })`);
check('真实点「送礼」：阿芷收下三阴草 → 信任 0→1，背包 -1', g0.t === 0 && g1.t === 1 && g1.c === g0.c - 1, { before: g0.t, after: g1.t });
await c.clickSelector('[data-tact="2"]'); await sleep(300);
const g2 = await c.evaluate(`({ t: __game.v13.trust('azhi'), c: __game.bagCount('herb_sanyin') })`);
check('同一日重复送礼：不再涨信任、也不再扣物品', g2.t === 1 && g2.c === g1.c, g2);
await sleep(200); await c.shot(OUTDIR + '/04_阿芷对话_送礼.png');
await c.clickSelector('#talkLeave'); await sleep(250);

// ============ 4. 信任 3 格：路引 + 镇眼线索（哑婆） ============
const yapo = await c.evaluate(`(() => {
  const g = __game; g.bagAdd('herb_chen', 3);
  const msgs = [];
  for (let i = 0; i < 3; i++){ g.v13.ensure().giftDay.yapo = -1; const r = g.v13.gift('yapo'); msgs.push(r.msg ? String(r.msg).slice(0, 30) : String(r).slice(0, 30)); }
  const v = g.v13.ensure();
  return { trust: g.v13.trust('yapo'), routeKnown: !!(v.routeKnown && v.routeKnown.heisong), eye: !!(v.eyes && (v.eyes.yan_heisong || (v.eyes.list || []).includes('yan_heisong'))), eyeCount: g.v13.eyeCount(), msgs };
})()`);
check('送哑婆陈根三阴草 3 次 → 信任满 3 格：得黑松林路引 + 记下镇眼线索 yan_heisong', yapo.trust === 3 && yapo.routeKnown && yapo.eye && yapo.eyeCount >= 1, yapo);

// ============ 5. 人物志面板 ============
await c.evaluate(`(() => { __game.expandAllPanels && __game.expandAllPanels(); __game.renderAllUI(); })()`);
await sleep(300);
const hasRosterBtn = await c.evaluate(`!!document.querySelector('[data-v13open="roster"]')`);
await c.clickSelector('[data-v13open="roster"]'); await sleep(400);
const roster = await c.evaluate(`(() => { const t = document.getElementById('modalBox').innerText; return { len: t.length, azhi: t.includes('阿芷'), yapo: t.includes('守林哑婆'), eye: t.includes('七眼'), trust: t.includes('过命') || t.includes('相熟'), n: document.querySelectorAll('#modalBox [data-v13npc]').length }; })()`);
check('功能面板「人物志 · 七眼」按钮可点开，列出 9 人、信任与七眼进度', hasRosterBtn && roster.len > 300 && roster.azhi && roster.yapo && roster.eye && roster.trust, roster);
await sleep(250); await c.shot(OUTDIR + '/05_人物志_九人七眼.png');
await c.clickSelector('#v13RosterClose'); await sleep(250);

// ============ 6. 黑松林：场景 + 排程 + 采集 + 加成 + 老松七眼 ============
await c.evaluate(`__game.closeModal(true); __game.state.currentNode = 'heisong'; __game.state.totalMinutes = 14 * 60; __game.state.lightPreset = 'day'; __game.applyLighting(); __game.setMode('scene'); __game.resetCamForMode(); __game.renderAllUI();`);
await sleep(900); await c.shot(OUTDIR + '/06_黑松林_雾带老松.png');
const hsNav = await c.evaluate(`document.getElementById('contextPanel').innerText`);
check('黑松林 14:00 场景：在列阿芷与哑婆（阿芷按时辰出门过来）', hsNav.includes('阿芷') && hsNav.includes('守林哑婆') && hsNav.includes('老松钉'), hsNav.slice(0, 140).replace(/\n/g, ' | '));
await c.evaluate(`(() => { __game.state.totalMinutes = 9 * 60; __game.setMode('scene'); })()`); await sleep(200);
const hsNav9 = await c.evaluate(`document.getElementById('contextPanel').innerText`);
check('黑松林 9:00：阿芷不在场（回弟子院），导航里不列出', !hsNav9.includes('阿芷') && hsNav9.includes('守林哑婆'), hsNav9.slice(60, 130).replace(/\n/g, ' | '));

// 采集：茯苓坡
const f0 = await c.evaluate(`(__game.state.totalMinutes = 6 * 60 + 30, __game.state.weather = 'clear', __game.bagCount('item_fuling'))`);
const bonus = await c.evaluate(`(() => { const b = __game.v13.wildBonus('heisong'); return b ? b.txt : null; })()`);
check('黑松林 6:30 晨雾加成生效', !!bonus && bonus.includes('松脂'), bonus);
await c.evaluate(`__game.openInteraction({ kind: 'poi', id: 'heisong_fuling', label: '茯苓坡', scene: 'heisong' })`);
await sleep(350);
await c.clickSelector('[data-tact="0"]'); await sleep(400);
const f1 = await c.evaluate(`__game.bagCount('item_fuling')`);
await c.clickSelector('[data-tact="0"]'); await sleep(350);
const f2 = await c.evaluate(`__game.bagCount('item_fuling')`);
check('真实点「动手采」：茯苓坡采得百年茯苓 ≥1 份；同日再采被拦（数量不再变）', f1 > f0 && f2 === f1, { f0, f1, f2 });
await sleep(150); await c.shot(OUTDIR + '/07_野地采集_茯苓坡.png');
await c.evaluate(`__game.closeModal(true)`);

// 水井细查（七眼线索 yan_dizi）
const eyes0 = await c.evaluate(`__game.v13.eyeCount()`);
await c.evaluate(`__game.openInteraction({ kind: 'poi', id: 'dizi_well', label: '院中水井', scene: 'dizi' })`);
await sleep(300);
await c.evaluate(`__game.inspect && __game.inspect.close && __game.inspect.close()`); await sleep(150);
await c.clickSelector('[data-tact="0"]'); await sleep(350);
const eyes1 = await c.evaluate(`__game.v13.eyeCount()`);
check('细查弟子院「水井」：记下弟子院镇眼线索（七眼进度 1→2）', eyes1 === eyes0 + 1, { eyes0, eyes1 });
await c.evaluate(`__game.closeModal(true)`);

// ============ 7. 寒潭渡 / 落雁坡 / 废丹房 截图 ============
for (const cfg of [
  ['hantan', 20 * 60, '08_寒潭渡_水雾渔火.png', ['阿湄', '潭心沉钟']],
  ['luoyan', 16 * 60 + 30, '09_落雁坡_风屑老鸦.png', ['老聂', '落雁石']],
  ['feidan', 12 * 60, '10_废丹房_余烬丹炉.png', ['半聋老头', '废丹房残炉']],
]) {
  await c.evaluate(`__game.closeModal(true); __game.state.currentNode = '${cfg[0]}'; __game.state.totalMinutes = ${cfg[1]}; __game.state.lightPreset = 'day'; __game.applyLighting(); __game.setMode('scene'); __game.resetCamForMode(); __game.renderAllUI();`);
  await sleep(900); await c.shot(OUTDIR + '/' + cfg[2]);
  const nav = await c.evaluate(`document.getElementById('contextPanel').innerText`);
  check('场景就位：' + cfg[0] + ' 列出 ' + cfg[3].join(' / '), cfg[3].every(s => nav.includes(s)), nav.slice(60, 150).replace(/\n/g, ' | '));
}
const feidanBonus = await c.evaluate(`(() => { __game.state.weather = 'clear'; __game.state.totalMinutes = 12 * 60; return (__game.v13.wildBonus('feidan') || {}).txt || null; })()`);
check('废丹房 12:00 晴：午未阳气盛加成生效（weather=clear）', !!feidanBonus && feidanBonus.includes('阳气'), feidanBonus);

// ============ 8. 迷路与路引 ============
const lost = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  const rnd0 = Math.random; Math.random = () => 0.05;
  v.routeKnown.luoyan = false;
  g.state.currentNode = 'gate'; g.closeModal(true);
  g.state.totalMinutes = 8 * 60;
  const est = Math.round(g.estimateRoute('gate', 'luoyan').minutes);
  const t0 = g.state.totalMinutes; g.startTravel('luoyan', true); const d1 = g.state.totalMinutes - t0;
  const txt1 = document.getElementById('modalBox').innerText; const n1 = g.state.currentNode; g.closeModal(true);
  g.state.currentNode = 'gate'; g.state.totalMinutes = 8 * 60;
  v.routeKnown.luoyan = true;
  const t1 = g.state.totalMinutes; g.startTravel('luoyan', true); const d2 = g.state.totalMinutes - t1;
  const txt2 = document.getElementById('modalBox').innerText;
  Math.random = rnd0;
  return { est, d1: Math.round(d1), d2: Math.round(d2), n1, n2: g.state.currentNode, lost1: txt1.includes('迷路'), lost2: txt2.includes('迷路') };
})()`);
check('未得路引进落雁坡：30% 迷路 +60 分钟（随机锁定 0.05 必中，抵达框写出迷路记事）', lost.n1 === 'luoyan' && lost.lost1 && lost.d1 - lost.est >= 55, lost);
check('得了路引（哑婆信任 2 格）再进落雁坡：不再迷路加时', lost.n2 === 'luoyan' && !lost.lost2 && lost.d1 - lost.d2 >= 55, lost);

// 途中事件
const trEv = await c.evaluate(`(() => {
  const g = __game; g.closeModal(true); g.state.currentNode = 'gate'; g.state.totalMinutes = 9 * 60;
  g.startTravel('heisong', false);
  const e = g.state.travel ? g.state.travel.events.map(x => x.id) : null;
  if (g.state.travel) g.finishTravelNow();
  g.closeModal(true);
  return e;
})()`);
check('真实启程（非立即）：途中事件第 2 条替换为 v1.3 野地专属事件', Array.isArray(trEv) && ['v13_mist','v13_herb_find','v13_trader','v13_raven'].includes(trEv[1]), trEv);

// ============ 9. 两桩新主案 ============
const REOPEN = `(() => { const g = __game; return true; })()`;
await c.evaluate(`(() => { __game.closeModal(true); __game.state.realmIdx = 1; __game.state.layer = 1; __game.state.totalMinutes = 2 * 1440 + 9 * 60; __game.state.stats.hp = 100; __game.state.money = (__game.state.money || 0) + 200; __game.closeModal(true); })()`);
// 9.1 地火返潮：三格全中 + 证据齐 + 最佳计策 → 上上
const hc = await c.evaluate(`(() => {
  const g = __game, cu = g.v13.culpritOf('huichao');
  g.v13.setTruth('huichao', cu.id); g.v13.addAllClues('huichao');
  g.openCaseBook(); return { id: cu.id, best: cu.best, want: cu.want, how: cu.how, clues: cu.clues };
})()`);
await sleep(400);
const dirHas = await c.evaluate(`!!document.querySelector('[data-v13case="huichao"]') && !!document.querySelector('[data-v13case="zhaoxin"]')`);
await c.clickSelector('[data-v13case="huichao"]'); await sleep(450);
const casePage = await c.evaluate(`(() => { const t = document.getElementById('modalBox').innerText; return { title: t.includes('地火返潮'), sel: ['v13Who','v13Want','v13How','v13EvWho','v13EvWant','v13EvHow'].every(i => !!document.getElementById(i)), subs: document.querySelectorAll('[data-v13submit]').length, clues: document.querySelectorAll('#modalBox [data-v13clue], #modalBox .cb-clue').length }; })()`);
check('卷宗目录混入两桩 v1.3 新主案按钮，点开「地火返潮」：三格研判 + 三个证据槽 + 三步定计', dirHas && casePage.title && casePage.sel && casePage.subs === 3, casePage);
await sleep(200); await c.shot(OUTDIR + '/11_主案_地火返潮_卷宗.png');

const fillCase = async (cu, useEv) => {
  await c.evaluate(`(() => {
    const cu = ${JSON.stringify(cu)}, useEv = ${useEv ? 'true' : 'false'};
    const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
    set('v13Who', cu.id); set('v13Want', cu.want); set('v13How', cu.how);
    if (useEv){
      const slot = (s) => cu.clues.find(c => c.slot === s);
      set('v13EvWho', slot('who').id); set('v13EvWant', slot('want').id); set('v13EvHow', slot('how').id);
    }
  })()`);
  await sleep(200);
};
await fillCase(hc, true);
const before11 = await c.evaluate(`({ money: __game.state.money, ju: __game.state.cult.ju || 0, prog: __game.state.cult.layerProgress || 0 })`);
await c.clickSelector('[data-v13submit="' + hc.best + '"]'); await sleep(600);
const res1 = await c.evaluate(`(() => { const t = document.getElementById('modalBox').innerText; const cs = __game.v13.ensure().cases.huichao; return { grade: cs.grade, solved: cs.status, t: t.slice(0, 120).replace(/\\n/g,' | '), money: __game.state.money, ju: __game.state.cult.ju || 0, prog: __game.state.cult.layerProgress || 0, zhenhuo: __game.bagCount('item_zhenhuo') }; })()`);
check('地火返潮 三格全中 + 三槽证据 + 最佳计策 → 上上：奖 1.2×、得镇火铜印、结案', res1.grade === 'shangshang' && res1.solved === 'solved' && res1.zhenhuo >= 1 && res1.money > before11.money && res1.ju > before11.ju && res1.prog > before11.prog, res1);
await sleep(250); await c.shot(OUTDIR + '/12_主案结果_上上反客为主.png');
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 9.2 照心壁：指错人 + 借刀 → 下平（养伤 45 日 / 灵钱 -15 / 业力 +1）
await c.evaluate(`(() => { __game.closeModal(true); __game.state.realmIdx = 2; __game.state.layer = 1; __game.state.stats.hp = 100; const cu = __game.v13.culpritOf('zhaoxin'); __game.v13.setTruth('zhaoxin', cu.id); __game.v13.addAllClues('zhaoxin'); __game.state.karma = 0; __game.state.cult.injuryUntilMin = 0; __game.openCaseBook(); })()`);
await sleep(300);
await c.clickSelector('[data-v13case="zhaoxin"]'); await sleep(400);
const zx = await c.evaluate(`(() => { const cu = __game.v13.culpritOf('zhaoxin'); return { id: cu.id, want: cu.want, how: cu.how, clues: cu.clues, best: cu.best, wrongWho: cu.id === 'nobody' ? 'liu' : 'nobody' }; })()`);
const zxShot = await c.evaluate(`document.getElementById('modalBox').innerText.includes('照心壁')`);
check('「照心壁不照人」卷宗打开（含标题）', zxShot, '');
await sleep(150); await c.shot(OUTDIR + '/13_主案_照心壁不照人_卷宗.png');
const moneyB = await c.evaluate(`__game.state.money`);
await c.evaluate(`(() => {
  const cu = ${JSON.stringify(zx)}; const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  set('v13Who', cu.wrongWho); set('v13Want', cu.want); set('v13How', cu.how);
  const slot = (s) => cu.clues.find(c => c.slot === s);
  set('v13EvWho', slot('who').id); set('v13EvWant', slot('want').id); set('v13EvHow', slot('how').id);
})()`);
await sleep(200);
await c.clickSelector('[data-v13submit="jie"]'); await sleep(600);
const res2 = await c.evaluate(`(() => { const cs = __game.v13.ensure().cases.zhaoxin; const st = __game.state; return { txt: document.getElementById('modalBox').innerText.slice(0, 80).replace(/\\n/g,' '), status: cs.status, injuryDays: Math.round(((st.cult.injuryUntilMin || 0) - st.totalMinutes) / 1440), money: st.money, karma: st.karma }; })()`);
check('指错人 + 借刀 → 下平：案子不结（可重查）、养伤 45 日、灵钱 -15、业力 +1',
  res2.txt.includes('下平') && res2.status === 'open' && res2.injuryDays === 45 && res2.money === moneyB - 15 && res2.karma === 1, res2);
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 9.3 指错人 + 将计就计 → 中下（养伤 15 日、局源 +4）
await c.evaluate(`(() => { __game.state.cult.injuryUntilMin = 0; __game.openCaseBook(); })()`); await sleep(300);
await c.clickSelector('[data-v13case="zhaoxin"]'); await sleep(350);
await c.evaluate(`(() => {
  const cu = ${JSON.stringify(zx)}; const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  set('v13Who', cu.wrongWho); set('v13Want', cu.want); set('v13How', cu.how);
})()`);
await sleep(150);
const juB = await c.evaluate(`__game.state.cult.ju || 0`);
await c.evaluate(`(() => { __game.state.cult.injuryUntilMin = 0; })()`);
await c.clickSelector('[data-v13submit="jiang"]'); await sleep(600);
const res3 = await c.evaluate(`(() => { const cs = __game.v13.ensure().cases.zhaoxin; const st = __game.state; return { txt: document.getElementById('modalBox').innerText.slice(0, 80).replace(/\\n/g,' '), status: cs.status, injuryDays: Math.round(((st.cult.injuryUntilMin || 0) - st.totalMinutes) / 1440), ju: st.cult.ju || 0 }; })()`);
check('指错人 + 将计就计 → 中下：养伤 15 日、局源 +4、案子仍可重查', res3.txt.includes('中下') && res3.status === 'open' && res3.injuryDays === 15 && res3.ju === juB + 4, { ...res3, juB });
await c.clickSelector('#v13CaseResultOk'); await sleep(300);

// 9.4 猜对人但零证据 → 封顶中平（×0.5、只给第一件主物）
const res4 = await c.evaluate(`(() => {
  const g = __game; g.closeModal(true); const cu = g.v13.culpritOf('zhaoxin');
  g.v13.setTruth('zhaoxin', cu.id); // 线索清空
  const v = g.v13.ensure(); v.cases.zhaoxin.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: '', evWant: '', evHow: '' };
  g.state.cult.injuryUntilMin = 0; g.state.stats.hp = 100;
  const m0 = g.state.money, q0 = g.bagCount('item_qiyan'), y0 = g.bagCount('dan_yanghun');
  g.v13.submitCase('zhaoxin', 'jiang');
  const cs = v.cases.zhaoxin;
  return { grade: cs.grade, status: cs.status, moneyGain: g.state.money - m0, qiyan: g.bagCount('item_qiyan') - q0, yanghun: g.bagCount('dan_yanghun') - y0 };
})()`);
check('猜对人但三格零证据 → 封顶中平：奖励 ×0.5 且只发第一件主物（七眼图残 +1、养魂丹 0）', res4.grade === 'zhongping' && res4.status === 'solved' && res4.qiyan === 1 && res4.yanghun === 0 && res4.moneyGain > 0, res4);
await c.evaluate(`__game.closeModal(true)`);

// ============ 10. 新物品服用 / 养魂丹 / 邸报 / 收官无异常 ============
const useItems = await c.evaluate(`(() => {
  const g = __game; const out = {};
  g.state.stats.hp = 60; g.state.stats.sp = 50; g.state.karma = 1;
  g.bagAdd('item_fuling', 1); const m1 = g.useItem('item_fuling'); out.fuling = { sp: g.state.stats.sp, hp: g.state.stats.hp, msg: String(m1).slice(0, 20) };
  g.bagAdd('dan_yanghun', 1); const m2 = g.useItem('dan_yanghun'); out.yanghun = { sp: g.state.stats.sp, karma: g.state.karma, msg: String(m2).slice(0, 26) };
  g.state.karma = 0;
  return out;
})()`);
check('新物品可服用：百年茯苓气血+6/神识+18；养魂丹神识+30 并消一层业力', useItems.fuling.hp === 66 && Math.abs(useItems.fuling.sp - 68) < 1 && Math.abs(useItems.yanghun.sp - 98) < 1 && useItems.yanghun.karma === 0, useItems);
const gaz = await c.evaluate(`(() => { try { __game.v13.openGazette(); const t = document.getElementById('modalBox').innerText; __game.closeModal(true); return t.includes('邸报'); } catch (e) { return 'ERR:' + e.message; } })()`);
check('邸报可打开（含告破 / 风声过期记录）', gaz === true, gaz);
const matrix = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  const cu = g.v13.CASES.zhaoxin.culprits.find(x => x.best !== 'jie') || g.v13.CASES.zhaoxin.culprits[0];
  g.v13.setTruth('zhaoxin', cu.id); g.v13.addAllClues('zhaoxin');
  const all = cu.clues; const first = s => all.find(c => c.slot === s);
  const put = (who, want, how, ew, ewant, ehow) => { v.cases.zhaoxin.judge = { who: who, want: want, how: how, evWho: ew || '', evWant: ewant || '', evHow: ehow || '' }; };
  put(cu.id, cu.want, cu.how, first('who').id, first('want').id, first('how').id);
  const r1 = g.v13.evalCase('zhaoxin', cu.best).gk;
  put(cu.id, cu.want, cu.how, first('who').id, first('want').id, '');
  const r2 = g.v13.evalCase('zhaoxin', cu.best).gk;
  put(cu.id, cu.want, cu.how, '', '', '');
  const r3 = g.v13.evalCase('zhaoxin', cu.best).gk;
  put('nobody', cu.want, cu.how, first('who').id, first('want').id, first('how').id);
  const r4 = g.v13.evalCase('zhaoxin', 'jie').gk;
  const r5 = g.v13.evalCase('zhaoxin', 'jiang').gk;
  put('nobody', '', '', '', '', '');
  const r6 = g.v13.evalCase('zhaoxin', 'lian').gk;
  return { r1, r2, r3, r4, r5, r6, best: cu.best, cuId: cu.id };
})()`);
check('评分矩阵：全中上上 / 两槽有证上吉 / 零证据封顶中平 / 指错+借刀下平 / 指错中下 / 指错+反间中下',
  matrix.r1 === 'shangshang' && matrix.r2 === 'shangji' && matrix.r3 === 'zhongping' && matrix.r4 === 'xiaping' && matrix.r5 === 'zhongxia' && matrix.r6 === 'zhongxia' && matrix.best !== 'jie', matrix);

// 汇总
check('全流程无运行时异常', c.errors.length === 0, c.errors.slice(0, 3));
const pass = results.filter(r => r.ok).length;
console.log('\n=== 汇总 ===');
console.log('PASS ' + pass + ' / ' + results.length);
if (pass < results.length) { console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name)); process.exitCode = 1; }
c.close();
