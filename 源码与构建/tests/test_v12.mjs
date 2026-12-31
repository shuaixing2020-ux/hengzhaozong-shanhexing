// v1.2 验收测试：藏经阁 / 丹霞峰 新场景与路线、筑基 4 大关卡点、紫府、结丹大劫、高阶机缘模板、凝元丹、灵环
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.5/回归_v12';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.5.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}

await c.nav('about:blank', 800);
await c.nav(URL, 3000);
for (let i = 0; i < 40; i++) {
  if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break;
  await sleep(500);
}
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
  return {
    v12: !!(g.v12 && g.v12.gateFire), err: window.__mlInitErr || null, errList: window.__errList || [],
    scenes: Object.keys(g.SCENES || {}),
    mapNodes: [!!g.mapLabelScreenPos('library'), !!g.mapLabelScreenPos('danxia')],
    routeCount: (() => { const ns = ['gate','market','ravine','library','danxia']; let n = 0; for (let i=0;i<ns.length;i++) for (let j=i+1;j<ns.length;j++){ const e = g.estimateRoute(ns[i], ns[j]); if (e && e.route && e.route.dist > 0) n++; } return n; })(),
    tplCount: g.v12 && g.v12.HI_TPL_IDS ? 8 + g.v12.HI_TPL_IDS.length + (g.v13 && g.v13.TPL_IDS ? g.v13.TPL_IDS.length : 0) : 0,
    hiTpls: g.v12 ? g.v12.HI_TPL_IDS : null,
    hiSpawnTags: (() => { const ids = ['jinsui','cangjing','shihuo','songjun','canfu','chenxiang','huodan']; const r = ids.map(t => { const o = g.spawnOpportunity(t, 0); return !!o && !!o.tplId; }); g.state.opps = g.state.opps.filter(o => ids.indexOf(o.tplId) < 0); return r; })(),
    inspectCount: g.inspect ? g.inspect.keys().length : 0,
    art: g.v12 && g.v12.art ? g.v12.art() : null,
    items: { ning: !!g.ITEMS.dan_ningyuan, jinsui: !!g.ITEMS.item_jinsui }
  };
})()`);
check('v1.2 接口挂载且初始化无错误', boot.v12 && !boot.err && boot.errList.length === 0, [boot.err, boot.errList]);
check('五个场景就绪（v1.3 起共十处，仍含 library/danxia）', boot.scenes.length === 10 && boot.scenes.includes('library') && boot.scenes.includes('danxia'), boot.scenes);
check('沙盘五节点 + 十条路线（新节点有标签、两两可达）', boot.mapNodes[0] && boot.mapNodes[1] && boot.routeCount === 10, { nodes: boot.mapNodes, routes: boot.routeCount });
check('机缘模板共 15 个（3 个高阶 + v1.3 新 4）、新模板 0/1 版均可生成、新物品入册', boot.tplCount === 15 && boot.hiSpawnTags.every(Boolean) && boot.items.ning && boot.items.jinsui, { tpl: boot.tplCount, hi: boot.hiTpls });
check('新场景勘验特写 6 处（v1.3 共 30 处）+ 氛围粒子/灵环就位', boot.inspectCount === 30 && boot.art && boot.art.pages === 12 && boot.art.embers === 18 && boot.art.sparks === 6 && boot.art.aura === true, boot.art);

// 7 条新路线均可估算
const routes = await c.evaluate(`(() => {
  const pairs = [['gate','library'],['market','library'],['ravine','library'],['gate','danxia'],['market','danxia'],['ravine','danxia'],['library','danxia']];
  return pairs.map(p => { const e = __game.estimateRoute(p[0], p[1]); return { k: e.key, dist: e.route.dist, min: Math.round(e.minutes) }; });
})()`);
check('7 条新路线均有路程与耗时', routes.every(r => r.dist > 0 && r.min > 0), routes.map(r => r.k + ':' + r.dist + '里/' + r.min + '分'));

// 境界链 / 资粮
const chain = await c.evaluate(`(() => {
  const g = __game;
  return {
    n11: g.nextLayerFullLabel(1, 1), n14: g.nextLayerFullLabel(1, 4),
    n21: g.nextLayerFullLabel(2, 1), n22: g.nextLayerFullLabel(2, 2), n31: g.nextLayerFullLabel(3, 1),
    l12: g.layerFullLabel(1, 2), l21: g.layerFullLabel(2, 1), l31: g.layerFullLabel(3, 1),
    c14: g.breakCostFor(1, 4), c21: g.breakCostFor(2, 1), c22: g.breakCostFor(2, 2)
  };
})()`);
check('境界链：筑基四关→紫府两关→金丹，名称与卡点标注正确',
  chain.n11.includes('筑基中期') && chain.n11.includes('缺地火') && chain.n14.includes('紫府初期') && chain.n21.includes('紫府圆满') && chain.n22.includes('金丹初期') && chain.n31 === null &&
  chain.l21 === '紫府初期' && chain.l31 === '金丹初期', { n11: chain.n11, n14: chain.n14, n22: chain.n22 });
check('资粮（v1.5 砍到 1/3）：筑基圆满→紫府 140、紫府初期→圆满 107、紫府圆满→金丹 174（各半）',
  chain.c14.cost === 140 && chain.c14.juNeed === 70 && chain.c21.cost === 107 && chain.c21.juNeed === 54 && chain.c22.cost === 174 && chain.c22.juNeed === 87 && chain.c22.jingNeed === 87, [chain.c14, chain.c21, chain.c22]);

// ============ 2. 沙盘截图 + 前往藏经阁 ============
await c.evaluate(`(() => { __game.setMode('map'); __game.renderAllUI(); })()`);
await sleep(800); await c.shot(OUTDIR + '/01_区域图_五节点十路线.png');

const t0 = await c.evaluate(`__game.state.totalMinutes`);
await c.evaluate(`__game.startTravel('library', true)`);
await sleep(500);
const t1 = await c.evaluate(`(() => ({ node: __game.state.currentNode, min: __game.state.totalMinutes, travel: !!__game.state.travel }))()`);
check('真实行程：山门→藏经阁 立即到达（扣时、落点 library）', t1.node === 'library' && t1.min > t0, { deltaMin: Math.round(t1.min - t0) });
await c.evaluate(`__game.closeModal(true); __game.setMode('scene'); __game.state.lightPreset = 'day'; __game.state.totalMinutes = 9 * 60 + 30; __game.applyLighting(); __game.resetCamForMode(); __game.renderAllUI();`);
await sleep(1000); await c.shot(OUTDIR + '/02_藏经阁_白昼全景.png');

// 打开柳执事对话（自动弹勘验特写）
await c.evaluate(`__game.openInteraction({ kind: 'npc', id: 'liu', label: '藏经阁执事·柳执事', scene: 'library' })`);
await sleep(600);
const liuTalk = await c.evaluate(`(() => ({ modal: document.getElementById('modalBox').innerText.slice(0, 120), insp: document.getElementById('inspectOverlay').classList.contains('show'), tact: document.querySelectorAll('[data-tact]').length }))()`);
check('柳执事对话打开 + 首次自动弹出勘验特写', liuTalk.modal.includes('柳执事') && liuTalk.insp && liuTalk.tact === 4, { tact: liuTalk.tact });
await c.clickSelector('[data-insp="keys"]'); await sleep(350);
const liuClick = await c.evaluate(`document.getElementById('inspMsg').innerText`);
check('勘验特写真实点疑点：柳执事腰间钥匙串 → 百艺洞察', liuClick.includes('丙字三层') && liuClick.includes('百艺洞察'), liuClick.slice(0, 60));
await sleep(300); await c.shot(OUTDIR + '/03_勘验特写_柳执事.png');
await c.evaluate(`__game.inspect.close(); __game.closeModal();`);

// 借阵图的对话项真实点击（条件不满足时给提示）
await c.evaluate(`__game.openInteraction({ kind: 'npc', id: 'liu', label: '藏经阁执事·柳执事', scene: 'library' })`);
await sleep(400);
await c.clickSelector('[data-tact="0"]'); await sleep(350);
const liuQ = await c.evaluate(`document.querySelector('#modalBox').innerText`);
check('柳执事问话：练气期问筑基传承 → 被挡回（文本正确）', liuQ.includes('练气还没坐满') || liuQ.includes('问什么筑基之后'), liuQ.slice(-80));
await c.evaluate(`__game.closeModal(); __game.inspect.close();`);

// ============ 3. 丹霞峰 ============
await c.evaluate(`__game.startTravel('danxia', true)`); await sleep(500);
await c.evaluate(`__game.closeModal(true); __game.setMode('scene'); __game.state.lightPreset = 'day'; __game.state.totalMinutes = 11 * 60; __game.applyLighting(); __game.resetCamForMode(); __game.renderAllUI();`);
await sleep(1000); await c.shot(OUTDIR + '/04_丹霞峰_白昼全景.png');
await c.evaluate(`__game.state.lightPreset = 'dusk'; __game.state.totalMinutes = 18 * 60 + 20; __game.applyLighting(); __game.renderAllUI();`);
await sleep(900); await c.shot(OUTDIR + '/05_丹霞峰_落日地火.png');

await c.evaluate(`__game.openInteraction({ kind: 'npc', id: 'huo', label: '丹房主事·火工长老', scene: 'danxia' })`);
await sleep(600);
const huoTalk = await c.evaluate(`(() => ({ text: document.getElementById('modalBox').innerText.slice(0, 200), insp: document.getElementById('inspectOverlay').classList.contains('show'), tact: document.querySelectorAll('[data-tact]').length, inspTxt: document.getElementById('inspMsg') ? document.getElementById('inspMsg').innerText : '' }))()`);
check('火工长老对话打开（4 项可做之事）+ 自动弹勘验特写', huoTalk.text.includes('火工长老') && huoTalk.tact === 4 && huoTalk.insp, { tact: huoTalk.tact });
if (huoTalk.insp) await c.evaluate(`__game.inspect.close()`);
await c.clickSelector('[data-tact="0"]'); await sleep(400);
const huoQ = await c.evaluate(`document.querySelector('#modalBox').innerText`);
check('火工长老问话（练气期）→ 被挡回', huoQ.includes('练气的小崽子') || huoQ.includes('通脉之前'), huoQ.slice(-70));
await c.evaluate(`__game.closeModal(); __game.inspect.close();`);

await c.evaluate(`__game.inspect.open('poi:danxia_well')`); await sleep(400);
await c.clickSelector('[data-insp="fire"]'); await sleep(350);
const wellMsg = await c.evaluate(`document.getElementById('inspMsg').innerText`);
check('勘验特写：地火井井底火色 → 返潮之兆洞察', wellMsg.includes('返潮') && wellMsg.includes('百艺洞察'), wellMsg.slice(0, 60));
await sleep(250); await c.shot(OUTDIR + '/06_勘验特写_地火井.png');
await c.evaluate(`__game.inspect.close()`);

// ============ 4. 筑基四关卡点（真实点修行页按钮） ============
async function prep(realmIdx, layer, opt = {}) {
  await c.evaluate(`(() => {
    const s = __game.state, c = s.cult;
    s.realmIdx = ${realmIdx}; s.layer = ${layer}; s.money = ${opt.money !== undefined ? opt.money : 600};
    c.layerProgress = 100; c.ju = ${opt.ju !== undefined ? opt.ju : 400}; c.jing = ${opt.jing !== undefined ? opt.jing : 400};
    c.gateJsFire = ${opt.fire ? 'true' : 'false'}; c.gateJsArray = ${opt.array ? 'true' : 'false'}; c.gateJsXin = ${opt.xin ? 'true' : 'false'}; c.gateZifu = ${opt.zifu ? 'true' : 'false'};
    c.brokenCount = ${opt.broken !== undefined ? opt.broken : 0}; c.mineCount = 0; c.scars = ${opt.scars !== undefined ? opt.scars : 0};
    s.buffs.qingxin = 0; s.karma = 0;
    // v1.5 大关绑案：冲大关须先了结指定主案（此处直接置为已结，单独的大关闸口断言见 test_v15）
    var v = __game.v13.ensure(); v.cases.huichao.status = 'solved'; v.cases.huichao.grade = 'shangji'; v.cases.zhaoxin.status = 'solved'; v.cases.zhaoxin.grade = 'shangji'; v.cases.duanhun.status = 'solved'; v.cases.duanhun.grade = 'shangji'; // v1.7：大关只认「上吉」以上
    __game.closeModal(); __game.closeEventModal && __game.closeEventModal(); __game.inspect.close();
  })()`);
  await sleep(200);
}
function resIs(res) { return `(() => { const r = ${res}; return { ok: r.ok, msg: String(r.msg || '').slice(0, 160), layer: __game.state.layer, realm: __game.state.realmIdx, life: __game.state.lifespanMax }; })()`; }

// 4.1 筑基初期：缺地火
await prep(1, 1); await c.evaluate(`__game.state.currentNode = 'gate'; __game.setMode('scene'); __game.openCultModal('xiulian');`);
await sleep(500);
const bar1 = await c.evaluate(`(() => ({ hasBtn: !!document.getElementById('btnGateFire'), hasGo: !!document.getElementById('btnGoDanxia'), txt: (document.querySelector('.dark-box') || {}).innerText || '' }))()`);
check('修行页：筑基初期显示「缺地火」卡点条 + 前往丹霞峰/开炉按钮', bar1.hasBtn && bar1.hasGo, { hasBtn: bar1.hasBtn, hasGo: bar1.hasGo });
await sleep(200); await c.shot(OUTDIR + '/07_修行页_筑基初期_缺地火卡点.png');
const chk1 = await c.evaluate(`(() => { const r = __game.breakthroughCheck(); return { ok: r.ok, reason: r.reason, miss: r.gateMissing }; })()`);
check('未过卡点：breakthroughCheck 拒绝并给出缺地火原因', chk1.ok === false && chk1.miss === 'fire' && chk1.reason.includes('缺地火'), chk1.miss);
await c.clickSelector('#btnGoDanxia'); await sleep(600);
const atDx = await c.evaluate(`({ node: __game.state.currentNode, mode: __game.state.mode })`);
check('点「前往丹霞峰」→ 实到丹霞峰场景', atDx.node === 'danxia' && atDx.mode === 'scene', atDx);
await c.clickSelector('#btnGateFire'); await sleep(600);
const fireState = await c.evaluate(`(() => ({ flag: __game.state.cult.gateJsFire, money: __game.state.money, bag: __game.bagCount('dan_ningyuan') }))()`);
check('点「借地火开炉」：gateJsFire=true、扣 40 灵钱、行囊 +凝元丹×1', fireState.flag === true && fireState.bag >= 1 && fireState.money === 560, fireState);
await sleep(200); await c.shot(OUTDIR + '/08_修行页_筑基初期_卡点已过.png');
await c.clickSelector('#btnDoBreak'); await sleep(500);
const after1 = await c.evaluate(`({ layer: __game.state.layer, realm: __game.state.realmIdx, sel: __game.getActiveModal() })`);
check('点「冲关破境」：筑基初期 → 筑基中期', after1.layer === 2 && after1.realm === 1, after1);
await c.evaluate(`__game.closeModal()`);

// 4.2 筑基中期：缺护道阵
await prep(1, 2); await c.evaluate(`__game.state.currentNode = 'gate'; __game.setMode('scene'); __game.openCultModal('xiulian');`);
await sleep(450);
const bar2 = await c.evaluate(`(() => ({ hasBtn: !!document.getElementById('btnGateArray'), hasGo: !!document.getElementById('btnGoLibrary') }))()`);
await c.clickSelector('#btnGoLibrary'); await sleep(600);
const atLib2 = await c.evaluate(`({ node: __game.state.currentNode })`);
await c.clickSelector('#btnGateArray'); await sleep(500);
const arrState = await c.evaluate(`({ flag: __game.state.cult.gateJsArray, money: __game.state.money })`);
check('筑基中期「缺护道阵」：前往藏经阁 → 借阵图（扣 60，flag 置位）', bar2.hasBtn && bar2.hasGo && atLib2.node === 'library' && arrState.flag === true && arrState.money === 540, { atLib2, arrState });
await c.clickSelector('#btnDoBreak'); await sleep(500);
const after2 = await c.evaluate(`({ layer: __game.state.layer })`);
check('冲关：筑基中期 → 筑基后期', after2.layer === 3, after2);
await c.evaluate(`__game.closeModal()`);

// 4.3 筑基后期：缺心境（须破/设 ≥2 局）
await prep(1, 3, { broken: 1 }); await c.evaluate(`__game.state.currentNode = 'library'; __game.setMode('scene'); __game.openCultModal('xiulian');`);
await sleep(450);
await c.evaluate(`__game.v12.gateXin()`);
const xinFail = await c.evaluate(`({ flag: __game.state.cult.gateJsXin })`);
check('照心壁静坐：破/设不足 2 局时被拒（局中无根）', xinFail.flag === false, xinFail);
await prep(1, 3, { broken: 2 }); await c.evaluate(`__game.state.currentNode = 'library'; __game.setMode('scene'); __game.openCultModal('xiulian');`);
await sleep(450);
await c.clickSelector('#btnGateXin'); await sleep(500);
const xinOk = await c.evaluate(`({ flag: __game.state.cult.gateJsXin })`);
await c.clickSelector('#btnDoBreak'); await sleep(500);
const after3 = await c.evaluate(`({ layer: __game.state.layer })`);
check('筑基后期「缺心境」：≥2 局过卡点 → 冲建筑基圆满', xinOk.flag === true && after3.layer === 4, { xinOk, after3 });
await c.evaluate(`__game.closeModal()`);

// 4.4 筑基圆满：缺资粮 + 护心丹 → 紫府
await prep(1, 4);
await c.evaluate(`__game.openCultModal('xiulian')`); await sleep(400);
const chk4 = await c.evaluate(`(() => { const r = __game.breakthroughCheck(); return { ok: r.ok, reason: r.reason }; })()`);
check('筑基圆满未服护心丹：breakthroughCheck 提示须护脉之物', chk4.ok === false && chk4.reason.includes('护'), chk4);
await c.evaluate(`__game.state.buffs.qingxin = 1; __game.openCultModal('xiulian')`); await sleep(400);
await c.clickSelector('#btnDoBreak'); await sleep(600);
const after4 = await c.evaluate(`({ realm: __game.state.realmIdx, layer: __game.state.layer, life: __game.state.lifespanMax })`);
check('筑基圆满 → 紫府初期（境界 2、寿元上限 360）', after4.realm === 2 && after4.layer === 1 && after4.life === 360, after4);
await sleep(200); await c.shot(OUTDIR + '/09_冲关成功_紫府初开.png');
await c.evaluate(`__game.closeModal()`);

// 4.5 紫府初期：缺紫府温养
await prep(2, 1, { money: 600 }); await c.evaluate(`__game.state.currentNode = 'library'; __game.setMode('scene'); __game.openCultModal('xiulian');`);
await sleep(450);
const barZ = await c.evaluate(`(() => ({ hasBtn: !!document.getElementById('btnGateZifu'), hasGo: !!document.getElementById('btnGoDanxia') }))()`);
await c.clickSelector('#btnGoDanxia'); await sleep(600);
await c.clickSelector('#btnGateZifu'); await sleep(500);
const zf = await c.evaluate(`({ flag: __game.state.cult.gateZifu, money: __game.state.money })`);
await c.clickSelector('#btnDoBreak'); await sleep(500);
const after5 = await c.evaluate(`({ realm: __game.state.realmIdx, layer: __game.state.layer })`);
check('紫府初期「缺紫府温养」：地火井旁温养三日 → 冲关到紫府圆满（扣 80）', barZ.hasBtn && zf.flag === true && zf.money === 520 && after5.realm === 2 && after5.layer === 2, { zf, after5 });
await c.evaluate(`__game.closeModal()`);

// ============ 5. 紫府圆满 → 结丹大劫（先失败后成功） ============
await prep(2, 2, { money: 600, scars: 0 });
await c.evaluate(`__game.state.currentNode = 'danxia'; __game.setMode('scene'); __game.openCultModal('xiulian')`); await sleep(450);
const barJ = await c.evaluate(`(() => ({ hasBuy: !!document.getElementById('btnBuyJinsui'), txt: document.getElementById('modalBox').innerText.slice(0, 400) }))()`);
check('紫府圆满：卡点「缺结丹灵物·金髓」显示，可请丹房代寻', barJ.hasBuy && barJ.txt.includes('结丹灵物'), barJ.hasBuy);
await c.clickSelector('#btnBuyJinsui'); await sleep(500);
const hasJ = await c.evaluate(`({ j: __game.bagCount('item_jinsui'), money: __game.state.money })`);
check('请丹房代寻金髓：扣 200 灵钱、得金髓×1', hasJ.j === 1 && hasJ.money === 400, hasJ);
await c.closeModal ? null : null;
await c.evaluate(`__game.closeModal(); __game.openCultModal('xiulian')`); await sleep(400);
await c.clickSelector('#btnDoBreak'); await sleep(500);
const jd1 = await c.evaluate(`(() => ({ ev: __game.getEventOpen(), opts: document.querySelectorAll('[data-jdopt]').length, txt: document.getElementById('eventBox').innerText.slice(0, 90) }))()`);
check('点「冲关破境」→ 弹出结丹大劫·三重雷火问心（第 1 问 3 选项）', jd1.ev && jd1.opts === 3 && jd1.txt.includes('结丹大劫'), jd1);
await sleep(300); await c.shot(OUTDIR + '/10_结丹大劫_三重雷火问心.png');
const g1 = await c.evaluate(`__game.v15.jindanGood()`);
await c.clickSelector('[data-jdopt="' + g1[0].indexOf(false) + '"]'); await sleep(500);
const jdFail = await c.evaluate(`(() => ({ scars: __game.state.cult.scars, realm: __game.state.realmIdx, layer: __game.state.layer, prog: __game.state.cult.layerProgress, txt: document.getElementById('modalBox').innerText.slice(0, 80) }))()`);
check('答错一问 → 雷火反噬：道基刻痕 +1、仍紫府圆满、进度跌至 60%', jdFail.scars === 1 && jdFail.realm === 2 && jdFail.layer === 2 && jdFail.prog === 60 && jdFail.txt.includes('雷火反噬'), jdFail);
await c.evaluate(`__game.closeModal()`);

await prep(2, 2, { money: 600 });
await c.evaluate(`__game.bagAdd('item_jinsui', 1); __game.state.currentNode = 'danxia'; __game.setMode('scene'); __game.openCultModal('xiulian')`); await sleep(450);
await c.clickSelector('#btnDoBreak'); await sleep(500);
const gJ1 = await c.evaluate(`__game.v15.jindanGood()`); await c.clickSelector('[data-jdopt="' + gJ1[0].indexOf(true) + '"]'); await sleep(350);
const jdQ2 = await c.evaluate(`document.getElementById('eventBox').innerText.slice(0, 40)`);
for (let qi = 1; qi <= 2; qi++) { const gs = await c.evaluate(`__game.v15.jindanGood()`); await c.clickSelector('[data-jdopt="' + gs[qi].indexOf(true) + '"]'); await sleep(qi === 1 ? 350 : 600); }
const jdOk = await c.evaluate(`(() => ({ realm: __game.state.realmIdx, layer: __game.state.layer, life: __game.state.lifespanMax, title: __game.state.title, txt: document.getElementById('modalBox').innerText.slice(0, 120), ev: __game.getEventOpen() }))()`);
check('三问皆答本心 → 结丹功成：金丹初期（境界 3）、寿元 500、得称号', jdQ2.includes('2 / 3') && jdOk.realm === 3 && jdOk.layer === 1 && jdOk.life === 500 && jdOk.txt.includes('金丹功成') && !!jdOk.title, { realm: jdOk.realm, title: jdOk.title });
await sleep(300); await c.shot(OUTDIR + '/11_结丹功成_金丹初期.png');
await c.evaluate(`__game.closeModal()`);

const chkMax = await c.evaluate(`(() => { const r = __game.breakthroughCheck(); return { ok: r.ok, reason: r.reason, final: r.final }; })()`);
check('金丹初期：本版最高境界提示（后续待续）', chkMax.ok === false && !!chkMax.final, chkMax.reason);
const spd = await c.evaluate(`(() => { const s = __game.calcSpeed().eff; return s; })()`);
check('金丹脚力生效（基础 900 里/时辰 × 层数加成）', spd >= 900, spd);
const aura = await c.evaluate(`(() => { __game.state.currentNode = 'danxia'; __game.setMode('scene'); __game.v12.fxTick(0.016); return __game.v12.art(); })()`);
check('金丹灵环显示（scene 模式 auraVisible=true）', aura.auraVisible === true, aura);
await c.evaluate(`(() => { __game.state.lightPreset='day'; __game.state.totalMinutes=10*60; __game.applyLighting(); __game.resetCamForMode(); __game.camState.radius=12.5; __game.renderAllUI(); })()`);
await sleep(900); await c.shot(OUTDIR + '/12_金丹_丹霞峰_金环.png');

// ============ 6. 高阶机缘池 & 凝元丹 ============
const hiSpawn = await c.evaluate(`(() => {
  __game.state.realmIdx = 2; __game.state.layer = 2;
  const list = [];
  for (let i = 0; i < 6; i++){ const o = __game.spawnOpportunity(); list.push(o && o.tplId); }
  __game.state.opps = __game.state.opps.filter(o => ['jinsui','cangjing','shihuo','songjun','canfu','chenxiang','huodan'].indexOf(o.tplId) < 0);
  __game.spawnOpportunity('jinsui', 0, 0);
  return list;
})()`);
check('筑基以上机缘池：spawnOpportunity 全部抽到高阶模板（v1.2 三模板 + v1.3 新四模板）', hiSpawn.every(x => ['jinsui', 'cangjing', 'shihuo', 'songjun', 'canfu', 'chenxiang', 'huodan'].includes(x)), hiSpawn);

const hiEv = await c.evaluate(`(() => {
  const opp = __game.state.opps.find(o => ['jinsui','cangjing','shihuo'].includes(o.tplId) && o.status === 'open');
  const r = __game.openCaseBook('opp', opp.uid);
  const txt = document.getElementById('modalBox').innerText;
  return { uid: opp.uid, tpl: opp.tplId, hasTitle: txt.indexOf(opp.title) >= 0, hasTact: document.querySelectorAll('[data-opact]').length || document.querySelectorAll('#modalBox button').length };
})()`);
check('新机缘卷宗可打开（统一卷宗渲染新模板）', hiEv.hasTitle && hiEv.hasTact > 3, { tpl: hiEv.tpl, btns: hiEv.hasTact });
await sleep(300); await c.shot(OUTDIR + '/13_新机缘卷宗_金髓芝.png');
await c.evaluate(`__game.closeModal()`);

const feed = await c.evaluate(`(() => {
  __game.state.realmIdx = 1; __game.state.layer = 2; __game.state.cult.layerProgress = 0;
  __game.bagAdd('dan_ningyuan', 1);
  const msg = __game.useItem('dan_ningyuan');
  return { prog: __game.state.cult.layerProgress, txt: String(msg).slice(0, 80) };
})()`);
check('服凝元丹：筑基期修为进度 +12%', Math.abs(feed.prog - 12) < 0.01 && feed.txt.includes('12%'), feed);

// ============ 汇总 ============
check('全流程无运行时异常', c.errors.length === 0, c.errors);
console.log('\n=== 汇总 ===');
const pass = results.filter(r => r.ok).length;
console.log('PASS ' + pass + ' / ' + results.length);
if (pass < results.length) { console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name)); process.exitCode = 1; }
c.close();
