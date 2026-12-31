/* =========================================================
   v1.3 野境 · 人物志 · 七处镇眼 · 模块 C：人情（trust 0–3）+ 人物志 + 七眼 + 新物品服用 + 时钟轮询
   ========================================================= */

/* ---------------- 1. 状态 ---------------- */
function v13InitState(){
  if (!state || !state.cult) return null;
  if (!state.v13 || typeof state.v13 !== 'object'){
    state.v13 = { trust: {}, giftDay: {}, routeKnown: {}, eyes: {}, gathered: {}, cases: {}, talked: {} };
  }
  const v = state.v13;
  if (!v.trust) v.trust = {};
  if (!v.giftDay) v.giftDay = {};
  if (!v.routeKnown) v.routeKnown = {};
  if (!v.eyes) v.eyes = {};
  if (!v.gathered) v.gathered = {};
  if (!v.cases) v.cases = {};
  if (!v.talked) v.talked = {};
  V13_CASE_ORDER.forEach(function(cid){
    if (!v.cases[cid]){
      const c = V13_CASES[cid];
      v.cases[cid] = { truthId: c.culprits[Math.floor(Math.random() * c.culprits.length)].id, found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '' };
    }
    const cs = v.cases[cid];
    if (!cs.found) cs.found = {};
    if (!cs.judge) cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
    if (!cs.status) cs.status = 'open';
    if (!cs.truthId || !V13_CASES[cid].culprits.some(function(x){ return x.id === cs.truthId; })) cs.truthId = V13_CASES[cid].culprits[0].id;
  });
  return v;
}
function v13EnsureState(){
  ensureMainlineState();
  const v = v13InitState();
  if (v && state.v13 !== v) state.v13 = v;
  v13ApplySchedule();
  return state.v13;
}
const _v13BaseEnsureMainline = ensureMainlineState;
ensureMainlineState = function(){
  _v13BaseEnsureMainline();
  v13InitState();
};

const V13_TRUST_WORDS = ['生分', '点头', '相熟', '过命'];
function v13Trust(id){ const v = v13EnsureState(); return v.trust[id] || 0; }
function v13TrustDots(n){ let s = ''; for (let i = 0; i < 3; i++) s += (i < n ? '●' : '○'); return s; }

/* 七眼线索 */
function v13EyeCount(){
  const v = v13EnsureState();
  return Object.keys(V13_EYES).filter(function(k){ return k !== 'yan_zhaoxin' && v.eyes[k]; }).length;
}
function v13NoteEye(id, silent){
  if (!id || !V13_EYES[id]) return false;
  const v = v13EnsureState();
  if (v.eyes[id]) return false;
  v.eyes[id] = true;
  const e = V13_EYES[id];
  if (id !== 'yan_zhaoxin'){
    try { toast('【七眼线索 ' + v13EyeCount() + ' / 7】' + e.name, true); } catch (e2) {}
  }
  if (!silent) try { renderAllUI(); } catch (e3) {}
  return true;
}

/* ---------------- 2. 人情：只认一种投喂，每日一次，0–3 格 ---------------- */
function v13GiftNpc(id){
  const n = V13_NPCS[id]; if (!n) return { ok: false, msg: '……' };
  const v = v13EnsureState();
  const day = Math.floor(state.totalMinutes / 1440);
  const cur = v.trust[id] || 0;
  if (cur >= 3) return { ok: false, msg: '<p>' + n.name + '朝你摆摆手：“你我已是过命的交情，不必再破费了。”</p>' };
  if (v.giftDay[id] === day) return { ok: false, msg: '<p>今日已送过一回，' + n.name + '让你明日再来——人情这东西，一日一分为好。</p>' };
  if (bagCount(n.gift) <= 0) return { ok: false, msg: '<p>你翻了翻行囊，身上没有「' + ITEMS[n.gift].name + '」。' + n.name + '只认这一样。</p>' };
  bagRemove(n.gift, 1);
  v.giftDay[id] = day;
  const nxt = cur + 1;
  v.trust[id] = nxt;
  let out = '<p>你把「' + ITEMS[n.gift].name + '」递过去。' + n.name + '眼神一亮，收下了——信任 ' + v13TrustDots(nxt) + '（' + V13_TRUST_WORDS[nxt] + '）。</p>';
  if (nxt === 1) out += '<p>' + v13NpcLine(id, 0) + '</p>';
  if (nxt === 2){
    if (n.knowNode && V13_LOST_NODES[n.knowNode]){
      v.routeKnown[n.knowNode] = true;
      out += '<p>' + n.name + '在你手心画了几笔，把去' + NODES[n.knowNode].name + '的路仔仔细细说了一遍。</p>' +
        '<p><b style="color:#8fd0a5;">【路引 · ' + NODES[n.knowNode].name + '】</b>往后去' + NODES[n.knowNode].name + '不会再迷路（省下多绕的一时辰）。</p>';
    } else {
      out += '<p>' + n.name + '话匣子打开了：「往后再来问，我照直说。」</p>';
    }
  }
  if (nxt === 3){
    if (n.eye && v13NoteEye(n.eye, true)) out += '<p><b style="color:#f0cd7d;">【交底 · 七眼线索 ' + v13EyeCount() + ' / 7】</b>' + V13_EYES[n.eye].name + '</p>';
    if (n.reward3){
      (n.reward3.items || []).forEach(function(it){ bagAdd(it[0], it[1]); });
      const itemsTxt = (n.reward3.items || []).map(function(it){ return ITEMS[it[0]].name + ' ×' + it[1]; }).join('、');
      out += '<p>' + n.reward3.txt + (itemsTxt ? '（得 ' + itemsTxt + '）' : '') + '</p>';
    }
  }
  return { ok: true, msg: out };
}

/* 每个 NPC 的三句闲话（talked 轮转） */
const V13_NPC_LINES = {
  azhi: ['“哑婆不是天生哑的，是早年守林子时被烟呛坏了嗓子……她认得每棵树。”', '“小满近来总往黑松林边跑，说是采药，可药篓是空的。”', '“你要去黑松林，午后跟着我走——雾里岔路多，一个人容易绕圈。”'],
  yapo: ['（哑婆在你掌心写了两个字：慢走。）', '（哑婆用松杖点了点老松，又点了点你的心口，摇了摇头。）', '（哑婆把一只热乎乎的茯苓塞进你手里，指了指林子深处。）'],
  lazhiang: ['“咱们院里伙食最差那日，准是有人半夜翻墙没回来吃饭。”', '“小满那孩子，以前饭量最大，这半月饭都吃不下了——心里有事呗。”', '“吴二那小子近来阔了，腰间钱袋鼓得能砸死人。”'],
  laonie: ['“这坡上的风会说话。谁来过、从哪来、往哪去，风一吹我全知道。”', '“半聋老头年年返潮夜都往废丹房后墙爬——我拿箭射过他脚边的草，他都不回头。”', '“落雁石上那些箭孔？老辈人说那是镇什么用的，我看不懂。”'],
  amei: ['“渡人三文，渡话另算。你要听哪一路的话？”', '“潭心那口钟沉了多少年，没人说得清。只知道钟顶系着的绳，隔些年就有人来换。”', '“前儿有个旧船客来渡口，没上船，只托我往藏经阁跑一趟……我欠他的。”'],
  hantieyi: ['“院里那帮小子，谁夜里没睡、谁白天没吃饭，我一看站姿就知道。”', '“丹霞峰地火返潮，说是地气——地气哪有专挑夜里烧的？”', '“废丹房那炉子，早该拆了。可半聋老头死活不让。”'],
  wuer: ['“消息是有价钱的，交情够了另说。”', '“丹房近来夜里往外运炉渣，运得可勤。”', '“藏经阁三层那灯……我可什么都没说啊。”'],
  banlong: ['“当年那炉祸——（老头嗓门像打雷）——不是天灾！是有人不让我说！”', '“余烬还热着！它自己会喘气，你听——”', '“小满那娃好，就是耳根子软，谁给钱听谁的。”'],
  xiaoman: ['“……师父耳朵聋，心不聋。你们别欺负他。”', '“炉台暗格？我、我不知道那底下有什么……”', '“有个自称师叔祖同门的人，说只要我帮他办件小事，就给我好多灵钱。”']
};
function v13NpcLine(id, idx){
  const lines = V13_NPC_LINES[id] || ['……'];
  return lines[idx % lines.length];
}

/* ---------------- 3. 新人物对话 ---------------- */
function v13TalkNpc(info){
  const id = info.id, n = V13_NPCS[id];
  const v = v13EnsureState();
  if (!n) return;
  let visit = '';
  try { visit = v13OnVisitInteract(info, false) || ''; } catch (e) {}
  const tr = v.trust[id] || 0;
  const head = '<p>' + n.look + '</p>' + (tr >= 1 ? '<p style="color:#8fd3de;">' + n.bio + '</p>' : '<p class="muted">此人性情还摸不透——送一样他认的东西（或多来走动），话才肯多说。</p>') + (visit ? '<p style="color:#f0cd7d;">' + visit + '</p>' : '') + (typeof v15GrudgeLine === 'function' ? v15GrudgeLine(id) : '');
  const intro = head;
  const actions = [
    {
      label: '闲聊几句（10 分钟）', min: 10,
      run: function(){
        const c = v.talked[id] || 0; v.talked[id] = c + 1;
        return '<p>' + v13NpcLine(id, c) + '</p>';
      }
    },
    {
      label: '打听旁人行踪（15 分钟）', min: 15,
      run: function(){
        if (!v.locateKnownAll){ v.locateKnownAll = true; v.locateKnown = {}; }
        const lines = V13_NPC_ORDER.map(function(x){
          const nx = V13_NPCS[x];
          return '· <b>' + nx.name + '</b>：' + (V13_NPC_ORDER.indexOf(x) <= 4 || x === id ? v13WhereText(x) : '常在' + NODES[nx.place].name + (nx.away ? '（按时辰出门）' : ''));
        }).join('<br/>');
        return '<p>你陪着笑问了一圈，倒也问出个大概：</p><p style="line-height:1.9;">' + lines + '</p><p class="muted">人物志里的行踪已补齐。</p>';
      }
    },
    {
      label: '送礼 · ' + (tr >= 1 ? ITEMS[n.gift].name : '（此人只认一样东西，先探探）') + '（0 分钟）', min: 0,
      run: function(){
        if (tr < 1 && bagCount(n.gift) <= 0) return '<p>你摸不准此人喜好。旁人说他只认「' + ITEMS[n.gift].name + '」。</p>';
        const r = v13GiftNpc(id);
        return r.msg;
      }
    }
  ];
  openTalk(n.name + ' · ' + n.title, NODES[v13NpcNode(id)].name + ' · 信任 ' + v13TrustDots(tr) + '（' + V13_TRUST_WORDS[tr] + '）', intro, actions);
  try { if (typeof v11InspectAttach === 'function') v11InspectAttach(info); } catch (e) {}
  v13ApplySchedule();
}

/* ---------------- 4. 人物志面板 ---------------- */
function openV13Roster(){
  const v = v13EnsureState();
  const eyesN = v13EyeCount();
  let html = '<h2>人物志 · 七处镇眼</h2>';
  html += '<p class="muted" style="margin:0 0 10px;">人会按时辰走动：送礼只认一样东西，每日一次，信任 0–3 格（点头 / 相熟 / 过命）。相熟者指路（免迷路），过命者交底（给七眼线索）。</p>';
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;">';
  V13_NPC_ORDER.forEach(function(id){
    const n = V13_NPCS[id], tr = v.trust[id] || 0;
    const knowWhere = v.locateKnownAll || tr >= 1;
    html += '<div class="dark-box" style="padding:8px 10px;margin:0;">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;"><b style="color:#f0cd7d;font-size:13.5px;">' + n.name + '</b><span class="muted" style="font-size:11px;">' + n.title + '</span></div>' +
      '<div style="font-size:12px;margin-top:3px;">信任：<b style="color:#8fd0a5;letter-spacing:2px;">' + v13TrustDots(tr) + '</b> <span class="muted">' + V13_TRUST_WORDS[tr] + '</span>' + (typeof v15GrudgeTag === 'function' ? v15GrudgeTag(id) : '') + '</div>' +
      '<div style="font-size:12px;margin-top:3px;">此时所在：' + (knowWhere ? '<b>' + v13WhereText(id) + '</b>' : '<span class="muted">行踪未明（向人“打听行踪”可得知）</span>') + '</div>' +
      '<div style="font-size:12px;margin-top:2px;">所认之礼：' + (tr >= 1 ? ITEMS[n.gift].name : '<span class="muted">' + (bagCount(n.gift) > 0 ? '（身上有「' + ITEMS[n.gift].name + '」，不妨一试）' : '尚未摸清') + '</span>') + '</div>' +
      (tr >= 2 ? '<div class="muted" style="font-size:11.5px;margin-top:3px;line-height:1.6;">' + n.bio + '</div>' : '') +
      '</div>';
  });
  html += '</div>';
  html += '<div class="cb-step-t" style="margin-top:12px;">七处镇眼 <span>' + eyesN + ' / 7 已得' + (v.eyes.yan_zhaoxin ? ' · 另有七眼图残在手' : '') + '</span></div>';
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:6px;">';
  Object.keys(V13_EYES).forEach(function(k){
    if (k === 'yan_zhaoxin') return;
    const e = V13_EYES[k], got = !!v.eyes[k];
    html += '<div class="dark-box" style="padding:6px 10px;margin:0;border-color:' + (got ? 'rgba(240,205,125,.7)' : 'rgba(120,120,120,.3)') + ';"><span style="font-size:12.5px;color:' + (got ? '#f0cd7d' : 'rgba(239,231,210,.45)') + ';">' + (got ? '◉ ' + e.name + '（已得）' : '○ ？？？（未寻得）') + '</span></div>';
  });
  html += '</div>';
  html += '<p class="muted" style="margin-top:8px;font-size:11.5px;">七处镇眼只埋线索，结局留待 v1.4。夜里点人点物可开「勘验特写」自己找疑点。</p>';
  html += '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="v13RosterClose">合上人物志</button></div>';
  openModal('roster', html, function(){
    document.getElementById('modalBox').className = 'modal wide';
    const b = document.getElementById('v13RosterClose');
    if (b) b.addEventListener('click', function(){ closeModal(); });
  });
}

/* ---------------- 5. 功能面板加入口（不替换原快捷键） ---------------- */
const _v13BaseQuickPanelHtml = quickPanelHtml;
quickPanelHtml = function(){
  let h = _v13BaseQuickPanelHtml();
  h += '<div style="margin-top:6px;"><button class="btn" data-v13open="roster" style="width:100%;padding:9px 6px;font-size:12.5px;">📖 人物志 · 七眼（v1.3）</button></div>';
  return h;
};
document.addEventListener('click', function(e){
  try {
    const t = e.target && e.target.closest ? e.target.closest('[data-v13open="roster"]') : null;
    if (t){ openV13Roster(); return; }
    const c = e.target && e.target.closest ? e.target.closest('[data-v13case]') : null;
    if (c){ v13OpenCase(c.getAttribute('data-v13case')); return; }
    const p = e.target && e.target.closest ? e.target.closest('[data-v13topics]') : null;
    if (p){ openV13Gazette(); return; }
  } catch (err) {}
});

/* ---------------- 6. 新物品服用（包一层 useItem） ---------------- */
const _v13BaseUseItem = useItem;
useItem = function(id){
  const v = v13EnsureState();
  if (id === 'dan_yanghun'){
    bagRemove(id, 1);
    state.stats.sp = clamp(state.stats.sp + 30, 0, 100);
    const km = state.karma || 0;
    if (km > 0){ state.karma = km - 1; }
    spendMinutes(5);
    return '养魂丹入口清凉，一股玉色的暖流自泥丸宫缓缓沉下（神识 +30' + (km > 0 ? '，心魔褪去一层：业力 −1' : '') + '，耗时 5 分钟）。';
  }
  if (id === 'item_fuling'){
    bagRemove(id, 1);
    state.stats.sp = clamp(state.stats.sp + 18, 0, 100); state.stats.hp = clamp(state.stats.hp + 6, 0, 100);
    spendMinutes(5);
    return '你把百年茯苓掰了一小块含在舌下，松脂清香直冲头顶（神识 +18、气血 +6，耗时 5 分钟）。';
  }
  if (id === 'item_lotus'){
    bagRemove(id, 1);
    state.stats.sp = clamp(state.stats.sp + 12, 0, 100); state.stats.hp = clamp(state.stats.hp + 6, 0, 100);
    spendMinutes(5);
    return '寒潭藕咬下去脆生生、凉丝丝（神识 +12、气血 +6，耗时 5 分钟）。';
  }
  if (id === 'item_luoyan_grass'){
    bagRemove(id, 1);
    state.stats.sp = clamp(state.stats.sp + 8, 0, 100);
    spendMinutes(3);
    return '落雁草嚼在嘴里满口清苦，耳根顿时清亮（神识 +8，耗时 3 分钟）。';
  }
  if (id === 'item_huodan'){
    bagRemove(id, 1);
    spendMinutes(10);
    if (state.realmIdx >= 1){
      state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + 8) * 10) / 10, 0, 100);
      state.cult.ju = (state.cult.ju || 0) + 6;
      cultLog('服下半枚火丹：修为进度 +8%、局源 +6');
      return '半枚火丹入腹，丹田里像燃起一小团温火（修为进度 +8%、局源 +6，耗时 10 分钟）。';
    }
    state.stats.sp = clamp(state.stats.sp + 20, 0, 100);
    return '半枚火丹药力过猛，你只敢含化一丝——经脉被烫得发亮，好在神识大进（神识 +20，耗时 10 分钟）。';
  }
  return _v13BaseUseItem.apply(this, arguments);
};

/* ---------------- 7. 邸报回看 ---------------- */
function openV13Gazette(){
  ensureMainlineState();
  const gz = state.cult.gazette || [];
  let html = '<h2>邸报 · 风声纪事</h2><p class="muted" style="margin:0 0 8px;">风向会变，风声会过。错过的案子，邸报会告诉你谁吃了亏。</p>';
  if (!gz.length) html += '<div class="dark-box"><p>邸报还空着。</p></div>';
  else {
    html += '<div style="max-height:52vh;overflow-y:auto;">';
    gz.slice(-14).reverse().forEach(function(g){ html += '<div class="dark-box" style="margin-bottom:6px;padding:8px 10px;"><div style="color:#f0cd7d;font-size:12.5px;"><b>' + g.title + '</b></div><p style="margin:3px 0 0;font-size:12.5px;line-height:1.75;">' + g.text + '</p></div>'; });
    html += '</div>';
  }
  html += '<div style="text-align:right;margin-top:10px;"><button class="btn gold" id="v13GzClose">合上邸报</button></div>';
  openModal('gazette', html, function(){
    const b = document.getElementById('v13GzClose');
    if (b) b.addEventListener('click', function(){ closeModal(); });
  });
}

/* ---------------- 8. 时钟轮询：时辰行踪 + v08 风声/追吞/业力 ---------------- */
let _v13PollLast = 0;
function v13ClockPoll(){
  try {
    if (typeof state === 'undefined' || !state || state.totalMinutes === undefined) return;
    if (state.totalMinutes === _v13PollLast) return;
    _v13PollLast = state.totalMinutes;
    if (state.cult){ v13InitState(); v13ApplySchedule(); }
  } catch (e) { window.__v13PollErr = String(e && e.stack || e); }
}
setInterval(v13ClockPoll, 1000);
