/* =========================================================
   v1.0 耐玩性 · 模块 B：规则与界面
   - 真相换人：机缘生成时在 3 套内鬼里随机挑一套；证据标签、线索、结算文案全套跟随
   - 谋人踩点：目标贪念每 20 日换一期；不打听就按旧印象/瞎猜下饵
   ========================================================= */

/* ---------------- 1. 真相换人 ---------------- */
const _v10OppTplAndVariant = oppTplAndVariant;
oppTplAndVariant = function(opp){
  const base = _v10OppTplAndVariant(opp);
  if (opp && opp.castIdx != null && V10_CASTS[opp.tplId]){
    const c = V10_CASTS[opp.tplId][opp.castIdx];
    if (c && !c.useBase) return { tpl: base.tpl, v: c };
  }
  return base;
};

const _v10SpawnOpportunity = spawnOpportunity;
spawnOpportunity = function(forceTplId, forceVariantIdx, forceCastIdx){
  const opp = _v10SpawnOpportunity(forceTplId, forceVariantIdx);
  try {
    const tpl = OPP_TEMPLATES.find(function(t){ return t.tplId === opp.tplId; });
    if (!tpl) return opp;
    const baseV = tpl.variants[opp.vIdx] || tpl.variants[0];
    const casts = V10_CASTS[opp.tplId];
    if (casts && baseV && baseV.who !== 'nobody'){
      const castIdx = window.__v10BaseCastOnly ? 0 : ((forceCastIdx !== undefined) ? forceCastIdx : Math.floor(Math.random() * casts.length));
      opp.castIdx = castIdx;
      if (castIdx > 0){
        const c = casts[castIdx];
        opp.intro = tpl.introBase + '（你留意到一处细节：' + c.look + '）';
      }
    }
  } catch (e) {}
  return opp;
};

// 证据标签：换人后的内情用自己的 _tags
const _v10OppEvidenceList = v08OppEvidenceList;
v08OppEvidenceList = function(opp){
  const pair = oppTplAndVariant(opp);
  const v = pair.v;
  if (v && v._tags){
    const list = [];
    (opp.foundIdx || []).forEach(function(i){
      list.push({ key: 'c' + i, text: v.clues[i], label: '现场线索 ' + (i + 1), tags: (v._tags.c && v._tags.c[i]) || [] });
    });
    Object.keys(opp.skillsUsed || {}).forEach(function(a){
      if (v.skillClue && v.skillClue[a] && (opp.extraClues || []).indexOf(v.skillClue[a]) >= 0){
        list.push({ key: 's:' + a, text: v.skillClue[a], label: '百艺细验', tags: (v._tags.s && v._tags.s[a]) || [] });
      }
    });
    if (opp.karmaFake) list.push({ key: 'kf', text: opp.karmaFake, label: '耳边低语', tags: [], fake: true });
    return list;
  }
  return _v10OppEvidenceList(opp);
};

/* ---------------- 2. 谋人踩点：贪念每 20 日一期 ---------------- */
function v10DayIdx(){ return Math.floor(state.totalMinutes / 1440); }
function v10GreedPhaseIdx(){ return Math.floor(v10DayIdx() / V10_GREED_PERIOD_DAYS) % 3; }
function v10GreedInfo(t){
  const cyc = V10_GREED_CYCLE[t.key] || V10_GREED_CYCLE.lai;
  const idx = v10GreedPhaseIdx();
  return { idx: idx, best: cyc[idx].best, fav: cyc[idx].fav, meh: cyc[idx].meh, text: cyc[idx].text,
    dayLeft: V10_GREED_PERIOD_DAYS - (v10DayIdx() % V10_GREED_PERIOD_DAYS) };
}
const _v10EnsureSchemeMeta = ensureSchemeMeta;
ensureSchemeMeta = function(){
  _v10EnsureSchemeMeta();
  SCHEME_TARGETS.forEach(function(t){
    const m = state.cult.schemeMeta[t.key];
    if (m && m.knownPhase === undefined){ m.knownPhase = -1; }
  });
};
function v10GreedFresh(t){
  ensureSchemeMeta();
  const m = state.cult.schemeMeta[t.key];
  return m && m.knownPhase === v10GreedPhaseIdx();
}
function v10ScoutTarget(key){
  ensureSchemeMeta();
  const t = SCHEME_TARGETS.find(function(x){ return x.key === key; });
  if (!t) return false;
  if (v10GreedFresh(t)){ toast('本期贪念已经摸清了，不必再花钱。'); return false; }
  const cost = 4;
  if ((state.money || 0) < cost){ toast('灵钱不足 ' + cost + ' 枚，耳目不肯替你跑腿。'); return false; }
  state.money -= cost;
  spendMinutes(45);
  const m = state.cult.schemeMeta[t.key];
  m.knownPhase = v10GreedPhaseIdx();
  m.scoutedAt = state.totalMinutes;
  const g = v10GreedInfo(t);
  cultLog('花 ' + cost + ' 枚灵钱打发耳目，摸清了「' + t.name + '」本期的贪念');
  toast('打听清楚了：' + t.name + ' 这阵子——' + g.text);
  renderHUD();
  return true;
}
// 饵力：按当期贪念加权（fav ×1.45 / meh ×0.7）
const _v10BaseBaitFit = baitFitInfo;
baitFitInfo = function(itemId, target){
  const r = _v10BaseBaitFit(itemId, target);
  const g = v10GreedInfo(target);
  let f = 1;
  if (g.fav.indexOf(itemId) >= 0) f = 1.45;
  else if (g.meh.indexOf(itemId) >= 0) f = 0.7;
  const fit = r.fit * f;
  const val = Math.round(r.val * f);
  const note = fit >= 1.35 ? '正对胃口' : (fit >= 1.0 ? '尚算入眼' : (fit >= 0.6 ? '兴致平平' : '不对路子'));
  return { val: val, fit: fit, note: note, name: r.name };
};
// 计策：当期吃的那一招 +10，其余 +4（原版按目标固定）
function v10StratScore(t, strategyKey){
  const g = v10GreedInfo(t);
  return strategyKey === g.best ? 10 : 4;
}

/* ---------------- 3. 谋人页签：显示「已知贪念」+ 打听按钮 ---------------- */
function renderCultMouRenHtml(){
  ensureSchemeMeta();
  const t = SCHEME_TARGETS.find(function(x){ return x.key === _uiSchemeTarget; }) || SCHEME_TARGETS[0];
  if (!SCHEME_TARGETS.find(function(x){ return x.key === _uiSchemeTarget; })) _uiSchemeTarget = t.key;

  const heatTxt = (state.cult.heat || 0) <= 1 ? '外门风平浪静，没人留意你的小动作。'
    : (state.cult.heat <= 4 ? '外门最近有些风言风语，下手前最好换个目标或等两日风声过去。' : '外门风声正紧，好些人出门都捂紧了储物袋！此时贸然做局极易撞见巡查。');

  const curIdx = v10GreedPhaseIdx();
  const dayLeft = V10_GREED_PERIOD_DAYS - (v10DayIdx() % V10_GREED_PERIOD_DAYS);

  let html = '<p class="muted" style="margin-bottom:8px;">你不只想被动拆招——这一回，<b>由你挑目标、选诱饵、定计策</b>，把别人引来当你的资粮！你会真实从背包消耗诱饵物品，成败按双方手艺、摸底、戒心与状态结算；得手后同样只取 <b>50% 安全份额</b>。<br><span style="color:#e8c26a;">目标的口味每 ' + V10_GREED_PERIOD_DAYS + ' 日换一期（距下次换口味还有 ' + dayLeft + ' 日）：凭上期的旧印象下饵，多半不对胃口——先打发街面耳目打听清楚。</span></p>';

  html += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;">';
  SCHEME_TARGETS.forEach(function(tg){
    const m = state.cult.schemeMeta[tg.key];
    const sel = tg.key === _uiSchemeTarget;
    const waryTxt = m.wary === 0 ? '尚未防备你' : (m.wary <= 1 ? '对你稍有留意' : (m.wary <= 3 ? '对你起了戒心' : '见了你就捂紧钱袋'));
    const fresh = m.knownPhase === curIdx;
    const cyc = V10_GREED_CYCLE[tg.key];
    let greedHtml = '';
    if (fresh){
      greedHtml = '<p style="margin:3px 0;font-size:11.5px;line-height:1.6;color:#ffe6a3;">【本期已打听】' + cyc[curIdx].text + '</p>' +
        '<p style="margin:2px 0;font-size:11px;color:#8fd3de;">吃这一招：' + V10_STRAT_NAMES[cyc[curIdx].best] + '</p>';
    } else if (m.knownPhase >= 0){
      greedHtml = '<p style="margin:3px 0;font-size:11.5px;line-height:1.6;color:#b8a98a;">【上期印象·已过时】' + cyc[m.knownPhase].text + '</p>' +
        '<p style="margin:2px 0;font-size:11px;color:#f08a78;">他这阵子换了口味，旧印象未必作数。</p>';
    } else {
      greedHtml = '<p style="margin:3px 0;font-size:11.5px;line-height:1.6;color:#b8a98a;">【还没摸过底】只知道这人爱占便宜——这阵子具体图什么、吃哪一招，还没打听。</p>';
    }
    html += '<div class="dark-box" data-schtarget="' + tg.key + '" style="margin:0;padding:10px;cursor:pointer;border-color:' + (sel ? '#f0cd7d' : 'rgba(217,181,108,.25)') + ';background:' + (sel ? 'rgba(217,181,108,.12)' : 'rgba(255,255,255,.02)') + ';">' +
      '<div style="display:flex;justify-content:space-between;"><b style="color:#f0cd7d;font-size:14px;">' + tg.name + '</b><span class="tag">' + (sel ? '谋此人' : '点选') + '</span></div>' +
      '<p class="muted" style="margin:3px 0;font-size:11px;">' + tg.role + '</p>' +
      greedHtml +
      '<p style="margin:3px 0;font-size:11px;color:#8fd3de;">对你的态度：' + waryTxt + '</p>' +
      '<button class="btn sm" data-scout="' + tg.key + '" style="width:100%;margin-top:4px;' + (fresh ? 'opacity:.55;' : '') + '"' + (fresh ? ' disabled' : '') + '>' + (fresh ? '本期已摸清' : '打听本期贪念（45 分钟 · 灵钱 4）') + '</button>' +
    '</div>';
  });
  html += '</div>';

  const candidates = Object.keys(ITEMS).filter(function(id){
    return !ITEMS[id].fixed && bagCount(id) > 0 && ['token', 'turtle'].indexOf(id) < 0;
  });
  const baitSelVal = (window.__uiBaitSel && bagCount(window.__uiBaitSel) > 0) ? window.__uiBaitSel : (candidates[0] || '');
  if (baitSelVal) window.__uiBaitSel = baitSelVal;
  const freshSel = v10GreedFresh(t);

  const baitOpts = candidates.length
    ? candidates.map(function(id){
        // 没打听出本期贪念前，只能凭老印象估摸（不泄露当期真实口味）
        const bf = freshSel ? baitFitInfo(id, t) : _v10BaseBaitFit(id, t);
        const feel = bf.fit >= 1.35 ? '他眼里放光' : (bf.fit >= 1.0 ? '有些意动' : (bf.fit >= 0.65 ? '打量端详' : '看着不太感冒'));
        return '<option value="' + id + '"' + (id === baitSelVal ? ' selected' : '') + '>' + ITEMS[id].name + '（背包有 ' + bagCount(id) + '）— ' + (freshSel ? '他' : '照老印象他') + feel + '</option>';
      }).join('')
    : '<option value="">行囊空空，无物可做饵！</option>';

  const stratCards = [
    { k: 'jiang', n: '喂饵下套（将计就计）', d: '以假充真设一场私下验货的买卖，引他独自走到僻静处黑吃黑。适合用逼真赝品钓收赃老手。' },
    { k: 'jie', n: '借刀查账（借势压人）', d: '放风声引他动私账黑货，借执法堂与宗门规矩把人堵住，你趁乱拿走赃款灵髓。对付怕查账的管事有奇效。' },
    { k: 'lian', n: '合伙下套（反间分肥）', d: '假装邀他合伙做一笔无本买卖坑第三人，先让他垫付本金或拿出底货，再连他一起装进去。赌徒最爱这一套。' }
  ];

  html += '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;align-items:start;">' +
    '<div class="dark-box" style="margin:0;">' +
      '<h4 style="color:var(--gold);margin:0 0 6px;">1. 投入什么诱饵？</h4>' +
      (freshSel ? '' : '<p style="margin:0 0 6px;font-size:11.5px;color:#f08a78;">本期还没打听——饵好不好使全凭猜，下面只是老印象。</p>') +
      '<select class="sel" id="schemeBaitSelect" style="font-size:13px;">' + baitOpts + '</select>' +
      '<p class="muted" style="margin-top:8px;font-size:12px;line-height:1.7;">目前风声：' + heatTxt + '</p>' +
      '<p class="muted" style="font-size:11.5px;line-height:1.7;">想做出更逼真的丹饵、符图或验明古物？去「百艺谱」炼丹（聚灵散、护心丹）、画符（摹绘古洞残图）或研读鉴宝心得——你的手艺越好，假饵越真。</p>' +
      '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;"><button class="btn sm" id="schToBaiyi">去炼丹摹图</button><button class="btn sm" id="schGoMarket">去坊市买料</button></div>' +
    '</div>' +
    '<div>' +
      '<h4 style="color:var(--gold);margin:0 0 6px;">2. 挑哪一招下手？（谋 ' + t.name + '）</h4>' +
      stratCards.map(function(s){
        const sel = s.k === _uiSchemeStrat;
        return '<div class="dark-box" data-schstrat="' + s.k + '" style="margin-bottom:6px;padding:8px;cursor:pointer;border-color:' + (sel ? '#f0cd7d' : 'rgba(217,181,108,.22)') + ';background:' + (sel ? 'rgba(217,181,108,.1)' : 'transparent') + ';">' +
          '<b style="color:' + (sel ? '#ffe6a3' : '#f0cd7d') + ';font-size:12.5px;">' + (sel ? '▶ ' : '') + s.n + '</b><p class="muted" style="margin:2px 0 0;font-size:11.5px;">' + s.d + '</p></div>';
      }).join('') +
      '<button class="btn gold" id="btnRunScheme" style="width:100%;margin-top:6px;padding:10px;"' + (candidates.length ? '' : ' disabled style="opacity:.5;"') + '>投入诱饵 · 设局行事（耗两个时辰）</button>' +
    '</div>' +
  '</div>';
  return html;
}

const _v10BindCultModalEvents = bindCultModalEvents;
bindCultModalEvents = function(){
  _v10BindCultModalEvents();
  document.querySelectorAll('[data-scout]').forEach(function(el){
    el.addEventListener('click', function(ev){
      ev.stopPropagation();
      const key = el.getAttribute('data-scout');
      if (v10ScoutTarget(key)) openCultModal('mouren');
    });
  });
};

/* ---------------- 4. 挂 window.__game.v10 ---------------- */
const _v10PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v10PrevInitMainline();
  if (window.__game){
    window.__game.v10 = {
      CASTS: V10_CASTS,
      GREED_CYCLE: V10_GREED_CYCLE,
      GREED_PERIOD_DAYS: V10_GREED_PERIOD_DAYS,
      STRAT_NAMES: V10_STRAT_NAMES,
      greedPhaseIdx: v10GreedPhaseIdx,
      greedInfo: v10GreedInfo,
      greedFresh: v10GreedFresh,
      scoutTarget: v10ScoutTarget,
      stratScore: v10StratScore,
      baseBaitFit: _v10BaseBaitFit,
      baitFit: function(id, t){ return baitFitInfo(id, t); },
      spawn: function(tpl, vIdx, castIdx){ return spawnOpportunity(tpl, vIdx, castIdx); },
      oppTplAndVariant: function(o){ return oppTplAndVariant(o); },
      evidenceList: function(o){ return v08OppEvidenceList(o); },
      calcScore: function(o, s){ return calcOppSchemeScore(o, s); }
    };
  }
};
