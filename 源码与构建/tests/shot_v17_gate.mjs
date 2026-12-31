// v1.7 补图：练气圆满 + 主案一仅「中平」→ 点「冲关破境」被拦（toast 写明须先以「上吉」以上了结主案一）
import { connectPage } from './cdp.mjs';
import fs from 'node:fs';
const GD = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行';
const OUTDIR = GD + '/验收截图_v1.7';
fs.mkdirSync(OUTDIR, { recursive: true });
const URL = 'file://' + GD + '/可玩版本/衡照宗山河行_3D地图与移动_v1.7.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const c = await connectPage(9339);
await c.nav('about:blank', 400);
await c.nav(URL, 3500);
for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(400); }
if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) { await c.clickSelector('[data-lgpick]', 0); await sleep(500); }
await c.evaluate(`(() => { const g = __game; try { g.guide.skip(); } catch (e) {} try { g.closeModal(true); } catch (e) {} })()`);
await sleep(300);

// 主案一「中平」已结（真实路径：不上证据、猜中主谋）
const prep = await c.evaluate(`(() => {
  const g = __game, v = g.v13.ensure();
  g.v17.clearAll(); g.closeModal(true);
  g.state.realmIdx = 0; g.state.layer = 10; g.state.cult.layerProgress = 100; g.state.cult.ju = 900; g.state.cult.jing = 900; g.state.money = 500;
  ['gateJsFire','gateJsArray','gateJsXin','gateZifu'].forEach(k => { g.state.cult[k] = true; });
  g.state.truthId = 'jia'; g.state.clues = []; g.state.caseResolved = false; g.state.caseResult = null;
  v.cases.duanhun.status = 'open'; v.cases.duanhun.grade = ''; v.cases.duanhun.attempts = 0; v.cases.duanhun.wrongCount = 0; v.cases.duanhun.truthId = 'zhou';
  g.v13.addAllClues('duanhun');
  const cu = g.v13.culpritOf('duanhun');
  v.cases.duanhun.judge = { who: cu.id, want: cu.want, how: cu.how, evWho: '', evWant: '', evHow: '' };
  g.state.totalMinutes = Math.floor(g.state.totalMinutes / 1440) * 1440 + 12 * 60;
  g.v13.submitCase('duanhun', cu.best); g.closeModal(true);
  g.state.buffs.qingxin = 1;
  g.state.currentNode = 'gate'; g.setMode('scene'); g.openCultModal('xiulian');
  return { grade: v.cases.duanhun.grade, status: v.cases.duanhun.status };
})()`);
await sleep(600);
await c.shot(OUTDIR + '/05_v17_大关_主案一中平_冲关前.png');
await c.clickSelector('#btnDoBreak'); await sleep(500);
const toast = await c.evaluate(`(() => { const tb = document.getElementById('toastBox'); const chk = __game.breakthroughCheck(); return { toast: (tb ? tb.innerText : '').slice(0, 200), ok: chk.ok, caseSolved: chk.caseSolved, caseGrade: chk.caseGrade, realm: __game.state.realmIdx, layer: __game.state.layer }; })()`);
await c.shot(OUTDIR + '/06_v17_大关_主案一中平_冲关被拦.png');
console.log(JSON.stringify({ prep, toast }, null, 1));
c.close();
process.exit(0);
