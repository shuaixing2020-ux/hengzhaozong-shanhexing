// v1.8 验收测试：后处理管线 + 天空/高度雾 + 画质三档
// ① 默认档：软件渲染（SwiftShader）→ 省电 low（= v1.7 直出），真实显卡（autoFor）→ 极致
// ② 三档切换：std → MSAA2 / shadowEvery2 / RT samples2；ultra → MSAA4 / samples4 / 像素比2 / tilt；
//              low → 释放 RT、回到 shadowEvery4 / 像素比1.5
// ③ 持久化 + URL：localStorage 记住选择；?nopost=1 强制直出；?post=ultra|std 指定
// ④ 天空升级：正午 sunI 高、午夜 0 + 星闪；雨天/雾天太阳被遮；高度雾 chunk 已生效且未改 scene.fog 数值
// ⑤ 像素对比（PIL）：同机位 noon 山门 low/std/ultra 差异；夜景灯笼高光；非黑屏
// ⑥ UI：顶栏「画质」按钮 → 弹窗 → 点「极致」→ 档位与 localStorage 变化
// ⑦ 试玩版：无 window.__game，画质按钮仍可用（点弹窗切到标准）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.8';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.8.html';
const TRIAL_URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.8_试玩版.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);

const PY_DIFF = `
import sys, json
from PIL import Image, ImageStat, ImageChops
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB')
box = (420, 280, 1180, 720)
a = a.crop(box); b = b.crop(box)
d = ImageChops.difference(a, b)
st = ImageStat.Stat(d)
ga = a.convert('L'); ha = ga.histogram(); na = sum(ha)
gb = b.convert('L'); hb = gb.histogram(); nb = sum(hb)
def pct(h, n, q):
    acc = 0
    for i in range(256):
        acc += h[i]
        if acc / n >= q: return i
    return 255
print(json.dumps({'diffMean': sum(st.mean) / 3, 'aMean': ImageStat.Stat(ga).mean[0], 'bMean': ImageStat.Stat(gb).mean[0],
  'aP5': pct(ha, na, 0.05), 'bP5': pct(hb, nb, 0.05), 'aP95': pct(ha, na, 0.95), 'bP95': pct(hb, nb, 0.95),
  'aP99': pct(ha, na, 0.99), 'bP99': pct(hb, nb, 0.99), 'w': a.size[0], 'h': a.size[1]}))
`;
function pyDiff(a, b) {
  const out = execFileSync('python3', ['-c', PY_DIFF, a, b], { encoding: 'utf8' });
  return JSON.parse(out.trim());
}

const c = await connectPage(9339);
// 挂 console 钩子：捕 THREE 的 shader 编译报错（走 console.error，不是 exception）
await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__clog = [];
  (function(){ const ce = console.error;
    console.error = function(){ try { window.__clog.push(Array.prototype.map.call(arguments, a => (typeof a === 'string' ? a : (a && a.message ? a.message : String(a)))).join(' ').slice(0, 300)); } catch(e){} return ce.apply(console, arguments); };
  })();
`});

const results = [];
function check(name, ok, info = '') {
  results.push({ name: name, ok: !!ok, info: info });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (info !== '' ? ' | ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 300) : ''));
}

async function boot(url, clearQ) {
  await c.nav('about:blank', 300);
  await c.nav(url, 3500);
  if (clearQ) { await c.evaluate(`(() => { try { localStorage.removeItem('hz_shanhe_quality_v18'); } catch(e){} })()`); await c.nav(url, 3500); }
  for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(400); }
  if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
  await c.evaluate(`(() => { const g = window.__game; try { if (g) { g.guide && g.guide.skip && g.guide.skip(); } } catch(e){} try { if (g) g.closeModal(true); } catch(e){} return 1; })()`);
  await sleep(300);
}
const waitFrames = async (n, timeout = 30000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const f = await c.evaluate(`(window.__game && __game.post) ? __game.post.state().frames : -1`);
    if (f >= n) return f;
    await sleep(200);
  }
  return await c.evaluate(`__game.post.state().frames`);
};
const paused = () => c.evaluate(`(() => { const g = __game; g.state.speedMult = 0; })()`);
async function scene(node, mins, weather) {
  await c.evaluate(`(() => { const g = __game; g.state.speedMult = 0; g.state.weather = ${J(weather)}; g.state.totalMinutes = ${mins}; g.state.currentNode = ${J(node)}; g.setMode('scene'); g.applyLighting(); })()`);
  await sleep(700);
}
const shutUI = () => c.evaluate(`(() => { const g = __game; try { g.closeModal(true); } catch(e){} try { g.closeEventModal && g.closeEventModal(); } catch(e){} const er = document.getElementById('eventRoot'); if (er) er.classList.remove('show'); return 1; })()`);
const state = () => c.evaluate(`JSON.stringify(__game.post.state())`).then(s => JSON.parse(s));

/* ================= A. 加载 + 默认档 ================= */
await boot(URL, true);
const err0 = await c.evaluate(`JSON.stringify({ el: (window.__errList || []).slice(0, 3), ml: window.__mlInitErr || '', clog: (window.__clog || []).filter(x => /shader|ERROR/i.test(x)).slice(0, 3) })`).then(JSON.parse);
check('v1.8 调试版加载无异常（无 JS 异常 / 无 shader 编译报错）',
  c.errors.length === 0 && err0.el.length === 0 && !err0.ml && err0.clog.length === 0, { errors: c.errors.slice(0, 3), err0 });
c.errors.length = 0;

let s0 = await state();
check('默认档（本机 SwiftShader 软件渲染）→ 省电 low，直出不开后处理，RT 不创建',
  s0.level === 'low' && s0.reason === 'auto:soft' && s0.enabled === false && s0.rt === null && s0.caps.msaa === 0 && /swiftshader/i.test(s0.gpu) && s0.err === '',
  { level: s0.level, reason: s0.reason, gpu: s0.gpu.slice(0, 60) });
const af = await c.evaluate(`JSON.stringify([__game.post.autoFor('Apple M3 Pro'), __game.post.autoFor('ANGLE (NVIDIA GeForce RTX 4070 Direct3D11)'), __game.post.autoFor('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'), __game.post.autoFor('llvmpipe (LLVM 15.0)')])`).then(JSON.parse);
check('autoFor：真显卡 → ultra；SwiftShader / llvmpipe → low', af[0] === 'ultra' && af[1] === 'ultra' && af[2] === 'low' && af[3] === 'low', af);
check('顶栏「画质」按钮已注入且显示 省电·自动', (await c.evaluate(`(document.getElementById('btnQuality') || {}).textContent || ''`)) === '画质 · 省电·自动', await c.evaluate(`(document.getElementById('btnQuality') || {}).textContent || ''`));
check('高度雾 chunk 已 patch（v18HF 在 fog_fragment 里）+ 天空 shader 已换 v1.8（skyV18）',
  (await c.evaluate('__game.post.heightFog()')) === true && (await c.evaluate('__game.post.sky().skyV18')) === true, '');
const fogNoon = await c.evaluate(`(() => { const g = __game; g.state.weather = 'clear'; g.state.mode = 'scene'; g.state.totalMinutes = 720; g.applyLighting(); return JSON.stringify(__game.post.fog()); })()`).then(JSON.parse);
check('高度雾没有改 scene.fog 的数值（正午晴 fog.density 仍 0.0042）', Math.abs(fogNoon.density - 0.0042) < 1e-6, fogNoon);

/* ================= B. 档位切换 ================= */
await paused();
await c.evaluate('__game.post.setQuality("low")');
await scene('gate', 720, 'clear');
await sleep(1200);
await c.shot(OUTDIR + '/01_v18_山门_午时_省电基准.png');
const roLow = await c.evaluate('JSON.stringify(__game.renderOpt.state())').then(JSON.parse);

const lvStd = await c.evaluate('__game.post.setQuality("std")');
let sStd = await state();
check('切「标准」：level=std，MSAA2 + 单轮 Bloom + 颗粒；shadowEvery=2，像素比上限 1.5；RT 1600×1000 samples=2',
  lvStd === 'std' && sStd.level === 'std' && sStd.reason === 'user' && sStd.enabled === true && sStd.caps.msaa === 2 && sStd.caps.bloom === true && sStd.caps.tilt === false && sStd.caps.grain === true
  && sStd.rt && sStd.rt.samples === 2 && sStd.rt.w === 1600 && sStd.rt.h === 1000 && sStd.caps.shadowEvery === 2 && sStd.caps.maxPixelRatio === 1.5, { level: sStd.level, caps: sStd.caps, rt: sStd.rt });
const fStd = await waitFrames(4);
sStd = await state();
check('标准档渲染推进（frames ≥ 4）且无异常、无 shader 报错', fStd >= 4 && sStd.err === '' && c.errors.length === 0 && (await c.evaluate(`(window.__clog||[]).filter(x=>/shader|ERROR/i.test(x)).length`)) === 0, { frames: fStd, err: sStd.err, errors: c.errors.slice(0, 2) });
await c.shot(OUTDIR + '/02_v18_山门_午时_标准.png');

const lvUltra = await c.evaluate('__game.post.setQuality("ultra")');
let sUltra = await state();
check('切「极致」：MSAA4 + tilt + 像素比 2 + 阴影每帧；RT samples=4；renderOpt 同步（maxPixelRatio 2 / shadowEvery 1）',
  lvUltra === 'ultra' && sUltra.level === 'ultra' && sUltra.caps.msaa === 4 && sUltra.caps.tilt === true && sUltra.caps.maxPixelRatio === 2 && sUltra.caps.shadowEvery === 1
  && sUltra.rt && sUltra.rt.samples === 4, { caps: sUltra.caps, rt: sUltra.rt });
const fUltra = await waitFrames(4);
const roUltra = await c.evaluate('JSON.stringify(__game.renderOpt.state())').then(JSON.parse);
sUltra = await state();
check('极致档渲染推进（frames ≥ 4）且无异常；renderOpt 与档位一致', fUltra >= 4 && sUltra.err === '' && roUltra.maxPixelRatio === 2 && roUltra.shadowEvery === 1, { frames: fUltra, ro: { pr: roUltra.maxPixelRatio, se: roUltra.shadowEvery }, err: sUltra.err });
await c.shot(OUTDIR + '/03_v18_山门_午时_极致.png');

await c.evaluate('__game.post.setQuality("low")');
await sleep(500);
let sLow = await state();
const roLow2 = await c.evaluate('JSON.stringify(__game.renderOpt.state())').then(JSON.parse);
check('切回「省电」：释放 RT（rt=null, enabled=false, frames 归零），renderOpt 回到 v1.7 参数（shadowEvery 4 / 像素比 1.5）',
  sLow.level === 'low' && sLow.enabled === false && sLow.rt === null && sLow.frames === 0 && roLow2.shadowEvery === 4 && roLow2.maxPixelRatio === 1.5 && roLow.shadowEvery === 4,
  { rt: sLow.rt, ro: { se: roLow2.shadowEvery, pr: roLow2.maxPixelRatio } });

// setParam 可用
const sp = await c.evaluate('JSON.stringify([__game.post.setParam("bloom", 0.5), __game.post.setParam("nope", 1)])').then(JSON.parse);
check('__game.post.setParam 可调参数（bloom → 0.5；未知参数返回 null）', sp[0] === 0.5 && sp[1] === null, sp);
await c.evaluate('__game.post.setParam("bloom", 0.55)');

/* ================= C. 持久化 + URL 参数 ================= */
await c.evaluate('__game.post.setQuality("std")');
await c.nav(URL, 3500);
await sleep(600);
let sReload = await state();
check('localStorage 记住选择：刷新后 quality=std / level=std / reason=user', sReload.quality === 'std' && sReload.level === 'std' && sReload.reason === 'user', { q: sReload.quality, l: sReload.level, r: sReload.reason });

await c.nav(URL + '?nopost=1', 3500);
await sleep(600);
let sNp = await state();
check('?nopost=1 强制直出：level=low / reason=url:nopost（本地存的 std 不生效）', sNp.level === 'low' && sNp.reason === 'url:nopost' && sNp.enabled === false && sNp.rt === null && sNp.quality === 'std', { l: sNp.level, r: sNp.reason, q: sNp.quality });

await c.nav(URL + '?post=ultra', 3500);
await sleep(600);
let sPu = await state();
check('?post=ultra 直接指定档位：level=ultra / reason=url:post', sPu.level === 'ultra' && sPu.reason === 'url:post' && sPu.rt && sPu.rt.samples === 4, { l: sPu.level, r: sPu.reason });

await c.evaluate(`(() => { try { localStorage.removeItem('hz_shanhe_quality_v18'); } catch(e){} })()`);
await c.nav(URL, 3500);
await sleep(500);
let sFresh = await state();
check('清掉本地记录后再刷新：回到自动档（软件渲染 → low / auto:soft）', sFresh.quality === 'auto' && sFresh.level === 'low' && sFresh.reason === 'auto:soft', { q: sFresh.quality, r: sFresh.reason });

/* ================= D. 天空 / 高度雾随时辰 ================= */
await boot(URL, false);
await c.evaluate('__game.post.setQuality("ultra")');
await paused();
await scene('gate', 720, 'clear');
await waitFrames(3);
const skyNoon = await c.evaluate('JSON.stringify(__game.post.sky())').then(JSON.parse);
check('天空·正午晴：太阳圆盘强度 sunI > 0.85，云量 0.55，无星闪（starI≈0）', skyNoon.sunI > 0.85 && Math.abs(skyNoon.cloud - 0.55) < 0.02 && skyNoon.starI < 0.05, skyNoon);

await scene('gate', 60, 'clear');
await waitFrames(3);
const skyNight = await c.evaluate('JSON.stringify(__game.post.sky())').then(JSON.parse);
check('天空·子夜晴：sunI = 0（月亮当值不出日轮），星点亮度 starI > 0.5', skyNight.sunI < 0.02 && skyNight.starI > 0.5, skyNight);

await scene('gate', 720, 'rain');
await waitFrames(3);
const skyRain = await c.evaluate('JSON.stringify(__game.post.sky())').then(JSON.parse);
check('天空·正午雨：云量 > 0.9、日轮被雨云挡（sunI < 0.35）', skyRain.cloud > 0.9 && skyRain.sunI < 0.35, skyRain);

await scene('gate', 380, 'clear');
await waitFrames(2);
const skyRise = await c.evaluate('JSON.stringify(__game.post.sky())').then(JSON.parse);
check('天空·卯时日出：日轮可见（sunI > 0.5，低角度）', skyRise.sunI > 0.5, skyRise);

/* ================= E. 像素对比（PIL） ================= */
// 同机位 noon 山门：省电 / 标准 / 极致 三张（上面已经拍好 01/02/03）——注意 03 拍完后我们切过档，但截图文件已在
const dLowUltra = pyDiff(OUTDIR + '/01_v18_山门_午时_省电基准.png', OUTDIR + '/03_v18_山门_午时_极致.png');
const dLowStd = pyDiff(OUTDIR + '/01_v18_山门_午时_省电基准.png', OUTDIR + '/02_v18_山门_午时_标准.png');
const dStdUltra = pyDiff(OUTDIR + '/02_v18_山门_午时_标准.png', OUTDIR + '/03_v18_山门_午时_极致.png');
check('画质档真的改变画面：省电 vs 极致 平均像素差 > 3；省电 vs 标准 > 3；三张都不是黑屏（场景区亮度 > 40）',
  dLowUltra.diffMean > 3 && dLowStd.diffMean > 3 && dLowUltra.aMean > 40 && dLowUltra.bMean > 40 && dLowStd.bMean > 40 && dLowUltra.w === 760,
  { lowUltra: +dLowUltra.diffMean.toFixed(2), lowStd: +dLowStd.diffMean.toFixed(2), stdUltra: +dStdUltra.diffMean.toFixed(2), means: [dLowUltra.aMean.toFixed(1), dLowStd.bMean.toFixed(1), dLowUltra.bMean.toFixed(1)] });
check('极致档保留对比度（场景区 P5 暗部在 55~110、P95 亮部 ≥ 省电的 P95 - 6，未整体泛白）',
  dLowUltra.bP5 >= 55 && dLowUltra.bP5 <= 110 && dLowUltra.bP95 >= dLowUltra.aP95 - 6,
  { low: { p5: dLowUltra.aP5, p95: dLowUltra.aP95 }, ultra: { p5: dLowUltra.bP5, p95: dLowUltra.bP95 } });

// 夜景坊市（戌时晴）：灯笼起晕、有星
await scene('market', 1260, 'clear');
await waitFrames(3);
await c.shot(OUTDIR + '/04_v18_坊市_夜里_晴_极致.png');
await scene('market', 1200, 'rain');
await waitFrames(3);
await c.shot(OUTDIR + '/05_v18_坊市_夜里_雨_极致.png');
await scene('ravine', 720, 'clear');
await waitFrames(3);
await c.shot(OUTDIR + '/06_v18_断魂涧_午时_晴_极致.png');
await c.evaluate('__game.post.setQuality("low")');
await sleep(1200);
await c.shot(OUTDIR + '/07_v18_断魂涧_午时_晴_省电基准.png');
const dRavine = pyDiff(OUTDIR + '/06_v18_断魂涧_午时_晴_极致.png', OUTDIR + '/07_v18_断魂涧_午时_晴_省电基准.png');
check('断魂涧 正午：极致 vs 省电有可见差异（像素差 > 3）且不黑屏', dRavine.diffMean > 3 && dRavine.aMean > 35 && dRavine.bMean > 35, { diff: +dRavine.diffMean.toFixed(2), a: +dRavine.aMean.toFixed(1), b: +dRavine.bMean.toFixed(1) });

// 夜景亮度检查：夜里应当比白天暗，但灯笼高光（P99）还在
const dNight = pyDiff(OUTDIR + '/04_v18_坊市_夜里_晴_极致.png', OUTDIR + '/03_v18_山门_午时_极致.png');
check('坊市·夜里（极致）：比白天暗（均值 < 白天的 0.75 倍），灯笼/窗光高光仍在（P99 > 170）', dNight.aMean < dNight.bMean * 0.75 && dNight.aP99 > 170, { nightMean: +dNight.aMean.toFixed(1), dayMean: +dNight.bMean.toFixed(1), nightP99: dNight.aP99 });

/* ================= F. 画质按钮 + 弹窗 ================= */
await c.evaluate('__game.post.setQuality("std")');
await sleep(400);
// 顶栏默认是收起的（v1.1 起），先展开再点画质按钮
const collapsed0 = await c.evaluate('__game.ui.topbarCollapsed()');
await c.evaluate('__game.ui.toggleTopbar()');
await sleep(250);
check('顶栏默认收起，展开后可见「画质」按钮', collapsed0 === true && (await c.evaluate('__game.ui.topbarCollapsed()')) === false && (await c.evaluate(`(() => { const b = document.getElementById('btnQuality'); if (!b) return 0; const r = b.getBoundingClientRect(); return r.width > 10 ? 1 : 0; })()`)) === 1, { collapsed0: collapsed0 });
await c.clickSelector('#btnQuality');
await sleep(500);
const modal = await c.evaluate(`(() => { const g = __game; const rows = Array.from(document.querySelectorAll('[data-v18q]')).map(b => ({ q: b.getAttribute('data-v18q'), t: b.textContent.trim(), dis: b.disabled })); return JSON.stringify({ active: g.getActiveModal(), rows: rows }); })()`).then(JSON.parse);
check('点顶栏「画质」→ 弹窗打开，四档 自动/极致/标准/省电 齐全，当前档按钮为「当前」且禁用',
  modal.active === 'quality' && modal.rows.length === 4 && modal.rows.map(r => r.q).join(',') === 'auto,ultra,std,low' && modal.rows.find(r => r.q === 'std').dis === true && modal.rows.find(r => r.q === 'std').t === '当前',
  { active: modal.active, rows: modal.rows.map(r => r.q + ':' + r.t) });
await c.shot(OUTDIR + '/08_v18_画质弹窗.png');
await c.clickSelector('[data-v18q="ultra"]');
await sleep(900);
let sClick = await state();
const lsQ = await c.evaluate(`localStorage.getItem('hz_shanhe_quality_v18')`);
check('弹窗里点「极致」：level=ultra，localStorage=ultra，弹窗刷新后该行变「当前」',
  sClick.level === 'ultra' && lsQ === 'ultra' && (await c.evaluate(`(document.querySelector('[data-v18q="ultra"]')||{}).textContent||''`)) === '当前', { lsQ: lsQ, level: sClick.level });
await shutUI();
await c.evaluate('__game.post.setQuality("auto")');
await sleep(300);

/* ================= G. 试玩版 ================= */
await boot(TRIAL_URL, true);
const trial = await c.evaluate(`JSON.stringify({ hasGame: typeof window.__game !== 'undefined', btn: (document.getElementById('btnQuality')||{}).textContent || '', errs: (window.__errList||[]).slice(0,3), clog: (window.__clog||[]).filter(x=>/shader|ERROR/i.test(x)).slice(0,2) })`).then(JSON.parse);
check('试玩版：无 window.__game，但画质按钮在（省电·自动），无报错', trial.hasGame === false && trial.btn === '画质 · 省电·自动' && trial.errs.length === 0 && trial.clog.length === 0, trial);
await c.clickSelector('#topToggle');   // 试玩版无 __game，直接点顶栏开关
await sleep(300);
await c.clickSelector('#btnQuality');
await sleep(400);
await c.clickSelector('[data-v18q="std"]');
await sleep(1500);
await c.clickSelector('#modalClose');   // 关掉弹窗再拍地图
await sleep(900);
const trialBtn = await c.evaluate(`(document.getElementById('btnQuality')||{}).textContent || ''`);
const trialErr = await c.evaluate(`JSON.stringify((window.__errList||[]).slice(0,3))`);
check('试玩版里从弹窗切「标准」：按钮文字变为「画质 · 标准」且无报错', trialBtn === '画质 · 标准' && trialErr === '[]', { btn: trialBtn, err: trialErr });
await c.shot(OUTDIR + '/09_v18_试玩版_标准档_地图.png');
await c.evaluate(`(() => { try { localStorage.removeItem('hz_shanhe_quality_v18'); } catch(e){} })()`);

const pass = results.filter(r => r.ok).length, fail = results.length - pass;
fs.writeFileSync(OUTDIR + '/test_v18_result.json', JSON.stringify({ version: 'v1.8', total: results.length, pass: pass, fail: fail, results: results }, null, 1));
console.log('\n==== v1.8 TEST: ' + pass + '/' + results.length + ' PASS, ' + fail + ' FAIL ====');
c.close();
process.exit(fail ? 1 : 0);
