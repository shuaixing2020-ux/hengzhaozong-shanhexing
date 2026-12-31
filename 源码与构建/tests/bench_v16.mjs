// v1.6 渲染实测：绘制调用 / 三角形 / 软件渲染帧耗时（A/B：?nomerge=1 只有 p27_render 减负 vs 默认含静态合并）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.6.html';
const OUT = GD + '/验收截图_v1.6';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const KEYS = ['gate', 'market', 'ravine', 'dizi', 'library', 'danxia', 'heisong', 'luoyan', 'hantan', 'feidan'];

async function run(mode) {
  const c = await connectPage(9339);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await c.nav(URL + mode, 6500);
  await c.evaluate(`(() => { const g = __game; try{g.guide && g.guide.skip && g.guide.skip();}catch(e){} try{g.closeModal(true);}catch(e){} g.state.cult.injuryUntilMin = 0; g.state.buffs = g.state.buffs || {}; g.state.buffs.biyang = 99; g.setMode('scene'); return 1; })()`);
  const res = {};
  for (const k of KEYS) {
    await c.evaluate(`(() => { const g = __game; g.state.currentNode = ${JSON.stringify(k)}; g.setMode('scene'); g.applyLighting(); return 1; })()`);
    const samples = await c.evaluate(`new Promise(res => { const ro = __game.renderOpt; const arr = []; let n = 0; function tick(){ const s = ro.state(); if (s.calls) arr.push([s.calls, s.tris, Math.round(s.frameMs)]); n++; if (arr.length >= 4) return res(JSON.stringify(arr.slice(1))); if (n > 80) return res(JSON.stringify(arr)); requestAnimationFrame(tick); } requestAnimationFrame(tick); })`, 90000);
    const arr = JSON.parse(samples);
    const calls = arr.map(a => a[0]), ms = arr.map(a => a[2]).filter(x => x > 0);
    const st = JSON.parse(await c.evaluate(`JSON.stringify(__game.renderOpt.state())`));
    res[k] = {
      callsMax: Math.max(...calls), callsMin: Math.min(...calls),
      callsAvg: Math.round(calls.reduce((a, b) => a + b, 0) / calls.length),
      trisMax: Math.max(...arr.map(a => a[1])),
      frameMsAvg: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0,
      merged: st.merged[k] || null
    };
  }
  const errs = c.errors.slice();
  c.close();
  return { res, errs };
}

const base = await run('?nomerge=1');
const merged = await run('');
const out = {};
for (const k of KEYS) {
  const b = base.res[k], m = merged.res[k], g = m.merged || {};
  out[k] = {
    calls_nomerge: b.callsAvg, calls_merged: m.callsAvg,
    calls_nomerge_max: b.callsMax, calls_merged_max: m.callsMax,
    tris_merged: m.trisMax, frameMs_nomerge: b.frameMsAvg, frameMs_merged: m.frameMsAvg,
    meshes_before: g.before, meshes_after: g.after, saved: g.saved, tiers: g.tiers
  };
}
console.log(JSON.stringify({ errorsBase: base.errs, errorsMerged: merged.errs, out }, null, 1));
fs.writeFileSync(OUT + '/bench_v16.json', JSON.stringify(out, null, 1));
