/* =========================================================
   v1.4 七眼合阵 · 两套主案引擎合并 · 模块 A：数据层
   1) 旧主案一「断魂涧三阴草案」（甲/乙/丙 三套真相）接入 v1.3 统一卷宗引擎：
      三格研判 + 三证据槽 + 三步定计 + 评分矩阵（每格 ≥2 条支持线索，另有误导线索）
   2) 新物品「七眼阵图」（合阵奖励）
   3) 七眼合阵：排阵三问 + 压阵镇物 + 结局数据（门槛：紫府初期 + 7 镇眼 + 七眼图残）
   ========================================================= */

Object.assign(ITEMS, {
  item_qiyanzhen: {
    name: '七眼阵图', icon: 'ico_map', cat: '奇物', w: 0.4,
    desc: '七处镇眼合阵后凝成的阵图全本。图上七点朱光彼此相连，阵心落在断魂涧石拱桥下——衡照宗山河大阵的真形，尽在此图。凭此图可号令七处镇眼灵气，宗门凭它为记功第一。'
  }
});

/* ---------------- 1. 旧主案一：接入统一卷宗引擎 ---------------- */
const V14_MAIN_ID = 'duanhun';
const V14_DEDUCT_WHO = [{ v: '', t: '— 尚未断定 —' }].concat(DEDUCT_WHO);
const V14_DEDUCT_WANT = [{ v: '', t: '— 尚未断定 —' }].concat(DEDUCT_WANT);
const V14_DEDUCT_HOW = [{ v: '', t: '— 尚未断定 —' }].concat(DEDUCT_HOW);

/* 每套真相里，每条线索支持哪一格（who/want/how 各 ≥2 条；mis 为误导线索，不计分） */
const V14_MAIN_SLOTS = {
  jia: {  // 周师兄 · 替上头挑人 · 诱入朱砂阵位收网
    who:  ['invitation_ledger', 'slip_array_pos'],
    want: ['grass_offseason', 'noon_depart'],
    how:  ['cuff_cinnabar_a', 'shop_sand_a', 'array_lockyang'],
    mis:  ['noon_warning']
  },
  yi: {   // 百草堂掌柜 · 配药炼邪丹夺气血 · 借采药名头调换药包引人入瓮
    who:  ['cuff_paper_b', 'clerk_birthday'],
    want: ['grass_offseason', 'ledger_zhou'],
    how:  ['paper_cinnabar', 'array_ink_b'],
    mis:  ['paper_clean']
  },
  bing: { // 老樵夫 · 借午时阳气祭炼古阵 · 拿草龄与午时阳气当饵
    who:  ['rusty_knife_c', 'wrong_road_c', 'noon_fisher_c'],
    want: ['noon_depart', 'noon_warning'],
    how:  ['grass_offseason', 'wood_bought_sand'],
    mis:  ['rumor_thunder']
  }
};
/* 旧真相(jia/yi/bing) ↔ 统一真凶 id（与 DEDUCT_WHO 的 v 一致） */
const V14_TRUTH_TO_WHO = { jia: 'zhou', yi: 'shop', bing: 'wood' };
const V14_WHO_TO_TRUTH = { zhou: 'jia', shop: 'yi', wood: 'bing' };

/* 三套真相的叙事文本（内情复盘 / 胜 / 败） */
const V14_MAIN_STORY = {
  jia: {
    name: '周师兄', want: 'pick', how: 'array', best: 'jiang',
    truthLine: '周师兄替上头长老挑人：借「随周师兄采药」的名头把外门弟子约进断魂涧，用锁阳困阵收在午时阳气最盛处——练气层看不见的“养人”名单，他不过是个跑腿的。',
    winText: '你没有惊动周师兄，只在午时前先一步蹲在了石拱桥东南第三块青石后。日头正中，他果然提着朱砂桶来描阵眼——你从石后走出来：「师兄好久没进涧了，这第三块青石倒记得比自家门槛还熟。」他手一抖，朱砂撒了半桶。人赃并获，锁阳阵还没合口就散了。',
    failText: '你按他说的时候进了涧，脚还没站稳，脚下朱砂圈先亮了起来——锁阳阵把你困在阳气最盛处。等你狼狈撞出来，周师兄早已把阵眼一抹，反咬你“私自入涧坏阵”。'
  },
  yi: {
    name: '百草堂掌柜', want: 'elixir', how: 'swap', best: 'lian',
    truthLine: '百草堂掌柜在包药纸折层里掺朱砂末，借“采药”名头把掺了药的引气散递给周师兄，再借他的手把外门弟子引进涧里收气血——周师兄自以为在替长老办事，其实连自己也是掌柜手里的药引。',
    winText: '你把周师兄和药铺小伙计一并请到百草堂柜前，当众拆开那叠“干干净净”的包药纸——折层里一排暗红细砂。掌柜还想嘴硬，小伙计先开了口：「上个月掌柜还托我打听周师兄生辰八字呢。」周师兄脸色一寸寸白下去。掌柜的算盘，被他自己包药的纸一层层剥开了。',
    failText: '你把矛头对准了周师兄，掌柜却在柜台后头慢条斯理地擦着算盘。等执法堂赶到，那叠掺砂的包药纸早换成了新纸——周师兄被架走时还在喊冤，真正的设局人连袖口都没脏。'
  },
  bing: {
    name: '老樵夫', want: 'yang', how: 'bait', best: 'jiang',
    truthLine: '老樵夫把催肥的三阴草与“午时阳气最盛”的俗谚当饵，引贪快的人午时进涧，自己早在涧底画好了借阳气祭炼古阵的朱砂圈——柴刀锈是装的，午时在不在场，也是装的。',
    winText: '你拎着那把“厚锈新绳”的柴刀走到柴棚前，老樵夫正蹲在门槛上晒烟叶。你把刀往地上一搁：「砍了几十年柴的人，刀锈成这样，绳倒是新的？」他眼皮一跳。你又说：「昨日午时北坡没雨，你布鞋上的黑淤，是涧底才有的。」老樵夫捏着烟袋的手慢慢垂了下去。',
    failText: '你顺着老樵夫指的方向往西北断崖追，追到日头偏西才知那是条绝路。回头再找，柴棚里的新绳柴刀早不知去向，只剩半地踩乱的朱砂圈，像在笑你。'
  }
};

/* 由旧数据（TRUTHS + CLUES）生成统一卷宗引擎的一个真凶条目 */
function v14BuildMainCulprit(truthKey){
  const T = TRUTHS[truthKey], mp = V14_MAIN_SLOTS[truthKey], st = V14_MAIN_STORY[truthKey];
  const seen = {}, clues = [];
  ['who', 'want', 'how', 'mis'].forEach(function(slot){
    (mp[slot] || []).forEach(function(id){
      if (seen[id]) return;
      const C = CLUES[id];
      if (!C) return;
      seen[id] = 1;
      clues.push({ id: id, slot: slot, src: null, title: C.title, text: C.text });
    });
  });
  // 兜底：旧真相线索里若还有没登记格子的，按 want 挂上，保证不丢线索
  (T.clues || []).forEach(function(id){
    if (seen[id] || !CLUES[id]) return;
    seen[id] = 1;
    clues.push({ id: id, slot: 'want', src: null, title: CLUES[id].title, text: CLUES[id].text });
  });
  return {
    id: V14_TRUTH_TO_WHO[truthKey], truthKey: truthKey,
    name: st.name, want: T.want, how: T.how, best: st.best,
    truthLine: st.truthLine, winText: st.winText, failText: st.failText,
    clues: clues
  };
}

function v14BuildMainCase(){
  return {
    id: V14_MAIN_ID, no: '主案一', title: '断魂涧三阴草案', realmMin: 0, realmTxt: '练气初期以上',
    place: 'gate', placeTxt: '山门 · 坊市 · 断魂涧',
    intro: '外门接连有弟子在断魂涧失踪。涧里三阴草不当季却肥绿冒尖，石拱桥下有人用朱砂描了一圈古怪阵纹，午时的涧口总传来没有闪电的闷雷。三份说法各指一人：周师兄、百草堂掌柜、老樵夫——谁在设局，图什么，用什么手法？查探验明，立三格研判、上证据槽、定计呈案。',
    clueTip: '<p class="muted" style="font-size:11px;margin:8px 0 0;line-height:1.7;">线索从「点人、点物、勘验特写」里来：山门问值守执事、坊市问药铺伙计与掌柜、断魂涧看石拱桥朱砂阵与三阴草，或与周师兄、老樵夫说话。旧卷宗的查探路数一条不变，只是如今也按「谁 · 图什么 · 手法」三格与证据槽来算。</p>',
    whoOpts: V14_DEDUCT_WHO, wantOpts: V14_DEDUCT_WANT, howOpts: V14_DEDUCT_HOW,
    culprits: [v14BuildMainCulprit('jia'), v14BuildMainCulprit('yi'), v14BuildMainCulprit('bing')],
    reward: { money: 30, ju: 20, prog: 15, items: [['fu_hushen', 1], ['dan_yangqi', 1]] },
    noonRule: true
  };
}

/* ---------------- 2. 七眼合阵：数据 ---------------- */
const V14_FINALE = {
  title: '七眼合阵 · 山河重光',
  realmMin: 2, realmTxt: '紫府初期以上',
  intro: '七处镇眼各镇一方地脉，照心壁夹层里的七眼图残补上最后一笔。七眼齐、图残在手，于照心壁前可启合阵：排定三问、选对压阵镇物，七眼同光，断魂涧古阵逆转而合。',
  questions: [
    { k: 'q1', title: '第一问 · 火镇何处', ask: '七处镇眼各镇一方。哪一处，镇的是「地火」？',
      opts: [ { v: 'yan_danxia', t: '丹霞峰 · 地火井底' }, { v: 'yan_heisong', t: '黑松林 · 老松钉' }, { v: 'yan_hantan', t: '寒潭渡 · 沉钟' } ],
      ans: 'yan_danxia', hint: '井壁火纹曾被人挪偏半寸。' },
    { k: 'q2', title: '第二问 · 残图补眼', ask: '照心壁夹层里起出的七眼图残，补的是哪一处镇眼？',
      opts: [ { v: 'yan_library', t: '藏经阁 · 照心壁' }, { v: 'yan_dizi', t: '弟子院 · 水井' }, { v: 'yan_luoyan', t: '落雁坡 · 落雁石' } ],
      ans: 'yan_library', hint: '图残既从照心壁夹层起出，缺的那一眼自然照回壁上。' },
    { k: 'q3', title: '第三问 · 阵心所在', ask: '七眼合阵，阵心当压在何处地脉交汇点上？',
      opts: [ { v: 'ravine', t: '断魂涧 · 石拱桥下古阵' }, { v: 'gate', t: '宗门山门 · 长石阶' }, { v: 'market', t: '青梧坊市 · 十字街口' } ],
      ans: 'ravine', hint: '锁阳困阵压的正是古阵旧位——那里才是七条地脉收口之处。' }
  ],
  wards: [
    { v: 'qiyan',   t: '七眼图残（照心壁夹层原图）' },
    { v: 'zhenhuo', t: '镇火铜印（丹房旧印）' },
    { v: 'hushen',  t: '朱砂护身符（符摊旧符）' }
  ],
  wardAns: 'qiyan',
  ending: [
    '你把七眼图残按在照心壁正中的凹槽里。壁上先是一静，随后七点微光自山门内外次第亮起——丹霞峰地火井、黑松林老松钉、寒潭渡沉钟、废丹房残炉、落雁坡落雁石、弟子院水井，一路连到眼前这方照心壁。',
    '七道光在壁面交汇成一线，顺地脉沉入断魂涧底。石拱桥下荒了百年的古阵轰然逆转，锁阳的煞气被一寸寸碾碎，化作温润的灵气回灌七处镇眼。涧里那圈朱砂圈自行熄了，三阴草一夜褪去催肥的青气。',
    '柳执事站在阶下，把借阅簿合上，罕见地朝你行了一礼。宗门张榜：七眼合阵，山河重光——衡照宗断了一甲子的山河大阵，今日重续。'
  ]
};
