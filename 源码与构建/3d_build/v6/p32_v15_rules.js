/* =========================================================
   v1.5 推理算数 · 自拼计策 · 名册暗线 · 人情记账 · 资粮重算 · 模块 B：规则层
   - 自拼计策评分 / 零件解锁（局谱）
   - 局谱记录（主案结案也算看破）
   - NPC 记恩记仇（办案结果改人情、记仇期间不受礼不给线索）
   - 大关绑案（突破前须了结对应主案）
   - 结丹大劫：选项打乱 + 问题从行为账本里出
   ========================================================= */

/* ---------------- 1. 局谱零件解锁 ---------------- */
function v15JupAnyTier(){
  let mx = 0;
  try { V08_JUP_HOWS.forEach(function(h){ const t = v08JupTier(h.k); if (t > mx) mx = t; }); } catch (e) {}
  return mx;
}
function v15PartUnlocked(part){
  const u = part && part.unlock;
  if (!u) return true;
  try {
    if (u.any) return v15JupAnyTier() >= (u.tier || 1);
    return v08JupTier(u.how) >= (u.tier || 1);
  } catch (e) { return false; }
}
function v15UnlockText(unlock){
  if (!unlock) return '';
  const tn = ['未见', '识得', '熟稔', '通透'][unlock.tier || 1] || '识得';
  if (unlock.any) return '须局谱任一手法「' + tn + '」';
  return '须局谱「' + v08JupHowName(unlock.how) + '」' + tn;
}

/* ---------------- 2. 自拼计策：评分 / 文本 / 自动排 ---------------- */
function v15EvalPlan(cu, plan){
  const ans = (cu && cu.plan) || null;
  const p = plan || {};
  const detail = { bait: false, tgt: false, tim: false };
  if (!ans) return { score: 0, detail: detail, hasAns: false };
  detail.bait = p.bait === ans.bait;
  detail.tgt = p.tgt === ans.tgt;
  detail.tim = p.tim === ans.tim;
  const score = (detail.bait ? 1 : 0) + (detail.tgt ? 1 : 0) + (detail.tim ? 1 : 0);
  return { score: score, detail: detail, hasAns: true };
}
function v15PlanReady(plan){
  return !!(plan && plan.bait && plan.tgt && plan.tim);
}
function v15PartName(slot, k){
  const list = V15_PLAN_PARTS[slot] || [];
  for (let i = 0; i < list.length; i++) if (list[i].k === k) return list[i].name;
  return k || '（未排）';
}
function v15PlanText(cu, plan){
  const p = plan || {};
  return '诱饵「' + v15PartName('bait', p.bait) + '」→ 放给「' + v15PartName('tgt', p.tgt) + '」· 时机「' + v15PartName('tim', p.tim) + '」';
}
function v15SetPlan(cid, plan){
  const cs = v13EnsureState().cases[cid];
  if (!cs.judge) cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
  cs.judge.plan = { bait: (plan && plan.bait) || '', tgt: (plan && plan.tgt) || '', tim: (plan && plan.tim) || '' };
  return cs.judge.plan;
}
function v15AutoPlan(cid){
  const cu = v13CulpritOf(cid);
  if (!cu || !cu.plan) return null;
  const p = v15SetPlan(cid, cu.plan);
  try { if (document.getElementById('modalRoot') && document.getElementById('modalRoot').classList.contains('show')) v13OpenCase(cid); } catch (e) {}
  return p;
}

/* ---------------- 3. 人情账：记恩 / 记仇 ---------------- */
function v15TrustUp(id, why){
  const n = V13_NPCS[id]; if (!n) return false;
  const v = v13EnsureState(), cur = v.trust[id] || 0;
  if (cur >= 3){ try { toast(n.name + '记着你这份情——「往后有事只管开口」。', true); } catch (e) {} return false; }
  const nxt = cur + 1; v.trust[id] = nxt;
  try { toast('【记恩】' + n.name + ' 信任 ' + v13TrustDots(nxt) + '（' + V13_TRUST_WORDS[nxt] + '）——' + (why || ''), true); } catch (e) {}
  try { cultLog('人情账：' + n.name + ' 记恩，信任升至 ' + V13_TRUST_WORDS[nxt]); } catch (e) {}
  if (nxt === 2 && n.knowNode && V13_LOST_NODES[n.knowNode]) v.routeKnown[n.knowNode] = true;
  if (nxt === 3){
    if (n.eye) { try { v13NoteEye(n.eye, true); } catch (e) {} }
    if (n.reward3 && n.reward3.items) n.reward3.items.forEach(function(it){ try { bagAdd(it[0], it[1]); } catch (e) {} });
  }
  return true;
}
function v15Grudge(id, why){
  const n = V13_NPCS[id]; if (!n) return false;
  const v = v13EnsureState();
  if (!v.grudge) v.grudge = {};
  const day = Math.floor(state.totalMinutes / 1440);
  v.trust[id] = Math.max(0, (v.trust[id] || 0) - 1);
  v.grudge[id] = { until: day + 30, why: why || '' };
  try { toast('【记仇】' + n.name + '记住了你——' + (why || '') + '。30 日内不受礼、不给线索。', true); } catch (e) {}
  try { cultLog('人情账：' + n.name + ' 记仇（30 日）——' + (why || '')); } catch (e) {}
  return true;
}
function v15IsGrudge(id){
  try {
    const v = v13EnsureState(); if (!v.grudge) return false;
    const g = v.grudge[id]; if (!g) return false;
    const day = Math.floor(state.totalMinutes / 1440);
    if (day >= g.until){ delete v.grudge[id]; return false; }
    return true;
  } catch (e) { return false; }
}
function v15GrudgeLeft(id){
  const v = v13EnsureState(); const g = v.grudge && v.grudge[id]; if (!g) return 0;
  return Math.max(0, g.until - Math.floor(state.totalMinutes / 1440));
}
function v15GrudgeLine(id){
  if (!v15IsGrudge(id)) return '';
  return '<p style="color:#f08a78;font-size:12.5px;">（此人对你记着仇，还有 ' + v15GrudgeLeft(id) + ' 日才消气：不受礼、不给线索。）</p>';
}
function v15GrudgeTag(id){
  if (!v15IsGrudge(id)) return '';
  return ' <span style="color:#f08a78;font-size:11px;">记仇 · 还剩 ' + v15GrudgeLeft(id) + ' 日</span>';
}

/* 记仇者不受礼 */
const _v15BaseGift = v13GiftNpc;
v13GiftNpc = function(id){
  if (v15IsGrudge(id)){
    const n = V13_NPCS[id];
    return { ok: false, msg: '<p>' + n.name + '冷着脸把东西推了回来：「你上回指向我的那句话，我还没忘。' + v15GrudgeLeft(id) + ' 日后再来。」（记恨中：不受礼、不给线索）</p>' };
  }
  return _v15BaseGift.apply(this, arguments);
};

/* ---------------- 4. 办案结果 → 人情账 + 局谱 ---------------- */
function v15AfterCase(cid, r, whoWrong){
  const c = V13_CASES[cid]; if (!c) return;
  const v = v13EnsureState();
  if (!v.grudge) v.grudge = {};
  const cs = v.cases[cid];
  const npcIds = (c.whoOpts || []).map(function(o){ return o.v; }).filter(function(x){ return x !== 'nobody' && V13_NPCS[x]; });
  if (cs.status === 'solved' && (cs.grade === 'shangshang' || cs.grade === 'shangji')){
    try {
      if (typeof v08JupRecord === 'function' && V08_JUP_HOWS.some(function(h){ return h.k === r.cu.how; })){
        v08JupRecord(r.cu.how, cid + ':' + r.cu.id);
      }
    } catch (e) {}
    if (V13_NPCS[r.cu.id]) v15Grudge(r.cu.id, '你把他送了进去');
    npcIds.forEach(function(id){ if (id !== r.cu.id) v15TrustUp(id, '你没冤枉他，还替他把嫌疑洗清了'); });
  } else if (whoWrong){
    const accused = cs.judge && cs.judge.who;
    if (accused && V13_NPCS[accused]) v15Grudge(accused, '你当众指错了人');
  }
}

/* ---------------- 5. 大关绑案：突破须先了结对应主案 ---------------- */
function v15GateNeed(){
  for (let i = 0; i < V15_GATE_CASE.length; i++){
    const g = V15_GATE_CASE[i];
    if (state.realmIdx === g.realmIdx && state.layer === g.layer) return g;
  }
  return null;
}
const _v15BaseBreakCheck = breakthroughCheck;
breakthroughCheck = function(){
  const chk = _v15BaseBreakCheck.apply(this, arguments);
  try {
    const need = v15GateNeed();
    if (need && chk){
      const cc = V13_CASES[need.cid], cs = v13EnsureState().cases[need.cid];
      const grade = (cs && cs.grade) ? cs.grade : '';
      chk.gateCase = need.cid;
      chk.caseGrade = grade;
      // v1.7：大关只认「上吉」以上——中平只是勉强结案，算不得真过
      chk.caseSolved = !!(cs && cs.status === 'solved' && (grade === 'shangshang' || grade === 'shangji'));
      if (!chk.caseSolved){
        const zhong = !!(cs && cs.status === 'solved' && grade === 'zhongping');
        const why = '【大关 · 须先以「上吉」以上了结' + cc.no + '「' + cc.title + '」】' + need.txt + '不是单靠资粮堆得出来的：这桩案子不以「上吉」以上了结，道基上那道关口就不算真过（卷宗 → ' + cc.no + '）。'
          + (zhong ? '你上回只结了「中平」——回卷宗「重新立案 · 换一套真相（+3 日）」，办成「上吉」以上再来冲关。' : '');
        if (chk.ok){ chk.ok = false; chk.reason = why; }
        else chk.reason = why + ' ' + (chk.reason || '');
      }
    }
  } catch (e) { window.__v15GateErr = String(e); }
  return chk;
};

/* ---------------- 6. 结丹大劫：问题从行为账本里出 + 选项打乱 ---------------- */
function v15Shuffle(a){
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function v15BuildJindanQuestions(){
  const c = state.cult, karma = state.karma || 0;
  const qs = [];
  /* 第一问 · 贪 / 取 / 守 */
  if ((c.greedyCount || 0) > 0){
    qs.push({
      q: function(){ return '第一道雷火里立着个跟你一模一样的人：他贪心追吞过别人的整池资粮，前后 ' + (c.greedyCount || 0) + ' 回——把不该归他的那一半也硬吞了下去。雷火问：你像他么？'; },
      opts: [
        { t: '我像他。多吞的那一半我认，往后能不吃的不吃。', good: true },
        { t: '我跟他不一样，我从不吃人。', good: false },
        { t: '……（以清心咒压住念头，不去想它）', good: false }
      ]
    });
  } else if ((c.mineCount || 0) > 0){
    qs.push({
      q: function(){ return '第一道雷火里站着个跟你一模一样的人：他主动设过 ' + (c.mineCount || 0) + ' 回局，把别人的灵钱与资粮引进自己囊中。雷火问：你像他么？'; },
      opts: [
        { t: '我像他。那些人不是活该，是我欠了他们——往后能还就还。', good: true },
        { t: '我跟他不一样，是他们自己贪。', good: false },
        { t: '我从没主动设过局，都是他们送上门的。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第一道雷火里站着个跟你一模一样的人：他至今没主动做过一局，只破别人的局。雷火问：你凭什么觉得自己比他干净？'; },
      opts: [
        { t: '凭我记着自己也差点被吞——这份怕得留着。', good: true },
        { t: '我本来就比他们干净。', good: false },
        { t: '干不干净，与我结丹何干。', good: false }
      ]
    });
  }
  /* 第二问 · 怨 / 疑 / 省 */
  if ((c.fallCount || 0) > 0){
    qs.push({
      q: function(){ return '第二道雷火里翻出一本账：你踩过假饵、吃过 ' + (c.fallCount || 0) + ' 次亏，伤过、亏过灵钱。雷火问你——你恨的，只是设局的人么？'; },
      opts: [
        { t: '也恨当时没看穿的那自己。这份恨教我长脑子，没教我没人味。', good: true },
        { t: '我只恨他们，错的全是旁人。', good: false },
        { t: '我这人从不吃这样的亏。', good: false }
      ]
    });
  } else if ((c.brokenCount || 0) > 0){
    qs.push({
      q: function(){ return '第二道雷火里翻出一本账：你破过 ' + (c.brokenCount || 0) + ' 处别人的局，把设局者逼上了绝路。雷火问你——若他的局本没打算要你的命，你还会下手这么狠么？'; },
      opts: [
        { t: '不会。他若留了余地，我就该留三分——破局不是杀人。', good: true },
        { t: '照样狠。先动手的人死了活该。', good: false },
        { t: '我出手一向只破局，从不伤人。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第二道雷火里翻出一本账：你至今没破过局、没设过局、也没吃过亏，只站在河边看别人被水鬼拖下去。雷火问你——你敢对自己说一句「与我无关」么？'; },
      opts: [
        { t: '不敢。没动手也是一种选择——往后我至少站在人这边。', good: true },
        { t: '与我无关，我自保而已。', good: false },
        { t: '我根本没遇过这样的事。', good: false }
      ]
    });
  }
  /* 第三问 · 道 / 债 / 山河 */
  const finaleDone = !!(state.v14 && state.v14.finale && state.v14.finale.done);
  const solvedN = (typeof V13_CASE_ORDER !== 'undefined' ? V13_CASE_ORDER : []).filter(function(id){
    const cc = state.v13 && state.v13.cases && state.v13.cases[id]; return cc && cc.status === 'solved';
  }).length;
  if (finaleDone){
    qs.push({
      q: function(){ return '第三道雷火烧的是道心：七眼合阵已经合上，山河大阵重光，你的名字已刻在宗门记功第一块碑上。雷火问你——那这座山里的「肥瘦簿」，你翻不翻？'; },
      opts: [
        { t: '翻到底：名单上的每一个名字，都该有人替他们把这页掀过去。', good: true },
        { t: '阵已合、名已立，剩下的事自有后来人。', good: true },
        { t: '簿子留着——它记了谁，日后便是我手里的把柄。', good: false }
      ]
    });
  } else if (karma >= 2){
    qs.push({
      q: function(){ return '第三道雷火里压着一本账：你的业力积了 ' + karma + ' 桩，执法堂记过你的账，心魔也缠上了你的线。结了这颗丹，这笔账你打算怎么偿？'; },
      opts: [
        { t: '一笔一笔还：少冤一个好人，多还一份干净，直到账平。', good: true },
        { t: '我活一天算一天，那点债算什么。', good: false },
        { t: '我哪来的业力？我一直清清白白。', good: false }
      ]
    });
  } else if (solvedN >= 2){
    qs.push({
      q: function(){ return '第三道雷火烧的是道心：你已亲手了结 ' + solvedN + ' 桩主案，见过名册上那些「成色上，待收」的名字。金丹一成，天下大可去得——你要拿这颗丹做什么？'; },
      opts: [
        { t: '回山，把「肥瘦簿」翻过来——让这座山里不再有人被当资粮养着。', good: true, bold: true },
        { t: '活得久些、走得远些，别死在锁灵大阵里。', good: true },
        { t: '当庄家——把簿子抢到我手里，让别人替我填名字。', good: false }
      ]
    });
  } else {
    qs.push({
      q: function(){ return '第三道雷火烧的是道心：金丹一成，寿元五百、脚力千倍，天下大可去得。你结这颗丹，究竟是为了什么？'; },
      opts: [
        { t: '为了活得久些，先把这本簿子看清楚。', good: true },
        { t: '为了当庄家——把簿子抢到我手里，让别人替我填名字。', good: false },
        { t: '什么都不为，修到了自然要结丹。', good: false }
      ]
    });
  }
  return qs;
}
let V15_LAST_JINDAN_GOOD = [];
const _v15BaseJindanRound = v12JindanRound;
let _v15JindanBuilt = false;
v12JindanRound = function(idx){
  if (idx === 0 || !_v15JindanBuilt || !V12_JINDAN_Q.length){
    const qs = v15BuildJindanQuestions();
    V12_JINDAN_Q.length = 0;
    qs.forEach(function(q){
      v15Shuffle(q.opts);
      V12_JINDAN_Q.push({ q: q.q, opts: q.opts });
    });
    _v15JindanBuilt = true;
    V15_LAST_JINDAN_GOOD = qs.map(function(q){ return q.opts.map(function(o){ return !!o.good; }); });
  }
  return _v15BaseJindanRound.apply(this, arguments);
};
