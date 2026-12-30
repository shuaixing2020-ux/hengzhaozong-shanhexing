/* =========================================================
   v0.5 主线修仙升级与机缘破夺（模块 C：UI 面板、宗门死线、心魔问心与初始化集成）
   拼接位置：p6_ui.js 之前；初始化函数 initMainlineV05() 由构建脚本在 p6 启动段注入调用。
   ========================================================= */

let _uiCultTab = 'xiulian';
let _uiOppFilter = 'open';
let _uiLastCultMsg = '尚未闭关或冲关。提示：锁灵大阵抽走了七成灵气，纯靠枯坐既涨功慢、又攒不够冲关所需的五成「局源资粮」。';
let _uiSchemeTarget = 'lai';
let _uiSchemeStrat = 'jiang';
let _uiOppMsg = ''; // 机缘详情页内的临时反馈消息
let _deadlineEventLock = false;

/* ---------------- 宗门催肥死线与寿元坐化检查 ---------------- */
function checkMainlineDeadlines(silent){
  ensureMainlineState();
  if (state.flags.sittingDead || eventOpen) return false;
  const days = Math.floor(livedDaysNow());
  let fired = false;

  SECT_DEADLINES.forEach(function(dl){
    const key = 'dl_' + dl.days;
    if (state.cult.deadlinesDone[key] || days < dl.days) return;
    state.cult.deadlinesDone[key] = true;
    fired = true;
    const pass = (state.cult.peakRealmIdx > 0 || state.cult.peakLayer >= dl.needLayer);

    if (pass){
      const msg = '【' + dl.title + ' · 验功通过】传功执事展开名册，在你名字后面添了一笔“堪造之材”。因你已达 ' + stageNameOf(state.realmIdx, state.cult.peakLayer) + '（≥' + layerFullLabel(0, dl.needLayer).split(' · ')[0] + '），躲过了这一轮「催肥收割」。传功殿例赏灵钱 +15。';
      state.money = (state.money || 0) + 15;
      cultLog(dl.title + ' 通过，获赏灵钱 +15');
      toast('宗门死线「' + dl.title + '」已验功通过！', true);
    } else {
      let msg = '', extraNote = '';
      if (dl.days === 180){
        const cut = Math.min(state.money || 0, 12);
        state.money = (state.money || 0) - cut;
        state.npcAtt.elder = (state.npcAtt.elder || 0) - 2;
        msg = '半年期满，传功殿小考验功。你体内灵气仍停留在「' + layerFullLabel(state.cult.peakRealmIdx, state.cult.peakLayer) + '」，未能破入练气中期。执事面沉如水，在你的名牌后画了一道灰线：“引气不进，留之何用？”外门月供灵钱被削去 ' + cut + ' 枚，你已被悄悄登记进「待察瘦册」。';
      } else if (dl.days === 360){
        const prot = protectLifespanLoss(120);
        state.stats.hp = clamp(state.stats.hp - 30, 10, 100);
        msg = '入山满一年，「肥瘦册」点名之日到了！你的境界仍卡在「' + layerFullLabel(state.cult.peakRealmIdx, state.cult.peakLayer) + '」，没能爬上练气后期。几位外门执事毫不避讳地把你分派进了最凶险的「后山阴林采药队」——名义上是历练，同行的人都知道那是去喂山中禁制与精怪的差事！你在采药队里折了一回大跟头才逃回来，元气大伤（气血 −30，寿元折损见下）。';
        extraNote = prot.note;
      } else {
        const prot = protectLifespanLoss(300);
        state.stats.hp = 15;
        state.stats.mp = clamp(state.stats.mp - 40, 0, 100);
        const lossM = Math.floor((state.money || 0) * 0.5);
        state.money -= lossM;
        msg = '两年大限已至！宗门大红告示贴上山门：未入练气圆满的“老油条”外门弟子一律强征下山，编入“荡魔前锋队”去清剿邪修窝点。你不肯当炮灰，趁夜翻墙出逃，半路却被督战队追兵截住——一场恶战后你摔下山涧才捡回半条命（气血跌至 15、灵钱丢失一半 ' + lossM + ' 枚、寿元大损见下）。这宗门，从来就没打算让练气弟子慢慢打坐养老！';
        extraNote = prot.note;
      }
      cultLog('宗门死线失利：' + dl.title);
      if (!silent && !eventOpen){
        openEventModal(
          '<h2 style="color:#f08a78;">' + dl.title + '</h2>' +
          '<div class="dark-box"><p style="font-size:14px;line-height:1.95;">' + msg + '</p>' +
          (extraNote ? '<p style="color:#ffe6a3;">' + extraNote + '</p>' : '') +
          '<p class="muted">破局自救方能活命：打开「修行 · 机缘」（按 6），去破解别人的假机缘、截局夺资粮，或主动做局谋人。</p></div>' +
          '<div style="text-align:right;"><button class="btn gold" id="dlOkBtn">记住了，去想法子破局</button></div>',
          function(){
            document.getElementById('dlOkBtn').addEventListener('click', function(){ closeEventModal(); });
          }
        );
      }
    }
  });

  // 寿元耗尽坐化（真死亡，可读档或重开，遵循 §二十）
  if (lifeRemainYears() <= 0){
    state.flags.sittingDead = true;
    const age = Math.round(physicalAgeYears() * 10) / 10;
    if (!silent){
      openEventModal(
        '<h2 style="color:#e06452;">寿元坐化 · 灯尽油枯</h2>' +
        '<div class="dark-box"><p style="font-size:15px;line-height:2;">你体内的最后一点真元在丹田里熄灭了。<br>享年 <b>' + age + ' 岁</b>，死时境界：<b>' + layerFullLabel(state.realmIdx, state.layer) + '</b>。</p>' +
        '<p style="color:#f0cd7d;">死因判词：“道友享年 ' + age + ' 岁。死因：在锁灵大阵里，过于相信按部就班。”</p>' +
        '<p class="muted">你辛苦一辈子攒下的清修资粮（' + state.cult.totalJingEarned + '）大半喂了山门的聚灵阵眼；而定证在百艺谱里的宗师技艺，已化作传承印，可随下一世继承。</p></div>' +
        '<div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;">' +
          '<button class="btn" id="deathReloadBtn">读取存档（槽位 1）重来</button>' +
          '<button class="btn gold" id="deathRestartBtn">携传承印重开一世</button></div>',
        function(){
          document.getElementById('deathReloadBtn').addEventListener('click', function(){
            closeEventModal();
            const ok = loadGame(1);
            if (!ok){
              // 槽 1 无存档则重置到存活前状态
              state.lifespanLostDays = Math.max(0, state.lifespanLostDays - 720);
              state.totalMinutes -= 60 * 1440;
              state.flags.sittingDead = false;
              toast('未找到槽位 1 存档，已为你退回两个月前的生机。');
            }
          });
          document.getElementById('deathRestartBtn').addEventListener('click', function(){
            closeEventModal();
            state = createInitialState();
            state.layer = 1;
            ensureMainlineState();
            maintainOpportunityBoard(true);
            setMode('map');
            openLinggenModal(false, '');
          });
        }
      );
    }
  }
  return fired;
}

/* ---------------- 突破与筑基心魔问心 ---------------- */
function openBreakthroughModal(){
  ensureMainlineState();
  const chk = breakthroughCheck();
  const nextLabel = nextLayerFullLabel(state.realmIdx, state.layer);
  if (!nextLabel){
    toast('当前已修至本版圆满境界（后续大境界待开放）。');
    return;
  }
  if (chk.isZhuji){
    if (!chk.ok){ toast(chk.reason); openCultModal('xiulian'); return; }
    openXinmoRound(0, true);
    return;
  }
  const res = applyLayerBreakthrough();
  if (res.ok){
    openModal('result',
      '<h2>冲关破境 · ' + res.newLabel + '</h2>' +
      '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.08);"><p style="font-size:14px;line-height:2;">' + res.msg + '</p></div>' +
      '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="btOkBtn">稳固道基，继续修行</button></div>',
      function(){
        document.getElementById('btOkBtn').addEventListener('click', function(){ openCultModal('xiulian'); });
      });
  } else {
    toast(res.msg);
    openCultModal('xiulian');
  }
}

function openXinmoRound(idx, payUpfront){
  ensureMainlineState();
  if (idx === 0 && payUpfront){
    const chk = breakthroughCheck();
    if (!chk.ok){ toast(chk.reason); openCultModal('xiulian'); return; }
    // 先扣资粮与护心之物
    state.cult.jing -= chk.cost.jingNeed;
    state.cult.ju -= chk.cost.juNeed;
    if (state.buffs.xinhu > 0) state.buffs.xinhu -= 1;
    else if (state.buffs.qingxin > 0) state.buffs.qingxin -= 1;
    else if (bagCount('dan_qingxin') > 0) bagRemove('dan_qingxin', 1);
    else if (bagCount('dan_ningpo') > 0) bagRemove('dan_ningpo', 1);
    // 标记已付冲关资粮，防止问心途中刷新重复扣
    state.flags.xinmoPaid = true;
  }
  const qObj = XINMO_QUESTIONS[idx];
  const scarsTxt = state.cult.scars > 0 ? ('（你道基上已有 ' + state.cult.scars + ' 道刻痕，心魔的问话格外尖利）') : '';
  openEventModal(
    '<h2 style="color:#c3a6ff;">筑基四重劫 · 心魔问心（第 ' + (idx + 1) + ' / 3 问）</h2>' +
    '<p class="muted">' + scarsTxt + ' 赤红雷火在外界云层里翻滚，你的心神却沉入了一片白茫茫的虚无。一个跟你声音一模一样的影子坐在对面。</p>' +
    '<div class="dark-box" style="border-color:#a886e8;margin-top:10px;"><p style="font-size:14.5px;line-height:2;">' + qObj.q() + '</p></div>' +
    '<div style="display:flex;flex-direction:column;gap:9px;margin-top:14px;">' +
      qObj.opts.map(function(o, i){
        return '<button class="btn" data-xmopt="' + i + '" style="text-align:left;white-space:normal;line-height:1.6;padding:10px 14px;">' + o.t + '</button>';
      }).join('') +
    '</div>',
    function(){
      document.querySelectorAll('[data-xmopt]').forEach(function(btn){
        btn.addEventListener('click', function(){
          const oi = parseInt(btn.getAttribute('data-xmopt'), 10);
          const opt = qObj.opts[oi];
          if (!opt.good){
            // 回避或自欺：留下道基刻痕、折损元气，本次冲关失败（资粮已在问心时炼散）
            state.flags.xinmoPaid = false;
            state.cult.scars += 1;
            state.lifespanLostDays += 90;
            state.cult.layerProgress = 50; // 道基受创，修为跌至半程需再凝练
            cultLog('心魔问心第' + (idx + 1) + '问答非本心，道基添一道刻痕');
            closeEventModal();
            openModal('result',
              '<h2>心魔反噬 · 冲关未果</h2>' +
              '<div class="dark-box" style="border-color:#f08a78;"><p style="font-size:14px;line-height:2;">你话音刚落，对面那道与你一模一样的影子忽然笑了——笑得比你真。<br>“连自己都不敢认，修什么长生？”四周白雾瞬间化作万柄赤红小剑刺入你的识海！你惨叫着从定中惊醒，道基隐隐裂开一道细纹，气血与心神都伤得不轻。</p>' +
              '<p>· 道基刻痕 +1（累计 ' + state.cult.scars + ' 道，令心魔愈发难以面对）<br>· 寿元折损 −90 日　· 修为进度跌至 50%（需重新温养圆满再冲）<br>· 方才投入的冲关资粮已随溃散的灵气耗散（局源资粮最珍贵的部分被心魔嚼碎了）</p></div>' +
              '<p class="muted">心魔劫从不看你话说得多漂亮，只看你敢不敢把自己剖开了看。也可以读取存档（槽位）再试。</p>' +
              '<div style="text-align:right;"><button class="btn gold" id="xmFailBtn">养伤复盘，日后再来</button></div>',
              function(){
                document.getElementById('xmFailBtn').addEventListener('click', function(){ closeModal(); });
              });
            return;
          }
          // 回答直面本心：进入下一问，或筑基功成！
          if (idx < 2){
            openXinmoRound(idx + 1, false);
          } else {
            // 筑基大成！
            state.flags.xinmoPaid = false;
            state.realmIdx = 1;
            state.layer = 1;
            state.cult.layerProgress = 0;
            state.lifespanMax = 240;
            state.cult.peakRealmIdx = 1;
            state.cult.peakLayer = 1;
            state.stats.hp = 100; state.stats.mp = 100; state.stats.sp = 100;
            state.title = (opt.bold) ? '烧簿筑基人' : '逆命破关者';
            try { afterSpeedChange(); } catch (e) {}
            cultLog('历经心魔三问不破本心，一朝踏入筑基！寿元上限跃升至 240 年');
            closeEventModal();
            openModal('result',
              '<h2 style="color:#ffe6a3;">天地灵气灌顶 · 筑基功成！</h2>' +
              '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.12);">' +
                '<p style="font-size:15px;line-height:2;">最后一道问心劫火消散时，天空似有一道金光穿过宗门上方那层密不透风的锁灵大阵，尽数灌入你的百汇穴！你体内粘稠如铅汞的灵气骤然一凝，化作一滴晶莹圆润的<strong>灵液道基</strong>，沉沉落入丹田正中。</p>' +
                '<p>· 大境界：<b style="color:#f0cd7d;">筑基初期（1 层）</b>　· 寿元上限：<b style="color:#f0cd7d;">120 岁 → 240 岁</b>！<br>· 基础脚力：练气的 30 里/时辰跃升至筑基 <b>90 里/时辰</b>（真实赶路速度同步暴增）<br>· 获得称号：「' + state.title + '」</p>' +
                '<p style="color:#8fd0a5;">从今往后，你不再是任人宰割的外门炼气童子了——但紫府之上的老棋手们，也终于开始把你当人看，或者……当更肥的猎物看。</p>' +
              '</div>' +
              '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="zhujiOkBtn">俯瞰山河，继续大道</button></div>',
              function(){
                document.getElementById('zhujiOkBtn').addEventListener('click', function(){ closeModal(); renderAllUI(); });
              });
          }
        });
      });
    });
}

/* ---------------- 主面板：修行·机缘（快捷键 6） ---------------- */
function openCultModal(tab){
  ensureMainlineState();
  maintainOpportunityBoard();
  if (tab) _uiCultTab = tab;
  const activeTab = _uiCultTab;

  const tabsHtml = '<div style="display:flex;gap:8px;margin:10px 0 14px;flex-wrap:wrap;">' +
    '<button class="btn sm' + (activeTab === 'xiulian' ? ' gold' : '') + '" data-ctab="xiulian">修行冲关</button>' +
    '<button class="btn sm' + (activeTab === 'jiyuan' ? ' gold' : '') + '" data-ctab="jiyuan">机缘破局（破他人之局）</button>' +
    '<button class="btn sm' + (activeTab === 'mouren' ? ' gold' : '') + '" data-ctab="mouren">主动谋人（我做局）</button>' +
    '<span style="flex:1"></span><span class="muted" style="font-size:11.5px;">按 6 开关本面板 · 按 Esc 关闭</span></div>';

  let body = '';
  if (activeTab === 'xiulian') body = renderCultXiuLianHtml();
  else if (activeTab === 'jiyuan') body = renderCultJiYuanHtml();
  else body = renderCultMouRenHtml();

  // 弹窗加宽以容纳路线与卡片
  const _openRaw = openModal;
  openModal('cult', '<h2>修行与破局 · 逆命资粮簿</h2>' + tabsHtml + body, function(){
    document.getElementById('modalBox').className = 'modal wide';
    bindCultModalEvents();
  });
}

function renderCultXiuLianHtml(){
  const rIdx = state.realmIdx, l = state.layer, c = state.cult;
  const curStageIdx = (rIdx === 0) ? qiStageIndex(0, l) : 4;
  // 四阶段路线图
  const stages = [
    { name: '练气初期', sub: '第 1–3 层', idx: 0 },
    { name: '练气中期', sub: '第 4–6 层', idx: 1 },
    { name: '练气后期', sub: '第 7–9 层', idx: 2 },
    { name: '练气圆满', sub: '大圆满（10）', idx: 3 }
  ];
  const chainHtml = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">' +
    stages.map(function(s){
      const cur = (s.idx === curStageIdx), done = (curStageIdx > s.idx);
      return '<div class="dark-box" style="margin:0;padding:8px;text-align:center;border-color:' + (cur ? '#f0cd7d' : (done ? 'rgba(143,208,165,.55)' : 'rgba(217,181,108,.2)')) + ';background:' + (cur ? 'rgba(217,181,108,.13)' : 'rgba(255,255,255,.02)') + ';">' +
        '<div style="font-size:13.5px;font-weight:700;color:' + (cur ? '#ffe6a3' : (done ? '#8fd0a5' : 'rgba(239,231,210,.6)')) + ';">' + (done ? '✓ ' : (cur ? '▶ ' : '')) + s.name + '</div>' +
        '<div class="muted" style="font-size:11px;">' + s.sub + '</div></div>';
    }).join('') + '</div>';

  // 寿元与纯枯坐账
  const est = estimatePureMeditateYears();
  const lifeR = lifeRemainYears();
  const nextDl = SECT_DEADLINES.find(function(d){ return !c.deadlinesDone['dl_' + d.days]; });
  const curDays = Math.floor(livedDaysNow());
  const dlHtml = nextDl
    ? '<p>下一道宗门催命符：<b style="color:#f0cd7d;">' + nextDl.title + '</b>（第 ' + nextDl.days + ' 日，倒计时还有 <b style="color:#e8b64c;">' + Math.max(0, nextDl.days - curDays) + ' 天</b>）<br>要求彼时真实境界达到 <b>' + stageNameOf(0, nextDl.needLayer) + '</b>（最低层数 ' + nextDl.needLayer + '），未达者：' + nextDl.failTag + ' 触发削减月供 / 折寿采药 / 强征下山死局！</p>'
    : '<p style="color:#8fd0a5;">三道宗门催肥死线均已闯过——接下来是你自己向筑基与更高处要粮吃。</p>';

  // 突破条件与冲关
  const chk = breakthroughCheck();
  const nextLabel = nextLayerFullLabel(rIdx, l);
  const costHtml = chk.cost
    ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0;">' +
      '<div class="dark-box" style="margin:0;padding:7px;text-align:center;"><div class="muted">修为进度</div><b style="color:' + (chk.progOk ? '#8fd0a5' : '#e8b64c') + ';">' + (Math.round(c.layerProgress * 10) / 10) + '%</b></div>' +
      '<div class="dark-box" style="margin:0;padding:7px;text-align:center;"><div class="muted">局源资粮（占五成）</div><b style="color:' + (chk.juOk ? '#8fd0a5' : '#f08a78') + ';">' + c.ju + ' / ' + chk.cost.juNeed + '</b></div>' +
      '<div class="dark-box" style="margin:0;padding:7px;text-align:center;"><div class="muted">清修资粮（占五成）</div><b style="color:' + (chk.jingOk ? '#8fd0a5' : '#f08a78') + ';">' + c.jing + ' / ' + chk.cost.jingNeed + '</b></div>' +
      '</div>'
    : '<p class="muted">已臻本版本圆满境界。</p>';

  const totalEarn = c.totalJingEarned + c.totalJuEarned;
  const juRatio = totalEarn > 0 ? Math.round(c.totalJuEarned / totalEarn * 100) : 0;

  let html = chainHtml;
  // 顶部最近修行反馈框（同百艺谱设计，免去找结果）
  html += '<div class="dark-box" style="margin-bottom:10px;border-color:rgba(143,208,165,.4);background:rgba(143,208,165,.05);"><p style="margin:0;font-size:12.5px;line-height:1.75;"><b style="color:#8fd0a5;">最近修行动态：</b>' + _uiLastCultMsg + '</p></div>';

  html += '<div style="display:grid;grid-template-columns:1.05fr 1fr;gap:12px;align-items:start;">' +
    '<div>' +
      '<h4 style="color:var(--gold);margin:0 0 6px;">资粮库存与来源</h4>' +
      '<div class="dark-box" style="margin-bottom:8px;">' +
        '<p>当前境界：<b style="color:#ffe6a3;font-size:15px;">' + layerFullLabel(rIdx, l) + '</b>（灵根修速 ×' + (Math.round(linggenCultMult() * 100) / 100) + '）</p>' +
        '<p>清修资粮（枯坐/服药）：<b style="color:#8fd3de;font-size:15px;">' + c.jing + '</b>　｜　局源资粮（破局/谋人）：<b style="color:#f0cd7d;font-size:15px;">' + c.ju + '</b></p>' +
        '<p class="muted">生涯累计资粮里，从别人局里夺来的资粮占 <b>' + juRatio + '%</b>（破他人局 ' + c.brokenCount + ' 次 · 主动谋成 ' + c.mineCount + ' 次 · 得真机缘 ' + c.realFoundCount + ' 次 · 踩假饵 ' + c.fallCount + ' 次）。</p>' +
      '</div>' +
      '<h4 style="color:var(--gold);margin:10px 0 6px;">吐纳与丹药助修</h4>' +
      '<div class="dark-box" style="margin:0;">' +
        '<button class="btn gold" id="btnMeditateMonth" style="width:100%;margin-bottom:6px;">闭关吐纳 1 个月（慢，+少量清修与进度）</button>' +
        '<button class="btn" id="btnRefineJing" style="width:100%;margin-bottom:6px;border-color:#8fd3de;color:#c9f1fa;" data-detail="将清修资粮炼化为真元：初期每12点换25%进度，中期每18点换16%，后期每28点换10%。推进修为的主力手段之一（另一主力是破别人局当场吞炼灵髓）。">炼化清修资粮助修（耗清修推进度）</button>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button class="btn sm" id="btnEatJuling" data-detail="服用行囊中的聚灵散：迅速推涨修为进度并补清修资粮（需先在百艺谱用 2 株陈根炼丹）">服聚灵散（剩 ' + bagCount('dan_juling') + '）</button>' +
          '<button class="btn sm" id="btnEatNingpo" data-detail="服用凝魄护心丹：神识+20、清心护脉+2，并获得1重护心丹力，用于破假机缘、谋局翻脸和冲筑基时自动挡煞">服护心丹（剩 ' + bagCount('dan_ningpo') + '）</button>' +
          '<button class="btn sm" id="btnGoBaiyiDan">去炼丹画符</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div>' +
      '<h4 style="color:var(--gold);margin:0 0 6px;">寿元账与冲关</h4>' +
      '<div class="dark-box" style="margin-bottom:8px;">' +
        '<p>生理年龄 <b>' + physicalAgeYears().toFixed(1) + ' 岁</b>　·　寿元上限 <b>' + state.lifespanMax + ' 岁</b>　·　剩余寿元 <b style="color:' + (lifeR < 20 ? '#f08a78' : '#8fd0a5') + ';">' + lifeR.toFixed(1) + ' 年</b></p>' +
        (rIdx === 0 ? '<p style="font-size:12.5px;line-height:1.7;color:' + (est.enough ? '#e8b64c' : '#f08a78') + ';">纯枯坐测算：从现在枯坐到练气圆满还需约 <b>' + est.years + ' 年</b>，而你的寿元只剩约 <b>' + est.lifeRemain + ' 年</b>——' + (est.enough ? '即便勉强够数，也还缺五成局源资粮冲关！' : '寿元根本来不及！必须去破局夺缘！') + '</p>' : '<p style="font-size:12.5px;color:#8fd0a5;">已入筑基，寿元倍增；后续关隘仍须五成局源资粮方可突破。</p>') +
        '<div style="font-size:12px;line-height:1.7;border-top:1px solid rgba(217,181,108,.18);padding-top:5px;margin-top:5px;">' + dlHtml + '</div>' +
      '</div>' +
      '<div class="dark-box" style="margin:0;border-color:rgba(240,205,125,.45);">' +
        '<p style="margin-bottom:4px;">冲击下一境：<b style="color:#ffe6a3;">' + (nextLabel || '圆满之巅') + '</b></p>' +
        costHtml +
        (chk.reason && chk.ok === false ? '<p class="muted" style="color:#e8b64c;font-size:11.5px;">条件未齐：' + chk.reason + '</p>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
          '<button class="btn gold" id="btnDoBreak" style="flex:1;">冲关破境</button>' +
          '<button class="btn sm" id="btnGoDeduce">主案立论</button>' +
          '<button class="btn sm" id="btnGoRavine">赴断魂涧搜证</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  // 最近大事记
  if (c.history.length){
    html += '<div style="margin-top:10px;"><details><summary style="cursor:pointer;font-size:12px;color:var(--gold);">修行与破夺足迹（最近 ' + Math.min(8, c.history.length) + ' 条，点开看）</summary><div class="dark-box" style="margin-top:6px;font-size:11.5px;">' +
      c.history.slice(0, 8).map(function(h){ return '<div style="line-height:1.6;">· ' + h + '</div>'; }).join('') + '</div></details></div>';
  }
  return html;
}

function renderCultJiYuanHtml(){
  const list = state.opps.filter(function(o){ return _uiOppFilter === 'open' ? o.status === 'open' : o.status !== 'open'; });
  let html = '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
    '<p class="muted" style="margin:0;">送上门的不一定是福。<b>去现场查线索、用百艺验货</b>，再决定回绝、照办交易，还是立论反设局。破掉别人的局，局源资粮安全分你 <b>50%</b>。</p>' +
    '<div style="display:flex;gap:6px;">' +
      '<button class="btn sm' + (_uiOppFilter === 'open' ? ' gold' : '') + '" data-oofilter="open">在榜风声 (' + state.opps.filter(function(o){return o.status==='open';}).length + ')</button>' +
      '<button class="btn sm' + (_uiOppFilter === 'done' ? ' gold' : '') + '" data-oofilter="done">已了结 (' + state.opps.filter(function(o){return o.status!=='open';}).length + ')</button>' +
    '</div></div>';

  if (!list.length){
    html += '<div class="dark-box"><p class="muted">此处暂无记录。随着时间推移与行走，山下会不断传来新的机缘风声。</p></div>';
    return html;
  }
  html += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">';
  list.slice(0, 10).forEach(function(o){
    const open = o.status === 'open';
    const statusTag = open
      ? '<span class="tag ok">风声正盛</span>'
      : (o.status === 'declined' ? '<span class="tag">已回绝</span>' : '<span class="tag warn">已了结</span>');
    // 详情放在悬停浮层 data-detail（线索与外观细节进详情弹窗看），列表卡片保持干净
    const hoverText = o.intro + '【查到的线索：' + (o.foundIdx.length + o.extraClues.length) + ' 条】';
    html += '<div class="dark-box" data-detail="' + hoverText.replace(/"/g, '&quot;') + '" style="margin:0;display:flex;flex-direction:column;gap:5px;border-color:rgba(217,181,108,.35);cursor:help;">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">' +
        '<b style="color:#f0cd7d;font-size:13.5px;line-height:1.4;">' + o.title + '</b>' + statusTag +
      '</div>' +
      '<div class="muted" style="font-size:11.5px;">' + o.tag + ' · 关联地：' + o.regionTxt + ' · 已握线索 <b>' + (o.foundIdx.length + o.extraClues.length) + '</b> 条</div>' +
      '<p style="margin:2px 0;font-size:12px;line-height:1.65;color:rgba(239,231,210,.85);">' + o.intro.slice(0, 62) + '……</p>' +
      (!open && o.resultSummary ? '<p style="margin:0;font-size:11.5px;color:#8fd3de;">' + o.resultSummary + '</p>' : '') +
      '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:auto;padding-top:4px;">' +
        '<button class="btn sm" data-opp-detail="' + o.uid + '">' + (open ? '翻看卷宗与设局' : '查看复盘记录') + '</button>' +
      '</div>' +
    '</div>';
  });
  html += '</div>';
  return html;
}

function renderCultMouRenHtml(){
  ensureSchemeMeta();
  const t = SCHEME_TARGETS.find(function(x){ return x.key === _uiSchemeTarget; }) || SCHEME_TARGETS[0];
  if (!SCHEME_TARGETS.find(function(x){ return x.key === _uiSchemeTarget; })) _uiSchemeTarget = t.key;
  const meta = state.cult.schemeMeta[t.key];

  const heatTxt = (state.cult.heat || 0) <= 1 ? '外门风平浪静，没人留意你的小动作。'
    : (state.cult.heat <= 4 ? '外门最近有些风言风语，下手前最好换个目标或等两日风声过去。' : '外门风声正紧，好些人出门都捂紧了储物袋！此时贸然做局极易撞见巡查。');

  let html = '<p class="muted" style="margin-bottom:8px;">你不只想被动拆招——这一回，<b>由你挑目标、选诱饵、定计策</b>，把别人引来当你的资粮！你会真实从背包消耗诱饵物品，成败按双方手艺、摸底、戒心与状态结算；得手后同样只取 <b>50% 安全份额</b>。</p>';

  // 三目标卡
  html += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;">';
  SCHEME_TARGETS.forEach(function(tg){
    const m = state.cult.schemeMeta[tg.key];
    const sel = tg.key === _uiSchemeTarget;
    const waryTxt = m.wary === 0 ? '尚未防备你' : (m.wary <= 1 ? '对你稍有留意' : (m.wary <= 3 ? '对你起了戒心' : '见了你就捂紧钱袋'));
    html += '<div class="dark-box" data-schtarget="' + tg.key + '" style="margin:0;padding:10px;cursor:pointer;border-color:' + (sel ? '#f0cd7d' : 'rgba(217,181,108,.25)') + ';background:' + (sel ? 'rgba(217,181,108,.12)' : 'rgba(255,255,255,.02)') + ';">' +
      '<div style="display:flex;justify-content:space-between;"><b style="color:#f0cd7d;font-size:14px;">' + tg.name + '</b><span class="tag">' + (sel ? '谋此人' : '点选') + '</span></div>' +
      '<p class="muted" style="margin:3px 0;font-size:11px;">' + tg.role + '</p>' +
      '<p style="margin:3px 0;font-size:11.5px;line-height:1.6;">' + tg.greed + '</p>' +
      '<p style="margin:3px 0;font-size:11px;color:#8fd3de;">对你的态度：' + waryTxt + '</p>' +
    '</div>';
  });
  html += '</div>';

  // 诱饵下拉（列出背包中真实有的非固定物品）
  const candidates = Object.keys(ITEMS).filter(function(id){
    return !ITEMS[id].fixed && bagCount(id) > 0 && ['token', 'turtle'].indexOf(id) < 0;
  });
  const baitSelVal = (window.__uiBaitSel && bagCount(window.__uiBaitSel) > 0) ? window.__uiBaitSel : (candidates[0] || '');
  if (baitSelVal) window.__uiBaitSel = baitSelVal;

  const baitOpts = candidates.length
    ? candidates.map(function(id){
        const bf = baitFitInfo(id, t);
        // 以玩家直观观感给模糊提示，不明码给数值
        const feel = bf.fit >= 1.35 ? '他眼里放光' : (bf.fit >= 1.0 ? '有些意动' : (bf.fit >= 0.65 ? '打量端详' : '看着不太感冒'));
        return '<option value="' + id + '"' + (id === baitSelVal ? ' selected' : '') + '>' + ITEMS[id].name + '（背包有 ' + bagCount(id) + '）— 他' + feel + '</option>';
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

/* ---------------- 主面板按钮绑定 ---------------- */
function bindCultModalEvents(){
  document.querySelectorAll('[data-ctab]').forEach(function(b){
    b.addEventListener('click', function(){ openCultModal(b.getAttribute('data-ctab')); });
  });
  const bm = document.getElementById('btnMeditateMonth');
  if (bm) bm.addEventListener('click', function(){
    _uiLastCultMsg = doMeditateMonth();
    openCultModal('xiulian');
  });
  const brf = document.getElementById('btnRefineJing');
  if (brf) brf.addEventListener('click', function(){
    _uiLastCultMsg = refineJingCult();
    openCultModal('xiulian');
  });
  const bj = document.getElementById('btnEatJuling');
  if (bj) bj.addEventListener('click', function(){
    if (bagCount('dan_juling') <= 0){ toast('没有聚灵散了，去炼丹炉用两株陈根炼一炉（百艺谱丹艺最后一方）。'); return; }
    _uiLastCultMsg = useItem('dan_juling');
    openCultModal('xiulian');
  });
  const bn = document.getElementById('btnEatNingpo');
  if (bn) bn.addEventListener('click', function(){
    if (bagCount('dan_ningpo') <= 0){ toast('没有凝魄护心丹。去丹炉用三阴草配陈根炼制，可化解假饵毒性为护心之药。'); return; }
    _uiLastCultMsg = useItem('dan_ningpo');
    openCultModal('xiulian');
  });
  const bb = document.getElementById('btnGoBaiyiDan');
  if (bb) bb.addEventListener('click', function(){ closeModal(true); openBaiyiModal('dan'); });
  const bt = document.getElementById('btnDoBreak');
  if (bt) bt.addEventListener('click', function(){ openBreakthroughModal(); });
  const bd = document.getElementById('btnGoDeduce');
  if (bd) bd.addEventListener('click', function(){
    closeModal(true);
    if (state.currentNode !== 'ravine' || state.mode !== 'scene') toast('提示：计策施行需在坊市或断魂涧场景当面进行（可先点「赴断魂涧搜证」）。');
    openDeduceModal();
  });
  const br = document.getElementById('btnGoRavine');
  if (br) br.addEventListener('click', function(){
    closeModal(true);
    if (state.currentNode !== 'ravine'){
      const est = estimateRoute(state.currentNode, 'ravine');
      spendMinutes(Math.max(30, Math.round(est.minutes)));
      state.currentNode = 'ravine';
    }
    setMode('scene');
    toast('已按当前脚力赶至断魂涧，点击场景内亮点搜证后再按立论设局。');
    renderAllUI();
  });

  document.querySelectorAll('[data-oofilter]').forEach(function(b){
    b.addEventListener('click', function(){ _uiOppFilter = b.getAttribute('data-oofilter'); openCultModal('jiyuan'); });
  });
  document.querySelectorAll('[data-opp-detail]').forEach(function(b){
    b.addEventListener('click', function(){ _uiOppMsg = ''; openOppDetailModal(b.getAttribute('data-opp-detail')); });
  });

  document.querySelectorAll('[data-schtarget]').forEach(function(el){
    el.addEventListener('click', function(){ _uiSchemeTarget = el.getAttribute('data-schtarget'); openCultModal('mouren'); });
  });
  document.querySelectorAll('[data-schstrat]').forEach(function(el){
    el.addEventListener('click', function(){ _uiSchemeStrat = el.getAttribute('data-schstrat'); openCultModal('mouren'); });
  });
  const sbs = document.getElementById('schemeBaitSelect');
  if (sbs) sbs.addEventListener('change', function(){ window.__uiBaitSel = sbs.value; });
  const sbRun = document.getElementById('btnRunScheme');
  if (sbRun) sbRun.addEventListener('click', function(){
    const bid = document.getElementById('schemeBaitSelect').value;
    if (!bid) return;
    runScheme(_uiSchemeTarget, bid, _uiSchemeStrat);
  });
  const sbBai = document.getElementById('schToBaiyi');
  if (sbBai) sbBai.addEventListener('click', function(){ closeModal(true); openBaiyiModal('fu'); });
  const sbMkt = document.getElementById('schGoMarket');
  if (sbMkt) sbMkt.addEventListener('click', function(){
    closeModal(true);
    if (state.currentNode !== 'market'){
      const est = estimateRoute(state.currentNode, 'market');
      spendMinutes(Math.max(30, Math.round(est.minutes))); state.currentNode = 'market';
    }
    setMode('scene');
    openShopModal('yaopu');
  });
}

/* ---------------- 单条机缘卷宗详情弹窗（不泄底！） ---------------- */
function openOppDetailModal(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp) return;
  const pair = oppTplAndVariant(opp);
  const open = opp.status === 'open';
  const clues = oppAllCluesText(opp);
  const j = opp.judgement || { who: '', want: '', how: '' };
  opp.judgement = j;

  const optHtml = function(list, cur){
    return list.map(function(o){ return '<option value="' + o.v + '"' + (o.v === cur ? ' selected' : '') + '>' + o.t + '</option>'; }).join('');
  };
  const jComplete = !!(j.who && j.want && j.how);

  let html = '<h2>' + opp.title + '</h2>' +
    '<p class="muted">' + opp.tag + ' · 事发/交易地域：<b style="color:#f0cd7d;">' + opp.regionTxt + '</b>　当前你身处：' + NODES[state.currentNode].name + '（' + (state.currentNode === opp.region && state.mode === 'scene' ? '已在现场' : '点查探会自动按脚力赶路并扣时间') + '）</p>' +
    '<div class="dark-box" style="margin-bottom:10px;"><p style="margin:0;font-size:13.5px;line-height:1.9;">' + opp.intro + '</p></div>';

  if (_uiOppMsg){
    html += '<div class="dark-box" style="margin-bottom:10px;border-color:rgba(143,208,165,.4);"><p style="margin:0;font-size:12.5px;line-height:1.8;">' + _uiOppMsg + '</p></div>';
  }

  // 线索卷宗
  html += '<h4 style="color:var(--gold);margin:8px 0 5px;">本机缘查到的线索与观察（' + clues.length + ' 条）</h4><div class="dark-box" style="margin-bottom:10px;max-height:220px;overflow:auto;">';
  if (!clues.length){
    html += '<p class="muted" style="margin:0;">尚未查到实证线索。光靠听对方吹，是分辨不出大饼和刀子的——先去现场翻一翻、或用百艺验一验。</p>';
  } else {
    html += clues.map(function(c, i){ return '<p style="margin:4px 0;font-size:12.5px;line-height:1.7;">' + (i + 1) + '. ' + c + '</p>'; }).join('');
  }
  html += '</div>';

  if (!open){
    html += '<div class="dark-box" style="border-color:rgba(143,211,222,.4);"><p style="margin:0;color:#8fd3de;"><b>结案记录：</b>' + (opp.resultSummary || '此机缘已了结。') + '</p></div>' +
      '<div style="text-align:right;margin-top:12px;"><button class="btn gold" id="oppBackBtn">返回机缘榜（6）</button></div>';
    openModal('oppDetail', html, function(){
      document.getElementById('modalBox').className = 'modal wide';
      document.getElementById('oppBackBtn').addEventListener('click', function(){ openCultModal('jiyuan'); });
    });
    return;
  }

  // 立论区
  html += '<h4 style="color:var(--gold);margin:6px 0 5px;">你的研判立论（先想清楚谁得利、图什么，再去设反局）</h4>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;">' +
      '<div><div class="muted" style="margin-bottom:3px;">谁得利 / 谁收网</div><select class="sel" id="odWho" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_WHO, j.who) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">图谋什么</div><select class="sel" id="odWant" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_WANT, j.want) + '</select></div>' +
      '<div><div class="muted" style="margin-bottom:3px;">什么手法</div><select class="sel" id="odHow" style="font-size:12px;padding:6px;">' + optHtml(OPP_DEDUCT_HOW, j.how) + '</select></div>' +
    '</div>';

  // 操作区
  html += '<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:12px;align-items:start;">' +
    '<div class="dark-box" style="margin:0;">' +
      '<h4 style="margin:0 0 6px;color:var(--gold);font-size:13px;">第一步：查探与验明</h4>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn sm gold" id="opBtnInv">亲赴现场查探（自动赶路 + 线索）</button>' +
        '<button class="btn sm" id="opBtnGossip">花 2 灵钱去茶摊打听（原地耗 30 分钟）</button>' +
        '<button class="btn sm" id="opBtnSkill">百艺细验（丹 / 农 / 鉴 / 符眼力）</button>' +
        '<button class="btn sm" id="opBtnTa">叩问老龟 · 指个方向（神识 −12）</button>' +
      '</div>' +
    '</div>' +
    '<div class="dark-box" style="margin:0;">' +
      '<h4 style="margin:0 0 6px;color:var(--gold);font-size:13px;">第二步：作出抉择（后果自负）</h4>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button class="btn sm" id="opBtnDecline" data-detail="回绝永远安全，不花本钱也不掉血，但这条机缘里的资粮从此与你无关，寿元照样流逝。">回绝此事（安全）</button>' +
        '<button class="btn sm" id="opBtnDirect" data-detail="不作反局布置，直接按对方说的条件交易、吞下或取宝：若对方是真心出货/无主遗泽，你能直接收下宝货；若对方暗中设局，你可能会一头撞进他的收网阵里（随身护符与清心药力会自动护主）。">按对方条件直接办</button>' +
      '</div>' +
      '<div style="font-size:11.5px;color:var(--gold);margin-bottom:4px;">反设局 · 破他的谋划（须先立全三项研判' + (jComplete ? ' ✓' : ' ✗') + '）</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
        '<button class="btn sm gold" data-oprun="jiang"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>将计就计 · 假装上钩反收网</button>' +
        '<button class="btn sm" data-oprun="jie"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>借刀压局 · 借执法堂规矩截局</button>' +
        '<button class="btn sm" data-oprun="lian"' + (jComplete ? '' : ' disabled style="opacity:.45;"') + '>反间联手 · 分化拉人做掉正主</button>' +
      '</div>' +
      '<p class="muted" style="font-size:11px;margin:6px 0 0;">推演台与立论<b>不当场判你立论对错</b>，施行之后由行动结果见真章。</p>' +
    '</div>' +
  '</div>' +
  '<div style="text-align:right;margin-top:10px;"><button class="btn sm" id="oppBackBtn2">返回机缘列表</button></div>';

  openModal('oppDetail', html, function(){
    document.getElementById('modalBox').className = 'modal wide';
    ['Who', 'Want', 'How'].forEach(function(suf){
      document.getElementById('od' + suf).addEventListener('change', function(e){
        opp.judgement[suf.toLowerCase()] = e.target.value;
        openOppDetailModal(oppUid);
      });
    });
    const rerenderWith = function(res){
      _uiOppMsg = (res && res.msg) ? res.msg : '';
      openOppDetailModal(oppUid);
    };
    document.getElementById('opBtnInv').addEventListener('click', function(){ rerenderWith(investigateOpp(oppUid)); });
    document.getElementById('opBtnGossip').addEventListener('click', function(){ rerenderWith(gossipOpp(oppUid)); });
    document.getElementById('opBtnSkill').addEventListener('click', function(){ rerenderWith(skillCheckOpp(oppUid)); });
    document.getElementById('opBtnTa').addEventListener('click', function(){ rerenderWith(askTurtleForOpp(oppUid)); });
    document.getElementById('opBtnDecline').addEventListener('click', function(){ declineOpp(oppUid); openCultModal('jiyuan'); });
    document.getElementById('opBtnDirect').addEventListener('click', function(){
      const r = directEngageOpp(oppUid);
      if (!r.ok){ toast(r.msg); return; }
      openModal('result', r.html, function(){
        document.getElementById('modalBox').className = 'modal wide';
        bindCloseCultButtons();
      });
    });
    document.querySelectorAll('[data-oprun]').forEach(function(b){
      b.addEventListener('click', function(){ if (!b.disabled) runOppScheme(oppUid, b.getAttribute('data-oprun')); });
    });
    document.getElementById('oppBackBtn2').addEventListener('click', function(){ openCultModal('jiyuan'); });
  });
}

/* ---------------- 左栏道基卡与左上 HUD 增强（包装原函数） ---------------- */
const _origRenderCharPanelV05 = renderCharPanel;
renderCharPanel = function(){
  _origRenderCharPanelV05();
  try {
    ensureMainlineState();
    const m1 = document.querySelector('#charPanel [data-mod="m1"]');
    if (m1 && !document.getElementById('mlStageCard')){
      const card = document.createElement('div');
      card.id = 'mlStageCard';
      card.style.cssText = 'background:rgba(217,181,108,.08);border:1px solid rgba(217,181,108,.45);border-radius:6px;padding:8px;margin:8px 0;';
      // 插到灵根与因果之前
      m1.insertBefore(card, m1.children[3] || null);
    }
    const card = document.getElementById('mlStageCard');
    if (card){
      const c = state.cult;
      const nextDl = SECT_DEADLINES.find(function(d){ return !c.deadlinesDone['dl_' + d.days]; });
      const dlTxt = nextDl ? ('距「' + nextDl.title.split(' · ')[0] + '」剩 <b style="color:#e8b64c;">' + Math.max(0, nextDl.days - Math.floor(livedDaysNow())) + ' 天</b>（需达 ' + stageNameOf(0, nextDl.needLayer) + '）') : '宗门三道催肥死线已全过';
      card.innerHTML = '<div style="font-size:12px;color:#ffe6a3;font-weight:700;margin-bottom:4px;">主线资粮修行</div>' +
        '<div style="font-size:11.5px;line-height:1.6;">局源资粮：<b style="color:#f0cd7d;">' + c.ju + '</b> · 清修：<b style="color:#8fd3de;">' + c.jing + '</b></div>' +
        '<div style="font-size:11px;line-height:1.5;color:rgba(239,231,210,.75);">' + dlTxt + '</div>' +
        '<button class="btn sm gold" id="btnOpenCultLeft" style="width:100%;margin-top:6px;">修行与破局（按 6）</button>';
      const b = document.getElementById('btnOpenCultLeft');
      if (b) b.onclick = function(){ openCultModal('xiulian'); };
    }
  } catch (e) {}
};

const _origUpdatePlayerHudV05 = updatePlayerHud;
updatePlayerHud = function(){
  _origUpdatePlayerHudV05();
  try {
    ensureMainlineState();
    const rl = document.getElementById('phRealm');
    if (rl){
      rl.textContent = (state.realmIdx === 0 && state.layer >= 10) ? '练气圆满' : (stageNameOf(state.realmIdx, state.layer) + '·' + state.layer + '层');
      const card = document.getElementById('playerHud');
      if (card) card.setAttribute('data-detail', '主线升级链：练气初期(1-3层) → 练气中期(4-6层) → 练气后期(7-9层) → 练气圆满 → 筑基。纯枯坐不仅灵力稀薄涨得慢，而且冲关资粮必须有一半（50%）来自「局源资粮」（破别人的假机缘局或主动谋人夺局所得）。点按 6 打开「修行与破局」。');
    }
    const lf = document.getElementById('phLife');
    if (lf){
      const lr = lifeRemainYears();
      lf.textContent = '寿元 ' + Math.max(0, lr).toFixed(1) + '年';
      lf.style.color = lr < 15 ? '#f08a78' : '';
    }
    // 在神识条下加一条金色修为进度条
    const spRow = document.getElementById('phRowSp');
    if (spRow){
      let cr = document.getElementById('phRowCult');
      if (!cr){
        spRow.insertAdjacentHTML('afterend',
          '<div class="ph-row" id="phRowCult" style="margin-top:3px;" data-detail="修为进度：当前小层凝练程度，靠闭关吐纳或服用聚灵散提升。进度满 100% 后，且局源资粮与清修资粮各够一半，即可冲关突破下一层。">' +
          '<span class="ph-lbl" style="color:#f0cd7d;">修为</span><div class="ph-bar"><i id="phBarCult" style="background:linear-gradient(90deg,#a67c2e,#ffe6a3);"></i></div><span class="ph-val" id="phValCult" style="font-size:10px;">0%</span></div>');
        cr = document.getElementById('phRowCult');
      }
      if (cr){
        const pg = clamp(state.cult.layerProgress || 0, 0, 100);
        const bar = document.getElementById('phBarCult'), val = document.getElementById('phValCult');
        if (bar) bar.style.width = pg + '%';
        if (val) val.textContent = Math.round(pg) + '%';
      }
    }
  } catch (e) {}
};


/* ---------------- 初始化集成（由 build.py 注入到 startMainLoop 之后调用） ---------------- */
function toggleCultModal(){
  ensureMainlineState();
  if (activeModal === 'cult' || activeModal === 'oppDetail'){
    closeModal();
  } else if (!eventOpen){
    openCultModal(_uiCultTab || 'xiulian');
  }
}

function initMainlineV05(){
  ensureMainlineState();
  ensureSchemeMeta();
  maintainOpportunityBoard(true);
  // 若旧代码把初始层数设成了 6 以外，确保从练气初期 1 层起步（初次启动非读档）
  if (livedDaysNow() < 1 && state.cult.meditateCount === 0 && state.cult.brokenCount === 0 && state.layer > 3){
    state.layer = 1;
    state.cult.peakLayer = 1;
    state.cult.layerProgress = 0;
  }

  // 底部快捷键 dock 注入「修行·破局 6」金色按钮
  const dockBag = document.getElementById('dockBag');
  const dock = document.getElementById('panelDock');
  if (dock && dockBag && !document.getElementById('dockCultBtn')){
    dockBag.insertAdjacentHTML('beforebegin',
      '<button class="dock-btn" id="dockCultBtn" style="border-color:rgba(240,205,125,.85);color:#ffe6a3;font-weight:700;background:rgba(217,181,108,.16);" ' +
      'data-detail="打开「修行与破局」主面板（快捷键 6）：练气初期→中期→后期→圆满升级、闭关吐纳、突破冲关、机缘榜破假机缘、主动谋人设局。">🧭 修行·破局 6</button><span class="dock-sep"></span>');
    document.getElementById('dockCultBtn').addEventListener('click', function(e){ e.stopPropagation(); toggleCultModal(); });
  }

  // 快捷键 6：开关修行与破局面板（与 B 行囊、1-5 分栏互不冲突）
  window.addEventListener('keydown', function(e){
    if (isTypingFocus() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === '6'){
      e.preventDefault();
      toggleCultModal();
    }
  });

  // 周期刷新：寿元倒计时、死线提醒、机缘榜自然补充、HUD 数值
  setInterval(function(){
    try {
      ensureMainlineState();
      if (eventOpen || state.flags.xinmoPaid) { updatePlayerHud(); return; }
      checkMainlineDeadlines(false);
      maintainOpportunityBoard(false);
      updatePlayerHud();
    } catch (err) {}
  }, 1800);

  updatePlayerHud();
  renderCharPanel();
  if (window.__game){
    Object.assign(window.__game, {
      openCultModal, openOppDetailModal, toggleCultModal, doMeditateMonth, applyLayerBreakthrough,
      breakthroughCheck, openBreakthroughModal, openXinmoRound, investigateOpp, gossipOpp, skillCheckOpp,
      askTurtleForOpp, declineOpp, directEngageOpp, runOppScheme, runScheme, lifeRemainYears,
      estimatePureMeditateYears, spawnOpportunity, ensureMainlineState, runSchemeForTest: runScheme,
      getOppObj, maintBoard: maintainOpportunityBoard, baitFitInfo, refineJingCult, bagCount, bagAdd, bagRemove, craftRecipe
    });
  }
}
