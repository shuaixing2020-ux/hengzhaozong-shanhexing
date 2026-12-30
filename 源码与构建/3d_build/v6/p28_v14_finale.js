/* =========================================================
   v1.4 七眼合阵 · 模块 B：结局玩法（排阵三问 + 压阵镇物 + 结阵 + 结局屏 + 照心壁/人物志入口）
   ========================================================= */

/* ---------------- 1. 状态 ---------------- */
function v14InitState(){
  if (!state || !state.cult) return null;
  if (!state.v14 || typeof state.v14 !== 'object') state.v14 = {};
  const v = state.v14;
  if (!v.finale || typeof v.finale !== 'object') v.finale = {};
  const f = v.finale;
  if (typeof f.done !== 'boolean') f.done = !!f.ending;
  if (typeof f.attempts !== 'number') f.attempts = 0;
  ['q1', 'q2', 'q3', 'ward', 'ending'].forEach(function(k){ if (typeof f[k] !== 'string') f[k] = ''; });
  return v;
}
const _v14BaseEnsureMainline = ensureMainlineState;
ensureMainlineState = function(){
  _v14BaseEnsureMainline();
  v14InitState();
};
function v14EnsureState(){
  if (typeof ensureMainlineState === 'function') ensureMainlineState();
  return state.v14;
}

/* ---------------- 2. 门槛判定 ---------------- */
function v14FinaleEligible(){
  const v = v13EnsureState();
  const f = v14EnsureState().finale;
  const eyes = v13EyeCount();
  const hasTu = !!(v.eyes && v.eyes.yan_zhaoxin) || bagCount('item_qiyan') > 0;
  const realmOk = state.realmIdx >= V14_FINALE.realmMin;
  const eyesOk = eyes === 7;
  return { ok: realmOk && eyesOk && hasTu, realmOk: realmOk, eyes: eyes, eyesOk: eyesOk, hasTu: hasTu, done: !!f.done };
}
function v14MissingText(el){
  const out = [];
  if (!el.realmOk) out.push('修为未到「' + V14_FINALE.realmTxt + '」');
  if (!el.eyesOk) out.push('七处镇眼只得了 ' + el.eyes + ' / 7');
  if (!el.hasTu) out.push('还缺照心壁夹层里的七眼图残');
  return out.join('；');
}
function v14SolvedCount(){
  const v = v13EnsureState();
  let n = 0;
  ['duanhun', 'huichao', 'zhaoxin'].forEach(function(cid){
    const cs = v.cases[cid];
    if (cs && cs.status === 'solved') n++;
    else if (cid === 'duanhun' && state.caseResolved) n++;
  });
  return n;
}

/* ---------------- 3. 结局屏（统计 + 奖励） ---------------- */
function v14EndingHtml(){
  const fs = v14EnsureState().finale;
  let h = '';
  V14_FINALE.ending.forEach(function(p){ h += '<p class="v14-p">' + p + '</p>'; });
  const realmTxt = (typeof stageNameOf === 'function') ? stageNameOf(state.realmIdx, state.layer || 1) : REALMS[state.realmIdx].name;
  const life = (typeof lifeRemainYears === 'function') ? (Math.round(Math.max(0, lifeRemainYears()) * 10) / 10) : '—';
  const stat = function(k, v){ return '<div class="v14-stat"><span>' + k + '</span><b>' + v + '</b></div>'; };
  h += '<div class="v14-stats">' +
    stat('破了主案', v14SolvedCount() + ' / 3') +
    stat('合阵时修为', realmTxt) +
    stat('业力', String(state.karma || 0)) +
    stat('剩余寿元', life + ' 年') +
    stat('称号', state.title || '—') +
    stat('合阵日', '第 ' + (fs.doneDay || (Math.floor(state.totalMinutes / 1440) + 1)) + ' 日') +
    '</div>';
  h += '<div class="dark-box" style="border-color:rgba(240,205,125,.65);"><p style="margin:0;font-size:12.5px;line-height:1.85;"><b>合阵所得：</b>寿元上限 +30 年　·　局源 +60　·　修为进度 +40%　·　灵钱 +120　·　得物：七眼阵图 ×1　·　称号「山河重光」</p></div>';
  return h;
}

/* ---------------- 4. 人物志里的入口 ---------------- */
function v14FinaleEntryHtml(){
  const el = v14FinaleEligible();
  let meta;
  if (el.done) meta = '已合阵 · 山河重光';
  else if (el.ok) meta = '七眼齐备，可入阵合阵';
  else meta = '未成阵：' + v14MissingText(el);
  return '<div class="cb-step-t" style="margin-top:12px;">七眼合阵 <span>' + el.eyes + ' / 7 镇眼 · 图残 ' + (el.hasTu ? '在手' : '未得') + '</span></div>' +
    '<div class="dark-box" style="border-color:' + (el.ok || el.done ? 'rgba(240,205,125,.7)' : 'rgba(120,120,120,.3)') + ';">' +
    '<p style="margin:0 0 7px;font-size:12.5px;line-height:1.85;">七处镇眼各镇一方地脉，照心壁夹层里的七眼图残补上最后一笔。紫府初期以上、七眼齐备且图残在手，可启「七眼合阵」：排定三问、选对压阵镇物，七眼同光。<br/><span style="color:#e8c26a;">当前：' + meta + '</span></p>' +
    '<button class="btn gold" data-v14open="finale">' + (el.done ? '回望七眼合阵 · 结局' : (el.ok ? '七眼合阵 · 入阵' : '七眼合阵 · 查看条件')) + '</button></div>';
}

/* ---------------- 5. 合阵主界面 ---------------- */
function v14FinaleCss(){
  if (document.getElementById('v14FinaleCss')) return;
  const st = document.createElement('style'); st.id = 'v14FinaleCss';
  st.textContent = `
  .v14-finale{position:relative;overflow:hidden;overflow:clip;}
  .v14-ring{position:absolute;right:-70px;top:-90px;width:270px;height:270px;border-radius:50%;pointer-events:none;
    background:radial-gradient(circle,rgba(240,205,125,.20) 0%,rgba(240,205,125,.06) 42%,rgba(240,205,125,0) 70%);
    border:1px dashed rgba(240,205,125,.35);animation:v14spin 26s linear infinite;}
  .v14-ring:after{content:"";position:absolute;inset:34px;border-radius:50%;border:1px solid rgba(240,205,125,.28);box-shadow:0 0 26px rgba(240,205,125,.18) inset;}
  .v14-title{position:relative;color:#f0cd7d;text-shadow:0 0 18px rgba(240,205,125,.45);letter-spacing:2px;}
  .v14-done .v14-ring{border-style:solid;border-color:rgba(240,205,125,.7);box-shadow:0 0 44px rgba(240,205,125,.35);animation:v14spin 14s linear infinite;}
  .v14-sub{position:relative;color:rgba(239,231,210,.72);font-size:12.5px;line-height:1.8;margin:0 0 10px;}
  .v14-q{border:1px solid rgba(217,181,108,.25);border-radius:4px;padding:8px 10px;margin-bottom:8px;background:rgba(255,255,255,.025);}
  .v14-q h4{margin:0 0 4px;color:#f0cd7d;font-size:13px;}
  .v14-q .v14-ask{margin:0 0 6px;font-size:12.5px;line-height:1.75;}
  .v14-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;margin:10px 0;}
  .v14-stat{border:1px solid rgba(240,205,125,.35);border-radius:4px;padding:7px 9px;background:rgba(255,255,255,.03);display:flex;flex-direction:column;gap:2px;}
  .v14-stat span{font-size:11px;color:rgba(239,231,210,.6);}
  .v14-stat b{font-size:14px;color:#f0cd7d;}
  .v14-p{font-size:13.5px;line-height:2;margin:0 0 9px;text-indent:2em;position:relative;}
  @keyframes v14spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `;
  document.head.appendChild(st);
}

function v14OptHtml(list, cur){
  let o = list.map(function(x){ return '<option value="' + x.v + '"' + (x.v === cur ? ' selected' : '') + '>' + x.t + '</option>'; }).join('');
  return o;
}

function v14OpenFinale(){
  v14FinaleCss();
  const el = v14FinaleEligible();
  const fs = v14EnsureState().finale;
  let html = '<div class="v14-finale' + (el.done ? ' v14-done' : '') + '"><div class="v14-ring"></div>';
  html += '<h2 class="v14-title">' + (el.done ? V14_FINALE.title : (el.ok ? '七眼合阵' : '七眼合阵 · 机缘未到')) + '</h2>';
  html += '<p class="v14-sub">' + V14_FINALE.intro + '</p>';
  // 条件清单
  const tick = function(ok, txt){ return '<span style="margin-right:14px;color:' + (ok ? '#8fd0a5' : '#f08a78') + ';">' + (ok ? '✓' : '✗') + ' ' + txt + '</span>'; };
  html += '<div class="dark-box" style="margin-bottom:10px;"><p style="margin:0;font-size:12.5px;line-height:1.9;">' +
    tick(el.realmOk, '修为 ' + V14_FINALE.realmTxt) +
    tick(el.eyesOk, '七处镇眼 ' + el.eyes + '/7') +
    tick(el.hasTu, '七眼图残') +
    '</p></div>';

  if (el.done){
    html += v14EndingHtml();
    html += '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="v14FinaleClose">合上阵图</button></div>';
  } else if (!el.ok){
    html += '<div class="dark-box" style="border-color:rgba(232,194,106,.55);"><p style="margin:0;font-size:13px;line-height:1.9;color:#e8c26a;"><b>阵机未齐：</b>' + v14MissingText(el) + '。补齐之后再照心壁前起阵。</p></div>';
    html += '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="v14FinaleClose">收好图残，改日再来</button></div>';
  } else {
    html += '<div class="cb-step-t" style="margin-top:4px;">第一步 · 排阵三问 <span>三问各择其一，答错一问阵机即反噬</span></div>';
    V14_FINALE.questions.forEach(function(q, i){
      const id = 'v14Q' + (i + 1);
      const opts = [{ v: '', t: '— 择一处 —' }].concat(q.opts);
      html += '<div class="v14-q"><h4>' + q.title + '</h4><p class="v14-ask">' + q.ask + '</p>' +
        '<select class="sel" id="' + id + '" data-v14q="' + q.k + '" style="font-size:12.5px;padding:6px;width:100%;">' + v14OptHtml(opts, fs[q.k]) + '</select></div>';
    });
    html += '<div class="cb-step-t" style="margin-top:8px;">第二步 · 选压阵镇物 <span>七眼合阵，只认一件压得住阵心的东西</span></div>';
    const wardOpts = [{ v: '', t: '— 择一物 —' }].concat(V14_FINALE.wards);
    html += '<select class="sel" id="v14Ward" style="font-size:12.5px;padding:6px;width:100%;margin-bottom:6px;">' + v14OptHtml(wardOpts, fs.ward) + '</select>';
    html += '<div class="cb-step-t" style="margin-top:8px;">第三步 · 结阵 <span>七眼同光，只在一念</span></div>';
    html += '<div class="cb-opline" style="margin-bottom:6px;"><div style="flex:1;min-width:0;"><b style="font-size:12.5px;color:#f0cd7d;">启阵 · 七眼合阵</b><div class="muted" style="font-size:11px;">三问全对且镇物无误 → 山河重光；有误 → 阵机反噬，养伤 15 日，可重试。</div></div>' +
      '<button class="btn sm gold" id="v14Conjure">结阵</button></div>';
    html += '<p class="muted" id="v14FinaleMsg" style="margin:6px 0 0;font-size:11.5px;color:#e8c26a;">' +
      (fs.attempts ? '此前合阵失败 ' + fs.attempts + ' 次（每次养伤 15 日）。阵机不欺人——再捋一捋七眼各自镇的是什么。' : '三问与镇物须一一填齐，方可结阵。') + '</p>';
    html += '<div style="text-align:right;margin-top:12px;"><button class="btn" id="v14FinaleClose">先退出，再想想</button></div>';
  }
  html += '</div>';
  openModal('v14finale', html, function(){
    const mb = document.getElementById('modalBox');
    if (mb) mb.className = 'modal wide';
    const closeB = document.getElementById('v14FinaleClose');
    if (closeB) closeB.addEventListener('click', function(){ closeModal(); });
    if (!el.ok || el.done) return;
    document.querySelectorAll('[data-v14q]').forEach(function(s){
      s.addEventListener('change', function(e){
        const fs2 = v14EnsureState().finale;
        fs2[e.target.getAttribute('data-v14q')] = e.target.value;
        v14OpenFinale();
      });
    });
    const w = document.getElementById('v14Ward');
    if (w) w.addEventListener('change', function(e){ v14EnsureState().finale.ward = e.target.value; v14OpenFinale(); });
    const cj = document.getElementById('v14Conjure');
    if (cj) cj.addEventListener('click', function(){ v14SubmitFinale(); });
  });
}

/* ---------------- 6. 结阵判定 ---------------- */
function v14SubmitFinale(){
  const el = v14FinaleEligible();
  if (!el.ok){ toast('七眼未齐或修为未到，合不了阵'); return; }
  const fs = v14EnsureState().finale;
  if (fs.done) return;
  const qs = V14_FINALE.questions;
  let empty = false;
  qs.forEach(function(q){ if (!fs[q.k]) empty = true; });
  if (!fs.ward) empty = true;
  if (empty){ toast('三问与压阵镇物须一一填齐，方可结阵'); return; }

  const wrong = [];
  qs.forEach(function(q){ if (fs[q.k] !== q.ans) wrong.push(q.title); });
  if (fs.ward !== V14_FINALE.wardAns) wrong.push('压阵镇物');
  const day = Math.floor(state.totalMinutes / 1440) + 1;

  if (!wrong.length){ v14FinaleWin(fs, day); return; }

  // 失败：阵机反噬，养伤 15 日
  fs.attempts = (fs.attempts || 0) + 1;
  v08ApplyInjury(15, '七眼合阵失败 · 阵机反噬（养伤 15 日）');
  cultLog('七眼合阵失败（第 ' + fs.attempts + ' 次）：阵机反噬，养伤 15 日');
  try { v08AddGazette('第' + day + '日 · 邸报', '藏经阁照心壁夜来七光乱撞，有人强启合阵未成，被阵机反噬，养伤十五日。'); } catch (e) {}
  let html = '<div class="v14-finale"><h2 style="color:#f08a78;">合阵未成 · 阵机反噬</h2>' +
    '<p class="v14-sub">七点微光在壁面撞成一团，照心壁把你震退三步——阵机不认猜出来的答案。</p>' +
    '<div class="dark-box"><p style="margin:0;font-size:13px;line-height:1.9;">未合之处：<b style="color:#f08a78;">' + wrong.join('、') + '</b></p>' +
    '<p style="margin:8px 0 0;font-size:12.5px;line-height:1.85;" class="muted">这是第 ' + fs.attempts + ' 次合阵失败：<b style="color:#f08a78;">养伤 15 日</b>（伤愈前不可查探、反设局、冲关）。此前所选仍在，改过再试。</p></div>';
  V14_FINALE.questions.forEach(function(q){ if (wrong.indexOf(q.title) >= 0) html += '<p class="muted" style="margin:6px 0 0;font-size:12px;">· ' + q.title + '：' + q.hint + '</p>'; });
  if (wrong.indexOf('压阵镇物') >= 0) html += '<p class="muted" style="margin:6px 0 0;font-size:12px;">· 压阵镇物：图残既从照心壁夹层来，缺的正是照向七眼的那一笔。</p>';
  html += '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="v14FailOk">暂退养伤</button></div></div>';
  openModal('v14finale', html, function(){
    const mb = document.getElementById('modalBox'); if (mb) mb.className = 'modal wide';
    const b = document.getElementById('v14FailOk');
    if (b) b.addEventListener('click', function(){ closeModal(); });
  });
  try { renderAllUI(); } catch (e) {}
}

function v14FinaleWin(fs, day){
  const v = v13EnsureState();
  fs.done = true; fs.ending = V14_FINALE.title; fs.doneDay = day;
  v.eyesResolved = true;
  state.title = '山河重光';
  state.lifespanMax = Math.round((state.lifespanMax || 120) + 30);
  state.cult.ju = (state.cult.ju || 0) + 60;
  state.cult.layerProgress = clamp(Math.round((state.cult.layerProgress + 40) * 10) / 10, 0, 100);
  state.money = (state.money || 0) + 120;
  bagAdd('item_qiyanzhen', 1);
  cultLog('七眼合阵成：山河重光（寿元上限 +30 年、局源 +60、修为进度 +40%、灵钱 +120、得七眼阵图）');
  try { v08AddGazette('第' + day + '日 · 邸报', '七处镇眼同夜放光，断魂涧古阵逆转而合——衡照宗山河大阵重光，宗门张榜记功，主事者获称号「山河重光」。'); } catch (e) {}
  v14OpenFinale();
  try { toast('七眼合阵成 · 山河重光！', true); } catch (e) {}
}

/* ---------------- 7. 人物志入口（在底座末尾追加合阵段） ---------------- */
const _v14BaseRoster = openV13Roster;
openV13Roster = function(){
  _v14BaseRoster();
  const mb = document.getElementById('modalBox');
  if (!mb) return;
  try {
    mb.querySelectorAll('p.muted').forEach(function(p){
      if (p.textContent && p.textContent.indexOf('结局留待 v1.4') >= 0){
        p.textContent = '七处镇眼集齐七眼图残，且修为至紫府初期后，可于此处或藏经阁照心壁前「七眼合阵」。';
      }
    });
  } catch (e) {}
  const closeB = document.getElementById('v13RosterClose');
  const wrap = document.createElement('div');
  wrap.id = 'v14RosterFinale';
  wrap.innerHTML = v14FinaleEntryHtml();
  if (closeB && closeB.parentNode) closeB.parentNode.insertBefore(wrap, closeB);
  else mb.appendChild(wrap);
};

/* ---------------- 8. 照心壁入口（在原有可做之事后追加「七眼合阵」） ---------------- */
const _v14BaseOpenTalk = openTalk;
openTalk = function(title, subtitle, introHtml, actions){
  try {
    if (title === '照心壁' && Array.isArray(actions)){
      actions.push({
        label: '七眼合阵（须七处镇眼齐备 + 七眼图残 + 紫府初期）', min: 0, costLabel: '七眼合阵',
        run: function(){
          const el = v14FinaleEligible();
          if (el.done){ setTimeout(function(){ v14OpenFinale(); }, 0); return '<p>七眼合阵已成，照心壁上映着山河重光。</p>'; }
          if (!el.ok){ return '<p>壁面浮起七点微光，却缺了几处——' + v14MissingText(el) + '。阵机未齐，合不得。</p>'; }
          setTimeout(function(){ v14OpenFinale(); }, 0);
          return '<p>七点微光在壁面连成一线，照心壁正中缓缓裂开一道缝，露出底下的七眼阵盘……</p>';
        }
      });
    }
  } catch (e) {}
  return _v14BaseOpenTalk.apply(this, arguments);
};

/* ---------------- 9. 全局点击：人物志/合阵入口 ---------------- */
document.addEventListener('click', function(e){
  try {
    const t = e.target && e.target.closest ? e.target.closest('[data-v14open="finale"]') : null;
    if (t){ v14OpenFinale(); }
  } catch (err) {}
});
