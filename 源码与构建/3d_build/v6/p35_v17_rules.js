/* =========================================================
   v1.7 漏洞复测修复 · 模块：呈案记录（存档槽外） · 大关认「上吉」以上 · 零件本案解锁
   1) 存读档刷主谋：呈案记录（尝试次数 / 指错次数 / 作废 / 已结合格与真相）单独存 localStorage，
      不随存档槽回滚；读档后取「存档内 vs 记录里」的较严者——读档保留指错次数与尝试次数，
      已结 / 作废也照记录认。记录按「这一世」的 run 号分账（存在 state.v17.run 里随存档走），
      新开一世不背旧账；「重开一局 / 重新立案（+3 日 · 换真相）」才清该案记录。
      死亡读档照旧走 loadGame(1) → 同一套规则（寿元坐化读档也保留指错次数）。
   2) 大关改成「上吉」以上才算过（见 p32_v15_rules.js 的 grade 判定）：
      只结「中平」不算——但可以回卷宗「重新立案 · 换一套真相（+3 日）」再办（本文件挂按钮 + 提示）。
   3) 自拼计策零件两条解锁路：
      ① 本案已录得线索（谁/图什么/手法 任一条）→ 本案三套真相正解用到的零件，本案内直接解锁；
      ② 局谱只负责解锁跨案通用零件（假执法符 / 执法堂当值 / 午时——不出现在任何一案正解里的那几件）。
   ========================================================= */

/* ---------------- 1. 呈案记录（存档槽外 · 按 run 分账） ---------------- */
const V17_LEDGER_KEY = 'hz_shanhe_ledger_v17';
let V17_LEDGER_MEM = null;
function v17NewRunId(){
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function v17LedgerRead(){
  if (V17_LEDGER_MEM) return V17_LEDGER_MEM;
  let obj = null;
  try { const raw = localStorage.getItem(V17_LEDGER_KEY); if (raw) obj = JSON.parse(raw); } catch (e) {}
  if (!obj || typeof obj !== 'object' || !obj.runs || typeof obj.runs !== 'object') obj = { v: 1, runs: {} };
  V17_LEDGER_MEM = obj;
  return obj;
}
function v17LedgerWrite(){
  if (!V17_LEDGER_MEM) return false;
  try { localStorage.setItem(V17_LEDGER_KEY, JSON.stringify(V17_LEDGER_MEM)); return true; } catch (e) { return false; }
}
function v17RunId(){
  if (state && state.v17 && state.v17.run) return state.v17.run;
  if (state){ if (!state.v17) state.v17 = {}; state.v17.run = v17NewRunId(); return state.v17.run; }
  return 'legacy';
}
function v17RunLedger(make){
  const L = v17LedgerRead(), rid = v17RunId();
  if (!L.runs[rid] && make) L.runs[rid] = { cases: {} };
  return L.runs[rid] || null;
}
function v17LedgerEntry(cid, make){
  const R = v17RunLedger(make); if (!R) return null;
  if (!R.cases[cid] && make) R.cases[cid] = { attempts: 0, wrongCount: 0, voided: false, solvedGrade: '', solvedTruth: '', wrongIds: [] };
  return R.cases[cid] || null;
}
function v17LedgerReset(cid){
  const R = v17RunLedger(false); if (!R) return false;
  let hit = false;
  [].concat(cid).forEach(function(id){ if (R.cases[id]){ delete R.cases[id]; hit = true; } });
  if (hit) v17LedgerWrite();
  return hit;
}
function v17LedgerDump(){
  const R = v17RunLedger(false);
  return R ? JSON.parse(JSON.stringify(R.cases)) : {};
}
function v17LedgerClearAll(){
  V17_LEDGER_MEM = { v: 1, runs: {} };
  try { localStorage.removeItem(V17_LEDGER_KEY); } catch (e) {}
  return true;
}

/* 呈案后记账：只升不降（max），作废 / 已结都记 */
function v17LedgerAfterSubmit(cid){
  const c = V13_CASES[cid]; if (!c) return;
  const cs = v13EnsureState().cases[cid]; if (!cs) return;
  if (!(cs.attempts > 0)) return;
  const e = v17LedgerEntry(cid, true);
  e.attempts = Math.max(e.attempts || 0, cs.attempts || 0);
  e.wrongCount = Math.max(e.wrongCount || 0, cs.wrongCount || 0);
  if (cs.status === 'void') e.voided = true;
  if (cs.status === 'solved' && cs.grade){
    e.solvedGrade = cs.grade; e.solvedTruth = cs.truthId || ''; e.voided = false;
  }
  v17LedgerWrite();
}

/* 读档后把记录里的较严者并回存档：指错次数 / 尝试次数 / 作废 / 已结 */
function v17ApplyLedger(){
  let v; try { v = v13EnsureState(); } catch (e) { return; }
  const R = v17RunLedger(false); if (!R) return;
  Object.keys(R.cases).forEach(function(cid){
    const e = R.cases[cid], c = V13_CASES[cid];
    if (!c || !e) return;
    let cs = v.cases[cid];
    if (!cs) cs = v.cases[cid] = { truthId: e.solvedTruth || c.culprits[0].id, found: {}, judge: { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' }, status: 'open', attempts: 0, grade: '', wrongCount: 0 };
    if (!cs.judge) cs.judge = { who: '', want: '', how: '', evWho: '', evWant: '', evHow: '' };
    cs.attempts = Math.max(cs.attempts || 0, e.attempts || 0);
    cs.wrongCount = Math.max(cs.wrongCount || 0, e.wrongCount || 0);
    if (e.solvedGrade){
      if (cs.status !== 'solved'){
        cs.status = 'solved'; cs.grade = e.solvedGrade;
        if (e.solvedTruth) cs.truthId = e.solvedTruth;
        if (cid === V14_MAIN_ID && typeof state !== 'undefined'){
          state.caseResolved = true;
          const g = V13_GRADE[e.solvedGrade] || { name: '已结' };
          state.caseResult = { gradeName: g.name, title: e.solvedGrade === 'shangshang' ? '断魂执棋人' : '识局者' };
        }
      }
    } else if (e.voided && cs.status === 'open'){
      cs.status = 'void'; cs.grade = 'void';
    }
  });
}

/* 钩子：新状态给 run 号 / 读档并账 / 呈案记账 / 重开清账 */
const _v17BaseCreateInitialState = createInitialState;
createInitialState = function(){
  const s = _v17BaseCreateInitialState.apply(this, arguments);
  try { if (s && !s.v17) s.v17 = { run: v17NewRunId() }; } catch (e) {}
  return s;
};
const _v17BaseLoadGame = loadGame;
loadGame = function(slot){
  const ok = _v17BaseLoadGame.apply(this, arguments);
  if (ok){ try { if (!state.v17 || !state.v17.run) v17RunId(); v17ApplyLedger(); } catch (e) { window.__v17Err = String(e && e.stack || e); } }
  return ok;
};
const _v17BaseSubmitCase = v13SubmitCase;
v13SubmitCase = function(cid, strategy){
  const r = _v17BaseSubmitCase.apply(this, arguments);
  try { v17LedgerAfterSubmit(cid); } catch (e) { window.__v17Err = String(e && e.stack || e); }
  return r;
};
const _v17BaseV15RestartCase = v15RestartCase;
v15RestartCase = function(cid){
  const r = _v17BaseV15RestartCase.apply(this, arguments);
  if (r) v17LedgerReset(cid);
  return r;
};
const _v17BaseV14ResetMainCase = v14ResetMainCase;
v14ResetMainCase = function(){
  const r = _v17BaseV14ResetMainCase.apply(this, arguments);
  v17LedgerReset(V14_MAIN_ID);
  return r;
};

/* ---------------- 2. 中平已结可「重新立案」（+3 日 · 换一套真相） ---------------- */
const _v17BaseCasePageHtml = v13CasePageHtml;
v13CasePageHtml = function(cid){
  let h = _v17BaseCasePageHtml.apply(this, arguments);
  try {
    const cs = v13EnsureState().cases[cid];
    if (cs && cs.status === 'solved' && cs.grade === 'zhongping' && h.indexOf('data-v15restart') < 0 && h.indexOf('data-v14nextcase') < 0){
      const btn = (typeof v15RestartBtnHtml === 'function') ? v15RestartBtnHtml(cid) : '';
      const tip = '<div class="dark-box" style="border-color:rgba(232,194,106,.55);margin-top:8px;"><p style="margin:0;color:#e8c26a;font-size:12.5px;line-height:1.8;"><b>「中平」只算勉强结案：</b>局源与修为进度分文未记，大关也只认「上吉」以上。若要把此案办成「上吉」，可重新立案——换一套真相，+3 日。</p></div>';
      if (btn) h += tip + btn;
    }
  } catch (e) { window.__v17Err = String(e && e.stack || e); }
  return h;
};

/* ---------------- 3. 自拼计策零件：本案线索解锁 + 局谱只解锁跨案通用零件 ---------------- */
const V17_CASE_PARTS = (function(){
  const out = {};
  ['huichao', 'zhaoxin'].forEach(function(cid){
    const c = V13_CASES[cid]; if (!c) return;
    const set = { bait: [], tgt: [], tim: [] };
    (c.culprits || []).forEach(function(cu){
      if (!cu.plan) return;
      Object.keys(set).forEach(function(sl){ const k = cu.plan[sl]; if (k && set[sl].indexOf(k) < 0) set[sl].push(k); });
    });
    out[cid] = set;
  });
  return out;
})();
const V17_COMMON_PARTS = (function(){
  // 跨案通用零件：不出现在任何一案正解里的零件，只能靠局谱火候解锁
  const used = {};
  Object.keys(V17_CASE_PARTS).forEach(function(cid){
    const set = V17_CASE_PARTS[cid];
    Object.keys(set).forEach(function(sl){ set[sl].forEach(function(k){ used[k] = true; }); });
  });
  const out = [];
  Object.keys(V15_PLAN_PARTS).forEach(function(sl){
    (V15_PLAN_PARTS[sl] || []).forEach(function(p){ if (p.unlock && !used[p.k]) out.push(p.k); });
  });
  return out;
})();
function v17PartInCasePool(cid, part){
  const set = V17_CASE_PARTS[cid]; if (!set || !part) return false;
  return Object.keys(set).some(function(sl){ return set[sl].indexOf(part.k) >= 0; });
}
function v17CaseCreditCount(cid){
  try {
    const cs = v13EnsureState().cases[cid]; if (!cs) return 0;
    const c = V13_CASES[cid]; if (!c) return 0;
    const cu = v13CulpritOf(cid); let n = 0;
    (cu.clues || []).forEach(function(cl){ if (cs.found && cs.found[cl.id] && (cl.slot === 'who' || cl.slot === 'want' || cl.slot === 'how')) n++; });
    return n;
  } catch (e) { return 0; }
}
const _v17BasePartUnlocked = v15PartUnlocked;
v15PartUnlocked = function(part, cid){
  if (!part || !part.unlock) return true;
  if (cid && v17PartInCasePool(cid, part) && v17CaseCreditCount(cid) >= 1) return true;
  return _v17BasePartUnlocked.apply(this, arguments);
};
const _v17BaseUnlockText = v15UnlockText;
v15UnlockText = function(unlock, part, cid){
  if (!unlock) return '';
  const base = _v17BaseUnlockText.apply(this, arguments);
  if (cid && part && v17PartInCasePool(cid, part) && v17CaseCreditCount(cid) < 1) return '须本案录得线索，或' + base;
  return base;
};

/* ---------------- 4. 初始化挂载 + __game.v17 ---------------- */
const _v17PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v17PrevInitMainline();
  try { if (state && (!state.v17 || !state.v17.run)) { if (!state.v17) state.v17 = {}; state.v17.run = v17NewRunId(); } } catch (e) {}
  if (window.__game){
    window.__game.v17 = {
      KEY: V17_LEDGER_KEY,
      runId: function(){ return v17RunId(); },
      ledger: v17LedgerDump,
      clearAll: v17LedgerClearAll,
      resetCase: v17LedgerReset,
      apply: v17ApplyLedger,
      inCaseParts: function(cid){ return JSON.parse(JSON.stringify(V17_CASE_PARTS[cid] || {})); },
      commonParts: function(){ return V17_COMMON_PARTS.slice(); },
      inCasePool: v17PartInCasePool,
      creditCount: v17CaseCreditCount,
      gradeOk: function(g){ return g === 'shangshang' || g === 'shangji'; }
    };
  }
};
