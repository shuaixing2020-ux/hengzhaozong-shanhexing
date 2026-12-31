// v1.8 画质档位基准（SwiftShader 软件渲染，仅作相对开销参考，不代表真机 GPU 帧率）
// 量：每个档位在 山门·午时·晴 下的 rAF 帧数 / 平均帧时间；绘制调用 / 三角面（renderOpt）；RT 尺寸 / 采样
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.8';
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.8.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const c = await connectPage(9339);
await c.nav('about:blank', 300);
await c.nav(URL, 3500);
await c.evaluate(`localStorage.removeItem('hz_shanhe_quality_v18')`);
await c.nav(URL, 3500);
for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(400); }
if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
await c.evaluate(`(() => { const g = __game; try { g.guide.skip(); } catch(e){} try { g.closeModal(true); } catch(e){} g.state.speedMult = 0; g.state.weather = 'clear'; g.state.totalMinutes = 720; g.state.currentNode = 'gate'; g.setMode('scene'); g.applyLighting(); return 1; })()`);
await sleep(1800);

const FPS_EXPR = `new Promise(res => { let n = 0; const t0 = performance.now(); function step(){ n++; const el = performance.now() - t0; if (el < 4000) requestAnimationFrame(step); else res(JSON.stringify({ frames: n, ms: +el.toFixed(0), fps: +(n / (el / 1000)).toFixed(2), avgFrameMs: +(el / n).toFixed(1) })); } requestAnimationFrame(step); })`;

async function measure(level) {
  await c.evaluate(`__game.post.setQuality(${JSON.stringify(level)})`);
  if (level !== 'low') { // 等 2 帧 warm
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) { if ((await c.evaluate('__game.post.state().frames')) >= 2) break; await sleep(250); }
  } else await sleep(1200);
  const fps = JSON.parse(await c.evaluate(FPS_EXPR, 90000));
  const ro = JSON.parse(await c.evaluate('JSON.stringify(__game.renderOpt.state())'));
  const st = JSON.parse(await c.evaluate('JSON.stringify(__game.post.state())'));
  return { level, fps, calls: ro.calls, tris: ro.tris, rt: st.rt, caps: st.caps };
}

const out = { version: 'v1.8', gpu: await c.evaluate('__game.post.state().gpu'), note: 'SwiftShader 软件渲染，绝对帧率不可比真机，只看相对开销', scene: 'gate / 12:00 / clear / 1600x1000 viewport' };
out.low = await measure('low');
out.std = await measure('std');
out.ultra = await measure('ultra');
await c.evaluate(`localStorage.removeItem('hz_shanhe_quality_v18')`);
fs.writeFileSync(OUTDIR + '/bench_v18_result.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
c.close(); process.exit(0);
