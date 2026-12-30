import { connectPage } from './cdp.mjs';
const OUT = '/home/user/Doubao/chats/38462713461158402/衡照宗山河行/验收截图_v0.9/03_缺感悟卡点.png';
const URL = 'file:///home/user/Doubao/chats/38462713461158402/衡照宗山河行/可玩版本/衡照宗山河行_3D地图与移动_v0.9.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const c = await connectPage(9339);
await c.nav('about:blank', 600); await c.nav(URL, 2500);
for (let i = 0; i < 40; i++) { if (await c.evaluate('!!document.querySelector("[data-lgpick]")')) break; await sleep(500); }
await c.clickSelector('[data-lgpick]', 0); await sleep(400);
await c.evaluate(`(()=>{const s=__game.state,cu=s.cult; s.layer=7; cu.layerProgress=100; cu.ju=230; cu.jing=230; cu.gateGan=false; cu.fallCount=2; cu.brokenCount=1; cu.gateChuan=true; __game.ensureMainlineState(); __game.openCultModal('xiulian');})()`);
await sleep(500);
await c.shot(OUT);
console.log('shot ok');
c.close(); process.exit(0);
