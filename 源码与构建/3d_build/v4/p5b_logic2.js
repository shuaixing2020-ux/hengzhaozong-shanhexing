/* =========================================================
   9. 问话搜证、百艺、灵根洗髓、立论设局、谜题与存读档
   ========================================================= */
let talkState = null;

function attDesc(who){
  const a = state.npcAtt[who] || 0;
  if (a >= 2) return '态度：对你颇为热络，像欠过你人情（恩）';
  if (a === 1) return '态度：愿意多跟你说两句（小有恩义）';
  if (a <= -2) return '态度：眼神闪躲、句句提防，把你当麻烦（戒心重）';
  if (a === -1) return '态度：不咸不淡，对你有些戒备（戒）';
  return '态度：客客气气，挑不出错也掏不出心（交情平平）';
}
function isShopClosed(){
  const m = ((state.totalMinutes % 1440) + 1440) % 1440;
  return m >= 23 * 60 || m < 5 * 60; // 23:00–05:00 打烊
}

function doTalkAction(action){
  const beforeMin = state.totalMinutes;
  spendMinutes(action.min || 0);
  state.totalMinutes = Math.round(state.totalMinutes);
  const res = (typeof action.run === 'function') ? action.run() : '<p>已处理。</p>';
  const ft = formatTime(state.totalMinutes);
  talkState.logs.unshift('<div class="dark-box" style="border-color:rgba(217,181,108,.5);"><p style="color:#d9b56c;margin-bottom:4px;">［' + (action.costLabel || '耗时 ' + (action.min || 0) + ' 分钟') + ' · 完成于 ' + ft.shichen + ' ' + ft.clock + '］</p>' + res + '</div>');
  renderHUD(); renderRightPanel();
  renderTalkModal();
}

function renderTalkModal(){
  if (!talkState) return;
  const avMap = { '周师兄': 'face_zhou', '值守老执事': 'face_elder', '药铺掌柜': 'face_shop', '百草堂 · 已打烊': 'face_shop', '药铺伙计': 'face_clerk', '老樵夫': 'face_wood' };
  const icMap = { '柜上的药包纸': 'ico_cinnabar', '百草堂流水账册': 'note', '炼丹房 · 三足丹炉': 'ico_dan', '街角符摊': 'ico_fu', '街角药材摊': 'ico_herb', '朱砂阵位环': 'ico_fu', '幽蓝三阴草': 'ico_herb', '柴棚与柴刀': 'ico_knife', '石狮底座刻痕': 'ico_jade' };
  const avKey = avMap[talkState.title] || icMap[talkState.title];
  let html = '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;" data-detail="对话与搜证期间时间自动冻结（每次行动按标注耗时推进）。把鼠标移到按钮或上方标题处可查看提示。">';
  if (avKey) html += '<img src="' + iconUrl(avKey) + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid rgba(217,181,108,.65);box-shadow:0 4px 14px rgba(0,0,0,.35);flex:none;" alt=""/>';
  html += '<div style="flex:1;min-width:0;"><h2 style="margin:0;">' + talkState.title + '</h2><div style="font-size:12px;color:rgba(239,231,210,.62);margin-top:3px;">' + talkState.subtitle + '</div></div></div>';
  html += '<div class="dark-box"><p style="font-size:13.5px;line-height:1.85;">' + talkState.introHtml + '</p></div>';
  if (talkState.logs.length) html += '<div style="max-height:260px;overflow-y:auto;margin:10px 0;">' + talkState.logs.join('') + '</div>';
  html += '<h4>可做之事</h4><div style="display:flex;flex-direction:column;gap:7px;">';
  talkState.actions.forEach(function(a, i){
    html += '<button class="btn" data-tact="' + i + '" style="text-align:left;padding:9px 12px;"><span style="color:#d9b56c;">' + a.label + '</span><span class="muted" style="float:right;">' + (a.costLabel || ('耗时 ' + a.min + ' 分钟')) + '</span></button>';
  });
  html += '</div><div style="text-align:right;margin-top:14px;"><button class="btn gold" id="talkLeave">离开，继续办事</button></div>';
  openModal('talk', html, function(){
    document.querySelectorAll('[data-tact]').forEach(function(b){
      b.addEventListener('click', function(){
        const a = talkState.actions[parseInt(b.dataset.tact, 10)];
        if (a.special === 'baiyi'){ openBaiyiModal(a.key); return; }
        if (a.special === 'customShop'){ openShopModal(a.shop, talkState.title); return; }
        if (a.special === 'shopClosedWait'){ waitUntilMorning(); toast('天亮了，百草堂开门迎客。'); openInteraction({ kind: 'npc', id: 'shop', label: '药铺掌柜', scene: 'market' }); renderAllUI(); return; }
        doTalkAction(a);
      });
    });
    document.getElementById('talkLeave').addEventListener('click', function(){ closeModal(); renderAllUI(); });
  });
}

function openTalk(title, subtitle, introHtml, actions){
  talkState = { title: title, subtitle: subtitle, introHtml: introHtml, actions: actions, logs: [] };
  renderTalkModal();
}

function waitUntilMorning(){
  const dayBase = Math.floor(state.totalMinutes / 1440) * 1440;
  let target = dayBase + 7 * 60; // 次日/当日辰时初 07:00
  if (state.totalMinutes >= dayBase + 7 * 60) target = dayBase + 1440 + 7 * 60;
  const diff = Math.round(target - state.totalMinutes);
  spendMinutes(diff);
  toast('你在附近歇到天亮，药铺卸下了门板（耗时 ' + Math.round(diff) + ' 分钟）。');
}

function waitToClock(hourTarget){
  const dayBase = Math.floor(state.totalMinutes / 1440) * 1440;
  let target = dayBase + hourTarget * 60;
  if (target <= state.totalMinutes + 1) target += 1440;
  const diff = Math.round(target - state.totalMinutes);
  spendMinutes(diff);
  toast('时间推进到 ' + formatTime(state.totalMinutes).full + '（+' + diff + ' 分钟）');
  renderAllUI();
}

function openInteraction(info){
  if (state.travel && state.travel.running) return;
  if (info.kind === 'npc'){
    if (info.id === 'zhou'){
      const atRavine = info.scene === 'ravine';
      openTalk('周师兄', (atRavine ? '断魂涧口' : '宗门山门前') + ' · NPC 账本（恩 / 仇 / 戒）', (atRavine ? '他站在涧口石门下，脚尖不停点地，像在算时辰。见你到了，他抬手招呼：“来得正好，草就在里头。”' : '他负手站在山门前，青布袍角被山风吹得直晃。见你过来，他挤出一个热络的笑：“小师弟，可算等着你了。”') + '<br><span style="color:#9ec8d2;">' + attDesc('zhou') + '</span>', [
        { label: '问话 · 为何邀我去断魂涧采三阴草？', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){
          if (state.truthId === 'jia') return '<p>“三阴草熬膏最补外门的亏空气血，这方子还是上头一位执事悄悄告诉我的。”他拍你肩膀，“哥哥带你挣这份前程，还能害你不成？”——他说“上头”两个字时，声音压得很低。</p>';
          if (state.truthId === 'yi') return '<p>“草是我替百草堂掌柜问的，他说断魂涧今年这批三阴草药性足，叫我寻个手脚麻利的同去，采回来他按高价收。”他挠挠头，“怎么，你也觉得怪？我反正只当跑腿。”</p>';
          return '<p>“前些日子涧边卖柴的老丈托人捎话，说今年涧里三阴草长得邪性，让我寻个手脚麻利的同去瞧瞧。”他揉着眉心，“我原当你想去，才叫上你。”</p>';
        } },
        { label: '观察 · 看他的袖口与手指', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          if (state.truthId === 'jia'){ addClue('cuff_cinnabar_a'); return '<p>你借着替他掸灰的机会贴近一瞧：袖口沾的朱砂颗粒粗、混着雄黄与符灰，是布阵用的阵砂，根本不是药砂。</p>'; }
          if (state.truthId === 'yi'){ addClue('cuff_paper_b'); return '<p>袖口那点朱砂里混着一丝桑皮纸的纸浆纤维，颜色质地与药铺包药纸一模一样。</p>'; }
          addInsight('周师兄袖口无朱砂，指甲缝有苦药味——他接触过晒干的草药，不是布阵的砂。');
          return '<p>他袖口很干净，只有几根草屑；倒是指甲缝里有股子苦药味，像摸过干草药又拿皂角洗过手。</p>';
        } },
        { label: '追问 · 涧里怎么走？你不是说好久没去了？', min: 30, costLabel: '追问 · 耗时 2 刻', run: function(){
          if (state.truthId === 'jia'){ addClue('slip_array_pos'); return '<p>他张嘴就来：“过了石拱桥往东南第三块青石那边走……”说到一半突然停住，改口道：“我是听人说的。”他耳尖一下子红了。</p>'; }
          if (state.truthId === 'yi') return '<p>“我只到涧口接过草，没往里走过。”他比划半天也没说清桥朝哪边开，“你到了问问人就知道了。”——倒像是真不熟路。</p>';
          addClue('wrong_road_c');
          return '<p>“老丈说过了石拱桥往西北断崖那边走。”他刚说完，旁边的值守杂役忍不住插嘴：“西北？那是断魂涧的绝路，草都在东坡！”</p>';
        } },
        { label: '问话 · 你的生辰可曾对别人提过？', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){
          if (state.truthId === 'yi'){ addClue('clerk_birthday'); return '<p>他想了想：“上个月在铺里喝安神汤，掌柜笑着问我生辰，说要替我批个平安字……我就随口说了。”他脸色慢慢白了，“批平安字，怎么不当我面写？”</p>'; }
          return '<p>“生辰？干嘛问这个？”他警惕地摸了摸脖子，“师父说过，修道之人的八字跟寿元连着，哪能随便给人。”——至少他自己还知道忌讳。</p>';
        } }
      ]);
      return;
    }
    if (info.id === 'elder'){
      openTalk('值守老执事', '宗门山门 · 出入名簿与门禁', '老执事鼻梁上架着铜框水晶片，手边摊着厚得发黄的出入簿。<br><span style="color:#9ec8d2;">' + attDesc('elder') + '</span>', [
        { label: '查问 · 近来未归的外门弟子', min: 30, costLabel: '查问 · 耗时 2 刻', run: function(){ addClue('invitation_ledger'); return '<p>老执事推了推水晶片，翻到夹红签的那页：“这两个，都是自己领签下山的——你瞧瞧签条上的保人是谁。”</p>'; } },
        { label: '核对 · 出山时辰簿', min: 15, costLabel: '核对 · 耗时 1 刻', run: function(){ addClue('noon_depart'); return '<p>簿子上墨迹未褪，两个人的出山记录一前一后，都落在午时正前后两刻之内。</p>'; } },
        { label: '打听 · 断魂涧为什么叫“落阳涧”', min: 15, costLabel: '打听 · 耗时 1 刻', run: function(){ addClue('noon_warning'); return '<p>“老辈人说那涧底有古阵，专吃阳气。日头越毒，越邪性。”老执事说完便低头研墨，不肯再多讲。</p>'; } }
      ]);
      return;
    }
    if (info.id === 'shop'){
      if (isShopClosed()){
        openTalk('百草堂 · 已打烊', '子时（23:00）至卯时（05:00）铺子上板', '铺门紧闭，挂着「日落而息」的木牌。你隔着门板能听见后堂捣药的轻响——掌柜起夜歇下了，并不见客。你在路上花的时间，让他照常过完了他的夜晚。', [
          { label: '等到天亮开铺（辰时初 07:00）', min: 0, costLabel: '等待', special: 'shopClosedWait' }
        ]);
        return;
      }
      openTalk('药铺掌柜', '百草堂柜台后 · NPC 账本', '掌柜正用一方细绸布擦戥秤上的铜盘，抬眼看你时满脸堆笑。<br><span style="color:#9ec8d2;">' + attDesc('shop') + '</span>', [
        { label: '问话 · 周师兄在你这儿买过朱砂？', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){
          if (state.truthId === 'jia'){ addClue('shop_sand_a'); return '<p>“店里的朱砂都是水飞细砂，细得像烟，哪会蹭一袖子？”掌柜摇头，“不过半月前倒有个外门弟子买走一匣粗粒阵砂，付的现银，戴斗笠。”</p>'; }
          if (state.truthId === 'yi') return '<p>“周小哥常来，人活络，赊过两回账。”掌柜笑得眼睛眯成一条缝，“至于袖口那点红？许是试药溅上的吧，年轻人毛手毛脚。”——他绝口不提包药纸。</p>';
          addClue('wood_bought_sand');
          return '<p>掌柜拨着算盘：“外门弟子买朱砂是画符。前阵子涧边那个卖柴的老丈倒稀奇，来买了半斤朱砂，还问画在地上的线怎么才不怕雨冲。”</p>';
        } },
        { label: '试探 · 说改约去别处采药，看他反应', min: 30, costLabel: '试探 · 耗时 2 刻', run: function(){
          if (state.truthId === 'yi') return '<p>掌柜手里的算盘珠“啪”地弹飞了一颗：“去别处做什么？！别的地界——”他猛地收住话，干笑两声，“我是说，别处三阴草不如涧里的全。小郎君别误了时辰。”</p>';
          return '<p>掌柜笑眯眯道：“改去哪都由你们修士自己定，我只管卖药收钱。只是外头的三阴草，今年是真赶不上节气。”</p>';
        } },
        { label: '观察 · 他研粉的指腹与袖口', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          if (state.truthId === 'yi'){ addInsight('掌柜右手拇指与食指指腹有长年研粉的暗红痕，袖口内侧蹭着洗不掉的朱砂印——画阵的手比吃药的手干净得多。'); return '<p>他大拇指内侧有一线暗红，洗过也浸进了纹路里。一个卖药掌柜，指腹沾的却是画符人用的陈朱砂。</p>'; }
          return '<p>掌柜手上是寻常草药的黄渍，干干净净，连戥秤盘都擦得发亮——他比你想的谨慎。</p>';
        } }
      ]);
      return;
    }
    if (info.id === 'clerk'){
      openTalk('药铺伙计', '百草堂门边 · 跑腿的小伙计', '小伙计正蹲在门槛上挑拣簸箕里的草根，见有人搭话立刻站起来，手脚麻利得很。', [
        { label: '问话 · 三阴草这个节气该采吗？', min: 30, costLabel: '问话 · 耗时 2 刻', run: function(){ addClue('grass_offseason'); return '<p>“哪能采啊！”伙计摇头，“我们铺子柜上卖的还是去年的陈根。这时节野生的三阴草连薹都没抽，除非有人天天拿药汤浇——那是催肥，不是养药。”</p>'; } },
        { label: '套话 · 掌柜或铺里近来有什么新鲜事？', min: 30, costLabel: '套话 · 耗时 2 刻', run: function(){
          if (state.truthId === 'jia'){ addClue('shop_sand_a'); addClue('paper_clean'); return '<p>“掌柜前些天把店里的细朱砂都归拢了，说水飞砂金贵，只许用纸包三层。”伙计随口道，“我包过几十张纸，缝里从没沾过红粉。”</p>'; }
          if (state.truthId === 'yi'){ addClue('clerk_birthday'); return '<p>小伙计左右看看，凑近半步：“哥，我跟你说你别往外传——东家上个月非让我打听周姓那位师兄的生辰八字，还说不许告诉本人。你见过这么给人‘批命’的么？”</p>'; }
          addClue('wood_bought_sand');
          return '<p>“新鲜事倒有一桩——常来卖柴的老头儿前儿来问过朱砂，问‘画在地上怕不怕水冲’，还嫌水飞砂太贵，专挑粗粒的买。”</p>';
        } }
      ]);
      return;
    }

    if (info.id === 'wood'){
      openTalk('老樵夫', '断魂涧 · 柴棚边 · NPC 账本', '老樵夫头戴斗笠，蹲在柴棚边吧嗒吧嗒抽旱烟，烟袋锅一明一暗。<br><span style="color:#9ec8d2;">' + attDesc('wood') + '</span>', [
        { label: '问路 · 进涧采三阴草该往哪边走？', min: 30, costLabel: '问路 · 耗时 2 刻', run: function(){
          if (state.truthId === 'bing'){ addClue('wrong_road_c'); return '<p>老樵夫把烟袋朝西北一指：“好走！过那座石拱桥，顺着西北断崖底下一路走，到了地方准有草。”——你方才从石门进来时明明看过碑图：西北是断崖绝壁，草全在东坡背阴处。</p>'; }
          return '<p>老樵夫朝东边努了努嘴：“过桥往东，背阴坡上的石窝子里。东南边潮气重，草爱往那儿钻。”——路指得极准，连哪块石头背阴都知道。</p>';
        } },
        { label: '追问 · 昨日午时你在哪？可见过外门弟子？', min: 30, costLabel: '追问 · 耗时 2 刻', run: function(){
          if (state.truthId === 'bing'){ addClue('noon_fisher_c'); return '<p>“昨日午时？我在北坡劈柴哩，连涧口都没挨！”他拍着腿信誓旦旦。可他一抬脚，你看得清楚：他千层底的鞋帮上糊着一层湿黑泥——北坡是干黄土，只有涧底溪边才是这种黑泥。他还笑着补了一句：“你们后生采草，就得赶午时阳气最旺的时候去，去早了好东西不出来！”</p>'; }
          return '<p>“前两日倒是见着两个穿青袍的后生，午时前后往涧里去了。前头还有个人给他们引路，走得急，我跟他们打招呼都没理。”</p>';
        } },
        { label: '旁敲 · 老丈的刀怎么锈成这样？', min: 15, costLabel: '试探 · 耗时 1 刻', run: function(){
          if (state.truthId === 'bing'){ addClue('rusty_knife_c'); return '<p>老樵夫脸色僵了一瞬，随即哈哈一笑：“老了，使不动了，换了把新刀，刀厂出来的劣铁，沾点雨就锈！”——他说是“新刀”，可柴棚里其余几把旧柴刀柄上的手磨凹痕深得很。</p>'; }
          return '<p>“风刀雨剑不如我这把柴刀听话！”老樵夫把柴刀抽出来挽了个花，刃口雪亮，只有两处砍节疤崩的小口。</p>';
        } }
      ]);
      return;
    }
  }

  if (info.kind === 'poi' || info.kind === 'boss'){
    if (info.id === 'lion_base'){
      openTalk('石狮底座刻痕', '宗门山门 · 物证观察', '须弥座背阴处被风雨磨得发暗，靠近地面的凹缝里卡着些旧灰。', [
        { label: '俯身细看底座凹槽', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){ addClue('noon_warning'); return '<p>座面上刻着前人一句旧谚：「落阳涧，日过午，金乌坠水鬼敲门。」旁边还有几道新些的指甲抓痕。</p>'; } }
      ]);
    } else if (info.id === 'pine_ribbon'){
      openTalk('古松红绳', '宗门山门 · 平安绳', '老松横枝上系着三根褪色的红布条，风一吹，绳尾扫着青石。', [
        { label: '翻看红绳背面绣的字', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){ state.stats.sp = clamp(state.stats.sp + 5, 0, 100); return '<p>红绳上绣着外门弟子的乳名，针脚细密。其中一根是去年冬天系上的，同屋的人再也没回来解它。你忽然觉得肩上的命重了几分（神识 +5，心志更定）。</p>'; } }
      ]);
    } else if (info.id === 'meditate'){
      openTalk('吐纳蒲团 · 时间与阳气', '宗门山门 · 双层时间尺度（打坐 / 等候）', '蒲团静置于石板之上。只有打坐、赶路、炼制、等候时，时间才按快进表流逝。当前：<b>' + formatTime(state.totalMinutes).full + '</b>', [
        { label: '打坐调息一个时辰（恢复法力/神识/气血）', min: 120, costLabel: '修炼快进 · 1 时辰（2 小时）', run: function(){ state.stats.mp = clamp(state.stats.mp + 40, 0, 100); state.stats.sp = clamp(state.stats.sp + 35, 0, 100); state.stats.hp = clamp(state.stats.hp + 12, 0, 100); return '<p>周天运转一周，丹田微暖。法力、神识大涨，气血回稳。这一时辰里，山下的人照常做他们的事。</p>'; } },
        { label: '入定等候至午时初（11:00）', min: 0, costLabel: '自动快进到 11:00', run: function(){
          const before = state.totalMinutes; waitToClock(11); const used = Math.round(state.totalMinutes - before);
          return '<p>你再睁眼时，日头已爬上正南方的殿脊。午时初到了（实际推进 ' + used + ' 分钟）。若此刻人在断魂涧，涧底阳气正慢慢烧旺。</p>';
        } },
        { label: '入定等候至午时正（12:00，阳气最盛）', min: 0, costLabel: '自动快进到 12:00', run: function(){
          const before = state.totalMinutes; waitToClock(12); const used = Math.round(state.totalMinutes - before);
          return '<p>午时正。金乌当顶，连青石板都蒸出一层薄薄的暖气（推进 ' + used + ' 分钟）。</p>';
        } }
      ]);
    } else if (info.id === 'market_paper'){
      openTalk('柜上的药包纸', '百草堂柜台 · 物证观察', '四张摊开的桑皮纸躺在柜面上，烛火把纸纹照得清清楚楚。', [
        { label: '细看纸包折缝里的红粉', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          if (state.truthId === 'yi'){
            addClue('paper_cinnabar');
            let extra = '';
            if (state.baiyi.jian.lv >= 1){ extra = '<p style="color:#8fd3de;">【鉴宝洞察】这是辰州矿砂掺了松烟，专入符笔，不入药汤——把它叠进药包折层的人，手太巧也太坏了。</p>'; addInsight('包药纸里的朱砂混有松烟胶，是画阵防水的方子。'); }
            return '<p>你用竹镊拨开折缝：里面果然嵌着一层朱砂末。包药的时候只要手重一点，朱砂就会蹭上接药人的袖口。</p>' + extra;
          }
          addClue('paper_clean');
          return '<p>纸包里除了干草根就是甘草末，干净得很，折缝里连半点红粉都没有。这一轮，药铺的包药纸是清白的。</p>';
        } }
      ]);
    } else if (info.id === 'market_ledger'){
      openTalk('百草堂流水账册', '百草堂柜台 · 书证（翻看会惹人留意）', '账册压在镇纸底下，墨迹有新有旧。掌柜就在不远的地方看着算盘——你翻他的账，他未必高兴。', [
        { label: '动手翻查近两个月的流水', min: 30, costLabel: '查账 · 耗时 2 刻', run: function(){
          state.npcAtt.shop -= 1;
          let main = '';
          if (state.truthId === 'yi'){ addClue('ledger_zhou'); main = '<p>三月初七那行字像针一样扎进眼里：<b>「周姓，订引气散三服，收银九两。」</b>引气散主药正是三阴草——有人借了周师兄的名头在账上落了一笔，或者，掌柜早知道这名字将来要替谁顶缸。</p>'; }
          else if (state.truthId === 'jia'){ addClue('shop_sand_a'); main = '<p>三月里的朱砂账只有两笔：一笔是城里画符铺子订的细砂，另一笔写着「粗粒阵砂一匣，外门客现银」——数量是半斤，够画一座不小的阵了。</p>'; }
          else { addClue('wood_bought_sand'); main = '<p>二月末一笔小账：「柴客换朱砂半斤」，后面还有个「退」字又划掉了——卖柴的老汉用柴换了朱砂，挑的还是不怕雨的那一种。</p>'; }
          main += '<p style="color:#e8c26a;">掌柜拨算盘的手停了，抬眼看了你一下，把眼神收了回去。（掌柜对你的戒心加深）</p>';
          return main;
        } }
      ]);
    } else if (info.id === 'market_dan'){
      openTalk('炼丹房 · 三足丹炉', '坊市 · 百艺「丹」实做处', '炉膛里炭火正旺，炉身被烤得微微泛红。在这里开炉炼丹，熟练度靠实做一点点喂出来。', [
        { label: '开炉炼丹（进入百艺「丹」实做）', min: 0, costLabel: '进入实做', special: 'baiyi', key: 'dan' }
      ]);
    } else if (info.id === 'market_fu'){
      openTalk('街角符摊', '坊市 · 百艺「符」实做处', '摊上铺着裁好的黄表纸，朱砂小碗新调开，摆着一支秃了尖的符笔。', [
        { label: '提笔炼符（进入百艺「符」实做）', min: 0, costLabel: '进入实做', special: 'baiyi', key: 'fu' }
      ]);
    } else if (info.id === 'market_herb'){
      openTalk('街角药材摊', '坊市 · 灵植辨识', '簸箕里摊着几种干草根，最里头一小束泛着不自然的青气——标签写着「断魂涧三阴草样」。', [
        { label: '翻看草根与草叶（观察）', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          addClue('grass_offseason');
          let extra = '';
          if (state.baiyi.nong.lv >= 0){ extra = '<p style="color:#8fd3de;">【灵农辨识】根须上有赤芍汤浸过的横纹——这是人工催出来的“假壮苗”，药性浮在皮上，吃多了气血逆行。懂行的一眼就知道不是正经药，是给人下套用的饵。</p>'; addInsight('三阴草被赤芍汤催熟作饵，灵农已入门即可识别。'); }
          return '<p>草叶肥厚得过了头，根部却还带着水浸的青皮。你把外门识药课上学的时令对了一遍：错不了，草不当季。</p>' + extra;
        } }
      ]);
    } else if (info.id === 'ravine_array'){
      openTalk('朱砂阵位环', '断魂涧 · 现场核心阵纹', '湿石地上画着三环朱砂纹，外圈压着八块青石。雨丝落在朱砂上，颜色被冲得愈发刺眼。', [
        { label: '蹲身顺着朱砂沟槽推阵理（观察）', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          if (state.truthId === 'jia'){
            addClue('array_lockyang');
            const extra = (state.baiyi.fu.lv >= 0) ? '<p style="color:#8fd3de;">【符理印证】你练过符笔，一眼看出起笔收笔的“回勾”是困锁手法，不是聚灵——而且阵眼刻石被人新挪过三寸。</p>' : '';
            return '<p>这阵的画法根本不是“聚灵养气”：三环朱砂的走势全往中心收，八块青石外八字压阵，是要把站在阵里的人“锁住阳气”。你顺着线摸到东南侧一块青石——顶端被人新点了红豆大的一点朱砂，正是阵眼。</p>' + extra;
          }
          if (state.truthId === 'yi'){ addClue('array_ink_b'); return '<p>你刮了一点阵角干砂在指尖捻开：里面混着松烟胶与一点苦药味。这种胶调和法是药铺防潮包药的手艺，山里散修可没这个讲究。</p>'; }
          addInsight('涧中阵纹顺着午时日光方位收口——画阵人算准的是天时阳气，而不是法力强弱的硬拼。');
          return '<p>这圈朱砂防水做得极好，雨冲不散，只是画得很糙，像乡下人手笔。奇怪的是，阵纹每一道折角都对着午时太阳照进涧底的方向——画阵的人在等午时，不是在等灵力。</p>';
        } }
      ]);
    } else if (info.id === 'ravine_herb'){
      openTalk('幽蓝三阴草', '断魂涧 · 灵植观察位', '石缝里一簇三阴草泛着幽幽蓝光，叶片在雨里抖也不抖，像被什么东西定住了精气神。', [
        { label: '近看根茎与草龄（观察）', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          addClue('grass_offseason');
          let extra = '';
          if (state.baiyi.nong.lv >= 0){ extra = '<p style="color:#8fd3de;">【灵农洞察】根须泡水后露出赤芍与红丹的沉色——这是连根浇了半月猛药的催肥草，拔起来药性就会散！真正来采药的人绝不会让你“当场吃了它”。</p>'; addInsight('三阴草为催根饵草，当场吞服反而散气血。'); }
          return '<p>叶子肥厚得反常，根头却青得发虚——根本不到采收的节气。这么急着让它“看起来该采了”，是想让谁来采？</p>' + extra;
        } }
      ]);
    } else if (info.id === 'ravine_knife'){
      openTalk('柴棚与柴刀', '断魂涧 · 柴棚观察位', '木棚下堆着劈好的干柴，木桩上插着一把柴刀，刀身暗红一片，分不清是泥是锈。', [
        { label: '拔起柴刀验看刃口与木柄', min: 15, costLabel: '观察 · 耗时 1 刻', run: function(){
          if (state.truthId === 'jia' || state.truthId === 'yi') return '<p>你把刀拔出来看了看：刃口有两处崭新的卷口，刀柄被手汗浸得油亮发黑——这是天天砍柴用的刀。这位老樵夫手里有真活计，不像做局哄人的外行人。</p>';
          addClue('rusty_knife_c');
          let extra = '';
          if (state.baiyi.jian.lv >= 1){ extra = '<p style="color:#8fd3de;">【鉴宝洞察】这层锈浮得很，是拿浓盐水泡了一夜催出来的浮锈；刀根挡手处有旧包浆——刀没换，换的是这层假锈。</p>'; addInsight('锈柴刀为盐水做旧，刀柄新绳亦是后换。'); }
          return '<p>不对。砍了几十年柴的人，刀怎么会锈成这般模样？刃口厚锈起鳞，木柄上的麻绳却白生生的像是昨天刚缠上去。</p>' + extra;
        } }
      ]);
    }
    return;
  }
  toast('「' + (info.label || '此处') + '」暂无可查看内容，试试点其它标签或人物');
}

/* ---------------- 百艺谱：实做、纠错、定证与传承 ---------------- */
function practiceBaiyi(key){
  const def = BAIYI_DEF.find(function(b){ return b.key === key; });
  const b = state.baiyi[key];
  if (!b || b.lv < 0 || !def.op) return;
  let msg = '';
  if (b.lv >= 4){
    state.baiyi[key].certified = true;
    try { localStorage.setItem('hz_legacy_baiyi', key); } catch (e) {}
    return '<p>此艺已臻宗师极致，「定证」已成：永驻巅峰，不因受伤、破境、夺舍或寿元折损而跌落。已刻入道基传承印（可在下一周目开局继承）。</p>';
  }
  const isDanOrFu = (key === 'dan' || key === 'fu');
  const timeCost = isDanOrFu ? 30 : 15;
  const costLabel = isDanOrFu ? '实做 2 刻（30 分钟）' : '实做 1 刻（15 分钟）';
  if (isDanOrFu && state.stats.mp < 10) return '<p>法力不足（需 10 点法力驱动炉火/符笔），先恢复法力再来。</p>';
  if (!isDanOrFu && state.stats.sp < 6) return '<p>神识不足（需 6 点），先恢复神识。</p>';

  if (isDanOrFu) state.stats.mp = clamp(state.stats.mp - 10, 0, 100);
  else state.stats.sp = clamp(state.stats.sp - 6, 0, 100);
  spendMinutes(timeCost);

  // 灵根亲和
  const el = state.linggen ? state.linggen.elements : [];
  const affin = (key === 'dan' && (el.includes('火') || el.includes('木'))) || (key === 'fu' && (el.includes('水') || el.includes('风'))) || (key === 'jian' && el.includes('金'));
  const offPlace = (key === 'dan' && state.currentNode !== 'market') || (key === 'fu' && state.currentNode !== 'market');

  b.tries = (b.tries || 0) + 1;
  const diminishing = b.tries > 3; // 同一低阶配方连做收益递减
  const passRoll = Math.random() + (affin ? 0.22 : 0) - (offPlace ? 0.25 : 0);
  if (passRoll > 0.36){
    let gain = 1;
    if (!diminishing) gain += (affin ? 1 : 0) + (Math.random() < 0.18 ? 1 : 0);
    else gain = Math.random() < 0.5 ? 1 : 0; // 收益递减
    if (gain > 0){
      b.pts += gain;
      msg += '<p>实做有成，「' + def.name + '」熟练度 +' + gain + '（' + b.pts + '/100）。' + (offPlace ? '（不在坊市专用炉位，以随身粗器简做，手感受限）' : '') + '</p>';
      if (b.pts >= 100){
        b.lv += 1; b.pts = b.lv >= 4 ? 100 : (b.pts - 100); b.tries = 0;
        if (b.lv >= 4){ b.pts = 100; b.certified = true; try { localStorage.setItem('hz_legacy_baiyi', key); } catch (e) {} }
        msg += '<p style="color:#8fd0a5;"><b>技艺晋档 → ' + LEVEL_NAMES[b.lv] + '！</b>称号变为「' + def.titles[b.lv] + '」。' + (b.lv >= 4 ? '宗师定证已自发成就：此艺永驻巅峰！' : '跨级的那一刻，你触摸到了更高一层的门槛。') + '</p>';
      }
    } else {
      msg += '<p>这一炉/这一笔平平无奇，没涨新心得。<b>纠错提示（材料）</b>：低阶边角料的上限就到这儿了，喂不出突破手感的灵气。</p>';
    }
  } else {
    const hints = ['火候不对：火头猛了一瞬，药性/朱砂全被逼死在表层（百艺谱只指出「火候」有误）', '手法不对：起收之间手腕僵了半寸，转折处露了怯（百艺谱只指出「手法」有误）', '材料不对：这批辅材受潮串性，天生相克（百艺谱只指出「材料」有误）'];
    msg += '<p>' + hints[Math.floor(Math.random() * 3)] + '。</p>';
  }
  renderAllUI();
  return msg;
}

function observeLearnBaiyi(key){
  // 观摩悟道：+5~+60，耗神识与时间
  const b = state.baiyi[key];
  if (!b || b.lv < 0) return '<p>此艺未入门，只能看热闹。</p>';
  if (state.stats.sp < 18) return '<p>神识不足 18 点，难以入定观摩。</p>';
  state.stats.sp = clamp(state.stats.sp - 18, 0, 100);
  spendMinutes(120); // 2 时辰
  const gain = 28 + Math.floor(Math.random() * 34);
  let msg = '<p>你静观坊市老匠人运火走笔一个时辰，又以神识复盘一周天，心中某处窍穴豁然一松（神识 −18，耗时 2 时辰，熟练度 +' + gain + '）。</p>';
  if (b.lv < 4){
    b.pts += gain;
    if (b.pts >= 100){ b.lv += 1; b.pts = b.lv >= 4 ? 100 : (b.pts - 100); b.tries = 0; if (b.lv >= 4) b.certified = true; msg += '<p style="color:#8fd0a5;"><b>顿悟晋档 → ' + LEVEL_NAMES[b.lv] + '</b>（称号：' + BAIYI_DEF.find(function(x){return x.key===key;}).titles[b.lv] + '）</p>'; }
  }
  renderAllUI();
  return msg;
}

/* ---------------- 灵根选择与洗髓 ---------------- */
function selectLinggen(idx){
  state.linggen = state.linggenOptions[idx];
  closeEventModal();
  closeModal(true);
  toast('灵根已定：' + state.linggen.tier + ' · ' + state.linggen.name);
  renderAllUI();
}

function inheritLegacy(key){
  if (state.inheritedLegacy) return;
  state.baiyi[key] = { lv: 4, pts: 100, tries: 0, certified: true };
  state.inheritedLegacy = true;
  toast('已继承上一周目定证之艺：' + BAIYI_DEF.find(function(b){return b.key===key;}).name + '（宗师 · 永驻巅峰）');
  renderAllUI();
}

function washMarrow(){
  const oldMax = state.lifespanMax;
  state.lifespanMax = Math.round(state.lifespanMax * 0.95 * 10) / 10;
  state.karma += 1;
  state.linggenOptions = rollLinggenOptions();
  state.linggen = null;
  openLinggenModal(true, '洗髓已成：寿元上限由 ' + oldMax + ' 降至 ' + state.lifespanMax + '（−5%），业力 +1。已洗过的百艺熟练度不受影响。请从新生成的三组灵根中择一。');
  renderAllUI();
}

/* ---------------- 立论断与反设局（断魂涧三真相） ---------------- */
function noonStrengthLabel(min){ return Math.round(noonStrength(min) * 100) + '%'; }

function runPlot(strategyKey){
  const T = TRUTHS[state.truthId];
  let setupMin = 0;
  if (strategyKey === 'jiang') setupMin = 40; // 伪装与抢先入阵布置 40 分钟
  if (strategyKey === 'jie') setupMin = 60;   // 传讯执法堂 + 等其赶到 1 时辰
  if (strategyKey === 'lian') setupMin = 30;  // 递话联手 30 分钟

  const needScene = strategyKey === 'jiang' ? 'ravine' : (strategyKey === 'lian' ? ['market', 'ravine'] : null);
  if (needScene){
    if (Array.isArray(needScene) ? needScene.indexOf(state.currentNode) < 0 : state.currentNode !== needScene){
      toast('此计需在指定地点现场施行'); return;
    }
  }
  const minClues = strategyKey === 'jie' ? 3 : 2;
  if (state.clues.length < minClues){ toast('证据不足（至少需 ' + minClues + ' 条线索），计策尚不能施展'); return; }
  if (!state.deduction.who){ toast('请先在上方立下论断：【谁】想要【什么】，用【什么手段】'); return; }

  // 先执行布置并推进时间
  spendMinutes(setupMin);
  const finishMin = Math.round(state.totalMinutes);
  const inNoon = finishMin >= 11 * 60 && finishMin <= 13 * 60;
  const whoName = DEDUCT_WHO.find(function(x){ return x.v === state.deduction.who; }).t;
  const matchWho = (state.deduction.who === T.who);
  const matchFull = (matchWho && state.deduction.want === T.want && state.deduction.how === T.how);

  // 策略与真相最佳配合
  const bestStrategy = (state.truthId === 'yi' ? 'lian' : 'jiang');
  let gradeKey = 'xiaxia', gradeName = '', title = '', text = '', rewards = [];

  if (matchFull && strategyKey === bestStrategy && (strategyKey !== 'jiang' || inNoon)){
    gradeKey = 'shangshang'; gradeName = '上上 · 反客为主'; title = '你把局做成了别人的坟';
    if (state.truthId === 'jia') text = '你装作吃了诱饵，比约定早一步踏进涧里，却踩的是阳气未泄、阵纹未合的生门。午时阳气烧到最旺的一瞬，周师兄按老规矩来“收阵”，反被他自己画下的锁阳困阵锁在了东南第三块青石前。人赃并获，名册、阵砂、邀人签条一样不少。你第一次看清了“宗门养资粮”四个字背后的血色。';
    if (state.truthId === 'yi') text = '你没有拆穿周师兄，反而把包药纸的纸屑推到他眼前。他看完脸色发青，当场跟你站到了一边。你们将计就计给百草堂递了假消息，说“货已到手，今夜送到后巷”。掌柜亲自提着朱砂匣来验货时，等他的不只有你们，还有被你提前请来的两名外门执事。柜台下那本账，一页都没来得及烧。';
    if (state.truthId === 'bing') text = '你故意放出话去：“午时一到，准来涧底采草。”老樵夫以为你这条鱼咬死了钩，午时正提着灯笼守在阵眼旁等你“阳气灌顶”。可你比他还早一步藏在石拱阴影里——日头最正的那一刻，你想通了“午时阳气既能养阵、也能冲阵”，用尽全力震碎了他压在阵眼上的引符。他几十年的“山神规矩”，在光天化日下被冲得干干净净。';
  } else if (matchWho && (strategyKey === bestStrategy || (strategyKey === 'jie' && state.clues.length >= 4))){
    gradeKey = 'shangji'; gradeName = '上吉 · 识破迷局'; title = '局破了，但收网差了一寸';
    if (strategyKey === 'jiang' && !inNoon) text = '你看穿了是谁在设局，也提前到了断魂涧。可惜计谋落成时已是 ' + formatTime(finishMin).clock + '，午时的阳气早偏了——锁阳阵没了天时，威力泄去七成。你拼着挨了一下冲出阵外，做局者见势不妙遁入深山，只丢下一角阵图和满地来不及收的朱砂。';
    else text = '你认准了做局的人，也抢在了前头。对方察觉不对提前收手，你保住了性命和洞府里的东西，顺手扯下了他的一角衣襟、半本账页。主谋未落网，但“这局想吃你”这件事，你已经看明白了。';
  } else if (matchWho || (strategyKey === 'jie' && state.clues.length >= 3)){
    gradeKey = 'zhongping'; gradeName = '中平 · 小胜带伤'; title = '看对了人，没算尽手段';
    state.stats.hp = clamp(state.stats.hp - 15, 15, 100); state.stats.sp = clamp(state.stats.sp - 10, 0, 100);
    text = '你猜中了想害你的人，却把他真正的后手想简单了。一番交锋你虽脱出身来，仍被震得气血翻涌。你退到安全处复盘，把交手时看到的破绽一条条补进了线索册——下一回再遇上，就不只是“惨胜”了。';
  } else if (matchFull || strategyKey === 'jie'){
    gradeKey = 'zhongxia'; gradeName = '中下 · 打草惊蛇'; title = '方向没错，招出早了';
    state.stats.sp = clamp(state.stats.sp - 18, 0, 100);
    state.totalMinutes += 120;
    text = '你的论断七七八八是对的，只是这一计使得太直、太早。对方闻到了风声，当天夜里就把痕迹抹了个干净，反放出话来说你“外门弟子癔症缠身，污蔑同门”。这一折腾又耗去两个时辰（+120 分钟），但你没有白吃亏——收拾残局时，你捡到/听到了一条原本没注意到的线索。';
  } else if (state.clues.length < 4){
    gradeKey = 'xiaping'; gradeName = '下平 · 折财损寿'; title = '认错了人，替别人挡了刀';
    state.stats.hp = clamp(state.stats.hp - 25, 15, 100); state.lifespanLostDays += 20;
    text = '你把自己的论断当成了铁案，照着错的做局对象扑了过去。真正的做局者躲在暗处，看着你撞进别人布好的局里，顺手又推了你一把。你虽靠着最后一口气退回山门，但这一伤一吓，元气大损（寿元折损 +20 日）。躺回床上时，你忽然想起一条被你忽略了的线索。';
  } else {
    gradeKey = 'xiaxia'; gradeName = '下下 · 坠局得线'; title = '局吃了你一口，你也咬下它一块肉';
    state.stats.hp = 15; state.stats.mp = 5; state.stats.sp = 10; state.lifespanLostDays += 45;
    state.totalMinutes += 240;
    text = '非是绝地的失手，只让你吃了大亏、没要你的命——你怀里的替死木符“咔”地碎成两半，把你从鬼门关拉了回来。你在山神庙后昏睡了两个时辰（+240 分钟），寿元折损 45 日，修为气血都跌到谷底。可越是疼，记忆越是清楚：你昏死前看见的那一角真相，比十句好话都管用。';
  }

  // 线索奖惩（失败或非上上给新线索补偿）
  const newClues = [];
  if (gradeKey === 'zhongxia' || gradeKey === 'xiaping' || gradeKey === 'zhongping' || gradeKey === 'xiaxia'){
    const Tc = T.clues.filter(function(id){ return state.clues.indexOf(id) < 0; });
    const takeN = (gradeKey === 'xiaxia') ? 2 : 1;
    for (let i = 0; i < takeN && i < Tc.length; i++){ state.clues.push(Tc[i]); newClues.push(Tc[i]); }
    if (state.clues.indexOf('fail_insight') < 0){ state.clues.push('fail_insight'); newClues.push('fail_insight'); }
  }

  const rewardText = [];
  if (gradeKey === 'shangshang' || gradeKey === 'shangji'){
    const gain = gradeKey === 'shangshang' ? 40 : 18;
    const key = (state.truthId === 'jia') ? 'fu' : (state.truthId === 'yi' ? 'jian' : 'nong');
    const bk = state.baiyi[key];
    if (bk && bk.lv >= 0){
      bk.pts += gain;
      while (bk.pts >= 100 && bk.lv < 4){ bk.pts -= 100; bk.lv += 1; if (bk.lv >= 4){ bk.pts = 100; bk.certified = true; } }
      rewardText.push('案件复盘感悟：' + BAIYI_DEF.find(function(b){return b.key===key;}).name + '艺熟练度 +' + gain + '（含跨级感悟）');
    }
    state.title = (gradeKey === 'shangshang') ? '断魂执棋人' : '识局者';
    rewardText.push('获得称号：' + state.title);
    if (!state.usedTa){ state.title = '老龟失业了'; rewardText.push('全程未用推演台即破上局 → 额外获得称号「老龟失业了」！'); }
  }

  state.caseResolved = true;
  state.caseResult = { gradeName: gradeName, title: title };
  const fTime = formatTime(state.totalMinutes);
  const revealHtml = (gradeKey === 'shangshang')
    ? '<div class="dark-box" style="border-color:#8fd0a5;"><p style="color:#8fd0a5;"><b>本轮真相揭晓（第' + state.caseNum + ' 局 · 真相' + T.code + '）：' + T.titleTruth + '</b></p><p>' + T.clues.slice(0, 4).map(function(id){ return '· ' + CLUES[id].title; }).join('　') + '</p></div>'
    : '<p class="muted">系统未判你立论当场对错，结果已在行动中显现。真相仍未完全揭开——你可以继续搜证、补充证据后再次立论，或选择「重开一局新案」体验另一套真相。</p>';

  let html = '<h2>' + gradeName + '｜' + title + '</h2>' +
    '<p class="muted">施行计策：' + (strategyKey === 'jiang' ? '将计就计' : (strategyKey === 'jie' ? '借刀' : '反间联手')) +
    '　实际入阵/结算时刻：第' + fTime.day + '日 ' + fTime.shichen + ' ' + fTime.clock + '　<span class="tag ' + (inNoon ? 'warn' : 'ok') + '">' + (inNoon ? '午时阳气窗口内' : '非午时窗口（阳气强度约 ' + noonStrengthLabel(finishMin) + '）') + '</span></p>' +
    '<div class="dark-box"><p style="font-size:14px;line-height:1.95;">' + text + '</p></div>' + revealHtml;
  if (rewardText.length) html += '<h4>结算所得</h4><div class="dark-box">' + rewardText.map(function(s){ return '<p>· ' + s + '</p>'; }).join('') + '</div>';
  if (newClues.length) html += '<h4>吃亏换来的新线索</h4><div class="dark-box">' + newClues.map(function(id){ return '<p>· <b style="color:#d9b56c;">' + CLUES[id].title + '</b>：' + CLUES[id].text.slice(0, 60) + '……</p>'; }).join('') + '</div>';
  html += '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;">' +
    '<button class="btn lg" id="plotCont">继续留在本局搜证</button>' +
    '<button class="btn gold lg" id="plotNext">重开一局新案（换一套真相，保留修为与百艺）</button>' +
    '</div>';

  html += applyPlotItemSynergy(strategyKey, gradeKey);
  renderHUD();
  openModal('result', html, function(){
    document.getElementById('plotCont').addEventListener('click', function(){ closeModal(true); renderAllUI(); });
    document.getElementById('plotNext').addEventListener('click', function(){ closeModal(true); startNextCase(); });
  });
}

function startNextCase(){
  const ids = ['jia', 'yi', 'bing'].filter(function(x){ return x !== state.truthId; });
  state.truthId = ids[Math.floor(Math.random() * ids.length)]; // 下一轮必换一套真相
  state.caseNum += 1;
  state.caseResolved = false; state.caseResult = null;
  state.clues = []; state.insights = []; state.deduction = { who: '', want: '', how: '' };
  state.travel = null;
  state.totalMinutes += 3 * 1440; // 相隔三日新案又起
  state.currentNode = 'gate'; uiSelDest = 'market';
  state.stats.hp = Math.max(state.stats.hp, 80); state.stats.mp = Math.max(state.stats.mp, 75); state.stats.sp = Math.max(state.stats.sp, 70);
  player.x = SCENES.gate.spawn[0]; player.z = SCENES.gate.spawn[1];
  setMode('map');
  toast('三日后，第 ' + state.caseNum + ' 局开启：又有人给你递来了新的消息（本轮真相已重抽）。', true);
  renderAllUI();
}

/* ---------------- 残卷谜（游戏外猜谜示范） ---------------- */
function submitRiddleAnswer(ans){
  const clean = String(ans || '').trim().replace(/\s+/g, '');
  if (RIDDLE.accept.indexOf(clean) >= 0){
    state.riddleSolved = true;
    addClue('riddle_lore', '残卷谜奖励');
    if (!state.title) state.title = '尺步量山';
    toast('残卷谜解开！得背景线索与称号「尺步量山」', true);
    return true;
  }
  return false;
}

/* ---------------- 存读档（localStorage + 内存兜底 + JSON 导出） ---------------- */
const SAVE_PREFIX = 'hz_shanhe_save_';
function serializeState(){
  const copy = JSON.parse(JSON.stringify(state));
  copy.travel = null; // 行程中不存进度，保证读档状态干净
  return copy;
}
function saveGame(slot){
  if (state.travel && state.travel.running){ toast('赶路途中不可存档，请抵达或立即到达后再存'); return; }
  const str = JSON.stringify(serializeState());
  MEM_SAVES[slot] = str;
  try { localStorage.setItem(SAVE_PREFIX + slot, str); toast('已存入本地存档槽 ' + slot); }
  catch (e){ toast('已存入本次会话内存槽 ' + slot + '（浏览器限制本地存储）'); }
}
function loadGame(slot){
  let str = MEM_SAVES[slot];
  try { str = localStorage.getItem(SAVE_PREFIX + slot) || str; } catch (e) {}
  if (!str){ toast('该槽位还没有存档'); return false; }
  try {
    const parsed = JSON.parse(str);
    const base = createInitialState();
    const merged = Object.assign(base, parsed);
    merged.stats = Object.assign(base.stats, parsed.stats || {});
    merged.baiyi = Object.assign(base.baiyi, parsed.baiyi || {});
    merged.npcAtt = Object.assign(base.npcAtt, parsed.npcAtt || {});
    merged.deduction = Object.assign(base.deduction, parsed.deduction || {});
    merged.flags = Object.assign(base.flags, parsed.flags || {});
    merged.equip = Object.assign({}, base.equip, parsed.equip || {});
    merged.buffs = Object.assign({}, base.buffs, parsed.buffs || {});
    merged.bag = parsed.bag ? JSON.parse(JSON.stringify(parsed.bag)) : JSON.parse(JSON.stringify(base.bag));
    merged.money = (parsed.money !== undefined) ? parsed.money : base.money;
    merged.travel = null;
    state = merged;
    uiMods.loadPct = realLoadPct();
    if (typeof syncEquipVisuals === 'function') syncEquipVisuals();
    player.x = state.posX; player.z = state.posZ;
    if (state.trace >= 5) applyWither();
    closeModal(true);
    setMode(state.mode || 'map', { keepPos: true });
    toast('已读取存档槽 ' + slot + '（本轮真相与读档前一致）');
    return true;
  } catch (e){
    toast('读档失败：存档数据不完整');
    return false;
  }
}
function hasSave(slot){
  try { if (localStorage.getItem(SAVE_PREFIX + slot)) return true; } catch (e) {}
  return !!MEM_SAVES[slot];
}
function exportSaveJson(){
  const blob = new Blob([JSON.stringify(serializeState(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = '衡照宗存档_' + formatTime(state.totalMinutes).day + '日.json';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
}
function importSaveJsonFile(file){
  const reader = new FileReader();
  reader.onload = function(){
    try {
      MEM_SAVES[99] = String(reader.result);
      loadGame(99);
    } catch (e){ toast('文件不是有效的存档 JSON'); }
  };
  reader.readAsText(file);
}
