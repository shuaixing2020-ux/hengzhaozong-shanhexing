/* =========================================================
   v1.3 野境 · 人物志 · 七处镇眼 · 模块 A：数据层
   1) 5 个新地点：外门弟子院 dizi / 黑松林 heisong / 落雁坡 luoyan / 寒潭渡 hantan / 后山废丹房 feidan
   2) 14 条新路线（路网共 24 条）+ 野境外景时辰天象加成表 + 迷路节点表
   3) 9 个新物品
   4) 9 位新人物（人情 trust 0–3：只认一种投喂）+ 行踪表
   5) 两桩新主案（地火返潮 / 照心壁不照人），各 3 套内鬼真相、每套 7 条可查线索（≥2 条支持每格）
   6) 4 个新机缘模板（共 15 模板 31 变体）与证据上槽标签
   7) 七处镇眼线索表
   ========================================================= */

/* ---------------- 1. 新地点（5） ---------------- */
Object.assign(NODES, {
  dizi: {
    key: 'dizi', name: '外门弟子院',
    sub: '青石院坪 · 通铺厢房与水井',
    desc: '外门弟子起居的院落。晾衣绳上挂着洗旧的青布袍，水井边总有人嚼舌根——要打听谁近来不对劲，来这里准没错。'
  },
  heisong: {
    key: 'heisong', name: '黑松林',
    sub: '后山北坡 · 雾带、老松钉与守林哑婆',
    desc: '后山北坡一片遮天蔽日的黑松林。林间终年浮着湿雾，老松根下长着百年茯苓；据说有个不会说话的守林婆，谁动了林子里的东西她都知道。'
  },
  luoyan: {
    key: 'luoyan', name: '落雁坡',
    sub: '东崖风口 · 猎户老聂与落雁石',
    desc: '东崖收口的一处草坡，风大得能把雁阵压下来。坡上立着一块被箭射得坑坑洼洼的落雁石，猎户老聂常年在这儿下套。'
  },
  hantan: {
    key: 'hantan', name: '寒潭渡',
    sub: '山南水渡 · 沉钟与渔火',
    desc: '山南的寒潭渡口，水色墨绿，终年不起大浪。潭心沉着一口不知年代的旧钟，船娘阿湄撑着一条乌篷船，渡人，也渡别人的消息。'
  },
  feidan: {
    key: 'feidan', name: '后山废丹房',
    sub: '荒废炉址 · 余烬不冷与半聋老头',
    desc: '许多年前出过一回炉祸的废丹房。丹炉塌了半边，炉膛里的余烬却像还没冷透；一个半聋的老头守在这里，说什么也不肯挪窝。'
  }
});

/* ---------------- 2. 新路线（14 条） ---------------- */
Object.assign(ROUTES, {
  'gate-dizi':     { key: 'gate-dizi',     a: 'gate',    b: 'dizi',    dist: 40, terrainType: '石阶', terrainMod: -0.10, desc: '山门西侧一段平缓石阶，弟子们每日往返踩得发亮' },
  'market-dizi':   { key: 'market-dizi',   a: 'market',  b: 'dizi',    dist: 30, terrainType: '石板', terrainMod: -0.05, desc: '坊市后巷直通的石板路，饭点儿尽是人' },
  'ravine-dizi':   { key: 'ravine-dizi',   a: 'ravine',  b: 'dizi',    dist: 56, terrainType: '山野', terrainMod: -0.30, desc: '自断魂涧口翻回院墙外的一条土坡' },
  'library-dizi':  { key: 'library-dizi',  a: 'library', b: 'dizi',    dist: 48, terrainType: '山径', terrainMod: -0.25, desc: '藏经阁后竹林下到弟子院的一段青苔小径' },
  'gate-heisong':  { key: 'gate-heisong',  a: 'gate',    b: 'heisong', dist: 62, terrainType: '山林', terrainMod: -0.35, desc: '山门北坡入林，越走越暗，松针没脚' },
  'ravine-heisong':{ key: 'ravine-heisong',a: 'ravine',  b: 'heisong', dist: 88, terrainType: '山野', terrainMod: -0.35, desc: '沿涧北阴坡钻进黑松林，雾从脚底往上升' },
  'danxia-heisong':{ key: 'danxia-heisong',a: 'danxia',  b: 'heisong', dist: 84, terrainType: '山野', terrainMod: -0.35, desc: '赤石坡后一片低洼松林，脚下半是烂泥' },
  'gate-luoyan':   { key: 'gate-luoyan',   a: 'gate',    b: 'luoyan',  dist: 72, terrainType: '山道', terrainMod: -0.20, desc: '山门东崖一路拔高的风口道，帽子都戴不稳' },
  'ravine-luoyan': { key: 'ravine-luoyan', a: 'ravine',  b: 'luoyan',  dist: 58, terrainType: '山野', terrainMod: -0.30, desc: '自涧东侧草梁上坡，风里带着松脂味' },
  'library-luoyan':{ key: 'library-luoyan',a: 'library', b: 'luoyan',  dist: 54, terrainType: '山径', terrainMod: -0.25, desc: '竹海东缘的一段斜径，走到头风忽然大了' },
  'market-hantan': { key: 'market-hantan', a: 'market',  b: 'hantan',  dist: 56, terrainType: '石板', terrainMod: -0.10, desc: '坊市南口外的板车路，尽头就是渡口木栈' },
  'ravine-hantan': { key: 'ravine-hantan', a: 'ravine',  b: 'hantan',  dist: 50, terrainType: '山野', terrainMod: -0.30, desc: '顺着涧水一路往下走到潭口，鞋底全是湿泥' },
  'danxia-feidan': { key: 'danxia-feidan', a: 'danxia',  b: 'feidan',  dist: 32, terrainType: '山径', terrainMod: -0.20, desc: '丹霞峰后侧一段塌了半边的石阶，通向废丹房' },
  'gate-feidan':   { key: 'gate-feidan',   a: 'gate',    b: 'feidan',  dist: 78, terrainType: '山道', terrainMod: -0.25, desc: '绕后山的长路，越往里越有股焦糊味' }
});

/* 野地节点：有采集点 2 处、可迷路、有时辰天象加成 */
const V13_WILD_NODES = {
  heisong: { bonus: { from: 5 * 60, to: 9 * 60, weather: 'any', txt: '晨雾未散、松脂最稠，采药正当时' }, gather: ['heisong_fuling', 'heisong_pineherb'] },
  luoyan:  { bonus: { from: 15 * 60, to: 19 * 60, weather: 'any', txt: '申酉风急，草籽浆汁最足' }, gather: ['luoyan_herb', 'luoyan_bush'] },
  hantan:  { bonus: { from: 19 * 60, to: 23 * 60, weather: 'any', txt: '戌亥渔火起，水物浮头' }, gather: ['hantan_lotus', 'hantan_weed'] },
  feidan:  { bonus: { from: 11 * 60, to: 15 * 60, weather: 'clear', txt: '午未阳气盛，余烬回温、丹渣出油' }, gather: ['feidan_slag', 'feidan_herb'] }
};
const V13_LOST_NODES = { heisong: 1, luoyan: 1, hantan: 1, feidan: 1 };

/* ---------------- 3. 新物品（9） ---------------- */
Object.assign(ITEMS, {
  item_fuling: {
    name: '百年茯苓', icon: 'ico_herb', iconStyle: 'filter:sepia(.4) saturate(1.35) brightness(.96);', cat: '灵植', w: 0.3,
    desc: '黑松林老松根下掘出的百年茯苓，褐色外皮带松脂香。服用：神识 +18、气血 +6（耗时 5 分钟）。守林哑婆认它作礼。'
  },
  item_huodan_zha: {
    name: '火丹渣', icon: 'ico_ash', cat: '材料', w: 0.2,
    desc: '废丹房炉膛里扒出的半焦丹渣，余温尚存。半聋老头闻着它才肯搭话；交给他一把，抵得上一份人情。'
  },
  item_lotus: {
    name: '寒潭藕', icon: 'ico_herb', iconStyle: 'filter:hue-rotate(150deg) saturate(.7) brightness(1.06);', cat: '灵植', w: 0.4,
    desc: '寒潭渡口淤泥里起的九孔寒藕，入口清冽。服用：神识 +12、气血 +6（耗时 5 分钟）。船娘阿湄最认这口。'
  },
  item_luoyan_grass: {
    name: '落雁草', icon: 'ico_herb', iconStyle: 'filter:sepia(.7) saturate(1.5) hue-rotate(-18deg);', cat: '灵植', w: 0.15,
    desc: '落雁坡风口才长的细叶草，嚼之耳清目明。服用：神识 +8（耗时 3 分钟）。猎户老聂拿它喂猎鹰。'
  },
  item_huodan: {
    name: '火丹（半枚）', icon: 'ico_pill_gold', cat: '丹药', w: 0.15,
    desc: '废丹房余炉里滚出的半枚火丹，赤纹如烧。服用：修为进度 +8%、局源 +6（耗时 10 分钟）——筑基以下药力过猛，只涨神识。'
  },
  item_zhenhuo: {
    name: '镇火铜印', icon: 'ico_mirror', cat: '法器', w: 0.6,
    desc: '丹霞峰丹房旧印，印面刻「镇火」二字，入手沉甸。主案「地火返潮」的凭信之物：凭此印可调动地火井真正的地火。'
  },
  item_qiyan: {
    name: '七眼图残', icon: 'ico_map', cat: '奇物', w: 0.3,
    desc: '从照心壁夹层里揭下的一角残图，图上七处朱点像七只眼睛——七处镇眼的线索之一（v1.4 结局用物）。'
  },
  item_yueli: {
    name: '月例钱袋', icon: 'ico_pouch', cat: '财货', w: 0.3,
    desc: '外门弟子的月例钱袋，青布缝口，里边是几枚灵钱和一张写错了名字的条子。'
  },
  dan_yanghun: {
    name: '养魂丹', icon: 'ico_pill_jade', iconStyle: 'filter:hue-rotate(-40deg) saturate(1.2);', cat: '丹药', w: 0.1,
    desc: '照心壁玉屑配安神药草炼成的小丹。服用：神识 +30，并洗净一层心魔（业力 −1，耗时 5 分钟）。'
  }
});

/* ---------------- 4. 新人物（9 位）与人情 ---------------- */
/* place：默认所在；away：[{from,to,node}] 按时辰（分钟数）改去哪；gift：只认这一种投喂；reward3：信任满 3 格时的交底 */
const V13_NPCS = {
  azhi: {
    id: 'azhi', name: '阿芷', title: '外门采药弟子', place: 'dizi', away: [{ from: 12 * 60, to: 19 * 60, node: 'heisong' }],
    look: '十六七岁的青布袍少女，药篓比人还高半头，袖口永远沾着草汁。',
    bio: '外门采药弟子，手勤嘴快。上午在弟子院晾药，午后总往黑松林跑——她说林子里有个不会说话的婆婆，比谁都懂草药。',
    gift: 'herb_sanyin', giftTxt: '鲜采三阴草',
    knowNode: 'heisong', eye: 'yan_dizi',
    reward3: { txt: '阿芷红着脸把一枚东西塞进你手心：“这是我在弟子院水井淘出来的，上头刻着一只眼睛……我看不懂，你拿着。”', items: [['item_fuling', 1]] }
  },
  yapo: {
    id: 'yapo', name: '守林哑婆', title: '黑松林守林人', place: 'heisong',
    look: '灰布包头的老妇，满脸沟壑，一根松木杖，腰间别着半只空酒葫芦。',
    bio: '在黑松林守了几十年林子的哑婆。她不开口，只听、只看、只点头摇头；谁动过她的松树，她心里都有本账。',
    gift: 'herb_chen', giftTxt: '陈根三阴草',
    knowNode: 'heisong', eye: 'yan_heisong',
    reward3: { txt: '哑婆领你走到老松钉下，用松杖在树根上敲了三下——树根下果然露出一道旧年刻痕，像一只半阖的眼。', items: [['item_fuling', 2]] }
  },
  lazhiang: {
    id: 'lazhiang', name: '邋遢张', title: '外门厨下杂役', place: 'dizi',
    look: '围裙上油渍叠油渍的中年人，发髻歪着，说话时总爱用勺柄敲锅沿。',
    bio: '外门厨下的杂役，成天蹲在灶口，全院谁哪天没回来吃饭、谁半夜翻墙，他比名簿记得还清。',
    gift: 'dan_yangqi', giftTxt: '养气丹',
    knowNode: 'market', eye: null,
    reward3: { txt: '邋遢张咂咂嘴：“行，往后你问谁如今在哪儿、在干什么，我照直说——就当这丹药是你孝敬灶王爷的。”', items: [['mat_paper', 2]], revealAll: true }
  },
  laonie: {
    id: 'laonie', name: '老聂', title: '落雁坡老猎户', place: 'luoyan',
    look: '披着旧羊皮坎肩的干瘦老头，左手缺了半截小指，肩头蹲着一只独眼猎鹰。',
    bio: '在落雁坡下了四十年套子的老猎户。他说坡上的风会说话，谁来过、从哪来、往哪去，风一吹他都听得见。',
    gift: 'dan_zaoxue', giftTxt: '燥血散丹',
    knowNode: 'luoyan', eye: 'yan_luoyan',
    reward3: { txt: '老聂领你到落雁石背面，用猎刀刮开一层苔：“这石头上有七只眼，我年轻时只当是老辈人瞎刻的。你既然问起，记好了。”', items: [['item_luoyan_grass', 2]] }
  },
  amei: {
    id: 'amei', name: '阿湄', title: '寒潭渡船娘', place: 'hantan',
    look: '靛蓝布衫、竹篙不离手的年轻船娘，脚尖常年赤着，脚踝系一根乌篷绳。',
    bio: '寒潭渡上唯一的女船娘。她撑船不吆喝，只在客人上船时问一句“渡人还是渡话”——渡话的价钱，比渡人贵得多。',
    gift: 'dan_biyang', giftTxt: '避阳护阴丹',
    knowNode: 'hantan', eye: 'yan_hantan',
    reward3: { txt: '阿湄从船板缝里摸出一只小布包：“这是潭心沉钟上拓下来的，像半只眼睛。我不欠人东西，也不白拿人东西。”', items: [['item_lotus', 2]] }
  },
  hantieyi: {
    id: 'hantieyi', name: '韩铁衣', title: '外门武执事', place: 'dizi',
    look: '黑铁甲片罩青袍的高个执事，腰悬直刀，说话像敲铁钉。',
    bio: '外门弟子院的武执事，教习拳脚与规矩。他瞧不上偷奸耍滑的人，可若你堂堂正正问他，他从不藏着掖着。',
    gift: 'dan_qingxin', giftTxt: '清心护脉丹',
    knowNode: 'gate', eye: null,
    reward3: { txt: '韩铁衣难得多说了两句：“院里这些小子，我一个个盯大的。谁心虚、谁被人拿捏，我一看步子就知道——往后有想法尽管来问。”', items: [['mat_cinnabar', 2]] }
  },
  wuer: {
    id: 'wuer', name: '吴二', title: '外门包打听', place: 'dizi', away: [{ from: 12 * 60, to: 18 * 60, node: 'market' }],
    look: '尖嘴猴腮、袖子总比手长半寸的瘦子，笑起来先在肚子里把账算一遍。',
    bio: '弟子院里嘴最碎、耳朵最长的一个。谁家的风声他都能递上一句，只是每句话都标着价。',
    gift: 'mat_cinnabar', giftTxt: '朱砂末',
    knowNode: 'market', eye: null,
    reward3: { txt: '吴二压低嗓子：“吃人嘴软。我那位‘上线’最近让我打听照心壁夹层的事——你自己留神，别把我说出去。”', items: [['item_yueli', 1]], revealAll: true }
  },
  banlong: {
    id: 'banlong', name: '半聋老头', title: '废丹房守炉人', place: 'feidan',
    look: '右耳塞着旧棉絮的驼背老头，满手黑灰，围裙上补丁摞补丁，说话全靠吼。',
    bio: '当年那场炉祸里唯一活下来的守炉人，耳朵被炸坏了半边。他却死守着这座塌了半边的废丹房，说什么也不肯挪窝。',
    gift: 'item_huodan_zha', giftTxt: '火丹渣',
    knowNode: 'feidan', eye: 'yan_feidan',
    reward3: { txt: '老头凑到你耳边像打雷：“炉台底下还埋着东西！当年那场火不是天灾……”他扒开炉灰，露出一块刻着独眼的半截砖。', items: [['item_huodan_zha', 2]] }
  },
  xiaoman: {
    id: 'xiaoman', name: '小满', title: '废丹房药童', place: 'feidan', away: [{ from: 18 * 60, to: 24 * 60, node: 'dizi' }, { from: 0, to: 6 * 60, node: 'dizi' }],
    look: '十五六岁的瘦小药童，衣裳洗得发白，手指甲缝里全是炉灰，看人时眼睛先躲。',
    bio: '半聋老头捡回来养大的药童，白天帮着扒炉灰，夜里回弟子院睡通铺。近来总有人见他和一个外乡人站在林边说话。',
    gift: 'dan_yangqi', giftTxt: '养气丹',
    knowNode: 'feidan', eye: null,
    reward3: { txt: '小满咬着嘴唇：“我师父……不是坏人。他守在这儿，是怕有人再拿这口炉害人。”说着从怀里摸出半张烧残的炉图给你。', items: [['item_huodan', 1]] }
  }
};

/* 人物志展示顺序 */
const V13_NPC_ORDER = ['azhi', 'yapo', 'lazhiang', 'laonie', 'amei', 'hantieyi', 'wuer', 'banlong', 'xiaoman'];

/* 七处镇眼线索（只埋线索，结局留 v1.4） */
const V13_EYES = {
  yan_danxia:  { id: 'yan_danxia',  name: '丹霞峰 · 地火井底', src: 'danxia_well',   eyeNo: 1 },
  yan_heisong: { id: 'yan_heisong', name: '黑松林 · 老松钉',   src: 'heisong_pine',  eyeNo: 2 },
  yan_hantan:  { id: 'yan_hantan',  name: '寒潭渡 · 沉钟',     src: 'hantan_bell',   eyeNo: 3 },
  yan_feidan:  { id: 'yan_feidan',  name: '废丹房 · 残炉',     src: 'feidan_stove',  eyeNo: 4 },
  yan_luoyan:  { id: 'yan_luoyan',  name: '落雁坡 · 落雁石',   src: 'luoyan_stone',  eyeNo: 5 },
  yan_dizi:    { id: 'yan_dizi',    name: '弟子院 · 水井',     src: 'dizi_well',     eyeNo: 6 },
  yan_library: { id: 'yan_library', name: '藏经阁 · 照心壁',   src: 'library_stele', eyeNo: 7 },
  yan_zhaoxin: { id: 'yan_zhaoxin', name: '照心壁夹层 · 七眼图残', src: null, eyeNo: 8 }
};

/* ---------------- 5. 两桩新主案 ---------------- */
const V13_CASE_WANT = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'elixir', t: '借火势重开旧炉，炼一炉拿人命填的丹' },
  { v: 'essence', t: '聚地火之气续自己的命 / 养自己的丹' },
  { v: 'money', t: '借祸生财：吞公帑、卖赃物换灵钱' },
  { v: 'silence', t: '灭迹灭口：把见不得光的旧账烧干净' },
  { v: 'gratitude', t: '还旧恩：受人所托来取东西' },
  { v: 'honest', t: '无人在做局，只是天灾 / 年久失修' }
];
const V13_CASE_HOW = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'array', t: '动火纹、布雾阵：借时辰方位引火 / 遮壁' },
  { v: 'drug', t: '掺燥药、熏药膜：下药催火 / 蒙壁' },
  { v: 'swap', t: '掉包：撬印匣、拓壁换页' },
  { v: 'ambush', t: '趁乱埋伏截杀' },
  { v: 'ward', t: '无人动手' }
];
const V13_CASE_WHO_HC = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'huo', t: '丹房主事 · 火工长老' },
  { v: 'banlong', t: '废丹房 · 半聋老头' },
  { v: 'xiaoman', t: '废丹房药童 · 小满' },
  { v: 'hantieyi', t: '外门武执事 · 韩铁衣' },
  { v: 'nobody', t: '无人在做局（只是地气返潮）' }
];
const V13_CASE_WHO_ZX = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'liu', t: '藏经阁执事 · 柳执事' },
  { v: 'wuer', t: '外门包打听 · 吴二（替上线跑腿）' },
  { v: 'amei', t: '寒潭渡船娘 · 阿湄（受旧船客所托）' },
  { v: 'hantieyi', t: '外门武执事 · 韩铁衣' },
  { v: 'nobody', t: '无人在做局（照心壁年久失灵）' }
];

/* 计策：每个真相有一套最佳计策；指错人还选「借刀」→ 下平并被执法堂反查 */
const V13_CASE_STRATS = [
  { k: 'jiang', name: '将计就计 · 守株待兔', d: '不动声色，按他算好的时辰守在原处，等设局人自己来收网，反手扣住。' },
  { k: 'jie', name: '借刀 · 报执法堂 / 丹房戒律', d: '把查到的东西写成状纸递上去，借宗门规矩压人。指错了人，执法堂反查下来，先罚的是你。' },
  { k: 'lian', name: '反间 · 拉局中人当面对质', d: '给被利用的人递话，点破他也被当枪使，拉他当场反水。' }
];

const V13_CASES = {
  huichao: {
    id: 'huichao', no: '主案二', title: '地火返潮', realmMin: 1, realmTxt: '筑基初期以上',
    place: 'danxia', placeTxt: '丹霞峰地火井 · 后山废丹房 · 黑松林',
    intro: '丹霞峰地火井近半月返潮三次，井口火舌窜起两丈，灼伤了两名守井杂役。丹房却压着不报，只说是「地气躁动」。有人夜里看见废丹房后墙翻进翻出——三份说法各指一人：丹房主事、守炉的半聋老头、药童小满，连外门武执事都掺了一脚。查清谁在借返潮做局，才能把镇火铜印拿到手。',
    whoOpts: V13_CASE_WHO_HC,
    culprits: [
      {
        id: 'huo', name: '火工长老', want: 'elixir', how: 'array', best: 'jiang',
        truthLine: '火工长老嫌守井出事坏了自己名声，索性一不做二不休：挪偏井壁火纹，借返潮火势重开废丹房旧炉，炼一炉拿守井杂役当试火人的凝元丹。',
        clues: [
          { id: 'hc_huo_who1', slot: 'who', src: 'feidan_stove', title: '炉底新赤痂', text: '废丹房残炉的炉底结了一层新赤痂，是丹房专用的引火砂——这种砂只有丹房主事手里才有。' },
          { id: 'hc_huo_who2', slot: 'who', src: 'huo', title: '长老袖口的松脂灰', text: '火工长老袖口沾的是黑松脂混的引火灰，不是丹房里常烧的松炭。' },
          { id: 'hc_huo_want1', slot: 'want', src: 'danxia_cliff', title: '崖壁新凿的置炉石窝', text: '金髓崖背阴处多了一排新凿的置炉石窝，尺寸正合废丹房那口旧炉——像准备再开一炉。' },
          { id: 'hc_huo_want2', slot: 'want', src: 'feidan_slag', title: '炉渣里的丹纹', text: '废丹房的炉渣里混着半片凝元丹的丹纹——有人拿旧炉试着炼凝元丹，火候没到就炸了。' },
          { id: 'hc_huo_how1', slot: 'how', src: 'danxia_well', title: '井壁火纹偏了半寸', text: '地火井壁的火纹石刻被人挪偏了半寸，返潮的火气顺着偏处直往井口倒灌。' },
          { id: 'hc_huo_how2', slot: 'how', src: 'heisong_pine', title: '老松钉上的油绳', text: '老松钉上系着一截浸过火油的麻绳，绳结是丹房捆炉钩才用的扣法。' },
          { id: 'hc_huo_mis', slot: 'mis', src: 'xiaoman', title: '小满躲闪的眼色', text: '小满支支吾吾说夜里见过火工长老在井边转——「转」未必就是放火，别急着钉死。' }
        ],
        winText: '你假意奉令去废丹房「清点炉灰」，却在返潮当夜先一步守在了地火井的铁架旁。三更火起，火工长老提着那截浸油麻绳摸到井边刚要重挪火纹，被你一声「长老好手艺」喝得脚下一顿——丹房巡夜的、守井的杂役全听见了。火纹被掰回原位，那口旧炉里的引火砂成了铁证。丹房众望所归，把压箱底的镇火铜印交到了你手上。',
        failText: '你依着他算好的时辰，提着灯守在井边等了一夜。四更天火势忽起，把你逼到井沿角上——等扑灭时，炉底的新赤痂早被人铲得干干净净，只剩半截烧焦的绳子头，还被塞进了你的灯笼罩里。'
      },
      {
        id: 'banlong', name: '半聋老头', want: 'essence', how: 'drug', best: 'lian',
        truthLine: '半聋老头当年那场炉祸里被烧坏了耳朵、也烧怕了。他认定地火改道、旧炉返潮，只要借着返潮把废丹房连同旧账一把火烧净，再把余炉火丹吞下去续命，就没人再翻旧账。',
        clues: [
          { id: 'hc_ban_who1', slot: 'who', src: 'feidan_slag', title: '炉灰里的跛脚脚印', text: '炉灰上有个跛脚脚印，鞋底钉着旧炉工才穿的防烫铁钉——废丹房里如今只有半聋老头还穿着那双鞋。' },
          { id: 'hc_ban_who2', slot: 'who', src: 'feidan_stove', title: '炉膛里的新柴', text: '残炉炉膛被人塞了新柴，火口正对着半聋老头睡觉的草铺方向——他早把铺盖挪到了门口。' },
          { id: 'hc_ban_want1', slot: 'want', src: 'banlong', title: '怀里的半块腰牌', text: '半聋老头怀里揣着半块烧焦的旧炉工腰牌，背面歪歪扭扭刻着「还我清白」四个字。' },
          { id: 'hc_ban_want2', slot: 'want', src: 'laonie', title: '老聂的见闻', text: '老聂说这老头年年返潮夜都往废丹房后墙爬，像在找什么东西埋回去，又像在刨什么东西出来。' },
          { id: 'hc_ban_how1', slot: 'how', src: 'danxia_well', title: '井沿的燥药粉', text: '井沿石缝里扫出半撮引火燥药粉，用草纸包着——是旧时丹工催火的老方子。' },
          { id: 'hc_ban_how2', slot: 'how', src: 'heisong_fuling', title: '松根下的药渣', text: '茯苓坡背阴的土里埋着一捧掺了松脂的燥药渣，还带着炉灰味。' },
          { id: 'hc_ban_mis', slot: 'mis', src: 'xiaoman', title: '小满的怨言', text: '小满说半聋老头近来总念叨「一把火烧了干净」——气话当不得真。' }
        ],
        winText: '你没有惊动任何人，只在返潮夜前把守井杂役和半聋老头都叫到了井边，当面把井沿那撮燥药粉倒在老头脚边：「您老人家鼻子灵，闻闻这是不是旧丹房的方子？」老头愣住了。一边的小满忽然跪下：「师父，是我……是我不该让您动手！」一句话说破了，老头抱着半块腰牌老泪纵横，指着炉膛底下：那半枚余炉火丹，原来一直埋在那里，打算给自己续命。丹房收了场，镇火铜印按功归你。',
        failText: '你把矛头指向半聋老头，却没先点破他被利用了哪一层。老头又聋又倔，当场把炉盖一掀，火舌窜上你半边衣袖——等扑灭时，人已不知躲进林子哪个旮旯，旧炉也被动过了手脚。'
      },
      {
        id: 'xiaoman', name: '小满', want: 'money', how: 'swap', best: 'jie',
        truthLine: '小满被一个自称「师门旧同门」的外乡人拿灵钱买通：趁返潮夜乱，用钥匙捅开炉台暗格偷走镇火铜印倒卖，再抹掉自己动过井壁火纹的痕迹。',
        clues: [
          { id: 'hc_xiao_who1', slot: 'who', src: 'xiaoman', title: '小满鞋帮的银朱粉', text: '小满的鞋帮沾着丹房库房才有的银朱粉——外门弟子不该进库房，更不该沾上这颜色。' },
          { id: 'hc_xiao_who2', slot: 'who', src: 'wuer', title: '吴二的消息', text: '吴二说小满近来常跟一个自称「老同门」的外乡人在林边接头，收了不少灵钱。' },
          { id: 'hc_xiao_want1', slot: 'want', src: 'feidan_stove', title: '炉台暗格被撬', text: '残炉炉台的暗格被撬开，里头压印的铜匣空了——有人专程来偷东西。' },
          { id: 'hc_xiao_want2', slot: 'want', src: 'lazhiang', title: '邋遢张的话', text: '邋遢张说小满打听过「一枚旧铜印能卖多少灵钱」，问得可仔细了。' },
          { id: 'hc_xiao_how1', slot: 'how', src: 'feidan_herb', title: '墙根的药包', text: '废丹房墙根草窠里塞着一包朱砂拌火油，是涂改火纹用的。' },
          { id: 'hc_xiao_how2', slot: 'how', src: 'danxia_cliff', title: '印匣的新撬痕', text: '丹房印匣的锁扣有新鲜撬痕，锁舌朝里弯——是熟悉钥匙孔道的人拿铁片捅开的。' },
          { id: 'hc_xiao_mis', slot: 'mis', src: 'banlong', title: '老头的碎嘴', text: '半聋老头对着炉子比比划划，像在骂谁——聋老头的话，听不全。' }
        ],
        winText: '你把小满鞋帮上的银朱粉和在废丹房墙根搜出的那包朱砂拌火油一并摆在执事案上，又请吴二当众对了一遍「林边接头」的时辰。小满脸色煞白，腿一软就跪了，一五一十供出那位「老同门」许他多少灵钱。执法堂顺藤摸瓜把那外乡人堵在坊市口，炉台暗格里被撬走的镇火铜印原样追回——丹房按规矩，将铜印赏给了你这个举报的人。',
        failText: '你还没拿到实据就去报了执法堂，执法堂来问了两句，小满反咬一口说你无凭无据诬人清白。执事瞟了你一眼，把状纸压回了案头——这一回，打草惊蛇。'
      }
    ],
    reward: { money: 34, ju: 22, prog: 18, items: [['item_zhenhuo', 1], ['dan_ningyuan', 1]] }
  },
  zhaoxin: {
    id: 'zhaoxin', no: '主案三', title: '照心壁不照人', realmMin: 2, realmTxt: '紫府初期以上',
    place: 'library', placeTxt: '藏经阁 · 照心壁 · 寒潭渡 · 外门弟子院',
    intro: '藏经阁前的照心壁这半月照不出人影了——壁面总蒙着一层「雾」，照谁都是糊的。柳执事说是壁老了该修，可夜里阁楼三层的灯却亮过三回。壁夹层里封着的七眼图残怕是被人动了手脚：有人要让照心壁「失明」。',
    whoOpts: V13_CASE_WHO_ZX,
    culprits: [
      {
        id: 'liu', name: '柳执事', want: 'silence', how: 'drug', best: 'jiang',
        truthLine: '柳执事这些年替人私改借阅期限，三年前「火工长老借《地火返潮图》」那页旧账若被照心壁照出来，他头一个站不住。于是他以药蜡熏壁，想让照心壁糊着「失明」。',
        clues: [
          { id: 'zx_liu_who1', slot: 'who', src: 'library_stele', title: '壁面的淡黄蜡膜', text: '照心壁玉面上浮着一层淡黄的蜡膜，一擦就掉——是民间用来蒙镜面的「糊涂蜡」。' },
          { id: 'zx_liu_who2', slot: 'who', src: 'liu', title: '柳执事指缝的药黄', text: '柳执事指甲缝里嵌着一圈药黄，洗得发白——是配糊涂蜡才沾上的颜色。' },
          { id: 'zx_liu_want1', slot: 'want', src: 'library_desk', title: '借阅簿缺页', text: '借阅簿里三年前「火工长老借《地火返潮图》」那页被人撕走，撕口还是新的。' },
          { id: 'zx_liu_want2', slot: 'want', src: 'market_ledger', title: '坊市旧账', text: '坊市旧账上记着柳执事近年替人改过三回借阅期限——这些旧账，壁若照出来，他第一站不住。' },
          { id: 'zx_liu_how1', slot: 'how', src: 'library_desk', title: '案下小瓷瓶', text: '借阅案抽屉里藏着一只蜡封小瓷瓶，凑近有股闷人的药味。' },
          { id: 'zx_liu_how2', slot: 'how', src: 'elder', title: '值守执事的抱怨', text: '值守执事说近来夜里总闻见藏经阁那边飘来一股药烟。' },
          { id: 'zx_liu_mis', slot: 'mis', src: 'wuer', title: '吴二的身影', text: '有人见吴二夜里在藏经阁外晃过——晃过的人，未必就是下手的人。' }
        ],
        winText: '你不动声色，只说「愿替阁里试壁」，挑了个月明夜守在照心壁侧。三更刚过，柳执事提着个小铜斗摸到壁前，斗里蜡油还温着，往壁上一熏——你从照心壁后转出来，正撞个满怀。执法堂的人随后赶到，从借阅案抽屉里起出那只蜡封瓷瓶，又在借阅簿的装订线里找到了被撕走的那一页。柳执事当场瘫坐在地，七眼图残按功记在了你的名下。',
        failText: '你照着他算的时辰守壁，却被一股药烟熏得头昏眼花。等天亮药烟散去，壁上的蜡膜已被人刮得干干净净，连那页缺页也换成了新抄的——你手里只剩一把没处说的灰。'
      },
      {
        id: 'wuer', name: '吴二', want: 'money', how: 'swap', best: 'jie',
        truthLine: '吴二替他那位「上线」跑腿：趁夜里闭阁，拿拓纸把照心壁夹层里的七眼图残拓出去卖给外头的人，再换掉壁侧拓痕与登记簿上的闭阁记录。',
        clues: [
          { id: 'zx_wu_who1', slot: 'who', src: 'wuer', title: '吴二的靴底', text: '吴二靴底沾着藏经阁三层才铺的凉玉粉——只有上过三层楼的人，鞋底才沾得到。' },
          { id: 'zx_wu_who2', slot: 'who', src: 'lazhiang', title: '邋遢张的低语', text: '邋遢张说吴二近来替他那位「上线」到处打听照心壁夹层的事。' },
          { id: 'zx_wu_want1', slot: 'want', src: 'market_paper', title: '二十张拓纸', text: '坊市纸铺的人说，吴二前几日一口气买了二十张上好的拓印纸。' },
          { id: 'zx_wu_want2', slot: 'want', src: 'market_ledger', title: '当铺的问价', text: '当铺台账上有人问过一句：「七眼图残的拓本值多少灵钱？」' },
          { id: 'zx_wu_how1', slot: 'how', src: 'library_stele', title: '壁侧的墨拓残痕', text: '照心壁侧缘有一圈极淡的墨拓残痕，是拓印时压纸压实留下的。' },
          { id: 'zx_wu_how2', slot: 'how', src: 'library_desk', title: '登记簿上的「闭阁」', text: '登记簿上连续三夜都写着「闭阁」——可「闭阁」二字墨迹新得发亮，是后补的。' },
          { id: 'zx_wu_mis', slot: 'mis', src: 'amei', title: '船娘的竹篙', text: '有人说阿湄夜里来藏经阁送过鱼，隔三差五来过几回。' }
        ],
        winText: '你把吴二靴底的凉玉粉和在纸铺买到的二十张拓纸一并拍到执法堂案上，又请当铺掌柜来对了一句问价的话。吴二尖嘴还想抵赖，可执法堂一搜他的住处，床板底下压着三张刚拓好的七眼图残——连他那位「上线」的落脚处也一并吐了出来。执法堂按举发之赏，把从壁夹层里起出的七眼图残真本判给了你。',
        failText: '你还没攥住拓纸的实据就报了执法堂。执法堂来问吴二，他哈着腰一一对答，说你去纸铺「乱问价」、又说你夜里在藏经阁外「形迹可疑」——反把你记了一笔。'
      },
      {
        id: 'amei', name: '阿湄', want: 'gratitude', how: 'array', best: 'lian',
        truthLine: '一位旧船客当年在寒潭里救过阿湄一命，如今挟恩来求：只要她借寒潭水雾在藏经阁后山布一层薄雾阵，遮住照心壁三日，旧恩两清。她每日夜里绕着壁根泼水、借水汽蒙壁。',
        clues: [
          { id: 'zx_amei_who1', slot: 'who', src: 'amei', title: '阿湄袖口的白霜', text: '阿湄袖口沾着藏经阁后山竹叶上才有的白霜——只有从后山翻进阁院的人，才沾得到这层霜。' },
          { id: 'zx_amei_who2', slot: 'who', src: 'hantan_weed', title: '渡口药渣', text: '渡口浮萍丛里捞出一把药渣，几味药搭在一起能起薄雾——是水上起雾的老方子。' },
          { id: 'zx_amei_want1', slot: 'want', src: 'hantan_bell', title: '沉钟上的乌篷绳', text: '沉钟上系着一条新换的乌篷绳结——那是旧船客一脉的记号。' },
          { id: 'zx_amei_want2', slot: 'want', src: 'hantan_lotus', title: '船舱缝里的旧信', text: '船舱缝里塞着半封旧信：「阿湄，老夫当年救你一命，今日只求壁上一角图。」' },
          { id: 'zx_amei_how1', slot: 'how', src: 'library_stele', title: '壁基的环状水渍', text: '照心壁基座的水渍呈一圈环状，像有人围着壁，每天夜里泼过一遍水。' },
          { id: 'zx_amei_how2', slot: 'how', src: 'library_desk', title: '借阅簿里的「雨」', text: '借阅簿里夹着一片签条：「雨后壁润，三日不照人」——笔迹是女子手笔。' },
          { id: 'zx_amei_mis', slot: 'mis', src: 'liu', title: '柳执事的推脱', text: '柳执事说「壁老了，该修」，可修壁的银钱还压在账上没批。' }
        ],
        winText: '你没有去执法堂，只在渡口拦住了正要出船的阿湄，把船舱缝里那半封旧信轻轻放在船板上：「救命之恩该还，可不是这么个还法——他让你蒙壁，是拿你的命去填他的贪。」阿湄攥着竹篙的手抖了半晌，忽然把篙往水里一插：「走，上阁！」她当着执法堂的面把薄雾阵的阵旗拔了，又说出旧船客的藏身处。照心壁清明如初，七眼图残归了你。',
        failText: '你把阿湄当成主谋来问，她却只是咬着嘴唇不吭声。等执法堂来查，她已撑船去了潭心，壁根的水渍也被夜雨冲得看不出样子——打草惊蛇，旧船客也闻风跑了。'
      }
    ],
    reward: { money: 42, ju: 26, prog: 22, items: [['item_qiyan', 1], ['dan_yanghun', 2]], eye: 'yan_zhaoxin' }
  }
};

/* 每桩案的真相在开局随机抽一套（读档保留）；测试可用 __game.v13.setTruth 指定 */
const V13_CASE_ORDER = ['huichao', 'zhaoxin'];

/* ---------------- 6. 新机缘模板 4 个（各 2 套内情） ---------------- */
const V13_TPL_IDS = ['songjun', 'canfu', 'chenxiang', 'huodan'];

OPP_TEMPLATES.push(
  /* ---------- 黑松林：老松根下的「千年茯苓」 ---------- */
  {
    tplId: 'songjun', title: '黑松林里的“千年茯苓”', tag: '黑松风声', region: 'heisong', regionTxt: '黑松林', costBuy: 0,
    introBase: '黑松林雾带最浓处，一个自称「采药世家」的外乡人拦住你，说他探得一棵老松根下结着一只千年茯苓，只差有人帮他望风、搬开压在上头的松木。事成之后「茯苓对半分」。',
    variants: [
      {
        who: 'local', whoName: '蹲守黑松林的外乡采药人（拿猪苓当茯苓卖，引你替他搬开松木去踩林中的旧陷阱）', want: 'essence', how: 'ambush', bestStrategy: 'jie', difficulty: 46, pool: 132,
        look: '他腰间别着一只湿漉漉的麻袋，袋口露出半块褐皮菌块；鞋底沾的却是干泥，不像刚从雾林里走出来的样子。',
        clues: [
          '你捏了捏他麻袋里那块「茯苓」：断面发黄、闻着有股猪圈味——是猪苓，药市上三文钱一斤，冒名顶替都嫌寒碜。',
          '他指的那棵老松根本没有松脂香，树皮却被人斧头新劈过一道——劈痕是用来标定陷阱位置的记号。',
          '林间雾带里隐约有一圈新翻的泥土，土色比周围深，像是埋过套索又被匆匆填平。',
          '他一直催你「趁雾薄快动手」，可黑松林的老采药人都知道：雾最薄的时候，正是林中套索最容易被人看见的时候——他是怕你看清。'
        ],
        skillClue: { nong: '灵植辨性：断面发黄、气味腥臊的是猪苓；真茯苓断面雪白、有松脂清香。', zhen: '阵感：新翻泥土呈环形围住老松，分明是一副困人的套索陷阱。' },
        taHint: '“说要跟你对半分的人，先想想他为什么不让别人分。”老龟慢吞吞道，“他要的八成不是茯苓，是你这身力气。”',
        winText: '你假意应下，却说「搬松木得先叫守林婆点头」。那外乡人一听「守林婆」脸就变了，抓起麻袋想跑，早被你预先递了话的弟子院巡山弟子堵在雾带口。林子里起出来三副套索和一袋冒名猪苓；守林婆拄着松杖在林边看了半天，朝老松根下一指——那儿真有一只百年茯苓，权当谢礼。',
        directTrapText: '你弯腰去搬松木，脚下一紧，一副麻绳套索从落叶里弹起来，把你倒吊上了树干。等你在雾里挣扎着割断绳子摔下来，腰间的灵钱袋和药篓早被人卷走了，那头还留着半块猪苓冲你笑。',
        winLootMoney: 30, winLootItems: [['item_fuling', 1], ['herb_chen', 2]],
        _tags: { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:essence'], ['who:local', 'want:essence'], ['how:ambush', 'want:money']], s: { nong: ['who:local'], zhen: ['how:ambush'] } }
      },
      {
        who: 'nobody', whoName: '守林哑婆守着的一只百年老茯苓（无主遗泽，只认敬林的人）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 44, pool: 120,
        look: '那外乡人（其实是守林婆托来递话的香客）指着雾中一棵老松：「婆婆说，那树根下有一味东西，谁要取，得先给林子上三炷香。」',
        clues: [
          '老松根旁的土松而不散，像是有人常年照看；土面上还插着三截烧剩的香脚。',
          '雾带里散着一股清苦的松脂香，不是腐烂的气味——茯苓在这棵树上至少长了上百年。',
          '林边立着一块无字木牌，牌下压着一小撮盐和米——是守林人给山里留的「买路钱」。',
          '那递话的香客只管传话，不图一文钱；说完便朝林子里合掌一礼，径自走了。'
        ],
        skillClue: { nong: '灵植辨性：松根酸香、土色黄润，是百年老茯苓的「窝」；照规矩取一大留小，不伤树根。', zhen: '阵感：林子周围没有陷阱，只有一圈旧年香灰——是敬林的规矩，不是害人的局。' },
        taHint: '“真东西不吆喝。”老龟缓缓道，“肯让你先上香再动手的，多半不是图你什么。”',
        winText: '你依着规矩，在树根前上了三炷香、压了几枚灵钱，只取那大的一只，小的原样埋回去。哑婆不知何时立在你身后，朝你点了点头，抬手在你掌心点了三点——算是认下了你这个人。',
        directTrapText: '你不顾规矩把老松根刨了大半，茯苓是抱出来了一只，可树根也让你刨断了半截。哑婆远远看着你，把柴门摔得山响。等你下回再来，林子里连药苗都不肯往你脚边长了。',
        winLootMoney: 16, winLootItems: [['item_fuling', 2], ['herb_sanyin', 2]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { nong: ['want:honest', 'how:ward'], zhen: ['how:ward', 'who:nobody'] } }
      }
    ]
  },

  /* ---------- 废丹房：墙缝里挖出的「残符匣」 ---------- */
  {
    tplId: 'canfu', title: '废丹房墙缝里的“残符匣”', tag: '废丹房风声', region: 'feidan', regionTxt: '后山废丹房', costBuy: 0,
    introBase: '有个外门弟子在废丹房断墙里抠出一只旧木匣，匣面贴着一道黄符。他不敢开，悄悄拿来问你：「听说你见得多——这里头要是有好东西，咱们四六分。」',
    variants: [
      {
        who: 'introducer', whoName: '递匣来的外门弟子（匣上贴的不是镇匣符，是一张哄你揭封的「引火符」——一揭就燎你一脸）', want: 'essence', how: 'array', bestStrategy: 'lian', difficulty: 45, pool: 136,
        look: '木匣八角包铜，铜绿是新的；贴的黄符墨色鲜亮，边角却压着未干的糨子——像是刚贴上去的。',
        clues: [
          '你翻过符纸看背面：朱砂线脚新得发亮，纸角还留着一小块没干的糨子——这符是这两天刚贴上的。',
          '符上的朱砂纹不是「镇匣」的收口，而是「引火」的敞口——贴符的人怕你揭封时火不够旺。',
          '木匣铜角磨痕极新，可匣内木头发霉——匣子本身是旧的，铜角却是后来重新包上的。',
          '那弟子说话时总忍不住瞟你捏符的手，脚也往门口半步半步地挪——他早预备好了退路。'
        ],
        skillClue: { fu: '符道感应：这道符朱砂走向外张，是「引火」不是「镇匣」；真镇匣符朱线收口，墨色沉旧。', jian: '鉴宝眼力：铜角是后包的，糨子未干，符纸是这两天才贴上去的。' },
        taHint: '“递东西给你的人，若自己不敢开，要么他打不开，要么他知道一开就烫手。”老龟道，“叫他先站到门边去，看他退不退。”',
        winText: '你不接匣，只笑着说：「既是咱们四六分，那先劳烦师弟把符揭了，我替你掌灯。」那弟子脸色一僵，支吾着往后退，袖里滑出一小包火绒。你一把攥住他手腕，扬声道来了半聋老头——老头一听「引火符」三个字，把匣子一把夺过去，啐了一口唾沫在符上，揭下来丢进炉灰里。匣里是旧丹师留下的几张残符和一炉灰，老头把还能用的那两张分了你。',
        directTrapText: '你伸手去揭那张符——「轰」的一声，一团爆火扑面而来，眉毛头发燎掉半边，木匣也被震得裂开：里头除了一把灰和几张烂纸，什么都没有。那弟子早趁乱跑了。',
        winLootMoney: 24, winLootItems: [['item_huodan_zha', 2], ['mat_paper', 2]],
        _tags: { c: [['who:introducer', 'how:array'], ['how:array', 'want:essence'], ['who:introducer', 'want:essence'], ['who:introducer', 'how:array', 'want:arraytest']], s: { fu: ['how:array', 'who:introducer'], jian: ['who:introducer'] } }
      },
      {
        who: 'nobody', whoName: '旧丹师遗留的炼火手记与残符（无主遗物，需以净灰覆符方得）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 41, pool: 112,
        look: '那弟子挠着头：「我从墙缝里抠出来的，没敢动。听说废丹房的老规矩——开旧东西得先问问守炉的。」',
        clues: [
          '符纸黄得发暗，朱砂线已沁进纸纤维里，是放了几十年的旧符，不是新贴的。',
          '匣面刻着一个模糊的「丹房」二字，笔迹与废丹房残炉上的旧题字如出一辙。',
          '那弟子自己也不敢留匣，说完就退开了两步：「我就是怕担干系，才来找你拿主意的。」',
          '半聋老头凑过来闻了闻，咧嘴一笑：「净灰覆符，老规矩。」——是旧丹房开匣的土法子，不是害人。'
        ],
        skillClue: { fu: '符道感应：这是旧时的「镇匣护符」，朱线收口、墨色沉旧；以净灰覆符口，符力自散。', jian: '鉴宝眼力：匣刻与残炉旧题同出一手，是丹房旧物无疑。' },
        taHint: '“肯把东西交到你手上、自己往后退一步的，多半不算坏。”老龟慢慢道，“旧物守旧规矩，你就按旧规矩来。”',
        winText: '你依老规矩，从炉膛里抓了一把净灰覆在符上，再轻轻揭起——符纸一碰就化成了灰。匣里躺着一卷烧了边角的炼火手记和两张残符，末尾还压着半片火丹渣。半聋老头凑在一边看了半天，破天荒朝你竖了个大拇指。',
        directTrapText: '你伸手去揭符，什么也没发生——符纸脆得一碰就碎。匣里确实有东西，可你没按规矩用净灰覆符，手一抖把半卷手记撕成了两半，残符也碎了一张。',
        winLootMoney: 14, winLootItems: [['item_huodan_zha', 2], ['fu_hushen', 1]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { fu: ['want:honest', 'how:ward'], jian: ['how:ward', 'who:nobody'] } }
      }
    ]
  },

  /* ---------- 寒潭渡：渔人捞起的「水下沉箱」 ---------- */
  {
    tplId: 'chenxiang', title: '寒潭渡渔人捞起的“水下沉箱”', tag: '寒潭风声', region: 'hantan', regionTxt: '寒潭渡', costBuy: 0,
    introBase: '寒潭渡口，一个赤脚渔人拉你去船尾看一只半人高的铁箍木箱：「昨夜收网时网住了它，沉得两个人都抬不上船。里头定是前朝渡官沉下的银子——你出点力，咱们二八分，你八我二。」',
    variants: [
      {
        who: 'local', whoName: '寒潭水匪假扮的渔人（沉箱是饵，箱底系着水底暗索，专等有人下水解索）', want: 'money', how: 'ambush', bestStrategy: 'jie', difficulty: 47, pool: 140,
        look: '他赤着的脚趾缝里全是干泥，不像刚从水里上来；船尾木箱铁箍上是新打的钉子，箍缝里还在滴水。',
        clues: [
          '你低头看他的脚：趾缝里干泥一层叠一层——常年在水上的船娘脚趾是泡得发白的，他不是靠水吃饭的人。',
          '木箱铁箍是新的，钉子帽上还带着锤痕；箱缝里却塞着水草——箱子是把新箱沉下去再捞上来「做旧」的。',
          '你伸手一按箱底：水底下另有一根绷紧的麻索朝潭心方向伸出去——这箱子系着索，是拿箱子引你下水的饵。',
          '他不让你掀箱盖，只催你「快下水把箱底索子解了」——真正看箱子的，哪有先让人解箱底绳的？'
        ],
        skillClue: { jian: '鉴宝眼力：铁箍新钉、锤痕未锈；常年沉水的旧箱，钉子早锈成一块了。', zhen: '阵感：箱底暗索朝潭心延伸，索端沉着一圈渔网——是引活人下水的手段。' },
        taHint: '“肯分你八成的，八成是拿你当八成。”老龟说，“你站上船头先看看水下，别看箱子。”',
        winText: '你不肯下水，只站在船头喊了一嗓子：「阿湄！你来看看这只『沉箱』！」船娘阿湄撑着篙过来，看了一眼箱底那根绷紧的索子，冷笑一声，篙头往水里一搅——水底顿时冒起两个湿淋淋的人头，正是近来在渡口失踪的船客。你早把消息递给了执法堂，渔人和躲在岸边的同伙被一网打尽；箱子里没银子，可那伙人抢来的财物还藏在岸上，执法堂按规矩分了你一份。',
        directTrapText: '你跳下水去解箱底索，脚刚碰到索子，箱盖忽然「哗」地从里面翻开，一张浸了油的渔网迎面罩了下来！你被拖进水里呛了好几口，等拼命割开网爬上岸，船舱里的灵钱袋早被人翻空了。',
        winLootMoney: 34, winLootItems: [['item_lotus', 2], ['dan_qingxin', 1]],
        _tags: { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:money'], ['who:local', 'want:money'], ['who:local', 'how:ambush', 'want:money']], s: { jian: ['who:local'], zhen: ['how:ambush'] } }
      },
      {
        who: 'nobody', whoName: '前朝渡官沉下的一只公库银箱（沉了百十年，箱里多是一箱子水与几枚旧钱）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 42, pool: 118,
        look: '那渔人搓着手：「网到它时吓我一跳，可阿湄姑娘说，无主的东西过路得先问一声。我就来问你了。」',
        clues: [
          '你细看铁箍：锈得连成一片，锈水下挂着陈年青苔——这箱子在水底少说也有百十年。',
          '箱面铸着一行旧款：「衡照渡运 · 官库」。字口已被水磨平，不是新刻的。',
          '那渔人一双赤脚泡得发白，脚趾缝里干干净净——是常年在船上的人。',
          '他实话实说：箱子沉得很，自己一个人抬不上，又不肯私自破了「官库」的规矩，这才来寻个能商量的人。'
        ],
        skillClue: { jian: '鉴宝眼力：铁箍连锈、旧款铸字，是真真正正的旧年官箱。', zhen: '阵感：箱底无暗索，箱盖也无机关——只是一只沉了百十年的旧官箱。' },
        taHint: '“肯把事摆到明面上商量的人，多半心里没鬼。”老龟慢慢道，“按规矩来，能得多少是多少。”',
        winText: '你唤来阿湄当见证，三人一齐把箱子抬上渡口石阶，当着来往船客的面请执法堂开了箱：里头半箱泥水，几枚前朝旧钱，和一册泡得发胀的渡运簿。执法堂把旧钱按例折成灵钱分了，那册渡运簿里夹着的旧航线，阿湄说比一箱子银子还值钱——她分了你一只寒潭藕当谢礼。',
        directTrapText: '你嫌烦，自己一个人下水去撬箱盖，撬了半宿，里头只有半箱泥水和几枚生锈的旧钱，还冻得手僵了一整日。',
        winLootMoney: 18, winLootItems: [['item_lotus', 2], ['item_yueli', 1]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { jian: ['how:ward', 'who:nobody'], zhen: ['how:ward'] } }
      }
    ]
  },

  /* ---------- 废丹房：余炉里滚出的「半枚火丹」 ---------- */
  {
    tplId: 'huodan', title: '废丹房余炉里的“半枚火丹”', tag: '废丹风声', region: 'feidan', regionTxt: '后山废丹房', costBuy: 0,
    introBase: '一个衣着体面的外乡丹客拦住你，说他愿出高价收「废丹房余炉里滚出来的火丹」，只是那炉近年返潮不敢靠近，想请你「代劳开炉取丹」，取出来对半分。',
    variants: [
      {
        who: 'merchant', whoName: '外乡丹客（自己不敢开的炉，拿你当试火的替死鬼；所谓对半分，分的是你被烧剩的东西）', want: 'essence', how: 'drug', bestStrategy: 'jie', difficulty: 48, pool: 144,
        look: '他指甲修得干干净净，偏偏袖口内衬焦了一片；手里把玩着一只小瓷瓶，凑近有股呛人的燥药味。',
        clues: [
          '他袖口内衬焦了一片，边缘卷得发硬——是凑近炉口时被窜出的火燎的。他自己试过一次，才来找你。',
          '那小瓷瓶里装的是引火燥药——他打算趁你开炉前往炉膛里撒一把，把火催到最旺。',
          '他嘴上说「对半分」，可说到「火丹长什么样」时答得含糊——他只关心炉什么时候开，不关心丹。',
          '你问他为何不叫丹房的人一起开，他笑说「丹房的人来了，还有咱们的份吗」——他怕的不是丹房，是懂火候的人。'
        ],
        skillClue: { dan: '丹道眼力：火丹出炉须先退余火、以湿布压口；他催你「趁热开炉」是外行话，真懂丹的不会这么说。', fu: '符道感应：他袖中藏着一包燥药粉，药味呛鼻——那是催火用的。' },
        taHint: '“肯出高价雇你动手的人，先想想他自己为什么不动手。”老龟道，“你去问问守炉的老头，这炉该不该开。”',
        winText: '你笑着应下，转头就把那外乡丹客领到了半聋老头面前：「老人家，这位说要趁热开炉取丹。」老头耳朵虽背，眼却不花，一把揪住那丹客的袖子往炉口一按，袖里那包燥药粉撒了一地。执法堂的人随后赶到，丹客被押走时还念叨着「我出钱的呀」。老头朝炉膛里指了指：余炉深处真有一枚将成的火丹，得等他自己退火——他取了出来，掰了一半给你。',
        directTrapText: '你依着他的话趁热开了炉。炉膛里「呼」地窜起一团火，把你半条袖子燎成焦炭，脸上火辣辣地疼。等你捂着胳膊退开，那丹客早把炉膛里滚出的半枚火丹拾进袖里，溜得没影了。',
        winLootMoney: 28, winLootItems: [['item_huodan', 1], ['item_huodan_zha', 2]],
        _tags: { c: [['who:merchant', 'how:drug'], ['how:drug', 'want:essence'], ['who:merchant', 'want:essence'], ['who:steward', 'how:drug']], s: { dan: ['how:drug', 'who:merchant'], fu: ['how:drug'] } }
      },
      {
        who: 'nobody', whoName: '废丹房余炉里真有一枚将成的火丹（守炉老头守着火候，肯等的人分得半枚）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 45, pool: 122,
        look: '半聋老头蹲在炉边扒炉灰，见你来了，朝炉膛里努努嘴：「急不得，再候两日。候到了，一人一半。」',
        clues: [
          '你凑近炉口：炉膛深处的赤光一明一暗，像有东西在里面呼吸——那是丹在自行退火。',
          '炉边石台上摆着两只粗瓷碗，碗底各压着一张字条：「儿一半，客一半」——老头早备好了分的法子。',
          '炉灰被拨得整整齐齐，火口留着一道细缝——是懂火候的人特意留的「退火眼」。',
          '老头把耳朵凑到炉壁上听了一会儿，咧嘴笑：「还差两日。」他不催你，也不收你一文钱。'
        ],
        skillClue: { dan: '丹道眼力：炉火一明一暗是丹在退火；此时开炉必炸，等火候自收方成。', zhen: '阵感：炉口无燥药、无催火痕，只有一道留好的退火缝。' },
        taHint: '“肯让你等的，多半是真的。”老龟慢慢道，“急吼吼催你开炉的，才要留神。”',
        winText: '你在废丹房陪老头守了两日炉。第三日清晨炉火自收，老头拿铁钳从炉膛里夹出半枚赤纹火丹，用粗瓷碗盛了，推到两人中间：「你一半，我一半。」你接过那半枚，入手微温，赤纹像活的一样在丹面上游。',
        directTrapText: '你等不及，提前把炉盖掀了。炉膛里的赤光「噗」地一暗，那半枚火丹炸成了满炉火星，只剩下几块焦渣——老头叹了口气，没骂你，只把炉灰重新拨平。',
        winLootMoney: 12, winLootItems: [['item_huodan', 1]],
        _tags: { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { dan: ['want:honest', 'how:ward'], zhen: ['how:ward'] } }
      }
    ]
  }
);

/* ---------------- 7. 证据上槽标签（口径同 V08_OPP_TAGS） ---------------- */
Object.assign(V08_OPP_TAGS, {
  'songjun:0': { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:essence'], ['who:local', 'want:essence'], ['how:ambush', 'want:money']], s: { nong: ['who:local'], zhen: ['how:ambush'] } },
  'songjun:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { nong: ['want:honest', 'how:ward'], zhen: ['how:ward', 'who:nobody'] } },
  'canfu:0': { c: [['who:introducer', 'how:array'], ['how:array', 'want:essence'], ['who:introducer', 'want:essence'], ['who:introducer', 'how:array', 'want:arraytest']], s: { fu: ['how:array', 'who:introducer'], jian: ['who:introducer'] } },
  'canfu:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { fu: ['want:honest', 'how:ward'], jian: ['how:ward', 'who:nobody'] } },
  'chenxiang:0': { c: [['who:local', 'how:ambush'], ['how:ambush', 'want:money'], ['who:local', 'want:money'], ['who:local', 'how:ambush', 'want:money']], s: { jian: ['who:local'], zhen: ['how:ambush'] } },
  'chenxiang:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { jian: ['how:ward', 'who:nobody'], zhen: ['how:ward'] } },
  'huodan:0': { c: [['who:merchant', 'how:drug'], ['how:drug', 'want:essence'], ['who:merchant', 'want:essence'], ['who:steward', 'how:drug']], s: { dan: ['how:drug', 'who:merchant'], fu: ['how:drug'] } },
  'huodan:1': { c: [['who:nobody', 'want:honest'], ['want:honest', 'how:ward'], ['who:nobody', 'how:ward'], ['how:ward', 'want:honest']], s: { dan: ['want:honest', 'how:ward'], zhen: ['how:ward'] } }
});
