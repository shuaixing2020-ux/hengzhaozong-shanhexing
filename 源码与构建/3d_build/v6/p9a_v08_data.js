/* =========================================================
   v0.8 可玩性优化 · 模块 A：数据层
   - 每条线索「支持哪一格（who/want/how 的哪个结论）」，含误导线索
   - 心魔假线索池（业力 ≥2 混入卷宗，自带可查破绽）
   - 同伙寻仇模板（贪心追吞 15~30 天后生成的新局）
   - 局谱（看破一门学一门）的手法定名
   ========================================================= */

/* 机缘线索支持标签：'tplId:vIdx' -> { c: [第 i 条线索的标签...], s: { 百艺key: 标签 } }
   标签形如 'who:merchant' / 'want:money' / 'how:swap'
   每个正确结论至少两条线索支持；同时埋有指向错误结论的误导标签（如 zicao:0 里 how:ambush） */
const V08_OPP_TAGS = {
  'zicao:0': {
    c: [['how:swap', 'who:merchant'], ['who:merchant', 'want:money'], ['who:merchant', 'how:ambush'], ['want:money', 'how:swap']],
    s: { jian: ['how:swap'], nong: ['how:swap'] }
  },
  'zicao:1': {
    c: [['want:honest', 'who:nobody'], ['want:honest', 'how:ward'], ['who:nobody', 'want:honest'], ['how:ward', 'want:honest']],
    s: { nong: ['want:honest', 'how:ward'], dan: ['want:honest'] }
  },
  'dongfu:0': {
    c: [['who:local', 'how:ambush', 'want:money'], ['how:ambush', 'who:local'], ['who:local', 'want:money'], ['who:local', 'how:ambush']],
    s: { fu: ['how:ambush'] }
  },
  'dongfu:1': {
    c: [['who:nobody', 'want:honest'], ['how:ward', 'want:honest'], ['who:nobody', 'how:ward'], ['who:nobody', 'want:honest']],
    s: { jian: ['who:nobody', 'want:honest'], zhen: ['how:ward'] }
  },
  'danfang:0': {
    c: [['who:introducer', 'how:drug'], ['who:introducer', 'want:essence'], ['who:introducer'], ['want:essence', 'who:introducer']],
    s: { dan: ['how:drug', 'want:essence'], nong: ['want:essence', 'how:drug'] }
  },
  'danfang:1': {
    c: [['want:honest', 'how:ward'], ['who:nobody', 'want:honest'], ['who:nobody', 'want:honest'], ['who:nobody', 'want:honest']],
    s: { dan: ['how:ward', 'want:honest'] }
  },
  'tongyin:0': {
    c: [['who:steward'], ['how:array', 'want:arraytest'], ['want:arraytest', 'who:steward'], ['want:arraytest', 'how:array']],
    s: { jian: ['who:steward'], fu: ['how:array', 'want:arraytest'] }
  },
  'tongyin:1': {
    c: [['who:nobody', 'want:honest'], ['how:ward'], ['how:ward', 'want:honest'], ['who:nobody', 'how:ward']],
    s: { fu: ['how:ward'] }
  },
  'guangben:0': {
    c: [['who:merchant', 'how:ambush'], ['who:merchant', 'want:money'], ['how:ambush', 'want:money'], ['how:ambush', 'how:array']],
    s: { zhen: ['how:ambush'] }
  },
  'guangben:1': {
    c: [['who:nobody', 'how:ward'], ['want:honest', 'who:nobody'], ['want:honest', 'how:ward']],
    s: { jian: ['how:ward', 'who:nobody'] }
  },
  'lingtian:0': {
    c: [['how:drug', 'who:steward'], ['how:drug', 'want:essence'], ['who:steward', 'want:essence'], ['who:steward', 'how:drug']],
    s: { nong: ['how:drug', 'want:essence'], dan: ['how:drug'] }
  },
  'lingtian:1': {
    c: [['want:honest', 'how:ward'], ['who:nobody', 'want:honest'], ['who:nobody', 'how:ward']],
    s: { nong: ['want:honest', 'how:ward'] }
  },
  'shishu:0': {
    c: [['who:steward', 'want:arraytest'], ['how:array', 'want:arraytest'], ['who:steward', 'how:array'], ['who:steward', 'want:arraytest', 'how:array']],
    s: { fu: ['how:array'] }
  },
  'shishu:1': {
    c: [['who:nobody', 'want:honest'], ['how:ward', 'who:nobody'], ['how:ward', 'want:honest']],
    s: { jian: ['who:nobody', 'how:ward'] }
  },
  'heishu:0': {
    c: [['how:swap', 'who:merchant', 'want:money'], ['how:swap', 'want:money'], ['who:merchant', 'want:money']],
    s: { jian: ['how:swap', 'who:merchant'], fu: ['how:swap'] }
  },
  'heishu:1': {
    c: [['who:nobody', 'want:honest', 'how:ward'], ['want:honest', 'how:ward'], ['who:nobody', 'want:honest']],
    s: { jian: ['want:honest'], fu: ['how:ward'] }
  },
  /* 同伙寻仇（贪心追吞的后续） */
  'fuchou:0': {
    c: [['who:local'], ['who:local', 'want:money'], ['who:local', 'want:money'], ['how:ambush', 'who:local']],
    s: { jian: ['who:local'], fu: ['how:ambush'] }
  }
};

/* 主案（断魂涧）线索支持标签：clueId -> ['who:zhou', 'how:array', ...]
   三位真凶（周师兄/掌柜/老樵夫）各有一套支持线索；同时保留指向他人的误导标签 */
const V08_MAIN_TAGS = {
  grass_offseason: ['want:pick', 'want:elixir', 'how:bait'],
  invitation_ledger: ['who:zhou', 'want:pick'],
  noon_depart: ['want:pick', 'how:array', 'want:yang'],
  noon_warning: ['how:array', 'want:yang'],
  cuff_cinnabar_a: ['who:zhou', 'how:array'],
  slip_array_pos: ['who:zhou', 'how:array'],
  shop_sand_a: ['who:zhou'],
  array_lockyang: ['how:array', 'who:zhou'],
  cuff_paper_b: ['who:shop', 'how:swap'],
  paper_cinnabar: ['who:shop', 'how:swap'],
  clerk_birthday: ['who:shop', 'want:elixir'],
  ledger_zhou: ['who:shop', 'want:elixir', 'how:swap'],
  array_ink_b: ['how:swap', 'who:shop'],
  rusty_knife_c: ['who:wood'],
  wrong_road_c: ['who:wood'],
  noon_fisher_c: ['who:wood', 'want:yang', 'how:bait'],
  wood_bought_sand: ['who:wood', 'want:yang', 'how:bait'],
  paper_clean: ['who:shop'],
  basket_clue: [],
  rumor_thunder: [],
  riddle_lore: ['want:yang'],
  fail_insight: []
};

/* 心魔假线索（业力 ≥2 时混入卷宗）：话里自带可查的破绽，选它上槽不算证据 */
const V08_FAKE_CLUES = [
  '【耳边低语】有人在你耳边说：“那卖货的其实是冲着自家师兄来的，跟你无冤无仇。”——可你分明记得那人一口一个“小友”，还准确报出了你腰间玉牌的编号：他怎么先认出你的？',
  '【门缝纸条】不知谁塞进门缝一张纸条：“此人清白，街坊可作保，从没设过局。”——可你想起昨日茶摊伙计刚说过，这半个月来打听这条风声的外门弟子，尽是从同一条巷子出来时脸色蜡黄。',
  '【梦里一句】夜里打坐时你恍惚听见有人念叨：“那批货是公库正经出库的，有账可查。”——可你查过公库的出入簿，那几天根本没有一笔对得上的押运记录。',
  '【路人一句】街上一个陌生面孔低声说：“你查的这些都没用，真正做局的是个外乡过路的，早走了。”——可你回头再看，那人脚下的布鞋沾的，正是这山里独有的红泥。'
];

/* 局谱：五种手法的定名、说明与破绽（识得之后才在局谱里显出来） */
const V08_JUP_HOWS = [
  { k: 'array', name: '阵局圈套', desc: '借时辰、方位与阵眼，引你自己走进去当阵眼。', flaw: '凡提“必须某时辰、独自、推第几扇门”的，十有八九是拿你填阵眼。' },
  { k: 'drug', name: '药饵毒局', desc: '丹方药饵里混着虎狼之性，逆乱你的经脉再收网。', flaw: '免费递到嘴边、只催你快点服下的丹方——先查君臣佐使缺不缺护心引。' },
  { k: 'ambush', name: '伏杀截道', desc: '诱到荒僻处，图穷匕见。', flaw: '怕你叫人、只许独往、一路有人盯梢——先看退路，再看财。' },
  { k: 'swap', name: '掉包骗局', desc: '明面给甜头，暗里掉包或先骗你的定钱。', flaw: '不让你验货、只催先交定钱的，货多半经不起第二眼。' },
  { k: 'ward', name: '守禁自守（未必是局）', desc: '只靠禁制自守，或一手交钱一手交货——未必是局。', flaw: '肯让你验货、账目分明、有凭有据的，反而可能是真机缘。' }
];

/* 养伤天数（代价打在真正的时钟上：两年大限比寿元更紧） */
const V08_INJURY_DAYS = { zhongxia: 15, xiaping: 45, xiaxia: 90 };

/* 同伙寻仇模板：贪心追吞后 15~30 日，同伙寻上门 */
OPP_TEMPLATES.push({
  tplId: 'fuchou', title: '★ 同伙寻仇：有人摸上门来“分账”', tag: '寻仇', region: 'market', regionTxt: '坊市', costBuy: 0,
  introBase: '你在坊市口被一个瘦得像竹竿的汉子拦住。他压着嗓子、皮笑肉不笑：“兄弟，前阵子那笔‘买卖’，你吞得太干净了。那局里有我一份力气，五成资粮你得分我一半——不然我就去执法堂递张状纸，说你私设赌局害命。”他自称是当初那位设局人跑腿的同伙。',
  variants: [
    {
      who: 'local', whoName: '同伙假扮的散修（约你后巷私了，实则埋伏劫杀）', want: 'money', how: 'ambush', bestStrategy: 'jie', difficulty: 40, pool: 88,
      look: '这汉子嘴上说着“讲理”，眼睛却一直往你腰间的储物袋上瞟；他说“去后巷土地庙里私下说”，脚下却一直往没人的死胡同方向带；袖口里露着半截磨得发亮的短棍。',
      clues: [
        '你留意他说话时舌头有点打结——不是紧张，是酒还没醒；一个真来“讲理分账”的人，不会先把脑子喝钝。',
        '巷口卖灯盏的阿婆小声拆台：“这人上个月还跟那个卖假芝的一起蹲过后巷——他们是一伙的，你别跟他去没人的地方。”',
        '你把话头绕回“那局”，他连池子的数目和设局的手法都说错——他根本只知道那笔资粮是成袋的，不知道从哪儿来的。',
        '他腰间别着一根削尖的短棍，棍头有新鲜的血渍——分明是刚动过手的人，不是刚来讨过账的人。'
      ],
      skillClue: { jian: '鉴人知物：此人鞋底沾着坊市北巷的黑泥，袖里短棍木纹新劈，分明是常走夜路劫道的散修，哪来的同伙分红。', fu: '符道直觉：他袖口里贴着半张刚画的传讯符——正一路给同伙报你的位置，把后巷路口都堵上了。' },
      taHint: '“来分账的，会先让你觉得欠他；来要命的，会让你觉得他还讲理。”老龟慢吞吞道，“他说去后巷——你偏要闹到人多的地方，看谁先慌。”',
      winText: '你不上套，反而扯着嗓子在坊市口当众喊了一句：“好说好说，先把那局里你怎么动的手说出来，街坊们都听听！”那瘦子脸都绿了，扭头就想走。你早一步掏出传讯符喊来当值执法堂，在众目睽睽之下把他拿了个正着。从他怀里搜出来的赃物，正是当初那局里没来得及卷走的私房——这回连本带利归了你。',
      directTrapText: '你跟着他走进后巷，才拐过土地庙的拐角，脑后便挨了一记闷棍！等你醒来，怀里的灵钱袋被翻了个底朝天，后腰还被人踹了两脚。那瘦子早没了影——这世上哪有什么“同伙分红”，只有闻着味儿追上来的野狗。',
      winLootMoney: 26, winLootItems: [['item_pouch', 1], ['mat_cinnabar', 2]]
    }
  ]
});
