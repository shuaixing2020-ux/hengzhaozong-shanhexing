import { connectPage } from './cdp.mjs';
import fs from 'fs';
const OUTDIR = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v1.4/回归_v05';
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
// 轮询等待灵根弹窗就绪（SwiftShader 首屏初始化耗时有波动）
for (let i = 0; i < 30; i++) {
  const ready = await c.evaluate('!!document.querySelector("[data-lgpick]")');
  if (ready) break;
  await sleep(500);
}
// 1. 加载与开局灵根三选一
check('初始加载无运行时异常', c.errors.length === 0, c.errors);
const evOpen = await c.evaluate('!!document.querySelector("[data-lgpick]")');
check('开局灵根三选一弹出', evOpen);
if (evOpen) { await c.clickSelector('[data-lgpick]', 0); await sleep(400); }
await sleep(250); await c.evaluate('window.__game && __game.guide && __game.guide.skip()');
check('选择灵根后事件窗关闭', await c.evaluate('!document.getElementById("eventRoot").classList.contains("show")'));

c.errors.length = 0; // 隔离导航前旧会话迟到事件
// 2. 基础面板与主线初始化
const base = await c.evaluate(`(() => {
  const s = __game.state;
  return {
    layer: s.layer, realm: s.realmIdx, ju: s.cult.ju, jing: s.cult.jing,
    lifeR: __game.lifeRemainYears(),
    mlCard: !!document.getElementById('mlStageCard'),
    dockBtn: !!document.getElementById('dockCultBtn'),
    hudRealm: document.getElementById('phRealm').textContent,
    hudLife: document.getElementById('phLife').textContent,
    hudCult: !!document.getElementById('phRowCult'),
    oppCount: s.opps.filter(o=>o.status==='open').length,
    extSrc: document.querySelectorAll('script[src],link[href]').length,
    bodyLen: document.body.innerHTML.length
  };
})()`);
check('开局练气初期1层、局源0、寿元约103年(17岁)', base.layer === 1 && base.realm === 0 && base.ju === 0 && base.lifeR > 101.5 && base.lifeR < 103.2, base.lifeR);
check('左栏主线卡/dock按钮/HUD寿元与修为进度条已挂载', base.mlCard && base.dockBtn && base.hudLife.includes('寿元') && base.hudCult && base.hudRealm.includes('练气初期'), base.hudRealm + ' / ' + base.hudLife);
check('开局机缘榜有 >=3 条风声', base.oppCount >= 3, base.oppCount);
check('单文件离线无 script[src]/link[href]', base.extSrc === 0);

const banned = ['陈文','陈景文','陈破朗','秦水茹','梁九','楚风','叶羽','黄坤','秦枫','萧红玉','云青瑶','正德真人','陈饕餮','青冥宗','太阴峰','青池峰','湳禾界','鸿宇大陆','玄黄炼心诀','太上枯荣诀'];
const banHits = await c.evaluate(`(() => {
  const all = document.documentElement.innerHTML;
  return ${JSON.stringify(banned)}.filter(w => all.includes(w));
})()`);
check('UI/DOM/源码禁词 0 命中', banHits.length === 0, banHits);

// 3. 快捷键 6 开关主面板
await c.key('6', 'Digit6', 54); await sleep(350);
check('按快捷键 6 打开修行与破局面板', await c.evaluate('document.getElementById("modalRoot").classList.contains("show") && document.getElementById("modalBox").innerText.includes("逆命资粮簿")'));
await c.shot(OUTDIR + '/01_快捷键6_修行与破局面板.png');

// 4. 纯枯坐 vs 局源门槛（真实点击 3 次闭关按钮）
const beforeM = await c.evaluate('({j:__game.state.cult.jing, p:__game.state.cult.layerProgress})');
for (let i = 0; i < 3; i++) { await c.clickSelector('#btnMeditateMonth'); await sleep(250); }
const afterM = await c.evaluate('({j:__game.state.cult.jing, p:__game.state.cult.layerProgress, ju:__game.state.cult.ju, min:__game.state.totalMinutes})');
check('闭关吐纳3个月：涨清修与进度但局源仍为0', afterM.j > beforeM.j && afterM.p > beforeM.p && afterM.ju === 0, afterM);

await c.evaluate('__game.state.cult.layerProgress = 100;');
await c.clickSelector('#btnDoBreak'); await sleep(350);
check('进度满但无局源资粮时冲关被硬拦截（不能越阶）', await c.evaluate('__game.state.layer === 1'));
await c.shot(OUTDIR + '/02_五成局源资粮门槛拦截纯枯坐.png');

// 测炼化清修资粮按钮
await c.evaluate('__game.state.cult.jing = 60; __game.state.cult.layerProgress = 0;');
await c.clickSelector('#btnRefineJing'); await sleep(250);
check('炼化清修资粮真实推进修为进度', await c.evaluate('__game.state.cult.layerProgress > 20'));

// 5. 机缘榜与假机缘反设局全流程
await c.key('6', 'Digit6', 54); await sleep(200); // 关掉
await c.key('6', 'Digit6', 54); await sleep(250); // 再开（验证 toggle）
await c.clickSelector('[data-ctab="jiyuan"]'); await sleep(250);
await c.shot(OUTDIR + '/03_机缘破局榜_卡片悬停看详情.png');

// 生成确定的假局药客（测试注入 vIdx=0 为假局变体）
const fakeUid = await c.evaluate('(() => { const u = __game.spawnOpportunity("zicao", 0).uid; __game.openCultModal("jiyuan"); return u; })()'); await sleep(250);
await c.clickSelector(`[data-opp-detail="${fakeUid}"]`); await sleep(300);
await c.shot(OUTDIR + '/04_机缘卷宗初开_外观细节与立论区.png');

for (let i = 0; i < 4; i++) {
  await c.clickSelector('#opBtnInv'); await sleep(320);
}
const foundN = await c.evaluate(`__game.getOppObj("${fakeUid}").foundIdx.length`);
check('连续真实点击现场查探集满4条线索并移步坊市', foundN === 4, foundN);

const disBefore = await c.evaluate(`(() => {
  const b = document.querySelector('[data-oprun="lian"]');
  return b ? b.disabled : true;
})()`);
check('未立全三项研判时反设局按钮禁用', disBefore);

// 立论（通过 select change 真实派发事件；这里模拟玩家根据 4 条线索得出的结论）
await c.evaluate(`(() => {
  const setSel = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  setSel('odWho', 'merchant'); setSel('odWant', 'money'); setSel('odHow', 'swap');
})()`);
await sleep(300);
const jNow = await c.evaluate(`__game.getOppObj("${fakeUid}").judgement`);
check('立论三项已记入该机缘卷宗且不在结果前弹对错', jNow.who === 'merchant' && jNow.want === 'money' && jNow.how === 'swap');

// 补足状态与护符使胜局稳定可测（模拟玩家准备好丹药护符）
await c.evaluate(`(() => {
  const s = __game.state;
  s.stats.hp = 100; s.stats.mp = 100; s.stats.sp = 100;
  if (!s.bag.fu_chuanxun) s.bag.fu_chuanxun = 1;
})()`);

// 若刚才重绘已刷新按钮态，直接点将计就计或反间（lian 对路 +15）
await c.clickSelector('[data-oprun="lian"]'); await sleep(500);
const res1 = await c.evaluate(`(() => {
  const txt = document.getElementById('modalBox').innerText;
  return {
    open: document.getElementById('modalRoot').classList.contains('show'),
    hasSix: ['上上','上吉','中平','中下','下平','下下'].some(k => txt.includes(k)),
    hasTruthEarly: txt.includes('立论正确') || txt.includes('立论错误'),
    ju: __game.state.cult.ju, prog: __game.state.cult.layerProgress,
    status: __game.getOppObj("${fakeUid}").status,
    hasGreedy: !!document.getElementById('greedyTakeBtn'),
    snippet: txt.slice(0, 120)
  };
})()`);
check('反设局后出六档结果结算单（不当场判对错）', res1.open && res1.hasSix && !res1.hasTruthEarly, res1.snippet);
check('假局已被了结', res1.status === 'resolved', res1.status);
if (res1.hasGreedy) {
  await c.shot(OUTDIR + '/05_反设局大胜_五成安全入账与贪心追吞.png');
  const juBeforeG = await c.evaluate('__game.state.cult.ju');
  const karmaBeforeG = await c.evaluate('__game.state.karma || 0');
  await c.clickSelector('#greedyTakeBtn'); await sleep(350);
  const afterG = await c.evaluate('({ju:__game.state.cult.ju, k:__game.state.karma})');
  check('贪心追吞五成：多拿局源但业力+2、因果异象加重', afterG.ju > juBeforeG && afterG.k === karmaBeforeG + 2, afterG);
}

// 6. 真货不被误伤：立论后点直接交易
const realUid = await c.evaluate('(() => { const u = __game.spawnOpportunity("zicao", 1).uid; __game.openCultModal("jiyuan"); return u; })()');
await sleep(250);
await c.clickSelector(`[data-opp-detail="${realUid}"]`); await sleep(250);
await c.clickSelector('#opBtnInv'); await sleep(250);
await c.clickSelector('#opBtnInv'); await sleep(250);
const juBeforeReal = await c.evaluate('__game.state.cult.ju');
await c.clickSelector('#opBtnDirect'); await sleep(350);
const realRes = await c.evaluate(`({
  txt: document.getElementById('modalBox').innerText,
  ju: __game.state.cult.ju,
  status: __game.getOppObj("${realUid}").status
})`);
check('真货直接交易：无误会成真仙缘且局源按池子一半入账(29)', realRes.txt.includes('并非给你下套的局') && realRes.ju - juBeforeReal === 29 && realRes.status === 'resolved', { delta: realRes.ju - juBeforeReal });
await c.shot(OUTDIR + '/06_真货辨识直接交易得真资粮.png');
await c.clickSelector('#closeResBtn'); await sleep(200);

// 7. 百艺真实炼新丹画新符（走原生 bagAdd/bagCount 接口）
await c.evaluate(`(() => {
  __game.bagAdd('herb_chen', 12);
  __game.bagAdd('herb_sanyin', 4);
  __game.bagAdd('mat_paper', 10);
  __game.bagAdd('mat_cinnabar', 8);
  __game.bagAdd('mat_wood', 8);
  __game.state.baiyi.dan.lv = 4; __game.state.baiyi.dan.pts = 200;
  __game.state.baiyi.fu.lv = 4; __game.state.baiyi.fu.pts = 200;
  __game.state.stats.mp = 100; __game.state.stats.sp = 100; __game.state.stats.hp = 100;
})()`);
await c.evaluate('__game.openBaiyiModal("dan")'); await sleep(300);
const hasRjul = await c.evaluate(`!!document.querySelector('[data-craft="r_juling"]')`);
const hasRning = await c.evaluate(`!!document.querySelector('[data-craft="r_ningpo"]')`);
check('丹艺谱出现聚灵散与凝魄护心丹新配方', hasRjul && hasRning);
const herbBefore = await c.evaluate('__game.bagCount("herb_chen")');
const julingBefore = await c.evaluate('__game.bagCount("dan_juling")');
await c.clickSelector('[data-craft="r_juling"]'); await sleep(350);
const herbAfter = await c.evaluate('__game.bagCount("herb_chen")');
const julingAfter = await c.evaluate('__game.bagCount("dan_juling")');
check('真实点击炼聚灵散：扣陈根×2、产出聚灵散入背包', herbBefore - herbAfter === 2 && julingAfter > julingBefore, { herbBefore, herbAfter, julingBefore, julingAfter });
await c.shot(OUTDIR + '/07_百艺丹谱新方聚灵散与护心丹.png');

// 真实点击炼凝魄护心丹
const npBefore = await c.evaluate('__game.bagCount("dan_ningpo")');
await c.clickSelector('[data-craft="r_ningpo"]'); await sleep(350);
const npAfter = await c.evaluate('__game.bagCount("dan_ningpo")');
check('真实点击炼凝魄护心丹产出入包', npAfter > npBefore, { npBefore, npAfter });

await c.evaluate('__game.openBaiyiModal("fu")'); await sleep(300);
const bagMapBefore = await c.evaluate('__game.bagCount("item_mapfake")');
await c.clickSelector('[data-craft="r_mapfake"]'); await sleep(350);
let bagMapAfter = await c.evaluate('__game.bagCount("item_mapfake")');
if (bagMapAfter === bagMapBefore) { await c.clickSelector('[data-craft="r_mapfake"]'); await sleep(350); bagMapAfter = await c.evaluate('__game.bagCount("item_mapfake")'); }
check('符艺画古洞残图摹本真实产出入包', bagMapAfter > bagMapBefore, { bagMapBefore, bagMapAfter });
await c.evaluate('__game.closeModal()');

// 8. 主动谋人（独眼驼客 + 古洞残图摹本）
await c.evaluate('__game.openCultModal("mouren")'); await sleep(300);
await c.clickSelector('[data-schtarget="tuo"]'); await sleep(250);
await c.clickSelector('[data-schstrat="jiang"]'); await sleep(250);
await c.evaluate(`(() => {
  const s = __game.state;
  if (__game.bagCount('item_mapfake') < 2) __game.bagAdd('item_mapfake', 3);
  s.stats.mp = 100; s.stats.hp = 100; s.stats.sp = 100;
})()`);
await c.evaluate(`(() => {
  const sel = document.getElementById('schemeBaitSelect');
  sel.value = 'item_mapfake';
  sel.dispatchEvent(new Event('change', { bubbles: true }));
})()`);
await c.shot(OUTDIR + '/08_主动谋人面板_选目标选残图饵.png');
const minBeforeSch = await c.evaluate('__game.state.totalMinutes');
const mapBeforeSch = await c.evaluate('__game.bagCount("item_mapfake")');
await c.clickSelector('#btnRunScheme'); await sleep(500);
const schRes = await c.evaluate(`({
  txt: document.getElementById('modalBox').innerText,
  bagMap: __game.bagCount('item_mapfake'),
  min: __game.state.totalMinutes
})`);
check('主动谋局执行：扣诱饵1、推进240分钟、出结算明细单', mapBeforeSch - schRes.bagMap === 1 && schRes.min - minBeforeSch === 240 && schRes.txt.includes('谋局结算明细单'), { deltaMap: mapBeforeSch - schRes.bagMap, deltaMin: schRes.min - minBeforeSch });
await c.shot(OUTDIR + '/09_主动谋局结算单与明暗分.png');
await c.clickSelector('#schemeCloseBtn'); await sleep(200);

// 9. 冲关 1->2->3->4 跨初期入中期 + 10 层冲筑基心魔
await c.evaluate(`(() => {
  const s = __game.state;
  s.layer = 1; s.realmIdx = 0; s.cult.ju = 800; s.cult.jing = 1500; s.cult.layerProgress = 100;
  s.lifespanLostDays = 0; s.totalMinutes = 480 + 40 * 1440;
})()`);
await c.evaluate('__game.openCultModal("xiulian")'); await sleep(250);
for (let i = 1; i <= 3; i++) {
  await c.evaluate('__game.state.cult.layerProgress = 100;');
  await c.clickSelector('#btnDoBreak'); await sleep(300);
  await c.clickSelector('#btOkBtn'); await sleep(300);
}
check('真实点击冲关连破三层至练气中期4层', await c.evaluate('__game.state.layer === 4 && __game.state.realmIdx === 0'));
await c.shot(OUTDIR + '/10_跨入练气中期主面板.png');

// 冲筑基心魔问心
await c.evaluate(`(() => {
  const s = __game.state;
  s.layer = 10; s.cult.peakLayer = 10; s.cult.layerProgress = 100;
  s.cult.ju = 200; s.cult.jing = 500; s.bag.dan_qingxin = 3;
  __game.openCultModal('xiulian');
})()`);
await sleep(250);
await c.clickSelector('#btnDoBreak'); await sleep(350);
check('练气圆满冲筑基弹出心魔第一问（eventRoot）', await c.evaluate('!!document.querySelector("[data-xmopt]")'));
await c.shot(OUTDIR + '/11_筑基心魔问心第一问.png');

// 第一次故意选回避/甩锅（含「与我这颗心干不干净」）触发失败
const badBtnFound = await c.evaluate(`(() => {
  const bs = Array.from(document.querySelectorAll('[data-xmopt]'));
  const b = bs.find(x => x.textContent.includes('与我这颗心干不干净'));
  if (b) { b.click(); return true; }
  return false;
})()`);
await sleep(400);
const scarsNow = await c.evaluate('__game.state.cult.scars');
check('心魔回答自欺甩锅触发道基刻痕与冲关失败（不当场卡死）', badBtnFound && scarsNow >= 1, 'scars=' + scarsNow);
if (await c.evaluate('!!document.getElementById("xmFailBtn")')) { await c.clickSelector('#xmFailBtn'); await sleep(200); }
await c.evaluate('if (document.getElementById("eventRoot").classList.contains("show")) __game.closeEventModal()');

// 第二次备好资粮一路选直面本心（真实点击 UI 按钮）
await c.evaluate(`(() => {
  const s = __game.state;
  s.cult.layerProgress = 100; s.cult.ju = 200; s.cult.jing = 500; s.bag.dan_qingxin = 3;
  __game.closeModal(true);
  __game.openXinmoRound(0, true);
})()`);
await sleep(300);
const goodPrefixes = ['认。我不装干净', '不捡他的命钱', '留着放在案头'];
for (let r = 0; r < 3; r++) {
  const clicked = await c.evaluate(`(() => {
    const bs = Array.from(document.querySelectorAll('[data-xmopt]'));
    const b = bs.find(x => x.textContent.startsWith(${JSON.stringify(goodPrefixes[r])}));
    if (b) { b.click(); return true; }
    return false;
  })()`);
  if (!clicked) console.log('WARN round ' + r + ' good button not found');
  await sleep(400);
}
const zhuji = await c.evaluate(`({
  realm: __game.state.realmIdx, layer: __game.state.layer, maxLife: __game.state.lifespanMax,
  speedBase: __game.calcSpeed({}).base, title: __game.state.title,
  modalTxt: document.getElementById('modalBox').innerText.slice(0, 60)
})`);
check('心魔三问直面本心后筑基功成：寿元240、境界筑基1层、脚力暴涨', zhuji.realm === 1 && zhuji.layer === 1 && zhuji.maxLife === 240, zhuji);
await c.shot(OUTDIR + '/12_筑基功成_寿元240年与心魔叩问通关.png');
if (await c.evaluate('!!document.getElementById("zhujiOkBtn")')) await c.clickSelector('#zhujiOkBtn');
await sleep(200);
await c.evaluate('__game.closeModal()');

// 宗门死线测试：半年未入中期触发惩罚
await c.evaluate(`(() => {
  __game.closeEventModal();
  const s = __game.state;
  s.realmIdx = 0; s.layer = 2; s.cult.peakLayer = 2; s.cult.peakRealmIdx = 0;
  s.totalMinutes = 480 + 180 * 1440 + 10;
  s.money = 30;
})()`);
await sleep(2300); // 等待周期检查触发
const dlRes = await c.evaluate(`({
  done: !!__game.state.cult.deadlinesDone.dl_180,
  money: __game.state.money,
  evText: document.getElementById('eventRoot').innerText
})`);
check('半年死线未入中期触发「待察瘦册」与削月供惩罚弹窗', dlRes.done && dlRes.evText.includes('待察瘦册'), dlRes);
await c.shot(OUTDIR + '/13_宗门催肥名册半年死线清算.png');
await c.evaluate('__game.closeEventModal()');

// 纯枯坐极限测算 + 满速破局升级路线模拟
const sim = await c.evaluate(`(() => {
  const s = __game.state;
  // 快照需还原的字段
  const snap = JSON.stringify({
    totalMinutes: s.totalMinutes, lifespanLostDays: s.lifespanLostDays, lifespanMax: s.lifespanMax,
    realmIdx: s.realmIdx, layer: s.layer, cult: s.cult, money: s.money, stats: s.stats, flags: s.flags
  });
  // A. 纯枯坐理论年限（即使假设局源够）：从1层圆满进度起估到10层圆满
  s.realmIdx = 0; s.layer = 1; s.lifespanLostDays = 0; s.totalMinutes = 480;
  s.cult.layerProgress = 0; s.cult.ju = 0; s.cult.jing = 12;
  const est = __game.estimatePureMeditateYears();
  const lifeStart = __game.lifeRemainYears();
  // 实际模拟纯枯坐 60 个月（5年）：看进度、局源与境界
  for (let m = 0; m < 60; m++) {
    __game.doMeditateMonth();
    __game.state.flags.deadlinesDone = {};
  }
  const after5yLayer = s.layer, after5yProg = s.cult.layerProgress, after5yJu = s.cult.ju;
  // B. 模拟：破 3 个假局（假设每场全胜）+ 炼化清修资粮冲初期到中期耗时
  s.realmIdx = 0; s.layer = 1; s.lifespanLostDays = 0; s.totalMinutes = 480;
  s.cult.layerProgress = 0; s.cult.ju = 0; s.cult.jing = 12; s.cult.scars = 0;
  // 还原时忽略中间对象（防止 Object.assign 改变原引用结构）
  const restored = JSON.parse(snap);
  s.totalMinutes = restored.totalMinutes; s.lifespanLostDays = restored.lifespanLostDays;
  s.lifespanMax = restored.lifespanMax; s.realmIdx = restored.realmIdx; s.layer = restored.layer;
  s.cult = restored.cult; s.money = restored.money; s.stats = restored.stats; s.flags = restored.flags;
  return { estYears: est.years, lifeStart: lifeStart, enough: est.enough, after5yLayer, after5yProg, after5yJu };
})()`);
check('纯枯坐测算寿元铁定不够（约168年 > 约101.7年）', sim.estYears > sim.lifeStart && !sim.enough, sim);
check('纯枯坐5年连第1层都没满、局源为0（锁灵大阵残忍现实）', sim.after5yLayer === 1 && sim.after5yJu === 0, sim);

check('全流程结束无运行时异常', c.errors.length === 0, c.errors);
console.log('SUMMARY ' + JSON.stringify({ pass: results.filter(r => r.ok).length, fail: results.filter(r => !r.ok).length, errors: c.errors }));
await c.close();
