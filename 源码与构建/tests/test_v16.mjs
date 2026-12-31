// v1.6 验收测试：渲染减负（并入 p27_render）+ 静态模型合并（逐场景点击拾取等价性 / 遮挡淡出实测 / 设置可调）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.6';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.6.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
const c = await connectPage(9339);
const results = [];
function check(name, ok, info = '') {
  results.push({ name, ok: !!ok, info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''));
}
const KEYS = ['gate', 'market', 'ravine', 'library', 'danxia', 'dizi', 'heisong', 'luoyan', 'hantan', 'feidan'];
const waitFrames = (n) => c.evaluate(`new Promise(res => { let k = 0; function f(){ if (++k >= ${n}) res(1); else requestAnimationFrame(f); } requestAnimationFrame(f); })`, 180000);
const enterScene = (k) => c.evaluate(`(() => { const g = __game; g.state.currentNode = ${J(k)}; g.setMode('scene'); try{g.applyLighting();}catch(e){} return 1; })()`);

async function boot(url) {
  await c.nav('about:blank', 400);
  await c.nav(url, 3500);
  for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(400); }
  if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
  await c.evaluate(`(() => { const g = __game; try{g.guide && g.guide.skip && g.guide.skip();}catch(e){} try{g.closeModal(true);}catch(e){} try{g.closeEventModal && g.closeEventModal();}catch(e){} g.state.cult.injuryUntilMin = 0; g.state.buffs = g.state.buffs || {}; g.state.buffs.biyang = 99; return 1; })()`);
}

const probePick = `(() => {
  const g = __game, k = g.state.currentNode, S = g.SCENES[k], out = [];
  Object.keys(S.interactById).forEach(function(id){
    const it = S.interactById[id];
    let pt = null;
    try { pt = g.labelScreenPos(k, it.info.label); } catch (e) {}
    if (!pt || !isFinite(pt.x) || pt.x < 2 || pt.x > innerWidth - 2 || pt.y < 2 || pt.y > innerHeight - 2) pt = g.projectToScreen(it.pos[0], 1.0, it.pos[1]);
    let h = null; try { h = g.raycastInteractAt(pt.x, pt.y); } catch (e) {}
    out.push({ id: id, hit: h ? (h.kind + ':' + h.id) : null, x: Math.round(pt.x), y: Math.round(pt.y) });
  });
  return JSON.stringify(out);
})()`;

/* ============ 1. 默认（合并）模式加载 ============ */
await boot(URL);
check('v1.6 加载无运行时异常', c.errors.length === 0 && (await c.evaluate('(window.__errList||[]).length')) === 0 && !(await c.evaluate('window.__mlInitErr || ""')), [c.errors.slice(0, 3), await c.evaluate('JSON.stringify(window.__errList||[])')]);
c.errors.length = 0;

const ro0 = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt && __game.renderOpt.state())`));
check('渲染模块并入：__game.renderOpt 已挂载，默认阴影 4 帧刷新 / 像素比上限 1.5', !!ro0 && ro0.shadowEvery === 4 && ro0.maxPixelRatio === 1.5 && ro0.mergeDisabled === false, ro0 && { shadowEvery: ro0.shadowEvery, maxPixelRatio: ro0.maxPixelRatio });

const se1 = await c.evaluate(`__game.renderOpt.setShadowEvery(2)`);
const se2 = await c.evaluate(`__game.renderOpt.shadowEvery()`);
const se3 = await c.evaluate(`(__game.renderOpt.setShadowEvery(4), __game.renderOpt.shadowEvery())`);
check('阴影刷新间隔可调（卡顿时可改 2 帧）：setShadowEvery(2) → 2 → 还原 4', se1 === 2 && se2 === 2 && se3 === 4, [se1, se2, se3]);

const pr = await c.evaluate(`__game.renderOpt.setMaxPixelRatio(1.5)`);
check('像素比设置接口可用（setMaxPixelRatio）', pr === 1.5, pr);

/* ============ 2. 静态合并统计与安全性 ============ */
const merged = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt.merged())`));
const sum = (arr, f) => arr.reduce((a, k) => a + ((merged[k] && merged[k][f]) || 0), 0);
check('三级静态合并全部生效（g 小建筑组 / f 非遮挡件 / c 遮挡散件分块）', ['g', 'f', 'c'].every(t => KEYS.some(k => merged[k] && merged[k].tiers && merged[k].tiers[t] > 0)), Object.fromEntries(KEYS.map(k => [k, merged[k] && merged[k].saved])));
check('主要场景网格数明显下降：山门 ≥140 / 坊市 ≥120 / 断魂涧 ≥110 / 藏经阁 ≥50', merged.gate.saved >= 140 && merged.market.saved >= 120 && merged.ravine.saved >= 110 && merged.library.saved >= 50, { gate: merged.gate.saved, market: merged.market.saved, ravine: merged.ravine.saved, library: merged.library.saved });
check('各场景合并后网格数 = 原网格数 − 合并节省（自洽）', KEYS.every(k => merged[k].after === merged[k].before - merged[k].saved && merged[k].mergedBuckets === merged[k].tiers.g + merged[k].tiers.f + merged[k].tiers.c), Object.fromEntries(KEYS.map(k => [k, merged[k].before + '→' + merged[k].after])));

const safety = JSON.parse(await c.evaluate(`(() => {
  const g = __game, out = {};
  for (const k in g.SCENES){
    const S = g.SCENES[k]; let interMerged = 0, interMeshes = 0, rigMerged = 0, rigNodes = 0, badGeo = 0, badFade = 0, dynMerged = 0;
    S.interactables.forEach(function(gr){ gr.traverse(function(o){ if (o.isMesh){ interMeshes++; if (o.userData && o.userData.v16Merged) interMerged++; } }); });
    S.group.traverse(function(o){
      if (o.userData && o.userData.rig){ rigNodes++; o.traverse(function(m){ if (m.isMesh && m.userData && m.userData.v16Merged) rigMerged++; }); }
      if (o.isMesh && o.userData && o.userData.v16Merged != null){
        const G = o.geometry, P = G.attributes.position;
        if (!P || !G.attributes.normal || !G.attributes.uv || !G.index) badGeo++;
        for (let i = 0; i < P.count * 3; i++){ if (!isFinite(P.array[i])){ badGeo++; break; } }
        if (o.userData.v16SkipFade && o.userData.v16Tier !== 'f') badFade++;
        if (o.userData.v16Tier === 'f' && !o.userData.v16SkipFade) badFade++;
      }
      if (o.isSprite || o.isPoints){ if (o.userData && o.userData.v16Merged) dynMerged++; }
    });
    out[k] = { interMerged: interMerged, interMeshes: interMeshes, rigMerged: rigMerged, rigNodes: rigNodes, badGeo: badGeo, badFade: badFade, dynMerged: dynMerged };
  }
  return JSON.stringify(out);
})()`));
check('交互件（NPC/丹炉/药包等）一个网格都没被合并', KEYS.every(k => safety[k].interMerged === 0 && safety[k].interMeshes > 0), safety.gate);
check('NPC 骨架（rig）所在网格一个都没被合并，rig 节点仍在', KEYS.every(k => safety[k].rigMerged === 0) && KEYS.reduce((a, k) => a + safety[k].rigNodes, 0) > 0, Object.fromEntries(KEYS.map(k => [k, safety[k].rigNodes]).filter(e => e[1] > 0)));
check('合并出的网格几何完整（position/normal/uv/index、无 NaN）且淡出标记正确', KEYS.every(k => safety[k].badGeo === 0 && safety[k].badFade === 0 && safety[k].dynMerged === 0), Object.fromEntries(KEYS.map(k => [k, [safety[k].badGeo, safety[k].badFade]])));

/* ============ 3. 合并模式下逐场景点击拾取 ============ */
const pickMerged = {};
for (const k of KEYS) {
  await enterScene(k);
  await waitFrames(3);
  pickMerged[k] = JSON.parse(await c.evaluate(probePick));
}
const nullHits = KEYS.flatMap(k => pickMerged[k].filter(x => !x.hit).map(x => k + ':' + x.id));
const totalInter = KEYS.reduce((a, k) => a + pickMerged[k].length, 0);
check('合并后逐场景点击拾取：所有交互物投影点都能命中交互（无「点不到」）', nullHits.length === 0 && totalInter > 20, { total: totalInter, nullHits: nullHits });

/* ============ 4. 遮挡淡出实测：坊市北缘 + 镜头转到北面，被北侧屋子挡住 ============ */
await enterScene('market');
await waitFrames(2);
const house = JSON.parse(await c.evaluate(`(() => {
  const g = __game, S = g.SCENES.market, THREE = window.THREE, box = new THREE.Box3(), sz = new THREE.Vector3();
  let best = null;
  S.group.children.forEach(function(top){
    if (top.isMesh || top.isSprite || top.isPoints) return;
    let cnt = 0, bad = false; top.traverse(function(o){ if (o.isMesh) cnt++; if (o.userData && (o.userData.interact || o.userData.rig)) bad = true; });
    if (!cnt || bad) return;
    box.setFromObject(top); if (box.isEmpty()) return; box.getSize(sz);
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    if (sz.y < 4.5 || Math.abs(cx) > 2.5 || cz > -8 || cz < -14) return; // 坊市北侧正对出生点的那栋大屋
    if (!best || sz.y > best.sy) best = { cx: cx, cz: cz, sy: sz.y, sx: sz.x, sz: sz.z, cnt: cnt };
  });
  return JSON.stringify(best);
})()`));
check('坊市北侧找到正对镜头的大屋（可被镜头挡住）', !!house, house && { cx: +house.cx.toFixed(1), cz: +house.cz.toFixed(1), sy: +house.sy.toFixed(1), cnt: house.cnt });

await c.evaluate(`(() => {
  const g = __game;
  g.player.x = 0; g.player.z = -5.9; g.playerGroup.position.set(0, 0, -5.9);   // 可行走范围北缘（bounds.minZ = -6.4）
  g.camState.theta = Math.PI; g.camState.phi = 0.86; g.camState.radius = 21;    // 镜头绕到北面：屋子夹在镜头与主角之间
  g.camState.target.set(0, 1.2, -5.9);
  return 1;
})()`);
await waitFrames(3);
const fadeBehind = JSON.parse(await c.evaluate(`(() => { const r = __game.renderOpt.tickFade(); __game.SCENES.market.group.traverse(function(o){ if (o.isMesh && o.userData && o.userData.ghost) o.userData.__t16faded = 1; }); return JSON.stringify(r); })()`));
await sleep(320);
const fadeBehind2 = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt.tickFade())`));
const mergedFaded = await c.evaluate(`(() => { let n = 0, g = 0; __game.SCENES.market.group.traverse(function(o){ if (o.isMesh && o.userData && o.userData.__t16faded){ n++; if (o.userData.v16Merged) g++; } }); return JSON.stringify({ n: n, g: g }); })()`);
check('走到坊市北缘、镜头转到北面：北侧屋子挡住主角并变半透明（淡出 ≥3 个网格）', fadeBehind.fadeCount >= 3, { count: fadeBehind.fadeCount, names: fadeBehind.lastFade.slice(0, 5) });
check('再次 tick 保持淡出（不闪烁）', fadeBehind2.fadeCount === fadeBehind.fadeCount, fadeBehind2.fadeCount);
check('被淡出的物件里包含「合并后的小建筑组整组」（g 级合并件随整组一起淡出）', JSON.parse(mergedFaded).g >= 1, JSON.parse(mergedFaded));

const ghostOk = JSON.parse(await c.evaluate(`(() => {
  const S = __game.SCENES.market; let n = 0, ghost = 0;
  S.group.traverse(function(o){ if (o.isMesh && o.userData && o.userData.ghost){ n++; if (o.material === o.userData.ghost && o.material.transparent && Math.abs(o.material.opacity - 0.2) < 0.01) ghost++; } });
  return JSON.stringify({ n: n, ghost: ghost });
})()`));
check('淡出中的网格确实换成了 opacity 0.2 的半透明材质', ghostOk.n > 0 && ghostOk.ghost === ghostOk.n, ghostOk);
await c.shot(OUTDIR + '/03_v16_market_fade_behind_house.png');

await c.evaluate(`(() => {
  const g = __game; const sp = g.SCENES.market.spawn || [0, 5.2];
  g.player.x = sp[0]; g.player.z = sp[1]; g.playerGroup.position.set(sp[0], 0, sp[1]);
  g.camState.target.set(sp[0], 1.2, sp[1]);
  if (g.resetCamForMode) g.resetCamForMode();
  return 1;
})()`);
await waitFrames(3);
const fadeRestored = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt.tickFade())`));
const stillFaded = JSON.parse(await c.evaluate(`(() => { const out = []; __game.SCENES.market.group.traverse(function(o){ if (o.isMesh && o.userData && o.userData.ghost){ out.push({ name: o.userData.v16Name || o.name, was: !!o.userData.__t16faded }); } }); return JSON.stringify(out); })()`));
check('走回出生点后：刚才淡出的屋子网格全部复原（不再半透明）', stillFaded.every(x => !x.was), { fadeCount: fadeRestored.fadeCount, still: stillFaded.map(x => x.name + (x.was ? '*' : '')) });
check('出生点仅剩牌匾那一块自然淡出（对应当前镜头下的牌坊匾额，属正常遮挡）', fadeRestored.fadeCount <= 1, fadeRestored.lastFade);

/* ============ 5. 截图（合并模式） ============ */
for (const k of ['gate', 'market', 'ravine', 'danxia', 'library']) {
  await enterScene(k);
  await waitFrames(4);
  await c.shot(OUTDIR + '/merged_' + k + '.png');
}

/* ============ 6. 对照：?nomerge=1（只有渲染减负、不合并）点击拾取等价性 ============ */
await boot(URL + '?nomerge=1');
const roN = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt.state())`));
check('?nomerge=1 对照组：合并被关闭（mergeDisabled=true，网格数不变）', roN.mergeDisabled === true && Object.keys(roN.merged).length === 0, { mergeDisabled: roN.mergeDisabled });
const pickBase = {};
for (const k of ['gate', 'market', 'ravine', 'library', 'danxia', 'dizi']) {
  await enterScene(k);
  await waitFrames(3);
  pickBase[k] = JSON.parse(await c.evaluate(probePick));
}
let same = 0, diff = 0, diffList = [];
for (const k of Object.keys(pickBase)) {
  const a = pickMerged[k], b = pickBase[k];
  for (let i = 0; i < b.length; i++) {
    const x = a[i] || {};
    if (x.id === b[i].id && x.hit === b[i].hit) same++; else { diff++; diffList.push(k + ':' + b[i].id + ' ' + b[i].hit + '→' + x.hit); }
  }
}
check('点击拾取等价性（合并前 vs 合并后，同坐标同命中）：6 个场景全部一致', diff === 0 && same > 20, { same: same, diff: diff, diffList: diffList.slice(0, 6) });

for (const k of ['gate', 'market']) {
  await enterScene(k);
  await waitFrames(4);
  await c.shot(OUTDIR + '/base_' + k + '.png');
}

/* ============ 7. 性能实测（读取 bench_v16.json） ============ */
let bench = null;
try { bench = JSON.parse(fs.readFileSync(OUTDIR + '/bench_v16.json', 'utf8')); } catch (e) {}
if (bench) {
  check('绘制调用 A/B：山门 / 坊市 / 断魂涧 合并后均下降', bench.gate.calls_merged < bench.gate.calls_nomerge && bench.market.calls_merged < bench.market.calls_nomerge && bench.ravine.calls_merged < bench.ravine.calls_nomerge, { gate: bench.gate.calls_nomerge + '→' + bench.gate.calls_merged, market: bench.market.calls_nomerge + '→' + bench.market.calls_merged, ravine: bench.ravine.calls_nomerge + '→' + bench.ravine.calls_merged });
} else {
  check('bench_v16.json 存在（性能实测已跑）', false, 'missing');
}

const errsEnd = c.errors.slice(0, 4);
check('全流程结束时无运行时异常', errsEnd.length === 0, errsEnd);
c.close();

const passed = results.filter(r => r.ok).length;
console.log('\n=== v1.6: ' + passed + '/' + results.length + ' ===');
try { fs.writeFileSync(OUTDIR + '/test_v16_result.json', JSON.stringify({ when: new Date().toISOString(), passed, total: results.length, results, merged, pickMerged }, null, 1)); } catch (e) {}
process.exit(0);
