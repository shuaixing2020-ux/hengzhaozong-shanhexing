/* =========================================================
   v1.4 两套主案引擎合并 · 模块 C：统一卷宗
   - 旧主案一「断魂涧三阴草案」并入 V13_CASES（走三格研判 + 三证据槽 + 三步定计 + 评分矩阵）
   - 线索采集仍走旧引擎（inspect / 对话 / 查探 → state.clues），由 v14SyncMainState 实时映射到统一卷宗
   - 目录、入口、旧接口（openCaseBook('main') / openDeduceModal / openCluesModal / data-opp-detail）全部改为同一册
   - 保留 runPlot 旧接口不动（老测试与推演台兼容）
   ========================================================= */

/* ---------------- 1. 注册主案一到统一案卷 ---------------- */
if (!V13_CASES[V14_MAIN_ID]) V13_CASES[V14_MAIN_ID] = v14BuildMainCase();
if (V13_CASE_ORDER.indexOf(V14_MAIN_ID) < 0) V13_CASE_ORDER.unshift(V14_MAIN_ID);

function v14TruthOfWho(id){ return V14_WHO_TO_TRUTH[id] || 'jia'; }

function v14EmptyMainCase(){
  return { truthId: V14_TRUTH_TO_WHO[state.truthId] || 'zhou', found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '', wrongCount: 0 };
}

/* 旧线索（state.clues）与旧真相（state.truthId）实时映射进统一卷宗 */
function v14SyncMainState(v){
  if (!v || !v.cases) return;
  const c = V13_CASES[V14_MAIN_ID]; if (!c) return;
  let cs = v.cases[V14_MAIN_ID];
  if (!cs) cs = v.cases[V14_MAIN_ID] = v14EmptyMainCase();
  if (!cs.judge) cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
  if (!cs.found) cs.found = {};
  const wantWho = V14_TRUTH_TO_WHO[state.truthId] || 'zhou';
  if (cs.status !== 'solved' && cs.truthId !== wantWho) cs.truthId = wantWho;
  const cu = c.culprits.find(function(x){ return x.id === cs.truthId; }) || c.culprits[0];
  const clues = Array.isArray(state.clues) ? state.clues : [];
  cu.clues.forEach(function(cl){ if (clues.indexOf(cl.id) >= 0) cs.found[cl.id] = true; });
  // 旧存档 / 旧 runPlot 已结案的，映射到统一卷宗
  if (state.caseResolved && cs.status === 'open' && state.caseResult){
    cs.status = 'solved';
    const g = String(state.caseResult.gradeName || '');
    cs.grade = g.indexOf('上上') === 0 ? 'shangshang' : (g.indexOf('上吉') === 0 ? 'shangji' : (g.indexOf('中平') === 0 ? 'zhongping' : (g.indexOf('中下') === 0 ? 'zhongxia' : (g.indexOf('下平') === 0 ? 'xiaping' : 'zhongping'))));
  }
}
const _v14BaseV13InitState = v13InitState;
v13InitState = function(){
  const v = _v14BaseV13InitState.apply(this, arguments);
  try { if (v) v14SyncMainState(v); } catch (e) { window.__v14SyncErr = String(e && e.stack || e); }
  return v;
};

/* ---------------- 2. 评分：午时窗口（旧主案一的“将计就计须午时落子”） ---------------- */
function v14InNoon(){
  const m = ((state.totalMinutes % 1440) + 1440) % 1440;
  return m >= 11 * 60 && m <= 13 * 60;
}
const _v14BaseEvalCase = v13EvalCase;
v13EvalCase = function(cid, strategy){
  const r = _v14BaseEvalCase.apply(this, arguments);
  if (cid === V14_MAIN_ID && r.gk === 'shangshang' && strategy === 'jiang' && !v14InNoon()){
    r.gk = 'shangji'; r.noonCapped = true;
  }
  return r;
};

/* ---------------- 3. 呈案后：回写旧存档字段（称号 / 百艺 / 失手补偿） ---------------- */
function v14AfterMainSubmit(strategy){
  v13EnsureState();
  const cs = state.v13.cases[V14_MAIN_ID];
  if (!cs) return;
  if (cs.status === 'solved'){
    state.caseResolved = true;
    const g = V13_GRADE[cs.grade] || { name: '已结' };
    state.caseResult = { gradeName: g.name, title: cs.grade === 'shangshang' ? '断魂执棋人' : '识局者' };
    if (cs.grade === 'shangshang' || cs.grade === 'shangji'){
      const gain = cs.grade === 'shangshang' ? 40 : 18;
      const key = (state.truthId === 'jia') ? 'fu' : (state.truthId === 'yi' ? 'jian' : 'nong');
      if (state.baiyi && state.baiyi[key] && state.baiyi[key].lv >= 0){
        const bk = state.baiyi[key]; bk.pts += gain;
        while (bk.pts >= 100 && bk.lv < 4){
          bk.pts -= 100; bk.lv += 1;
          if (bk.lv >= 4){ bk.pts = 100; bk.certified = true; }
        }
      }
      state.title = cs.grade === 'shangshang' ? '断魂执棋人' : '识局者';
      if (!state.usedTa) state.title = '老龟失业了';
    }
  } else if (cs.attempts > 0 && cs.status === 'open'){
    // 失手补偿：补一条漏掉的真相线索（每次失手一次）
    if (cs._v14Comp !== cs.attempts){
      cs._v14Comp = cs.attempts;
      const T = TRUTHS[state.truthId];
      const missing = (T && T.clues ? T.clues : []).filter(function(id){ return state.clues.indexOf(id) < 0; });
      if (missing.length) addClue(missing[0], '失手补偿');
      if (state.clues.indexOf('fail_insight') < 0) state.clues.push('fail_insight');
    }
  }
  // 午时封顶提示
  if (state.caseResult && cs.grade === 'shangji' && strategy === 'jiang' && !v14InNoon()){
    // 仅当正是这次呈案被午时封顶时才提示
    const mb = document.getElementById('modalBox');
    if (mb && mb.innerText.indexOf('上吉') >= 0 && mb.innerText.indexOf('午时') < 0){
      const ok = document.getElementById('v13CaseResultOk');
      const note = document.createElement('p');
      note.className = 'muted'; note.style.cssText = 'font-size:11.5px;margin:6px 0 0;color:#e8c26a;';
      note.textContent = '注：将计就计须在午时（11:00–13:00）阳气窗口内落子——此刻不在午时，天时不助，只得上吉。';
      if (ok && ok.parentNode) ok.parentNode.insertBefore(note, ok); else mb.appendChild(note);
    }
  }
  try { v13EnsureState(); } catch (e) {}
}
const _v14BaseSubmitCase = v13SubmitCase;
v13SubmitCase = function(cid, strategy){
  const r = _v14BaseSubmitCase.apply(this, arguments);
  if (cid === V14_MAIN_ID){
    try { v14AfterMainSubmit(strategy); } catch (e) { window.__v14SubmitErr = String(e && e.stack || e); }
  }
  return r;
};

/* ---------------- 4. 卷宗页：新手引导锁 + 已结案「重开一局」 ---------------- */
const _v14BaseCasePageHtml = v13CasePageHtml;
v13CasePageHtml = function(cid){
  if (cid === V14_MAIN_ID){
    const locked = (typeof v11GuideUnlocked === 'function') && !v11GuideUnlocked('deduce');
    if (locked){
      const c = V13_CASES[cid];
      let h = '<div class="cb-head"><div class="cb-title">' + c.no + ' · ' + c.title + '</div><div class="cb-meta">衡照宗案牍 · 事发地 <b style="color:#f0cd7d;">' + c.placeTxt + '</b></div></div>';
      h += '<div class="dark-box" style="margin-bottom:8px;"><p style="margin:0;font-size:13px;line-height:1.85;">' + c.intro + '</p></div>';
      h += '<div class="dark-box" style="margin-bottom:8px;">' + v13ClueListHtml(v13FoundClues(cid), false) + '</div>';
      h += '<div class="dark-box" style="border-color:rgba(232,194,106,.55);"><p style="margin:0;color:#e8c26a;"><b>「立论·设局」尚未解锁：</b>先按引导去山门、坊市、断魂涧走一遍，把线索集起来（线索册已录 ' + state.clues.length + ' 条）。解锁后此页会展开「三格研判 + 证据上槽 + 三步定计」。</p></div>';
      return h;
    }
  }
  let h = _v14BaseCasePageHtml.apply(this, arguments);
  if (cid === V14_MAIN_ID){
    const cs = v13EnsureState().cases[V14_MAIN_ID];
    if (cs && (cs.status === 'solved' || cs.status === 'void')){
      h += '<div style="margin-top:10px;text-align:right;"><button class="btn" data-v14nextcase="1">重开一局 · 换一套真相（+3 日）</button></div>';
    }
  }
  return h;
};

/* ---------------- 5. 统一卷宗目录（主案三桩 + 机缘风声） ---------------- */
function v14CaseDirInner(activeCid, activeOppUid){
  let v = { cases: {} };
  try { v = v13EnsureState(); } catch (e) {}
  let h = '<div class="cb-dir-h">卷宗目录<span>案牍合册 · v1.4</span></div>';
  h += '<div class="cb-dir-sub">主案 · 三桩（同一套卷宗规矩）</div>';
  V13_CASE_ORDER.forEach(function(cid){
    const c = V13_CASES[cid], cs = (v.cases && v.cases[cid]) || { status: 'open', found: {}, grade: '', attempts: 0 };
    let meta;
    if (cs.status === 'solved') meta = (V13_GRADE[cs.grade] ? V13_GRADE[cs.grade].name.split(' ')[0] : '已结') + '已结';
    else if (cs.status === 'void') meta = '已作废 · 真凶得手';
    else if (state.realmIdx >= c.realmMin) meta = '在办 · 线索 ' + Object.keys(cs.found || {}).length + ((typeof v08IsInjured === 'function' && v08IsInjured()) ? ' · 养伤中' : '');
    else meta = '道行未到（需' + c.realmTxt + '）';
    h += '<button class="cb-dir-item' + (cid === activeCid ? ' active' : '') + (cs.status === 'solved' ? ' done' : '') + '" data-v13case="' + cid + '"><b>' + c.no + ' · ' + c.title + '</b><span class="cb-dir-meta">' + meta + '</span></button>';
  });
  const openOpps = state.opps.filter(function(o){ return o.status === 'open'; });
  const closedOpps = state.opps.filter(function(o){ return o.status !== 'open'; });
  h += '<div class="cb-dir-sub">机缘风声 · 在榜 ' + openOpps.length + '</div>';
  if (!openOpps.length){
    h += '<div class="cb-dir-empty">眼下没有新的风声。随着时间推移，山下会再传来消息。</div>';
  } else {
    openOpps.slice(0, 12).forEach(function(o){
      h += '<button class="cb-dir-item' + (activeOppUid === o.uid ? ' active' : '') + '" data-opp-detail="' + o.uid + '"><b>' + o.title + '</b><span class="cb-dir-meta">' + o.tag + ' · 线索 ' + (o.foundIdx.length + o.extraClues.length) + '</span></button>';
    });
  }
  if (closedOpps.length){
    h += '<div class="cb-dir-sub">已了结 · ' + closedOpps.length + '</div>';
    closedOpps.slice(0, 8).forEach(function(o){
      h += '<button class="cb-dir-item done' + (activeOppUid === o.uid ? ' active' : '') + '" data-opp-detail="' + o.uid + '"><b>' + o.title + '</b><span class="cb-dir-meta">' + (o.status === 'declined' ? '已回绝' : (o.status === 'expired' ? '风声已过' : '已了结')) + '</span></button>';
    });
  }
  return h;
}
function v14CaseDirHtml(activeCid, activeOppUid){
  return '<div class="cb-dir">' + v14CaseDirInner(activeCid, activeOppUid) + '</div>';
}
/* 旧机缘卷宗页（v11）的左侧目录也换成统一合册目录 */
v11CaseDirHtml = function(){
  return v14CaseDirHtml(null, (_v11CaseSel && _v11CaseSel.kind === 'opp') ? _v11CaseSel.uid : null);
};

/* ---------------- 6. 打开统一卷宗（v13 页 + 统一目录 + 机缘按钮绑定） ---------------- */
function v14PatchCasebookDom(activeCid, activeOppUid){
  const mb = document.getElementById('modalBox'); if (!mb) return;
  const dir = mb.querySelector('.cb-dir');
  if (dir) dir.innerHTML = v14CaseDirInner(activeCid, activeOppUid);
  mb.querySelectorAll('p.muted').forEach(function(p){
    if (p.textContent && p.textContent.indexOf('与主案、机缘同一套卷宗规矩') >= 0){
      p.innerHTML = '主案三桩与机缘风声合为一册：同一套卷宗、同一套操作——<b>查探验明 → 立三格研判 → 证据上槽 → 定计呈案</b>。';
    }
  });
  mb.querySelectorAll('.cb-dir [data-opp-detail]').forEach(function(b){
    b.addEventListener('click', function(){ _v11CaseMsg = ''; openCaseBook('opp', b.getAttribute('data-opp-detail')); });
  });
  const nb = mb.querySelector('[data-v14nextcase]');
  if (nb) nb.addEventListener('click', function(){ v14NextMainCase(); });
}

const _v14BaseV13OpenCase = v13OpenCase;
v13OpenCase = function(cid){
  if (!V13_CASES[cid]) cid = V14_MAIN_ID;
  _v11CaseSel = { kind: 'main', uid: null };
  const r = _v14BaseV13OpenCase.apply(this, arguments);
  try { v14PatchCasebookDom(cid, null); } catch (e) { window.__v14PatchErr = String(e && e.stack || e); }
  return r;
};

/* 旧入口：openCaseBook('main') / openCaseBook() / openDeduceModal / openCluesModal → 统一卷宗主案一 */
const _v14BaseOpenCaseBook = openCaseBook;
openCaseBook = function(kind, uid){
  if (kind === 'main' || kind === V14_MAIN_ID || kind === 'huichao' || kind === 'zhaoxin'){
    const cid = V13_CASES[kind] ? kind : V14_MAIN_ID;
    return v13OpenCase(cid);
  }
  let resolved = null;
  try { resolved = v11CaseResolveSel(kind, uid); } catch (e) {}
  if (!resolved || resolved.kind === 'main') return v13OpenCase(V14_MAIN_ID);
  return _v14BaseOpenCaseBook.apply(this, arguments);
};

/* ---------------- 7. 重开一局（换一套真相） ---------------- */
function v14ResetMainCase(){
  if (!state.v13 || !state.v13.cases) return;
  state.v13.cases[V14_MAIN_ID] = v14EmptyMainCase();
}
function v14NextMainCase(){
  try { closeModal(true); } catch (e) {}
  const r = startNextCase();
  try { renderAllUI(); } catch (e) {}
  return r;
}
const _v14BaseStartNextCase = startNextCase;
startNextCase = function(){
  const r = _v14BaseStartNextCase.apply(this, arguments);
  try { v14ResetMainCase(); } catch (e) { window.__v14NextErr = String(e && e.stack || e); }
  return r;
};
