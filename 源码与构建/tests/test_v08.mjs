import { connectPage } from './cdp.mjs';
import fs from 'fs';
const OUTDIR = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v1.4/回归_v08';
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
for (let i = 0; i < 40; i++) {
  const ready = await c.evaluate('!!document.querySelector("[data-lgpick]")');
  if (ready) break;
  await sleep(500);
}
check('初始加载无运行时异常', c.errors.length === 0, c.errors);
const evOpen = await c.evaluate('!!document.querySelector("[data-lgpick]")');
if (evOpen) { await c.clickSelector('[data-lgpick]', 0); await sleep(400); }
await sleep(250); await c.evaluate('window.__game && __game.guide && __game.guide.skip()');
c.errors.length = 0;
// v1.0 起同一个模板有 3 套内鬼：老用例按第 0 套（原内鬼）验回归
await c.evaluate('window.__v10BaseCastOnly = true');
const boot = await c.evaluate(`(() => {
  const s = __game.state; const x = __game.v08 || {};
  return { inj: s.cult.injuryUntilMin, jup: typeof s.cult.jup, gz: Array.isArray(s.cult.gazette),
    evKeys: ('evWho' in s.deduction) && ('evWant' in s.deduction) && ('evHow' in s.deduction),
    v08: Object.keys(x).length, err: window.__mlInitErr || null, errList: window.__errList || [] };
})()`);
check('v0.8 状态字段就位（养伤/局谱/邸报/证据槽）', boot.inj === 0 && boot.jup === 'object' && boot.gz && boot.evKeys, boot);
check('v0.8 接口已挂 window.__game.v08', boot.v08 >= 10, boot.v08);
check('无初始化错误', !boot.err && boot.errList.length === 0, [boot.err, boot.errList]);

// ---- 1) 局谱页签 ----
await c.evaluate(`__game.openCultModal('jupu')`);
await sleep(300);
const jupuOk = await c.evaluate(`(document.getElementById('modalBox').innerText.includes('局谱') && document.getElementById('modalBox').innerText.includes('识得') && document.getElementById('modalBox').innerText.includes('阵局圈套'))`);
check('主面板出现「局谱」页签并可渲染', jupuOk);
await c.shot(OUTDIR + '/01_局谱页签.png');

// ---- 2) 证据上槽：标签数据覆盖 16 变体 + 每个正确结论 >=2 条支持 ----
const tagStats = await c.evaluate(`(() => {
  const bad = []; const count = {};
  const OPP_TEMPLATES = __game.v08._data.OPP_TEMPLATES, V08_OPP_TAGS = __game.v08._data.V08_OPP_TAGS;
  for (const tpl of OPP_TEMPLATES) {
    tpl.variants.forEach((v, vi) => {
      const key = tpl.tplId + ':' + vi;
      const tg = V08_OPP_TAGS[key];
      if (!tg) { bad.push(key + ' 缺标签'); return; }
      const all = [];
      (tg.c || []).forEach(a => a.forEach(x => all.push(x)));
      Object.values(tg.s || {}).forEach(a => a.forEach(x => all.push(x)));
      ['who:' + v.who, 'want:' + v.want, 'how:' + v.how].forEach(t => {
        const n = all.filter(x => x === t).length;
        count[t] = n;
        if (n < 2) bad.push(key + ' ' + t + ' 只有 ' + n + ' 条支持');
      });
      if ((tg.c || []).length !== v.clues.length) bad.push(key + ' 线索条数不齐');
    });
  }
  return { bad, keys: Object.keys(V08_OPP_TAGS).length };
})()`);
check('全部机缘变体（含 v1.2 高阶 3 模板 + v1.3 新 4 模板，共 31 组）：每条正确结论都有 ≥2 条线索支持', tagStats.bad.length === 0 && tagStats.keys === 31, tagStats.bad);

// ---- 3) 主案线索标签：三条真相的正确结论各 >=2 支持 ----
const mainStats = await c.evaluate(`(() => {
  const TRUTHS = __game.v08._data.TRUTHS, V08_MAIN_TAGS = __game.v08._data.V08_MAIN_TAGS;
  const bad = [];
  for (const [tid, T] of Object.entries(TRUTHS)) {
    T.clues.forEach(id => {
      const tg = (V08_MAIN_TAGS[id] || []);
      tg.forEach(t => { /* noop */ });
    });
  }
  for (const [tid, T] of Object.entries(TRUTHS)) {
    const inTruth = new Set(T.clues);
    ['who:' + T.who, 'want:' + T.want, 'how:' + T.how].forEach(t => {
      const n = [...inTruth].filter(id => (V08_MAIN_TAGS[id] || []).includes(t)).length;
      if (n < 2) bad.push(tid + ' ' + t + ' in-truth ' + n);
    });
  }
  return bad;
})()`);
check('主案三真相：每个正确结论都有 ≥2 条本局线索支持', mainStats.length === 0, mainStats);

// ---- 4) 机缘反设局：评分与封顶 ----
const ev1 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('zicao', 0);
  for (let i = 0; i < 4; i++) __game.investigateOpp(opp.uid);
  opp.judgement = { who: 'merchant', want: 'money', how: 'swap', evWho: 'c0', evWant: 'c1', evHow: 'c3' };
  const sc1 = __game.v08.calcOppSchemeScore(opp, 'lian');
  const full = { w: sc1.ev.who.supported, wt: sc1.ev.want.supported, h: sc1.ev.how.supported, intel: sc1.items[0].v, margin: sc1.margin };
  // 三格全空 -> intel 只有 1/3
  opp.judgement = { who: 'merchant', want: 'money', how: 'swap', evWho: '', evWant: '', evHow: '' };
  const sc2 = __game.v08.calcOppSchemeScore(opp, 'lian');
  const noEv = { intel: sc2.items[0].v, margin: sc2.margin };
  // 误导线索：c2 被标了 how:ambush（错结论），拿来给 how:swap 上槽不算支持
  opp.judgement.evHow = 'c2';
  const sc3 = __game.v08.calcOppSchemeScore(opp, 'lian');
  return { full, noEv, mislead: sc3.ev.how.supported, uid: opp.uid };
})()`);
check('证据支持 → 立论三格拿满分（20+15+15）', ev1.full.w && ev1.full.wt && ev1.full.h && ev1.full.intel === 50, ev1.full);
check('三格无证据 → 三格只拿 1/3（7+5+5=17）', ev1.noEv.intel === 17, ev1.noEv);
check('误导线索（c2 标 how:ambush）拿去给 swap 上槽 → 不算支持', ev1.mislead === false);

// ---- 5) 零证据猜对 → 封顶中平 ----
const r5 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('zicao', 0);
  for (let i = 0; i < 4; i++) __game.investigateOpp(opp.uid);
  opp.judgement = { who: 'merchant', want: 'money', how: 'swap', evWho: '', evWant: '', evHow: '' };
  const sc = __game.v08.calcOppSchemeScore(opp, 'lian');
  __game.runOppScheme(opp.uid, 'lian');
  const txt = document.getElementById('modalBox').innerText;
  return { margin: sc.margin, hasCap: txt.includes('三格无证据') && txt.includes('中平'), grade: (txt.match(/(上上|上吉|中平|中下|下平|下下) \\u00b7/) || [''])[0] };
})()`);
check('零证据猜对（原本 margin>=10 能上吉）→ 封顶「中平」', r5.margin >= 10 && r5.hasCap && r5.grade.includes('中平'), r5);

// ---- 6) 指错人 + 借刀 → 直接下平 + 执法堂反查 ----
const r6 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('zicao', 0);
  opp.foundIdx = [0,1,2,3]; opp.judgement = { who: 'steward', want: 'money', how: 'swap', evWho: '', evWant: '', evHow: '' };
  const kBefore = __game.state.karma || 0;
  __game.runOppScheme(opp.uid, 'jie');
  const txt = document.getElementById('modalBox').innerText;
  const s = __game.state;
  return { txt: txt.slice(0, 400), down: txt.includes('下平'), backfire: txt.includes('执法堂反查'), karmaUp: (s.karma||0) - kBefore, inj: __game.v08.injuryDaysLeft() };
})()`);
check('指错人 + 借刀 → 直接「下平」+ 执法堂反查（业力 +1）', r6.down && r6.backfire && r6.karmaUp === 1, r6.down + '/' + r6.backfire + '/' + r6.karmaUp);
check('下平 → 养伤 45 日（不再折寿）', r6.inj === 45, r6.inj);

// ---- 7) 养伤门禁 + 卧床静养 ----
const r7 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('dongfu', 0);
  const blocked = __game.runOppScheme(opp.uid, 'jiang');
  const txtXi = (() => { __game.openCultModal('xiulian'); return document.getElementById('modalBox').innerText; })();
  return { blocked: blocked === false, banner: txtXi.includes('养伤中'), btn: !!document.getElementById('btnRestHeal'), oppStatus: opp.status };
})()`);
check('养伤期间反设局被拒 + 修行页出现养伤横幅/卧床按钮', r7.blocked && r7.banner && r7.btn && r7.oppStatus === 'open', r7);
await c.shot(OUTDIR + '/02_养伤横幅与卧床静养.png');
const r7b = await c.evaluate(`(() => { __game.v08.restHeal(); return __game.v08.injuryDaysLeft(); })()`);
check('卧床静养后伤愈（剩余 0 日）', r7b === 0, r7b);

// ---- 8) 风声 15 日过期 + 邸报 ----
const r8 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('danfang', 1);
  opp.expiresAt = __game.state.totalMinutes - 1;
  const gzBefore = __game.state.cult.gazette.length;
  __game.v08.tick();
  const gz = __game.state.cult.gazette;
  return { status: opp.status, gzAdd: gz.length - gzBefore, txt: (gz[0] || {}).text || '', sum: opp.resultSummary };
})()`);
check('风声到期 → status=expired 且邸报写入（含漏掉的破绽）', r8.status === 'expired' && r8.gzAdd >= 1 && r8.txt.includes('破绽'), r8);

// ---- 9) 同伙寻仇：贪心后账 15~30 天后生成新案 ----
const r9 = await c.evaluate(`(() => {
  __game.state.cult.pendingRevenge.push({ at: __game.state.totalMinutes - 1, srcTitle: '测试局' });
  __game.v08.tick();
  const rev = __game.state.opps.filter(o => o.tplId === 'fuchou');
  return { n: rev.length, title: rev[0] && rev[0].title, hasExp: !!(rev[0] && rev[0].expiresAt) };
})()`);
check('同伙寻仇到点 → 机缘榜生成「★ 同伙寻仇」新案', r9.n >= 1 && /同伙寻仇/.test(r9.title || ''), r9);

// ---- 10) 局谱：识得→熟稔→通透 + 一键了结（收益减半） ----
const r10 = await c.evaluate(`(() => {
  const d = {};
  d.t1 = __game.v08.jupRecord('swap', 'zicao:0');
  d.t2 = __game.v08.jupRecord('swap', 'heishu:0');
  d.t3 = __game.v08.jupRecord('swap', 'zicao:0'); // 重复真相不晋阶
  d.t3b = __game.v08.jupRecord('swap', 'fuchou:0');
  // 保留 3 套真相（通透）用于一键了结
  const opp = __game.spawnOpportunity('heishu', 0);
  opp.judgement = { who: '', want: '', how: 'swap', evWho: '', evWant: '', evHow: '' };
  const done = __game.v08.quickResolveOpp(opp.uid);
  return { d, done, status: opp.status, ju: __game.state.cult.ju, sum: opp.resultSummary };
})()`);
check('局谱：第1次识得 / 第2次熟稔 / 重复真相不晋 / 第3次通透', r10.d.t1 === 1 && r10.d.t2 === 2 && r10.d.t3 === 2 && r10.d.t3b === 3, r10.d);
check('局谱·通透 → 一键了结成功，收益减半、零风险', r10.done === true && r10.status === 'resolved' && /收益减半|减半/.test(r10.sum || ''), r10);

// ---- 11) 主案：三格证据支持 → 上上；指错+借刀 → 下平 ----
const r11 = await c.evaluate(`(() => {
  const s = __game.state; const TR = __game.v08._data.TRUTHS;
  s.truthId = 'jia'; s.caseResolved = false; s.caseResult = null;
  s.clues = TR.jia.clues.slice();
  s.currentNode = 'ravine';
  const day = Math.floor(s.totalMinutes / 1440);
  s.totalMinutes = day * 1440 + 11 * 60 - 20; // 40 分钟后入午时窗口
  s.deduction = { who: 'zhou', want: 'pick', how: 'array', evWho: 'cuff_cinnabar_a', evWant: 'invitation_ledger', evHow: 'array_lockyang' };
  s.cult.injuryUntilMin = 0;
  __game.v08.runPlot('jiang');
  const txt = document.getElementById('modalBox').innerText;
  return { top: txt.includes('上上'), cap: txt.includes('封顶'), head: txt.slice(0, 60), inj: __game.v08.injuryDaysLeft(), min: s.totalMinutes, clues: s.clues.length, det: s.deduction };
})()`);
check('主案：三格证据对得上 → 上上（不被封顶）', r11.top && !r11.cap, r11);

const r11b = await c.evaluate(`(() => {
  const s = __game.state;
  s.truthId = 'jia'; s.caseResolved = false; s.caseResult = null;
  s.clues = __game.v08._data.TRUTHS.jia.clues.slice(); s.currentNode = 'ravine';
  const day = Math.floor(s.totalMinutes / 1440);
  s.totalMinutes = day * 1440 + 11 * 60 - 20;
  s.cult.injuryUntilMin = 0;
  s.deduction = { who: 'shop', want: 'pick', how: 'array', evWho: '', evWant: '', evHow: '' };
  const kBefore = s.karma || 0;
  __game.v08.runPlot('jie');
  const txt = document.getElementById('modalBox').innerText;
  return { down: txt.includes('下平'), backfire: txt.includes('执法堂反查'), inj: __game.v08.injuryDaysLeft(), karmaUp: (s.karma||0) - kBefore };
})()`);
check('主案：指错人 + 借刀 → 下平 + 执法堂反查 + 养伤 45 日', r11b.down && r11b.backfire && r11b.inj === 45 && r11b.karmaUp === 1, r11b);

// ---- 12) 三格无证据的主案：封顶中平 ----
const r12 = await c.evaluate(`(() => {
  const s = __game.state;
  s.truthId = 'jia'; s.caseResolved = false; s.caseResult = null;
  s.clues = __game.v08._data.TRUTHS.jia.clues.slice(); s.currentNode = 'ravine';
  const day = Math.floor(s.totalMinutes / 1440);
  s.totalMinutes = day * 1440 + 11 * 60 - 20;
  s.cult.injuryUntilMin = 0;
  s.deduction = { who: 'zhou', want: 'pick', how: 'array', evWho: '', evWant: '', evHow: '' };
  __game.v08.runPlot('jiang');
  const txt = document.getElementById('modalBox').innerText;
  return { zhongping: txt.includes('中平'), cap: txt.includes('三格无证据') };
})()`);
check('主案：三格无证据（人对了）→ 封顶「中平」', r12.zhongping && r12.cap, r12);

// ---- 13) 机缘卷宗 UI：三格证据下拉 + 支持/不支持提示 ----
const r13 = await c.evaluate(`(() => {
  const opp = __game.spawnOpportunity('zicao', 0);
  opp.foundIdx = [0,1]; opp.extraClues = []; opp.skillsUsed = {};
  __game.openOppDetailModal(opp.uid);
  const box = document.getElementById('modalBox');
  return { hasEvSels: !!box.querySelector('#odEvWho') && !!box.querySelector('#odEvWant') && !!box.querySelector('#odEvHow'),
    opts: box.querySelector('#odEvWho').options.length, txt: box.innerText.includes('证据上槽') };
})()`);
check('机缘卷宗 UI：多出「证据上槽」三格下拉', r13.hasEvSels && r13.opts >= 2 && r13.txt, r13);
await c.shot(OUTDIR + '/03_机缘卷宗_证据上槽.png');

console.log('\\n=== 汇总 ===');
const fails = results.filter(r => !r.ok);
console.log('PASS ' + (results.length - fails.length) + ' / ' + results.length + (fails.length ? ' | FAIL: ' + fails.map(f => f.name).join('; ') : ''));
if (c.errors.length) console.log('runtime errors:', c.errors.slice(0, 5));
c.close();
process.exit(fails.length ? 1 : 0);
