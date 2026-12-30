/* =========================================================
   v0.9 界面：修行页「大关 · 卡点」横条 + 卡点按钮 + 旧文案改口径
   ========================================================= */

function v09GateBarHtml(){
  if (state.realmIdx !== 0) return '';
  const c = state.cult;
  const st = v09StageOf(state.layer);
  const prog = Math.round((c.layerProgress || 0) * 10) / 10;
  let inner = '';
  if (state.layer === 1){
    inner = '<b style="color:#8fd0a5;">【练气初期 · 无卡点】</b> <span class="muted">入门大关：只管攒进度与资粮。上上 +45% ／ 上吉 +34% ／ 中平 +18%，约 2~3 个大案可满。</span>';
  } else if (state.layer === 4){
    if (c.gateChuan){
      inner = '<b style="color:#8fd0a5;">【卡点 · 缺传承】✓ 已过</b> <span class="muted">你已从藏经阁执事手里套出《锁灵诀·残篇》——中期冲后期的门已经推开。</span>';
    } else {
      inner = '<b style="color:#e8c26a;">【卡点 · 缺传承】</b> <span class="muted">中期冲后期，光有进度与资粮不够——须先从某人手里套出一篇功法传承。</span>' +
        '<div style="text-align:right;margin-top:6px;"><button class="btn gold" id="btnGateChuan">向藏经阁执事套问《锁灵诀·残篇》（灵钱 ' + V09_GATE_CHUAN_MONEY + ' · 耗时 1.5 时辰）</button></div>';
    }
  } else if (state.layer === 7){
    if (c.gateGan){
      inner = '<b style="color:#8fd0a5;">【卡点 · 缺感悟】✓ 已过</b> <span class="muted">旧局复盘过了，关隘上那口郁气散了——后期冲圆满只差资粮。</span>';
    } else {
      const hasLoss = (c.fallCount || 0) >= 1 || (c.brokenCount || 0) >= 1;
      inner = '<b style="color:#e8c26a;">【卡点 · 缺感悟】</b> <span class="muted">后期冲圆满，不是砸资粮能砸开的——须闭门复盘一桩自己吃过的亏。</span>' +
        '<div style="text-align:right;margin-top:6px;">' +
        (hasLoss
          ? '<button class="btn gold" id="btnGateGan">闭门复盘旧局（耗时 2 时辰 · 免费）</button>'
          : '<button class="btn gold" id="btnGateGan">你还没栽过跟头——请老龟讲一桩别人的败局（灵钱 ' + V09_GATE_GAN_GUI_MONEY + ' · 2 时辰）</button>') +
        '</div>';
    }
  } else if (state.layer === 10){
    inner = '<b style="color:#e8c26a;">【卡点 · 缺资粮】</b> <span class="muted">圆满冲筑基：局源资粮 ' + Math.ceil(V09_COST_QI[10] * 0.5) + ' ／ 清修 ' + Math.ceil(V09_COST_QI[10] * 0.5) + ' 各半；另需护心丹（清心护脉丹 / 凝魄护心丹）压阵，并连过心魔对账三问。</span>';
  }
  const bar = '<div style="display:flex;align-items:center;gap:8px;margin-top:6px;">' +
    '<span class="muted" style="font-size:11.5px;flex:none;">' + st.name + ' · 本关进度 ' + prog + '%</span>' +
    '<div style="flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;"><i style="display:block;height:100%;width:' + Math.max(2, prog) + '%;background:linear-gradient(90deg,#b98b3e,#f0cd7d);"></i></div>' +
    '<span class="muted" style="font-size:11.5px;flex:none;">本关约 ' + st.cases + '</span></div>';
  return '<div class="dark-box" style="border-color:rgba(232,194,106,.55);background:rgba(232,194,106,.06);margin-bottom:8px;">' +
    '<p style="margin:0;font-size:12.5px;line-height:1.75;">' + inner + '</p>' + bar + '</div>';
}

const _v09RenderXiuLian = renderCultXiuLianHtml;
renderCultXiuLianHtml = function(){
  let h = _v09RenderXiuLian();
  // 旧口径 → 大关口径（路线图副标题、宗门死线提示）
  try {
    h = h.replace(/第 1–3 层/g, '2~3 大案')
         .replace(/第 4–6 层/g, '3 大案')
         .replace(/第 7–9 层/g, '3 大案')
         .replace(/大圆满（10）/g, '2 大案')
         .replace(/（最低层数 \d+）/g, '')
         .replace('将清修资粮炼化为真元：初期每12点换25%进度，中期每18点换16%，后期每28点换10%。',
                  '将清修资粮炼化为真元（每 10 日一次）：初期换 18% 进度（耗 8 清修）、中期 24%（耗 5）、后期 30%（耗 3）、圆满 40%（耗 2）。')
  } catch (e) {}
  return v09GateBarHtml() + h;
};

const _v09BindCultModalEvents = bindCultModalEvents;
bindCultModalEvents = function(){
  _v09BindCultModalEvents();
  const b1 = document.getElementById('btnGateChuan');
  if (b1) b1.addEventListener('click', function(){ if (v09AskChuan()) openCultModal('xiulian'); });
  const b2 = document.getElementById('btnGateGan');
  if (b2) b2.addEventListener('click', function(){ if (v09ReviewGan()) openCultModal('xiulian'); });
};

/* ---------- 挂 window.__game.v09 ---------- */
const _v09PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v09PrevInitMainline();
  if (window.__game){
    Object.assign(window.__game, {
      layerFullLabel: layerFullLabel,
      nextLayerFullLabel: nextLayerFullLabel,
      breakthroughCheck: breakthroughCheck,
      breakCostFor: breakCostFor,
      applyLayerBreakthrough: applyLayerBreakthrough,
      ensureMainlineState: ensureMainlineState,
      estimatePureMeditateYears: estimatePureMeditateYears,
      meditateProfile: meditateProfile,
      openCultModal: function(t){ return openCultModal(t); },
      spawnOpportunity: function(){ return spawnOpportunity.apply(null, arguments); },
      runOppScheme: function(){ return runOppScheme.apply(null, arguments); }
    });
    window.__game.v09 = {
      stageOf: v09StageOf,
      gateMissing: v09GateMissing,
      askChuan: v09AskChuan,
      reviewGan: v09ReviewGan,
      gateBarHtml: v09GateBarHtml,
      STAGES: V09_STAGES,
      NEXT_LAYER: V09_NEXT_LAYER,
      COST: V09_COST_QI,
      MEDITATE: V09_MEDITATE,
      REFINE: V09_REFINE,
      JULING: V09_JULING,
      GATE_CHUAN_MONEY: V09_GATE_CHUAN_MONEY,
      GATE_GAN_GUI_MONEY: V09_GATE_GAN_GUI_MONEY
    };
  }
};
