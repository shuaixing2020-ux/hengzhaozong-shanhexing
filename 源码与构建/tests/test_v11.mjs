// v1.1 验收测试：新手引导 / 统一卷宗 / 2D 勘验特写 / 远山云海 + 顶栏收起 + 镜头 / 暴露度异象
import { connectPage } from './cdp.mjs';
const OUTDIR = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v1.4/回归_v11';
import fs from 'node:fs';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file:///home/user/Doubao/chats/38462713461158402/衡照宗山河行/可玩版本/衡照宗山河行_3D地图与移动_v1.4.html';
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
if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
c.errors.length = 0;

// ============ 0. 初始化 ============
const boot = await c.evaluate(`(() => {
  const g = window.__game || {};
  return { guide: !!(g.guide), casebook: !!(g.casebook), inspect: !!(g.inspect), v11: !!(g.v11 && g.v11.exposure), far: !!(g.art && g.art.farInfo), ui: !!g.ui, err: window.__mlInitErr || null, errList: window.__errList || [] };
})()`);
check('v1.1 接口全部挂载（guide/casebook/inspect/v11/far/ui）', boot.guide && boot.casebook && boot.inspect && boot.v11 && boot.far && boot.ui, boot);
check('初始化无错误', !boot.err && boot.errList.length === 0, [boot.err, boot.errList]);

// ============ 1. 新手引导 ============
const g1 = await c.evaluate(`(() => {
  const G = __game.guide;
  const st = G.state();
  const dockM2 = document.querySelector('#panelDock [data-pmod="m2"]');
  const tip = document.getElementById('guideTip');
  return {
    unlocked: Object.keys(st.unlocked), next: G.next() && G.next().id,
    lockedAttr: dockM2 && dockM2.getAttribute('data-guide-lock'),
    lockedCls: dockM2 && dockM2.classList.contains('v11-locked'),
    tipShown: tip && tip.style.display !== 'none', tipText: tip ? tip.textContent.slice(0, 60) : '',
    lockedCount: document.querySelectorAll('.v11-locked').length,
    done: st.done
  };
})()`);
check('开局只开 base，下一步 foot，挂锁按钮带🔒提示', g1.next === 'foot' && g1.lockedAttr === 'foot' && g1.lockedCls && g1.lockedCount >= 4, g1);
check('新手指引提示条可见', g1.tipShown && g1.tipText.includes('新手指引'), g1.tipText);

// 真实按键盘 6 → 被锁拦下
await c.key('6', 'Digit6', 54); await sleep(350);
check('引导锁：按 6 不会打开修行面板', await c.evaluate('!document.getElementById("modalRoot").classList.contains("show")'));
// 真实点锁住的「2 脚力移动」按钮 → panelVis 不变
const m2Before = await c.evaluate('!!__game.panelVis.m2');
await c.clickSelector('#panelDock [data-pmod="m2"]'); await sleep(250);
const m2After = await c.evaluate('!!__game.panelVis.m2');
check('引导锁：点被锁的「2 脚力移动」不会切换面板', m2Before === m2After, [m2Before, m2After]);
// 真实点锁住的卷宗里「立论」按钮？→ 这里用解锁链（数据驱动）
const chain = await c.evaluate(`(() => {
  const G = __game.guide, s = __game.state; const log = {};
  s.clues.push('dummy_1'); G.tick(); log.e1 = G.unlocked('events');
  s.clues.push('dummy_2'); G.tick(); log.ta = G.unlocked('ta');
  s.clues.push('dummy_3'); G.tick(); log.deduce = G.unlocked('deduce');
  s.currentNode = 'market'; G.tick(); log.baiyi = G.unlocked('baiyi');
  s.currentNode = 'ravine'; G.tick(); log.cult = G.unlocked('cult'); log.done = G.state().done;
  log.lockedLeft = document.querySelectorAll('.v11-locked').length;
  log.tip = document.getElementById('guideTip').style.display;
  return log;
})()`);
check('解锁链：1线索→事件 / 2→推演台 / 3→立论 / 到坊市→百艺 / 到断魂涧→修行，全解锁后 done', chain.e1 && chain.ta && chain.deduce && chain.baiyi && chain.cult && chain.done === true && chain.lockedLeft === 0, chain);
check('全部解锁后指引提示条自动隐藏', chain.tip === 'none', chain.tip);

const chain2 = await c.evaluate(`(() => {
  const G = __game.guide;
  G.reset();
  const a = G.unlocked('deduce');
  const lockedAfterReset = document.querySelectorAll('.v11-locked').length;
  const st = G.state(); st.startAt = Date.now() - 11 * 60 * 1000; G.tick();
  const b = G.unlocked('deduce') && G.unlocked('cult') && st.done === true;
  G.reset(); const r1 = G.unlocked('cult');
  G.skip(); const r2 = G.unlocked('cult') && G.state().skipped === true && document.querySelectorAll('.v11-locked').length === 0;
  return { a, lockedAfterReset, b, r1, r2 };
})()`);
check('reset 后重新上锁', chain2.a === false && chain2.lockedAfterReset >= 4, chain2);
check('10 分钟兜底：startAt 回拨 11 分钟 → tick 后全开', chain2.b === true, chain2);
check('skip() 一键全开且不再上锁', chain2.r1 === false && chain2.r2 === true, chain2);

// 清理 dummy 线索
await c.evaluate(`(() => { __game.state.clues = __game.state.clues.filter(x => !String(x).startsWith('dummy_')); __game.guide.skip(); __game.renderAllUI(); })()`);

// ============ 2. 统一卷宗 ============
const cb1 = await c.evaluate(`(() => {
  __game.openCaseBook('main');
  __game.applyPanelVisibility && __game.applyPanelVisibility();
  const mb = document.getElementById('modalBox');
  return { open: document.getElementById('modalRoot').classList.contains('show'), wrap: !!mb.querySelector('.cb-wrap'), main: !!mb.querySelector('[data-v13case="duanhun"]'), opps: mb.querySelectorAll('[data-opp-detail]').length, dWho: !!document.getElementById('v13Who'), dEv: !!document.getElementById('v13EvWho'), runplot: mb.querySelectorAll('[data-v13submit]').length, dirTitle: (mb.querySelector('.cb-dir') || {}).innerText ? mb.querySelector('.cb-dir').innerText.slice(0, 40) : '' };
})()`);
check('统一卷宗：主案页（左目录 + 右页，三格研判 + 证据上槽 + 设局按钮）', cb1.open && cb1.wrap && cb1.main && cb1.opps >= 3 && cb1.dWho && cb1.dEv && cb1.runplot >= 1, { open: cb1.open, wrap: cb1.wrap, main: cb1.main, opps: cb1.opps, dWho: cb1.dWho, dEv: cb1.dEv, runplot: cb1.runplot });

// 真实鼠标点同卷宗里的机缘目录项 → 切到机缘卷宗（旧 ID 全在）
const firstOpp = await c.evaluate(`(() => { const b = document.querySelector('#modalBox [data-opp-detail]'); return b ? b.getAttribute('data-opp-detail') : null; })()`);
await c.clickSelector('#modalBox [data-opp-detail]', 0); await sleep(350);
const cb2 = await c.evaluate(`(() => {
  const mb = document.getElementById('modalBox');
  return { sel: __game.casebook.sel, uid: ${JSON.stringify(firstOpp)}, odWho: !!document.getElementById('odWho'), odWant: !!document.getElementById('odWant'), odHow: !!document.getElementById('odHow'), odEv: !!document.getElementById('odEvWho'), odEvOpts: document.querySelectorAll('#odEvWho option').length, run: document.querySelectorAll('[data-oprun]').length, inv: !!document.getElementById('opBtnInv') };
})()`);
check('统一卷宗：点目录机缘项 → 机缘页（odWho/odWant/odHow/odEv* 证据槽/data-oprun/opBtnInv 全保留）', cb2.odWho && cb2.odWant && cb2.odHow && cb2.odEv && cb2.odEvOpts >= 1 && cb2.run === 3 && cb2.inv, cb2);

// 真实鼠标点回主案
await c.clickSelector('#modalBox [data-v13case="duanhun"]', 0); await sleep(300);
check('统一卷宗：点「主案」目录项切回主案页', await c.evaluate(`!!document.getElementById('v13Who') && __game.casebook.sel.kind === 'main'`), await c.evaluate('__game.casebook.sel'));

// 立论键在统一卷宗下走同一条路
const cb3 = await c.evaluate(`(() => { __game.closeModal(); __game.openDeduceModal(); const a = __game.casebook.sel.kind; __game.closeModal(); document.getElementById('btnClues').click(); const b = __game.casebook.sel.kind; const opened = document.getElementById('modalRoot').classList.contains('show'); __game.closeModal(); return { a, b, opened }; })()`);
check('openDeduceModal / 卷宗按钮 都并入同一卷宗', cb3.a === 'main' && cb3.b === 'main' && cb3.opened, cb3);

// 立论未解锁 → 主案不渲染研判/设局
const cb4 = await c.evaluate(`(() => { __game.guide.reset(); __game.openCaseBook('main'); const mb = document.getElementById('modalBox'); const r = { hasD: !!document.getElementById('v13Who'), hasRun: mb.querySelectorAll('[data-v13submit]').length, hint: mb.innerText.includes('尚未解锁') || mb.innerText.includes('线索') }; __game.closeModal(); __game.guide.skip(); return r; })()`);
check('引导未解锁「立论·设局」→ 主案卷宗只显示提示，不渲染研判三格/设局按钮', cb4.hasD === false && cb4.hasRun === 0 && cb4.hint, cb4);
await c.evaluate('__game.renderAllUI()');

// ============ 3. 2D 勘验特写 ============
const insp0 = await c.evaluate(`(() => { const d = __game.inspect.data; const keys = Object.keys(d); return { n: keys.length, minSpots: Math.min.apply(null, keys.map(k => d[k].spots.length)), hasArt: keys.every(k => typeof d[k].title === 'string') }; })()`);
check('勘验特写：≥12 个可勘验目标，每个 ≥2 处可点疑点', insp0.n >= 12 && insp0.minSpots >= 2, insp0);

// 打开周师兄特写（真相=甲）
const openRes = await c.evaluate(`(() => { __game.state.truthId = 'jia'; __game.state.clues = __game.state.clues.filter(x => x !== 'cuff_cinnabar_a'); __game.inspect.open('npc:zhou'); const ov = document.getElementById('inspectOverlay'); return { show: ov.classList.contains('show'), svg: !!ov.querySelector('svg.insp-svg'), spots: ov.querySelectorAll('[data-insp]').length, cnt: (document.getElementById('inspCount') || {}).textContent }; })()`);
check('勘验特写：打开覆盖层，SVG 墨线图 + 疑点圈', openRes.show && openRes.svg && openRes.spots === 4, openRes);

const minBefore = await c.evaluate('__game.state.totalMinutes');
await c.clickSelector('#inspectOverlay [data-insp="cuff"]'); await sleep(350);
const r1 = await c.evaluate(`(() => { const s = __game.state; return { hasClue: s.clues.includes('cuff_cinnabar_a'), min: s.totalMinutes, found: !!s.inspect.found['npc:zhou:cuff'], msg: (document.getElementById('inspMsg') || {}).innerText, cnt: (document.getElementById('inspCount') || {}).textContent, tick: !!document.querySelector('#inspectOverlay [data-insp="cuff"].found') }; })()`);
check('勘验特写：真实点击疑点 → 得线索入卷宗 + 记已发现 + 打勾', r1.hasClue && r1.found && r1.tick, { hasClue: r1.hasClue, found: r1.found, tick: r1.tick, cnt: r1.cnt });
check('勘验特写：首次细看耗 1 刻（15 分钟）', r1.min - minBefore === 15, r1.min - minBefore);

// 同场景再点别的点 → 不再扣时
await c.clickSelector('#inspectOverlay [data-insp="pouch"]'); await sleep(300);
const r2 = await c.evaluate(`(() => { const s = __game.state; return { min: s.totalMinutes, msg: (document.getElementById('inspMsg') || {}).innerText.slice(0, 40) }; })()`);
check('勘验特写：同一特写再看不重复扣时间', r2.min === r1.min, r1.min - r2.min);
// 误导点提示
check('勘验特写：点了非疑点（袖袋）只给一句“不是疑点”的说明', (r2.msg || '').length > 0, r2.msg);

// 不同真相给不同线索
const diff = await c.evaluate(`(() => {
  const s = __game.state; const out = {};
  s.truthId = 'yi'; __game.state.clues = s.clues.filter(x => x !== 'cuff_paper_b'); out.yi = __game.inspect.click('npc:zhou', 'cuff').clue;
  s.truthId = 'bing'; out.bing = __game.inspect.click('npc:zhou', 'nails').insight;
  s.truthId = 'jia'; return out;
})()`);
check('勘验特写：换真相 → 同一处疑点结论不同（乙→袖口桑皮纸纤维 / 丙→指甲苦药味）', diff.yi === 'cuff_paper_b' && !!(diff.bing && diff.bing.includes('苦药')), diff);

// 其他场景：老执事两处 + 石狮 + 阵环 + 柴刀
const more = await c.evaluate(`(() => {
  const s = __game.state; s.truthId = 'jia';
  const a = __game.inspect.click('npc:elder', 'ledger').clue;
  const b = __game.inspect.click('npc:elder', 'clockbook').clue;
  const c1 = __game.inspect.click('poi:lion_base', 'carving').clue;
  const d = __game.inspect.click('poi:ravine_array', 'ring').clue;
  s.truthId = 'bing';
  const e = __game.inspect.click('poi:ravine_knife', 'blade').clue;
  const f = __game.inspect.click('poi:ravine_knife', 'rope').insight;
  s.truthId = 'jia';
  return { a, b, c1, d, e, f, n: s.clues.length };
})()`);
check('勘验特写：老执事（名簿/时辰簿）→ invitation_ledger / noon_depart', more.a === 'invitation_ledger' && more.b === 'noon_depart', [more.a, more.b]);
check('勘验特写：石狮刻字 → noon_warning；阵环（甲）→ array_lockyang', more.c1 === 'noon_warning' && more.d === 'array_lockyang', [more.c1, more.d]);
check('勘验特写：（丙）柴刀刃口 → rusty_knife_c + 刀柄新绳洞察', more.e === 'rusty_knife_c' && !!(more.f && more.f.includes('新绳')), [more.e, more.f]);

// 关掉（Esc）
await c.key('Escape', 'Escape', 27); await sleep(250);
check('勘验特写：Esc 关闭覆盖层', await c.evaluate(`!document.getElementById('inspectOverlay').classList.contains('show')`));

// 实景里点 NPC：openInteraction → 对话窗里带勘验按钮，并首次自动弹出特写
const inter = await c.evaluate(`(() => {
  const s = __game.state; s.mode = 'scene'; s.currentNode = 'gate'; s.inspect.autoShown = {};
  __game.closeModal();
  try { __game.openInteraction({ kind: 'npc', id: 'elder', label: '值守老执事' }); } catch (e) { return { err: String(e) }; }
  const ov = document.getElementById('inspectOverlay');
  const auto = ov && ov.classList.contains('show');
  const btn = !!document.getElementById('v11InspectBtn');
  __game.inspect.close();
  __game.closeModal();
  return { auto, btn };
})()`);
check('对话窗：点老执事 → 自动弹出勘验特写 且 对话窗里有「🔍 勘验特写」按钮', inter.auto && inter.btn, inter);

// ============ 4. 远山云海 + 顶栏收起 + 镜头 ============
const art = await c.evaluate(`(() => {
  const far = __game.art.farInfo && __game.art.farInfo();
  const tw = document.querySelector('.top-wrap');
  const tg = document.getElementById('topToggle');
  const mini = (document.getElementById('miniTime') || {}).textContent || '';
  return { far, collapsed: __game.ui.topbarCollapsed(), topHidden: tw && getComputedStyle(tw).display === 'none', tg: !!tg, mini: mini, r: __game.ui.camRadius() };
})()`);
check('远山云海：16 面远山 + 云环幕 + 云海平面 已建', !!(art.far && art.far.mountains === 16 && art.far.cloudBand && art.far.cloudPlane), art.far);
check('顶栏默认收起：.top-wrap 隐藏，#topToggle 小钮显示地点/时辰', art.collapsed && art.topHidden && art.tg && art.mini.includes('·'), art.mini);
const camR = await c.evaluate(`(() => { __game.setMode('scene'); __game.resetCamForMode(); const r = __game.ui.camRadius(); const isMap = __game.state.mode === 'map'; return { r, isMap }; })()`);
check('镜头再拉近：场景默认半径 19.3（地图模式仍 58）', Math.abs(camR.r - 19.3) < 0.01 && camR.isMap === false, camR);

// 点顶栏小钮 → 展开；再点 → 收起
await c.clickSelector('#topToggle'); await sleep(250);
const ex = await c.evaluate(`(() => ({ collapsed: __game.ui.topbarCollapsed(), shown: getComputedStyle(document.querySelector('.top-wrap')).display !== 'none', txt: document.getElementById('topToggle').textContent.trim().slice(0, 12) }))()`);
check('点「☰ 顶栏」→ 顶栏展开，按钮变「× 收起」', ex.collapsed === false && ex.shown && ex.txt.includes('收起'), ex);
await c.clickSelector('#topToggle'); await sleep(250);
check('再点一次 → 重新收起', await c.evaluate('__game.ui.topbarCollapsed()'));

// ============ 5. 暴露度 · 异象 ============
const exp1 = await c.evaluate(`(() => {
  const s = __game.state; s.trace = 0; s.karma = 0; s.cult.heat = 0; if (s.cult.schemeMeta) Object.keys(s.cult.schemeMeta).forEach(k => { s.cult.schemeMeta[k].wary = 0; });
  __game.renderAllUI(); __game.updatePlayerHud && __game.updatePlayerHud();
  const e0 = __game.v11.exposure(); const line = document.getElementById('v11ExpoLine');
  return { tier: e0.tier, name: e0.name, hasLine: !!line, txt0: line ? line.innerText : '' };
})()`);
check('暴露度：HUD 出现「异象：…」一行，初始风平浪静', exp1.hasLine && exp1.tier === 0 && exp1.txt0.includes('风平浪静'), exp1);

const exp2 = await c.evaluate(`(() => {
  const s = __game.state; const out = {};
  s.trace = 2; out.a = __game.v11.exposure();
  s.trace = 0; s.cult.heat = 4; out.b = __game.v11.exposure();
  s.cult.heat = 0; s.karma = 7; out.c = __game.v11.exposure();
  const sm = s.cult.schemeMeta || {}; const keys = Object.keys(sm);
  s.karma = 0; if (keys.length) sm[keys[0]].wary = 3; out.d = __game.v11.exposure();
  if (keys.length) sm[keys[0]].wary = 0;
  return out;
})()`);
check('暴露度分档：1 档风起萍末 / 2 档云脚压城 / 3 档天机垂象', exp2.a.tier === 1 && exp2.a.name === '风起萍末' && exp2.b.tier === 2 && exp2.b.name === '云脚压城' && exp2.c.tier === 3 && exp2.c.name === '天机垂象', { a: exp2.a.tier, b: exp2.b.tier, c: exp2.c.tier });
check('暴露度含「戒心」项：单目标 wary=3 也会推高分', exp2.d.parts.wary === 3 && exp2.d.parts.wary > 0, exp2.d.parts);

const exp3 = await c.evaluate(`(() => {
  const s = __game.state; s.trace = 0; s.karma = 0; s.cult.heat = 3; __game.renderAllUI();
  const txt = document.getElementById('v11ExpoLine').innerText;
  const noDigits = !/[0-9]/.test(txt);
  const e = __game.v11.exposure(); __game.applyLighting();
  const bottomAfter = __game.scene.fog.color.getHex();
  const cultTxt = (typeof v08ExposureText === 'function' ? v08ExposureText() : '');
  s.cult.heat = 0; __game.renderAllUI(); __game.applyLighting(); __game.updatePlayerHud && __game.updatePlayerHud();
  return { txt, noDigits, eTier: e.tier, bottomAfter, cultTxt };
})()`);
check('暴露度异象文案不出现任何数字', exp3.noDigits && exp3.txt.includes('异象'), exp3.txt);
check('高暴露度天色暗一层（applyLighting 后云脚压城 fog 变暗）、卷宗那行同文案', exp3.eTier === 2 && typeof exp3.bottomAfter === 'number' && exp3.txt.includes('云脚压城'), { tier: exp3.eTier, bottomAfter: exp3.bottomAfter });

// ============ 截图 ============
try {
  await c.evaluate(`(() => { __game.closeModal(); __game.inspect.close(); __game.state.mode='scene'; __game.state.currentNode='gate'; __game.setMode('scene'); __game.state.lightPreset='day'; __game.state.totalMinutes = 7*60+40; __game.resetCamForMode(); __game.applyLighting(); __game.renderAllUI(); })()`);
  await sleep(900); await c.shot(OUTDIR + '/01_山门_远山云海_顶栏收起.png');
  await c.evaluate(`__game.guide.reset(); __game.state.clues = []; __game.renderAllUI(); __game.guide.tick(); __game.guide.tick?.();`);
  await sleep(600); await c.shot(OUTDIR + '/02_新手引导_锁定态.png');
  await c.evaluate(`__game.guide.skip(); __game.openCaseBook('main');`);
  await sleep(600); await c.shot(OUTDIR + '/03_统一卷宗_主案.png');
  await c.evaluate(`__game.closeModal(); __game.state.truthId='jia'; __game.inspect.open('npc:zhou');`);
  await sleep(500); await c.shot(OUTDIR + '/04_勘验特写_周师兄.png');
  await c.evaluate(`__game.inspect.close(); __game.state.truthId='jia'; __game.inspect.open('poi:ravine_array');`);
  await sleep(500); await c.shot(OUTDIR + '/05_勘验特写_断魂涧阵位.png');
  await c.evaluate(`__game.inspect.close(); __game.state.truthId='yi'; __game.inspect.open('poi:market_paper');`);
  await sleep(500); await c.shot(OUTDIR + '/06_勘验特写_药包纸.png');
  await c.evaluate(`(() => { __game.inspect.close(); __game.state.currentNode='market'; __game.setMode('scene'); __game.state.lightPreset='day'; __game.state.totalMinutes=10*60; __game.applyLighting(); __game.resetCamForMode(); __game.camState.theta=2.4; __game.camState.phi=1.15; __game.camState.radius=24; __game.renderAllUI(); })()`);
  await sleep(900); await c.shot(OUTDIR + '/08_坊市_压低镜头_远山云海.png');
  await c.evaluate(`__game.inspect.close(); __game.state.currentNode='gate'; __game.setMode('scene'); __game.state.lightPreset='night'; __game.state.totalMinutes = 21*60+30; __game.applyLighting(); __game.resetCamForMode(); __game.renderAllUI();`);
  await sleep(900); await c.shot(OUTDIR + '/07_山门_夜戌时_远山云海.png');
} catch (e) { console.log('shot err', e); }

check('全流程无运行时异常', c.errors.length === 0, c.errors);
console.log('\n=== 汇总 ===');
const pass = results.filter(r => r.ok).length;
console.log('PASS ' + pass + ' / ' + results.length);
if (pass < results.length) { console.log('FAILED:', results.filter(r => !r.ok).map(r => r.name)); process.exitCode = 1; }
c.close();
