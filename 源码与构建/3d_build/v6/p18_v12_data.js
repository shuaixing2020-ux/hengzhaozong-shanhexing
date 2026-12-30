/* =========================================================
   v1.2 筑基 · 紫府 · 金丹 扩容 · 模块 A：数据层
   1) 新地点：藏经阁（library）、丹霞峰（danxia）+ 7 条新路线
   2) 新物品：凝元丹（筑基助修丹）、金髓（紫府圆满冲金丹的结丹灵物）
   3) 新机缘模板 3 个（高阶：筑基以上优先抽），每模板 2 套内情（局 / 真）+ 证据上槽标签
   ========================================================= */

/* ---------------- 1. 新地点与新路线 ---------------- */
Object.assign(NODES, {
  library: {
    key: 'library', name: '藏经阁',
    sub: '衡照宗后山 · 三层书楼与照心壁',
    desc: '后山竹海里的三层藏经楼。柳执事管着借阅簿，楼前一方照心壁能照出修士的自欺；筑基之后的功法传承与护道阵图，都要来此借阅。'
  },
  danxia: {
    key: 'danxia', name: '丹霞峰',
    sub: '赤壁丹房 · 地火井与金髓崖',
    desc: '赤红丹霞崖壁围出的一处地火口。丹房在此开炉，地火井终年不熄；崖壁背阴处偶有金髓芝，是紫府圆满冲金丹的结丹灵物。'
  }
});

Object.assign(ROUTES, {
  'gate-library':   { key: 'gate-library',   a: 'gate',   b: 'library', dist: 70,  terrainType: '山径', terrainMod: -0.30, desc: '绕后山竹林的一段青石小径，阶上有青苔' },
  'market-library': { key: 'market-library', a: 'market', b: 'library', dist: 90,  terrainType: '山道', terrainMod: -0.15, desc: '从坊市尽头穿过竹海，路上常有抄经人往来' },
  'ravine-library': { key: 'ravine-library', a: 'ravine', b: 'library', dist: 130, terrainType: '山野', terrainMod: -0.30, desc: '沿涧出沟再翻一道后山梁，林深难走' },
  'gate-danxia':    { key: 'gate-danxia',    a: 'gate',   b: 'danxia',  dist: 85,  terrainType: '山径', terrainMod: -0.30, desc: '自山门西侧下崖，赤石渐多的一条山径' },
  'market-danxia':  { key: 'market-danxia',  a: 'market', b: 'danxia',  dist: 80,  terrainType: '山道', terrainMod: -0.15, desc: '坊市往西的运炭大道，道旁堆着赭红色的炉渣' },
  'ravine-danxia':  { key: 'ravine-danxia',  a: 'ravine', b: 'danxia',  dist: 115, terrainType: '山野', terrainMod: -0.30, desc: '自涧北翻红石坡，一路热风扑面' },
  'library-danxia': { key: 'library-danxia', a: 'library', b: 'danxia', dist: 100, terrainType: '山径', terrainMod: -0.30, desc: '后山竹海与赤壁之间的一条夹谷小径，时而见丹房排烟' }
});

/* ---------------- 2. 新物品 ---------------- */
Object.assign(ITEMS, {
  dan_ningyuan: {
    name: '凝元丹', icon: 'ico_pill_gold', cat: '丹药', w: 0.3,
    desc: '丹霞峰地火井前、赤铜丹炉里炼出的筑基丹丸。丹纹沉金、入口先苦后甘：服后筑基/紫府修为进度 +12%（金丹期药力减半）、清修资粮 +10。亦是「地火开炉」一关的凭信。'
  },
  item_jinsui: {
    name: '金髓', icon: 'ico_jade', cat: '灵物', w: 0.2,
    desc: '金髓芝芝肉里凝出的一段金色髓脉，入手微温、细看有金丝般的纹在里头缓缓游走。紫府圆满冲金丹时须以此作结丹灵物（结丹大劫自会耗去一份）；差一份，便差一世的道。'
  }
});

/* ---------------- 3. 新机缘模板（筑基以上高阶） ---------------- */
const V12_HI_TPL_IDS = ['jinsui', 'cangjing', 'shihuo'];

OPP_TEMPLATES.push(
  /* ---------- 丹霞峰：崖壁上的“金髓芝” ---------- */
  {
    tplId: 'jinsui', title: '丹霞崖壁的“金髓芝”', tag: '丹霞风声', region: 'danxia', regionTxt: '丹霞峰', costBuy: 0,
    introBase: '丹霞峰赤壁下，一个背着药篓、裤脚沾满赤泥的散修拦住你，说他在崖壁背阴的裂缝里发现一株“金髓芝”——芝盖纹路像流动的金丝，正是紫府圆满冲金丹的结丹灵物。他自己破不开崖上那点禁制，愿把“藏宝位置”卖给你，只收三十枚灵钱。',
    variants: [
      {
        who: 'local', whoName: '蹲守崖下的采药散修（拿假金髓芝卖“藏宝位置”，引你攀崖绝壁）', want: 'essence', how: 'ambush', bestStrategy: 'jie', difficulty: 49, pool: 148,
        look: '他药篓里插着半截折断的粗绳，指甲缝里嵌着赤红石粉，腰间别着一把没有开刃的铁凿；说“崖缝里那株我亲眼看过三回”，却始终不肯先说清崖缝在哪个方位。',
        clues: [
          '你把那截当样子的“金髓芝须”凑到鼻尖：金丝纹浮在表皮，掰开断面只是普通赤芝拿金粉浆糊过的芯——崖壁上真正的金髓芝，金丝是长在肉里的。',
          '你绕到崖下僻静处，见他腰后铁凿的木柄缠着新换的麻绳，绳头是被利刃一刀割断的齐口——那不是采药用的绳，是吊人下崖用的绳。',
          '崖边铁链上的锈迹半截被人刻意擦亮了，链环上还挂着一小撮刚扯下的青布布丝——前几日已有人在这里“失足”。',
          '他一个劲儿催你“趁午时崖壁背阴、热气散得快”下崖——可丹霞峰的老采药人都知道，午时崖壁背阴处恰恰是地火返潮最凶的时候。'
        ],
        skillClue: { nong: '灵植辨性：金丝浮在表层不入芝肉，是普通赤芝拿金粉浆刷出来的“假金髓芝”；真芝切面有金纹如髓脉游走。', fu: '符道感应：崖缝“禁制”那几道朱砂印是近三日才描上的，砂线边缘还渗着湿气——是画给活人看的假阵。' },
        taHint: '“卖藏宝位置的，十个里有九个是在卖你那个位置。”老龟慢吞吞道，“他没说清崖缝在哪，倒先说清了收你多少钱。”',
        winText: '你佯装动心，只推说自己恐高，愿出钱请个“帮手”同行。他闻声便引出两个早等在崖下的同伙，却不知你早把一纸“崖边有人设伏”的消息递去了丹房。丹霞峰巡崖的老火工带人堵在崖下，三人在石罅里藏的药篓被整个端了——里头除了金粉赤芝，还有前几个被骗弟子没来得及带走的储物袋。丹房按规矩分了你一份，一株真正风干的金髓芝竟也在里头。',
        directTrapText: '你把三十枚灵钱递过去，他热情地引你攀到崖腰的裂口处，说“芝就在缝里，伸手便是”。你刚探身进去，脚下石片忽然一松！等你抓着铁链荡回崖边，药篓与灵钱袋早被人卷走，腰间还多了一道深可见骨的血口子。',
        winLootMoney: 36, winLootItems: [['item_jinsui', 1], ['mat_cinnabar', 2]],
        _tags: { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:essence'], ['who:local', 'want:essence'], ['how:ambush', 'want:arraytest']], s: { nong: ['who:local', 'how:ambush'], fu: ['how:ambush'] } }
      },
      {
        who: 'nobody', whoName: '崖缝里真有一株金髓芝（守崖古禁自守，无主遗泽）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 46, pool: 128,
        look: '那散修指着崖腰一处不起眼的石缝，缝口苔藓上果然有一线极细的金色反光；他不敢再近，只远远道：“我上去过三步，被一股劲风推了下来，不是我的缘法。”',
        clues: [
          '你顺着石缝望去：苔藓下露出一角芝盖，金丝纹是从芝肉里透出来的，日光一晃，纹路竟像活的——不是金粉能刷出来的样子。',
          '石缝两侧的岩壁上有两道陈年刻痕，风化成灰白，依稀是旧时修者留的“护芝禁”符脚，法力早散了大半。',
          '崖下石缝里卡着一只旧药篓，篓底的编号是几十年前的旧制，早被水汽泡烂——这株芝当年就有人见过，只是没带走。',
          '你捡了块石子试着往缝里一抛：石子将到缝口时被一股柔风轻轻推偏，力道不大，像是残禁只余“送客”的一口气。'
        ],
        skillClue: { nong: '灵植辨性：芝肉金纹入骨、切面有髓脉般的游丝——这正是结丹灵物“金髓芝”的真品。', zhen: '阵法直觉：缝口的残禁只守不杀，年久力衰，顺着它的呼吸进退，取芝不难。' },
        taHint: '“真有宝贝的地方，守门的往往只剩一口气。”老龟慢慢道，“它推过你一把，是让你知道它还在；你要懂它的规矩。”',
        winText: '你依着缝口残禁的呼吸节律，趁它“送客”的那口气刚过的刹那探手入缝，以玉铲连根起出那株金髓芝，又照老规矩在缝底压了两枚灵钱作“买路钱”。残禁微微震了一下，终是没再拦你——无主的天地遗泽，被你不贪不抢、恭恭敬敬地请了出来。',
        directTrapText: '你不信邪，伸手就去揪那株芝。缝口柔风骤然转劲，一股无形之气把你整个人推得倒飞出去，后背撞在崖壁上。等你爬起来，石缝里只剩两根扯断的芝须——真正的金髓还在里头，你却再不敢硬伸手了。',
        winLootMoney: 20, winLootItems: [['item_jinsui', 1], ['dan_ningyuan', 1]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { nong: ['want:honest', 'how:ward'], zhen: ['how:ward', 'who:nobody'] } }
      }
    ]
  },

  /* ---------- 藏经阁：流出的《结丹真解》抄本 ---------- */
  {
    tplId: 'cangjing', title: '藏经阁流出的“结丹真解”抄本', tag: '藏经阁风声', region: 'library', regionTxt: '藏经阁', costBuy: 0,
    introBase: '藏经阁外石阶下，一个抱着蓝布包袱的中年文士拦住你，压低声音说：他花了大价钱从阁里抄出一卷《结丹真解》，只因家中急用钱，愿以四十枚灵钱转手。“照着修，紫府可望，金丹可期。”包裹一角露出半截朱丝栏的旧纸。',
    variants: [
      {
        who: 'merchant', whoName: '专贩假抄本的“书客”（拿新纸做旧、照帖描出的假真解，图你灵钱）', want: 'money', how: 'swap', bestStrategy: 'jiang', difficulty: 46, pool: 132,
        look: '他把包袱掀开一角给你看，朱丝栏的纸色微黄，字迹端端正正；可蓝布包角却蹭得油亮，像是书铺里摆久了的样子，不像有人贴身珍藏。',
        clues: [
          '你接过抄本翻了翻：纸是新的竹纸，黄得均匀——是拿茶水匀匀染的，纸背连一处旧蛀孔都没有。',
          '“真解”里把结丹火候写得头头是道，可“开炉”那一节竟写着“以凡火三日可成”——丹房烧了一辈子火的老丹工听见都要笑出声。',
          '他袖口沾着书铺裁纸的蓝靛，指甲缝里是浆糊的糨子味儿，不是执笔抄经人的墨香。',
          '你问“抄本出阁”的规矩，他答得含糊：“柳先生睁一只眼闭一只眼。”——守阁的柳执事向来最恨私抄外传，这谎编得连门都没圆。'
        ],
        skillClue: { jian: '鉴宝眼力：纸是近年的竹纸染了茶色；字迹端正却行笔发飘——是照着字帖一撇一捺描出来的。', fu: '符道感应：书页夹缝里没有藏经阁“护经符印”的朱砂残痕——这卷东西从未进过阁。' },
        taHint: '“真经不怕问出处。”老龟说，“你问他一句‘阁里哪位先生过目盖过印’，看他答不答得圆。”',
        winText: '你不急不恼，只当着他的面把抄本翻到“开炉”那页，提高了声音念给石阶上歇脚的人听。哄笑刚起，巡经的阁中弟子已经循声赶到——私贩假真解，正撞在藏经阁的枪口上。书客被押走时，包袱里还没卖完的抄本连同旁人寄卖的一份旧手记一并充了公，阁里按规矩分了你一份“举发之赏”，那几枚凝元丹也顺理成章落进了你腰包。',
        directTrapText: '你爽快付了四十枚灵钱，回家点上灯细读。读到第三页才觉出不对：什么结丹真解，全是把坊间道听途说的东西编排成句。你照着调息了半宿，丹田里反倒一阵刺疼，白耗了一日寿元。',
        winLootMoney: 30, winLootItems: [['dan_ningyuan', 2], ['mat_paper', 2]],
        _tags: { c: [['who:merchant', 'how:swap'], ['how:swap', 'want:money'], ['who:merchant', 'want:money'], ['who:steward', 'how:swap']], s: { jian: ['how:swap'], fu: ['how:swap', 'who:merchant'] } }
      },
      {
        who: 'nobody', whoName: '早年散落民间的结丹手记（一份旧抄，无主之物）', want: 'honest', how: 'ward', bestStrategy: 'jie', difficulty: 42, pool: 114,
        look: '他解开包袱给你看内页：纸已经发脆，边角起了毛，朱丝栏歪歪扭扭像是手画的；他道“这是我家老辈从阁里抄出来的旧物，如今等钱给老母抓药”，说得有些局促。',
        clues: [
          '抄本用的竹纸已经发脆，纸背还留着旧蛀孔；朱丝栏是手画的，墨色沉进纸里——少说也沤了上百年。',
          '书页边角被人摩挲得起了毛，折页的记号停在“火候将至”那一节——曾经的主人想必翻到过这里。',
          '里头的结丹火候写得极笃实，连“地火返潮时不可开炉”这样的老规矩都有——不像坊间那些张口就来的“三日可成”。',
          '你把抄本带到丹霞峰，火工长老只翻了两页便道：“这是很久以前一脉散修弟子的手笔，不是阁里正藏的，倒比正藏更不藏私。”'
        ],
        skillClue: { jian: '鉴宝眼力：竹纸年份、墨色与朱丝栏的画法都对得上旧制，不是新抄做旧——内容虽残，却是真东西。', dan: '丹道眼力：书里的火候节次与丹霞峰老丹师口传的规矩暗合——这手记绝非胡编。' },
        taHint: '“真正的手记都舍不得写得花哨。”老龟道，“他要是肯让你逐页翻、肯跟你对一句火候，多半不是骗你的。”',
        winText: '你没有把他当骗子，按公道价付了钱，又多添了几枚，把旧手记认认真真读了三夜。有些关窍是从阁里旧藏摘的，有些是散修一脉自己的心得，正合你此刻之用——顺带还从书页夹层里抖落了一枚他自家老辈留下的凝元丹。',
        directTrapText: '你以四十枚灵钱买下，细细读了三夜，从残卷里省出几处关窍——这回真是撞上文墨缘了。',
        winLootMoney: 8, winLootItems: [['dan_ningyuan', 1], ['mat_paper', 3]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'who:nobody'], ['want:honest', 'how:ward'], ['how:ward', 'want:honest']], s: { jian: ['how:ward', 'want:honest'], dan: ['want:honest', 'how:ward'] } }
      }
    ]
  },

  /* ---------- 丹霞峰：丹房高价招“试火徒” ---------- */
  {
    tplId: 'shihuo', title: '丹房高价招“试火徒”', tag: '丹房告示', region: 'danxia', regionTxt: '丹霞峰', costBuy: 0,
    introBase: '丹霞峰丹房门前贴了张新告示：“地火返潮，急招试火徒两名，日给灵钱二十，三月期满另赠凝元丹。”告示下立着个提笔的丹房小执事，见你在看，笑着招手：“身子结实就成，活儿不重，只是坐在炉前添火。”',
    variants: [
      {
        who: 'steward', whoName: '丹房外院小执事（拿活人试地火返潮，填炉前“火口位”）', want: 'arraytest', how: 'array', bestStrategy: 'jie', difficulty: 48, pool: 140,
        look: '告示纸新墨未干，落款是“丹房外院”四个小字，却没盖火工长老的火纹铜印；小执事提笔的手很稳，眼睛却只往你下盘打量。',
        clues: [
          '告示落款处是“丹房外院”，却没有火工长老的火纹铜印——丹房里真正的试火告示，向来要过长老验印编号才贴得出来。',
          '你侧身往丹房后院一瞧：炉前东南角那张蒲团下，画着一圈极淡的朱砂“引火纹”，大小正够一个人盘腿坐上七日。',
          '门边老火工欲言又止，末了只低声说：“这三月已经招了两批了。头一批的铺盖卷还堆在柴房里，人没回来。”',
          '小执事嘴上说“坐着添火就行”，眼睛却一个劲儿往你脚上瞟——他打量的是你的下盘稳不稳、能不能在炉前坐足七日七夜。'
        ],
        skillClue: { fu: '符道感应：蒲团下那圈引火纹是“以人为引”的试火小阵，地火一返潮，便从坐上之人的经脉里抽走阳气去抵炉火。', dan: '丹道推演：地火返潮时要拿活人阳气“垫口”，这是丹房早年被禁绝的旧法——难怪不敢盖长老的印。' },
        taHint: '“日给二十枚灵钱，还要坐足三个月。”老龟慢道，“你算算：是不想让人回来，才把价开得这么高。”',
        winText: '你没有当场撕破脸，只笑着应下，回头把那张告示拓成样，揣着去寻火工长老，说想当面谢过这位小执事的“看重”。长老看见拓样上那个没盖自己火纹铜印的落款，脸色当场沉了下去——小执事揣着重金私招“试火徒”、拿活人填炉的事被抖了个干净。炉前那圈朱砂引火纹被长老亲手铲去，小执事被押去思过崖面壁，长老赔罪的礼单也厚：凝元丹与丹房存下的好料一样不少。',
        directTrapText: '你依言在炉前蒲团上坐了。头两日只觉得炉火烤得人暖烘烘，第三日夜里地火忽然返潮，炉膛里一股暗红热流顺着脚底往经脉里钻，直往丹田里烧——你像被抽空了似的软倒在地。等再睁眼，人已躺在柴房，告示下的小执事早换了第二个“试火徒”，你的三月灵钱一个也没见着。',
        winLootMoney: 28, winLootItems: [['dan_ningyuan', 2], ['mat_cinnabar', 1]],
        _tags: { c: [['who:steward'], ['how:array', 'want:arraytest'], ['who:steward', 'want:arraytest'], ['want:arraytest', 'how:array', 'want:essence']], s: { fu: ['how:array', 'want:arraytest'], dan: ['want:arraytest', 'how:array'] } }
      },
      {
        who: 'nobody', whoName: '货真价实的试火招工（丹房缺人手看火候，酬劳照给不坑人）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 43, pool: 106,
        look: '告示落款处端端正正盖着火工长老的火纹铜印，印泥朱色沉稳；小执事问一句答一句，还主动说起“签了契也随时能退”。',
        clues: [
          '告示落款盖着火工长老的火纹铜印，印色沉稳、编号清楚——丹房里盖过印的告示，过一旬还要收回存档。',
          '你往院里张望：炉前蒲团铺得厚实，旁边摆着一碗解暑的草药汤——试火要坐足七日，丹房给备汤水是几十年的老例。',
          '门边老火工笑着说：“试火是苦差，可也真有出息——好些个筑基的前辈当年就在这炉前坐过。”',
          '你问起身子不适可否退出，小执事答得痛快：“签了契也还可以退，只是领不满三月的丹药罢了。”——坑人的买卖，哪会把退路自己写给你。'
        ],
        skillClue: { dan: '丹道眼力：告示所写地火返潮“七日一候”，与丹霞峰地火井的旧例分毫不差——是真试火，不是拿人填炉。', fu: '符道感应：院里炉前蒲团下只有寻常的红锈灰，并无朱砂阵纹。' },
        taHint: '“真招工的手续全，假招工的价开得高。”老龟道，“你问一句‘签了契能不能退’，真的那个答得最痛快。”',
        winText: '你规规矩矩去签了试火的契。在炉前坐了七日，学会了看地火返潮的“脸色”与开炉合炉的火候——这份见识别处求都求不来。期满那天，小执事如约送来灵钱与凝元丹，还多添了一句：“往后丹房缺人手，还寻你。”',
        directTrapText: '你应了这份差事，老老实实坐了七日炉前。累是累，但灵钱与丹药如数到手，连地火火候的门道也摸清了。',
        winLootMoney: 24, winLootItems: [['dan_ningyuan', 1], ['mat_cinnabar', 2]],
        _tags: { c: [['who:nobody', 'how:ward'], ['want:honest', 'how:ward'], ['want:honest', 'who:nobody'], ['how:ward', 'want:honest']], s: { dan: ['want:honest', 'how:ward'], fu: ['how:ward'] } }
      }
    ]
  }
);

/* ---------------- 4. 证据上槽标签（新模板；口径同 V08_OPP_TAGS） ---------------- */
Object.assign(V08_OPP_TAGS, {
  'jinsui:0': { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:essence'], ['who:local', 'want:essence'], ['how:ambush', 'want:arraytest']], s: { nong: ['who:local', 'how:ambush'], fu: ['how:ambush'] } },
  'jinsui:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { nong: ['want:honest', 'how:ward'], zhen: ['how:ward', 'who:nobody'] } },
  'cangjing:0': { c: [['who:merchant', 'how:swap'], ['how:swap', 'want:money'], ['who:merchant', 'want:money'], ['who:steward', 'how:swap']], s: { jian: ['how:swap'], fu: ['how:swap', 'who:merchant'] } },
  'cangjing:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'who:nobody'], ['want:honest', 'how:ward'], ['how:ward', 'want:honest']], s: { jian: ['how:ward', 'want:honest'], dan: ['want:honest', 'how:ward'] } },
  'shihuo:0': { c: [['who:steward'], ['how:array', 'want:arraytest'], ['who:steward', 'want:arraytest'], ['want:arraytest', 'how:array', 'want:essence']], s: { fu: ['how:array', 'want:arraytest'], dan: ['want:arraytest', 'how:array'] } },
  'shihuo:1': { c: [['who:nobody', 'how:ward'], ['want:honest', 'how:ward'], ['want:honest', 'who:nobody'], ['how:ward', 'want:honest']], s: { dan: ['want:honest', 'how:ward'], fu: ['how:ward'] } }
});
