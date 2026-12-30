/* =========================================================
   v1.1 之三：2D 勘验特写 —— 点人或物弹出宣纸墨线特写，玩家自己在图上找疑点
   - 12 个可勘验目标（5 人 + 7 物）；每个 3~4 处可点圈，依当前真相（甲/乙/丙）给不同结论
   - 点中疑点：若对应真线索 → addClue 入卷宗；非疑点 → 只给一句“没什么异样”
   - 首次在某一特写里细看，耗 1 刻（15 分钟）；每处疑点只能被“发现”一次（记入 state.inspect）
   ========================================================= */
let _v11InspectCur = null;
let _v11InspectOpen = false;

function v11InspectEnsureState(){
  if (!state.inspect || typeof state.inspect !== 'object') state.inspect = { paid: {}, found: {}, autoShown: {} };
  if (!state.inspect.paid) state.inspect.paid = {};
  if (!state.inspect.found) state.inspect.found = {};
  if (!state.inspect.autoShown) state.inspect.autoShown = {};
  return state.inspect;
}
function v11InspectFound(key, spotId){ return !!v11InspectEnsureState().found[key + ':' + spotId]; }

function v11InspectResolve(spot){
  const tid = state.truthId || 'jia';
  return spot[tid] || spot.any || spot.decoy || { text: '看不出什么异样。' };
}
function v11InspectIsLead(spot){
  const r = v11InspectResolve(spot);
  return !!(r.clue || r.insight);
}

/* ---------------- 数据：12 个勘验特写 ---------------- */
const V11_INSPECT = {
  'npc:zhou': {
    title: '周师兄 · 近身特写', subtitle: '宗门山门前 · 青布袍、袖口、手、鞋',
    spots: [
      { id: 'cuff', name: '袖口', x: 238, y: 342, r: 34,
        jia: { clue: 'cuff_cinnabar_a', text: '你贴近一瞧：袖口沾着粗粒朱砂，混着雄黄与符灰——是布阵描线用的「阵砂」，绝非药铺磨细入药的丹砂。' },
        yi:  { clue: 'cuff_paper_b', text: '袖口那点朱砂里粘着一丝桑皮纸的纸浆纤维，和药铺包药纸一模一样。' },
        bing:{ insight: '周师兄袖口无朱砂，指甲缝有苦药味。', text: '周师兄袖口干干净净，只有几根草屑，没有半点朱砂。' } },
      { id: 'nails', name: '指缝', x: 198, y: 390, r: 24,
        bing: { insight: '周师兄指甲缝有苦药味，接触过干草药。', text: '指甲缝里有股子苦药味，像摸过干草药又拿皂角洗过手。' },
        any:  { text: '指甲修得干净，指腹有些薄茧，是常年握剑的印子。' } },
      { id: 'pouch', name: '袖袋', x: 450, y: 290, r: 30,
        any:  { text: '袖袋里鼓鼓囊囊，掏出来一看原是半块干粮和两枚灵钱。' } },
      { id: 'shoe', name: '鞋', x: 342, y: 434, r: 28,
        any:  { text: '青布鞋面沾着山门的黄土，鞋底很新——他今天没怎么走过山路。' } }
    ]
  },
  'npc:elder': {
    title: '值守老执事 · 案头特写', subtitle: '宗门山门值守处 · 出入簿、时辰簿、水晶片',
    spots: [
      { id: 'ledger', name: '出入名簿', x: 245, y: 362, r: 44,
        any: { clue: 'invitation_ledger', text: '夹红签的那页写得清楚：前两名失踪的外门弟子，领签条上的保人都是「周师兄」。' } },
      { id: 'clockbook', name: '时辰簿', x: 585, y: 364, r: 38,
        any: { clue: 'noon_depart', text: '出入时辰簿墨迹未褪：两人一前一后，都在午时正前后两刻出山，再没回来。' } },
      { id: 'glasses', name: '水晶片', x: 400, y: 150, r: 30,
        any: { text: '铜框水晶片擦得发亮，镜片后一双老眼浑浊却精明。' } }
    ]
  },
  'npc:shop': {
    title: '药铺掌柜 · 柜台特写', subtitle: '百草堂柜台 · 包药纸、手、袖口、算盘',
    spots: [
      { id: 'paper', name: '包药纸', x: 350, y: 335, r: 34,
        yi:  { clue: 'paper_cinnabar', text: '竹镊拨开折缝：里面嵌着一层朱砂末。包药时手重一点，朱砂就会蹭上接药人的袖口。' },
        any: { clue: 'paper_clean', text: '四张桑皮纸干干净净，只有甘草与草根味，折缝里连半点红粉都没有。' } },
      { id: 'finger', name: '指腹', x: 452, y: 350, r: 22,
        yi:  { insight: '掌柜指腹有研粉暗红痕，袖口内侧蹭着洗不掉的朱砂印。', text: '他拇指内侧有一线暗红，浸进纹路里洗不掉——一个卖药掌柜，指腹沾的却是画符人用的陈朱砂。' },
        any: { text: '指腹是寻常草药的黄渍，干干净净。' } },
      { id: 'cuff2', name: '袖口内侧', x: 516, y: 346, r: 22,
        yi:  { insight: '掌柜袖口内侧有洗不掉的朱砂印。', text: '袖口内侧蹭着一道暗红印子，皂角也洗不淡。' },
        any: { text: '袖口内侧只有药渍，没什么异样。' } },
      { id: 'abacus', name: '算盘', x: 195, y: 328, r: 34,
        any: { text: '算盘珠被手指磨得油亮，横梁上刻着几道谁也看不懂的细记号。' } }
    ]
  },
  'npc:clerk': {
    title: '药铺伙计 · 门前特写', subtitle: '百草堂门边 · 簸箕草根、后堂药篓、神色',
    spots: [
      { id: 'herb', name: '簸箕里的草根', x: 580, y: 342, r: 50,
        any: { clue: 'grass_offseason', text: '“哪能采啊！”伙计拨着簸箕，“柜上卖的仍是去年的陈根——这时节野生的连薹都没抽，除非有人天天拿药汤浇。”' } },
      { id: 'basket', name: '后堂药篓', x: 150, y: 345, r: 42,
        any: { text: '药篓里装的全是去年的陈根，干得发脆。' } },
      { id: 'whisper', name: '他的神色', x: 390, y: 178, r: 24,
        any: { text: '他欲言又止，往后堂柜台的方向瞟了一眼，像是有话不敢说。' } }
    ]
  },
  'npc:wood': {
    title: '老樵夫 · 柴棚边特写', subtitle: '断魂涧柴棚 · 斗笠、烟袋、柴刀、布鞋',
    spots: [
      { id: 'hat', name: '斗笠', x: 400, y: 100, r: 48,
        bing: { text: '斗笠沿上全是新雨点，他刚才说“没挨过涧口”，可这雨只有涧口才下得这么密。' },
        any:  { text: '斗笠编得细密，沿上磨得发亮。' } },
      { id: 'pipe', name: '烟袋', x: 548, y: 256, r: 28,
        any:  { text: '烟袋锅磕得发亮，里面是寻常旱烟丝，没别的。' } },
      { id: 'knife', name: '腰间柴刀', x: 320, y: 320, r: 36,
        bing: { clue: 'rusty_knife_c', text: '不是新刀！刃口厚锈一层压一层，崩口都锈圆了；刀柄缠的麻绳却是新的。砍了几十年柴的人，吃饭的家伙不该锈成一块废铁。' },
        any:  { text: '刃口雪亮，只有两处砍节疤崩的小口——天天用的刀。' } },
      { id: 'shoe', name: '鞋帮', x: 338, y: 430, r: 30,
        bing: { clue: 'noon_fisher_c', text: '他千层底鞋帮上糊着涧底特有的黑淤——北坡是干黄土，只有涧底溪边才是这种黑泥。' },
        any:  { text: '布鞋鞋帮干干净净，沾的是北坡的干黄土。' } }
    ]
  },
  'poi:lion_base': {
    title: '石狮底座 · 刻痕特写', subtitle: '宗门山门 · 须弥座背阴面',
    spots: [
      { id: 'carving', name: '凹槽刻字', x: 400, y: 362, r: 58,
        any: { clue: 'noon_warning', text: '须弥座背阴的凹槽里刻着一句前人旧谚：「落阳涧，日过午，金乌坠水鬼敲门。」' } },
      { id: 'claw', name: '抓痕', x: 288, y: 298, r: 30,
        any: { text: '旁边还有几道新些的指甲抓痕，不知道谁在这里停过脚。' } },
      { id: 'moss', name: '青苔', x: 510, y: 272, r: 30,
        any: { text: '青苔厚厚一层，把狮爪都糊住了一半。' } }
    ]
  },
  'poi:market_paper': {
    title: '柜上的药包纸 · 折缝特写', subtitle: '百草堂柜台 · 四张摊开的桑皮纸',
    spots: [
      { id: 'fold', name: '纸折缝', x: 400, y: 225, r: 52,
        yi:  { clue: 'paper_cinnabar', text: '折缝里藏着一圈暗红细砂——不是药材，是掺进包药纸折层里的朱砂末。药包递给谁，朱砂就蹭到谁的袖口。' },
        any: { clue: 'paper_clean', text: '折缝里干干净净，只有一点甘草末。这一局里，药铺的纸包是清白的。' } },
      { id: 'herb', name: '纸角药末', x: 260, y: 360, r: 32,
        any: { text: '纸包上散落的甘草末，寻常药香。' } },
      { id: 'seal', name: '药包签', x: 600, y: 328, r: 30,
        any: { text: '药包签上写着「引气散 · 三服」，字迹是伙计的。' } }
    ]
  },
  'poi:market_ledger': {
    title: '百草堂流水账册 · 页内特写', subtitle: '柜台镇纸下 · 近两月流水',
    spots: [
      { id: 'line', name: '三月初七这一行', x: 400, y: 230, r: 56,
        jia: { clue: 'shop_sand_a', text: '三月里朱砂账只有两笔：一笔细砂，一笔「粗粒阵砂一匣，外门客现银」——半斤阵砂，够画一座不小的阵。' },
        yi:  { clue: 'ledger_zhou', text: '三月初七那行字：『周姓，订引气散三服，收银九两。』引气散主药正是三阴草——有人借周师兄的名头在账上落了一笔。' },
        bing:{ clue: 'wood_bought_sand', text: '二月末一笔：「柴客换朱砂半斤」，后面的「退」字又划掉了——卖柴老汉换走了不怕雨的粗砂。' } },
      { id: 'brush', name: '毛笔', x: 606, y: 250, r: 28,
        any: { text: '笔尖还湿着，墨是刚研的。' } },
      { id: 'weight', name: '铜镇纸', x: 645, y: 123, r: 28,
        any: { text: '铜镇纸压着账角，底下什么也没夹。' } }
    ]
  },
  'poi:market_herb': {
    title: '街角药材摊 · 三阴草样特写', subtitle: '青梧坊 · 簸箕里的干草根',
    spots: [
      { id: 'root', name: '根须', x: 400, y: 300, r: 46,
        any: { clue: 'grass_offseason', text: '根须上带着药汤浸过的青皮——这是人工催出来的“假壮苗”，药性浮在皮上，吃多了气血逆行。' } },
      { id: 'leaf', name: '草叶', x: 430, y: 210, r: 32,
        any: { text: '叶片肥厚得过了头，绿得发亮。' } },
      { id: 'label', name: '标签', x: 562, y: 250, r: 28,
        any: { text: '标签写着「断魂涧三阴草样」，边角被水汽洇皱了。' } }
    ]
  },
  'poi:ravine_array': {
    title: '朱砂阵位环 · 俯瞰特写', subtitle: '断魂涧 · 石地三环朱砂与八块青石',
    spots: [
      { id: 'ring', name: '朱砂走势', x: 190, y: 188, r: 42,
        jia: { clue: 'array_lockyang', text: '三环朱砂的走势全往中心收，八块青石外八字压阵——是要把站在阵里的人阳气“锁住”。这是「锁阳困阵」，不是聚灵阵。' },
        yi:  { clue: 'array_ink_b', text: '刮一点干砂在指尖捻开：混着松烟胶与一点苦药味——这是药铺防潮包药的手艺，山里散修没这个讲究。' },
        bing:{ insight: '涧中阵纹顺着午时日光方位收口，画阵人在等午时阳气。', text: '阵纹每一道折角都对着午时太阳照进涧底的方向——画阵的人算准的是天时，不是法力。' } },
      { id: 'eye', name: '阵眼青石', x: 576, y: 314, r: 28,
        jia: { insight: '阵眼在东南侧红点青石，刻石被人新挪过三寸。', text: '东南侧这块青石顶端被人新点了红豆大的一点朱砂，正是阵眼；石根新土翻起，被人挪过三寸。' },
        any: { text: '一块普通的青石，苔痕自然。' } },
      { id: 'print', name: '脚印', x: 320, y: 372, r: 28,
        any: { text: '湿泥上有一串脚印，比你的脚大两号，在阵边站了好一会儿。' } }
    ]
  },
  'poi:ravine_herb': {
    title: '幽蓝三阴草 · 根茎特写', subtitle: '断魂涧石缝 · 幽幽蓝光',
    spots: [
      { id: 'root', name: '根茎', x: 402, y: 300, r: 42,
        any: { clue: 'grass_offseason', text: '根头青得发虚——根本不到采收的节气。这是连根浇了半月猛药的催肥草，拔起来药性就散！' } },
      { id: 'glow', name: '蓝光', x: 405, y: 150, r: 44,
        any: { text: '幽幽蓝光从叶脉里透出来，像是被什么定住了精气神。' } }
    ]
  },
  'poi:ravine_knife': {
    title: '柴棚与柴刀 · 刃口特写', subtitle: '断魂涧柴棚 · 木桩、柴刀、干柴堆',
    spots: [
      { id: 'blade', name: '柴刀刃口', x: 420, y: 245, r: 42,
        bing: { clue: 'rusty_knife_c', text: '刃口厚锈起鳞、崩口都锈圆了——不对，这层锈浮得很，是浓盐水泡了一夜的假锈。刀根挡手处却有旧包浆：刀没换。' },
        any:  { text: '刃口雪亮，只有两处砍节疤崩的小口——这是天天砍柴用的刀。' } },
      { id: 'rope', name: '刀柄麻绳', x: 590, y: 240, r: 26,
        bing: { insight: '锈柴刀为盐水做旧，刀柄新绳亦是后换。', text: '刀柄麻绳白生生的，像是昨天刚缠上去的；刀根却油亮包浆——换的是这层假锈和这根新绳。' },
        any:  { text: '麻绳缠得结实，浸透了汗色。' } },
      { id: 'pile', name: '干柴堆', x: 690, y: 380, r: 40,
        any:  { text: '干柴码得整整齐齐，是新劈的。' } }
    ]
  }
};

/* ---------------- SVG 宣纸墨线画 ---------------- */
function v11InspectArt(key){
  const bg = '<rect width="800" height="450" fill="#e9dfc8"/><rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".55"/>';
  const seal = '<g transform="translate(742,398)" opacity=".8"><rect width="36" height="36" rx="3" fill="#8d3324"/><text x="18" y="16" font-size="11" fill="#f6ecd4" text-anchor="middle">衡照</text><text x="18" y="30" font-size="11" fill="#f6ecd4" text-anchor="middle">勘验</text></g>';
  let a = '';
  if (key === 'npc:zhou'){
    a = '<ellipse cx="400" cy="436" rx="200" ry="14" fill="#2b2016" opacity=".18"/>' +
      '<path d="M345 190 L455 190 L548 448 L252 448 Z" fill="#3f6f73" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M360 190 L400 250 L440 190" fill="none" stroke="#1f1a14" stroke-width="3"/>' +
      '<path d="M336 200 Q400 262 336 330" fill="none" stroke="#1f1a14" stroke-width="1.5" opacity=".4"/>' +
      '<path d="M300 240 L214 338 L250 370 L336 294" fill="#3f6f73" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M214 338 L250 370 L268 352 L232 320 Z" fill="#2e5559" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<circle cx="232" cy="330" r="2.4" fill="#9b2f22"/><circle cx="244" cy="336" r="2" fill="#9b2f22"/><circle cx="254" cy="350" r="2.6" fill="#9b2f22"/><circle cx="262" cy="358" r="1.8" fill="#9b2f22"/><circle cx="222" cy="348" r="1.8" fill="#9b2f22"/><circle cx="238" cy="356" r="2.2" fill="#9b2f22"/>' +
      '<circle cx="200" cy="388" r="21" fill="#e2c9a2" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<path d="M186 384 l8 6 M183 392 l9 6 M192 378 l8 6" stroke="#1f1a14" stroke-width="1.6" opacity=".7"/>' +
      '<rect x="424" y="268" width="54" height="48" rx="9" fill="#355f63" stroke="#1f1a14" stroke-width="2.6"/><path d="M432 290 h38" stroke="#1f1a14" stroke-width="1.5" opacity=".5"/>' +
      '<rect x="396" y="246" width="10" height="46" fill="#8d3324" opacity=".85"/>' +
      '<ellipse cx="338" cy="434" rx="44" ry="13" fill="#2b2016"/><ellipse cx="482" cy="434" rx="44" ry="13" fill="#2b2016"/>' +
      '<circle cx="400" cy="128" r="46" fill="#e2c9a2" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M354 110 Q400 44 446 110 Q422 88 400 92 Q378 88 354 110Z" fill="#231a12"/>' +
      '<ellipse cx="400" cy="60" rx="22" ry="14" fill="#231a12"/><line x1="380" y1="56" x2="420" y2="56" stroke="#b39252" stroke-width="4"/>' +
      '<path d="M380 134 Q388 128 396 134 M406 134 Q414 128 422 134" fill="none" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<path d="M390 158 Q400 164 410 158" fill="none" stroke="#1f1a14" stroke-width="2.6"/>';
  } else if (key === 'npc:elder'){
    a = '<rect x="90" y="318" width="620" height="124" fill="#7a5a34" stroke="#1f1a14" stroke-width="3.2"/><rect x="90" y="318" width="620" height="14" fill="#8d6d45" stroke="#1f1a14" stroke-width="2"/>' +
      '<path d="M320 320 Q318 204 400 198 Q482 204 480 320 Z" fill="#4a4a55" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M382 240 L400 288 L418 240" fill="none" stroke="#1f1a14" stroke-width="2.4"/>' +
      '<circle cx="400" cy="150" r="42" fill="#e2c9a2" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M356 130 Q400 92 444 130 Z" fill="#231a12"/><rect x="391" y="96" width="18" height="14" fill="#231a12"/>' +
      '<circle cx="382" cy="150" r="14" fill="rgba(190,225,235,.28)" stroke="#b39252" stroke-width="3.2"/>' +
      '<circle cx="418" cy="150" r="14" fill="rgba(190,225,235,.28)" stroke="#b39252" stroke-width="3.2"/>' +
      '<line x1="396" y1="150" x2="404" y2="150" stroke="#b39252" stroke-width="3.2"/>' +
      '<path d="M388 186 Q400 214 412 186" fill="none" stroke="#d8d2c0" stroke-width="4"/>' +
      '<g transform="rotate(-4 245 362)"><rect x="150" y="325" width="190" height="74" fill="#f4ebd4" stroke="#1f1a14" stroke-width="2.6"/><line x1="245" y1="325" x2="245" y2="399" stroke="#1f1a14" stroke-width="1.6"/>' +
      '<path d="M164 345 h70 M164 358 h70 M164 371 h60 M260 345 h66 M260 358 h60 M260 371 h50" stroke="#5a4a3a" stroke-width="1.6" opacity=".7"/><rect x="266" y="330" width="12" height="64" fill="#b8392b"/></g>' +
      '<g><rect x="522" y="336" width="128" height="58" fill="#eee4ca" stroke="#1f1a14" stroke-width="2.6"/><path d="M536 352 h100 M536 364 h100 M536 376 h84" stroke="#5a4a3a" stroke-width="1.6" opacity=".7"/><rect x="522" y="330" width="128" height="8" fill="#d9cfb4" stroke="#1f1a14" stroke-width="1.6"/></g>';
  } else if (key === 'npc:shop'){
    a = '<rect x="0" y="352" width="800" height="98" fill="#6f4f2c" stroke="#1f1a14" stroke-width="3.2"/><rect x="0" y="352" width="800" height="12" fill="#8d6d45"/>' +
      '<path d="M338 352 Q334 214 430 208 Q526 214 522 352 Z" fill="#5a4a66" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<circle cx="430" cy="150" r="46" fill="#e8cda6" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M388 118 Q430 86 472 118 Z" fill="#231a12"/><rect x="426" y="90" width="8" height="12" fill="#231a12"/>' +
      '<path d="M408 146 Q414 140 420 146 M440 146 Q446 140 452 146" fill="none" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<path d="M416 168 Q430 182 446 168" fill="none" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<g><rect x="120" y="300" width="150" height="54" rx="4" fill="#4a3520" stroke="#1f1a14" stroke-width="3"/>' +
      '<line x1="145" y1="304" x2="145" y2="350" stroke="#9a7a4a" stroke-width="2"/><line x1="170" y1="304" x2="170" y2="350" stroke="#9a7a4a" stroke-width="2"/><line x1="195" y1="304" x2="195" y2="350" stroke="#9a7a4a" stroke-width="2"/><line x1="220" y1="304" x2="220" y2="350" stroke="#9a7a4a" stroke-width="2"/><line x1="245" y1="304" x2="245" y2="350" stroke="#9a7a4a" stroke-width="2"/>' +
      '<circle cx="145" cy="318" r="5" fill="#c9a45a"/><circle cx="145" cy="332" r="5" fill="#c9a45a"/><circle cx="170" cy="322" r="5" fill="#c9a45a"/><circle cx="170" cy="340" r="5" fill="#c9a45a"/><circle cx="195" cy="316" r="5" fill="#c9a45a"/><circle cx="195" cy="330" r="5" fill="#c9a45a"/><circle cx="220" cy="324" r="5" fill="#c9a45a"/><circle cx="220" cy="338" r="5" fill="#c9a45a"/><circle cx="245" cy="318" r="5" fill="#c9a45a"/><circle cx="245" cy="334" r="5" fill="#c9a45a"/></g>' +
      '<g transform="rotate(-6 350 335)"><rect x="290" y="312" width="120" height="46" fill="#f4ebd4" stroke="#1f1a14" stroke-width="2.6"/><path d="M290 335 h120" stroke="#1f1a14" stroke-width="1.4" opacity=".5"/><path d="M290 312 L410 358 M410 312 L290 358" stroke="#9b2f22" stroke-width="1.4" opacity=".4"/></g>' +
      '<ellipse cx="452" cy="350" rx="26" ry="14" fill="#e8cda6" stroke="#1f1a14" stroke-width="2.4"/>' +
      '<path d="M440 348 h4 M448 346 v8 M456 346 v8" stroke="#1f1a14" stroke-width="1.6"/>' +
      '<path d="M484 330 L544 336 L540 362 L484 356 Z" fill="#5a4a66" stroke="#1f1a14" stroke-width="2.6"/>';
  } else if (key === 'npc:clerk'){
    a = '<ellipse cx="390" cy="442" rx="150" ry="12" fill="#2b2016" opacity=".16"/>' +
      '<path d="M60 330 Q70 402 150 406 Q230 402 240 330 Z" fill="#b28d46" stroke="#1f1a14" stroke-width="3.2"/><path d="M72 330 Q150 258 228 330" fill="none" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M86 352 Q150 372 214 352" fill="none" stroke="#1f1a14" stroke-width="1.6" opacity=".5"/>' +
      '<ellipse cx="580" cy="352" rx="128" ry="46" fill="#c9a45a" stroke="#1f1a14" stroke-width="3.2"/><ellipse cx="580" cy="344" rx="102" ry="32" fill="#b28d46" stroke="#1f1a14" stroke-width="2"/>' +
      '<g stroke="#4f6b3a" stroke-width="3" fill="none"><path d="M500 340 q28 -22 60 -6"/><path d="M540 350 q34 -16 70 0"/><path d="M520 356 q30 8 66 -2"/><path d="M566 334 q24 -14 50 4"/></g>' +
      '<path d="M300 400 Q300 238 390 232 Q480 238 480 400 Z" fill="#5f7a55" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<circle cx="390" cy="162" r="36" fill="#e8cda6" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<circle cx="360" cy="128" r="13" fill="#231a12"/><circle cx="420" cy="128" r="13" fill="#231a12"/><path d="M354 152 Q390 118 426 152 Q390 140 354 152Z" fill="#231a12"/>' +
      '<circle cx="378" cy="158" r="2.6" fill="#1f1a14"/><circle cx="402" cy="158" r="2.6" fill="#1f1a14"/><path d="M382 176 Q390 170 398 176" fill="none" stroke="#1f1a14" stroke-width="2.2"/>';
  } else if (key === 'npc:wood'){
    a = '<ellipse cx="400" cy="442" rx="210" ry="12" fill="#2b2016" opacity=".16"/>' +
      '<path d="M300 402 Q298 244 400 232 Q502 244 500 402 Z" fill="#6b5a44" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M372 232 L400 292 L428 232" fill="none" stroke="#1f1a14" stroke-width="2.4"/>' +
      '<circle cx="400" cy="182" r="34" fill="#e2c9a2" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M384 208 Q400 240 416 208" fill="#d8d2c0" stroke="#1f1a14" stroke-width="1.6"/>' +
      '<circle cx="388" cy="176" r="2.6" fill="#1f1a14"/><circle cx="412" cy="176" r="2.6" fill="#1f1a14"/>' +
      '<line x1="420" y1="206" x2="540" y2="252" stroke="#3a2c1e" stroke-width="6"/><ellipse cx="548" cy="256" rx="14" ry="9" fill="#3a2c1e"/>' +
      '<path d="M560 240 q10 -12 2 -22 M572 242 q12 -14 4 -26" fill="none" stroke="#8d7a5c" stroke-width="2" opacity=".7"/>' +
      '<g transform="rotate(16 320 320)"><rect x="268" y="296" width="72" height="30" fill="#6b4a3a" stroke="#1f1a14" stroke-width="2.6"/><rect x="340" y="304" width="50" height="14" rx="5" fill="#c9a45a" stroke="#1f1a14" stroke-width="2.6"/></g>' +
      '<ellipse cx="338" cy="430" rx="46" ry="14" fill="#2b2016"/><ellipse cx="470" cy="430" rx="46" ry="14" fill="#2b2016"/>' +
      '<ellipse cx="330" cy="434" rx="18" ry="5" fill="#3b2c1e"/><ellipse cx="324" cy="428" rx="10" ry="3" fill="#3b2c1e"/>' +
      '<path d="M250 140 L400 44 L550 140 Z" fill="#c9a45a" stroke="#1f1a14" stroke-width="3.2"/><ellipse cx="400" cy="142" rx="152" ry="14" fill="#b28d46" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M330 116 L400 70 M470 116 L400 70" stroke="#1f1a14" stroke-width="1.4" opacity=".45"/>';
  } else if (key === 'poi:lion_base'){
    a = '<rect x="0" y="410" width="800" height="40" fill="#b0aa9a" opacity=".6"/>' +
      '<rect x="220" y="222" width="360" height="22" fill="#9c968a" stroke="#1f1a14" stroke-width="3"/>' +
      '<rect x="240" y="244" width="320" height="184" fill="#b6b0a0" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M280 350 h240 M280 366 h200 M280 382 h220 M280 398 h170" stroke="#5a5244" stroke-width="2.2" opacity=".65" stroke-dasharray="10 6 4 5"/>' +
      '<path d="M270 300 l32 24 M278 290 l32 24 M286 280 l32 24" stroke="#4a3a2a" stroke-width="3"/>' +
      '<ellipse cx="514" cy="268" rx="40" ry="18" fill="#6f8a55" opacity=".55"/><ellipse cx="490" cy="280" rx="20" ry="10" fill="#6f8a55" opacity=".5"/>' +
      '<path d="M300 232 Q290 118 400 112 Q510 118 500 232 Z" fill="#bdb7a7" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<circle cx="322" cy="140" r="22" fill="#a8a294" stroke="#1f1a14" stroke-width="2.4"/><circle cx="478" cy="140" r="22" fill="#a8a294" stroke="#1f1a14" stroke-width="2.4"/><circle cx="340" cy="176" r="18" fill="#a8a294" stroke="#1f1a14" stroke-width="2.4"/><circle cx="460" cy="176" r="18" fill="#a8a294" stroke="#1f1a14" stroke-width="2.4"/>' +
      '<circle cx="400" cy="118" r="44" fill="#c9c3b4" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<circle cx="384" cy="110" r="5" fill="#1f1a14"/><circle cx="416" cy="110" r="5" fill="#1f1a14"/><path d="M384 136 Q400 146 416 136" fill="none" stroke="#1f1a14" stroke-width="2.6"/>';
  } else if (key === 'poi:market_paper'){
    const redDots = (state.truthId === 'yi')
      ? '<g fill="#9b2f22"><circle cx="352" cy="208" r="2.6"/><circle cx="372" cy="222" r="2.2"/><circle cx="396" cy="238" r="2.8"/><circle cx="420" cy="226" r="2.4"/><circle cx="444" cy="214" r="2.2"/><circle cx="386" cy="204" r="2"/><circle cx="432" cy="242" r="2.4"/><circle cx="360" cy="240" r="2"/></g>'
      : '';
    a = '<rect x="0" y="300" width="800" height="150" fill="#6f4f2c" stroke="#1f1a14" stroke-width="3"/><rect x="0" y="300" width="800" height="10" fill="#8d6d45"/>' +
      '<g transform="rotate(7 600 210)"><rect x="510" y="150" width="170" height="130" fill="#eee4ca" stroke="#1f1a14" stroke-width="2.4"/><path d="M510 215 h170" stroke="#8d7a5c" stroke-width="1.3" opacity=".6"/></g>' +
      '<g transform="rotate(-5 220 350)"><rect x="150" y="290" width="160" height="120" fill="#eee4ca" stroke="#1f1a14" stroke-width="2.4"/></g>' +
      '<g transform="rotate(-8 400 225)"><rect x="300" y="150" width="200" height="150" fill="#f6eed8" stroke="#1f1a14" stroke-width="3"/><path d="M300 225 h200 M400 150 v150" stroke="#8d7a5c" stroke-width="1.6" stroke-dasharray="5 4"/>' + redDots + '</g>' +
      '<path d="M236 356 q14 -10 30 -2 M250 366 q16 -8 32 2 M270 350 q10 10 6 24" stroke="#6b6a4a" stroke-width="2.4" fill="none" opacity=".8"/>' +
      '<g transform="rotate(10 600 328)"><rect x="560" y="300" width="80" height="56" fill="#f2e8cf" stroke="#8d3324" stroke-width="2.2"/><text x="600" y="322" font-size="12" text-anchor="middle" fill="#5b231a">引气散</text><text x="600" y="340" font-size="12" text-anchor="middle" fill="#5b231a">三服</text></g>';
  } else if (key === 'poi:market_ledger'){
    a = '<rect x="140" y="90" width="520" height="300" fill="#f2e8cf" stroke="#1f1a14" stroke-width="3.4"/><line x1="400" y1="90" x2="400" y2="390" stroke="#1f1a14" stroke-width="2.6"/>' +
      '<g stroke="#4a3a2a" stroke-width="2" opacity=".65" stroke-dasharray="24 5 12 6 30 5 8 6">' +
      '<path d="M160 128 h220 M160 152 h220 M160 176 h220 M160 200 h220 M160 224 h220 M160 248 h220 M160 272 h220 M160 296 h220 M160 320 h220 M160 344 h220 M160 368 h180"/>' +
      '<path d="M420 128 h220 M420 152 h220 M420 176 h220 M420 200 h220 M420 224 h220 M420 248 h220 M420 272 h220 M420 296 h220 M420 320 h220 M420 344 h220 M420 368 h190"/></g>' +
      '<line x1="694" y1="334" x2="600" y2="250" stroke="#3a2c1e" stroke-width="7"/><path d="M600 250 L583 235 L592 253 Z" fill="#231a12"/>' +
      '<rect x="600" y="110" width="92" height="26" rx="4" fill="#a8863f" stroke="#1f1a14" stroke-width="2.6"/>';
  } else if (key === 'poi:market_herb'){
    a = '<ellipse cx="400" cy="270" rx="250" ry="120" fill="#c9a45a" stroke="#1f1a14" stroke-width="3.2"/><ellipse cx="400" cy="262" rx="215" ry="96" fill="#b28d46" stroke="#1f1a14" stroke-width="2"/>' +
      '<g stroke="#4f6b3a" stroke-width="3.4" fill="none"><path d="M300 292 Q360 180 440 210"/><path d="M340 300 Q392 190 470 224"/><path d="M380 306 Q420 226 492 250"/></g>' +
      '<g fill="#5f7a55" stroke="#1f1a14" stroke-width="1.6"><ellipse cx="352" cy="214" rx="26" ry="9" transform="rotate(-32 352 214)"/><ellipse cx="398" cy="222" rx="26" ry="9" transform="rotate(-24 398 222)"/><ellipse cx="446" cy="236" rx="24" ry="8" transform="rotate(-18 446 236)"/></g>' +
      '<g stroke="#3f5a2e" stroke-width="2.6" fill="none"><path d="M360 302 q-18 34 -42 48"/><path d="M382 310 q-6 36 -22 52"/><path d="M404 312 q6 36 12 54"/><path d="M426 306 q20 30 26 50"/><path d="M396 306 q0 24 -4 34"/></g>' +
      '<g transform="rotate(8 562 250)"><rect x="520" y="224" width="84" height="52" fill="#f2e8cf" stroke="#8d3324" stroke-width="2.2"/><text x="562" y="246" font-size="12" text-anchor="middle" fill="#5b231a">三阴草</text><text x="562" y="264" font-size="12" text-anchor="middle" fill="#5b231a">样</text></g>';
  } else if (key === 'poi:ravine_array'){
    let stones = '';
    const pts = [[400, 90], [641, 152], [676, 288], [563, 386], [400, 412], [237, 386], [124, 288], [159, 152]];
    pts.forEach(function(p, i){
      stones += '<rect x="' + (p[0] - 16) + '" y="' + (p[1] - 12) + '" width="32" height="24" rx="4" transform="rotate(' + (i * 37 % 30 - 15) + ' ' + p[0] + ' ' + p[1] + ')" fill="#8a8474" stroke="#1f1a14" stroke-width="2.2"/>';
    });
    a = '<rect width="800" height="450" fill="#46524b"/><rect x="10" y="10" width="780" height="430" fill="none" stroke="#8d7a5c" stroke-width="1.5" opacity=".4"/>' +
      '<ellipse cx="400" cy="230" rx="232" ry="132" fill="none" stroke="#a3352a" stroke-width="8" opacity=".92"/>' +
      '<ellipse cx="400" cy="230" rx="160" ry="90" fill="none" stroke="#a3352a" stroke-width="5.5" opacity=".9"/>' +
      '<ellipse cx="400" cy="230" rx="88" ry="48" fill="none" stroke="#a3352a" stroke-width="4.5" opacity=".9"/>' +
      '<path d="M400 98 V362 M168 230 H632 M236 137 L564 323 M564 137 L236 323" stroke="#a3352a" stroke-width="2.4" opacity=".55"/>' + stones +
      '<circle cx="576" cy="314" r="6" fill="#c0392b"/><circle cx="576" cy="314" r="11" fill="none" stroke="#c0392b" stroke-width="2" opacity=".7"/>' +
      '<ellipse cx="322" cy="372" rx="12" ry="6" fill="#2b2016" opacity=".55" transform="rotate(-24 322 372)"/><ellipse cx="352" cy="386" rx="10" ry="5" fill="#2b2016" opacity=".45" transform="rotate(-18 352 386)"/>';
  } else if (key === 'poi:ravine_herb'){
    a = '<rect width="800" height="450" fill="#3c4740"/>' +
      '<path d="M60 450 Q70 200 250 160 Q400 60 570 150 Q750 190 750 450 Z" fill="#4a544c" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M360 450 Q390 320 380 230 M420 450 Q420 340 450 240" stroke="#1f1a14" stroke-width="5" fill="none"/>' +
      '<ellipse cx="405" cy="190" rx="130" ry="96" fill="url(#inspGlow)"/>' +
      '<g stroke="#7fb2e8" stroke-width="3.6" fill="none"><path d="M392 258 Q362 196 330 146"/><path d="M398 254 Q386 186 372 126"/><path d="M404 252 Q404 180 408 120"/><path d="M410 254 Q426 188 448 132"/><path d="M416 260 Q446 202 480 158"/></g>' +
      '<g fill="#3f6f9a" stroke="#1f1a14" stroke-width="1.4"><ellipse cx="344" cy="164" rx="20" ry="7" transform="rotate(-52 344 164)"/><ellipse cx="384" cy="146" rx="20" ry="7" transform="rotate(-70 384 146)"/><ellipse cx="412" cy="140" rx="20" ry="7" transform="rotate(84 412 140)"/><ellipse cx="452" cy="152" rx="20" ry="7" transform="rotate(56 452 152)"/><ellipse cx="470" cy="172" rx="18" ry="6" transform="rotate(48 470 172)"/></g>' +
      '<path d="M366 262 q40 -20 80 0 q-8 44 -40 46 q-34 -4 -40 -46Z" fill="#5a7a4a" stroke="#1f1a14" stroke-width="2.4"/>';
  } else if (key === 'poi:ravine_knife'){
    a = '<rect width="800" height="450" fill="#4a4034"/><path d="M0 450 V420 H800 V450Z" fill="#3a3228"/>' +
      '<g stroke="#2b2016" stroke-width="1.5" opacity=".6"><path d="M40 0 V420 M120 0 V420 M200 0 V420 M640 0 V420 M720 0 V420"/></g>' +
      '<rect x="228" y="50" width="72" height="400" fill="#6b4a2a" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<path d="M300 200 L540 210 L560 250 L520 290 L300 280 Z" fill="#6b4a3a" stroke="#1f1a14" stroke-width="3.2"/>' +
      '<g fill="#4a2f20" opacity=".75"><ellipse cx="340" cy="228" rx="26" ry="10"/><ellipse cx="400" cy="258" rx="30" ry="12"/><ellipse cx="462" cy="228" rx="24" ry="9"/><ellipse cx="500" cy="262" rx="22" ry="8"/><ellipse cx="372" cy="246" rx="20" ry="7"/></g>' +
      '<rect x="556" y="220" width="112" height="40" rx="14" fill="#8d6d45" stroke="#1f1a14" stroke-width="3"/>' +
      '<g stroke="#eadfc2" stroke-width="3.2"><path d="M572 222 L578 258 M586 222 L592 258 M600 222 L606 258 M614 222 L620 258"/></g>' +
      '<g stroke="#1f1a14" stroke-width="2.4" fill="#7a5a38"><ellipse cx="660" cy="372" rx="52" ry="20"/><ellipse cx="700" cy="398" rx="52" ry="20"/><ellipse cx="630" cy="404" rx="52" ry="20"/></g>';
  } else {
    a = '<text x="400" y="230" font-size="20" text-anchor="middle" fill="#5a4a3a">（无特写）</text>';
  }
  return bg + a + seal;
}

function v11InspectDefs(){
  return '<defs><radialGradient id="inspGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#9fd0ff" stop-opacity=".75"/><stop offset="60%" stop-color="#6fa3d8" stop-opacity=".28"/><stop offset="100%" stop-color="#6fa3d8" stop-opacity="0"/></radialGradient></defs>';
}

function v11InspectSvg(key){
  const sc = V11_INSPECT[key];
  if (!sc) return '';
  let spots = '';
  sc.spots.forEach(function(sp){
    const found = v11InspectFound(key, sp.id);
    spots += '<g class="insp-spot' + (found ? ' found' : '') + '" data-insp="' + sp.id + '">' +
      '<circle cx="' + sp.x + '" cy="' + sp.y + '" r="' + (sp.r || 30) + '"/>' +
      (found ? '<text x="' + (sp.x + 2) + '" y="' + (sp.y + 10) + '" class="insp-tick" text-anchor="middle">✓</text>' : '') +
      '<title>' + sp.name + '</title></g>';
  });
  return '<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid meet" class="insp-svg">' + v11InspectDefs() + v11InspectArt(key) + spots + '</svg>';
}

function v11InspectCount(key){
  const sc = V11_INSPECT[key];
  const leads = sc.spots.filter(v11InspectIsLead);
  const found = leads.filter(function(sp){ return v11InspectFound(key, sp.id); }).length;
  return { found: found, total: leads.length };
}

function v11InspectRender(key, msgHtml){
  const sc = V11_INSPECT[key];
  if (!sc) return;
  let ov = document.getElementById('inspectOverlay');
  if (!ov){
    ov = document.createElement('div');
    ov.id = 'inspectOverlay';
    document.body.appendChild(ov);
  }
  const cnt = v11InspectCount(key);
  const paid = !!v11InspectEnsureState().paid[key];
  if (!msgHtml) msgHtml = (ov._v11Key === key && ov._v11Msg) ? ov._v11Msg : '<span class="muted">图上金色虚线圈是可细看之处：照着线索想想哪里不对劲，点它一下。</span>';
  ov.innerHTML = '<div class="insp-wrap">' +
    '<div class="insp-head"><b>' + sc.title + '</b><span>' + sc.subtitle + ' · ' + (paid ? '已细看（耗时 1 刻）' : '细看将耗时 1 刻 / 15 分钟') + '</span><button id="inspClose">×</button></div>' +
    '<div class="insp-stage">' + v11InspectSvg(key) + '</div>' +
    '<div class="insp-foot"><div id="inspMsg">' + msgHtml + '</div><div id="inspCount">疑点 ' + cnt.found + ' / ' + cnt.total + '</div></div>' +
    '</div>';
  ov.classList.add('show');
  _v11InspectOpen = true; _v11InspectCur = key;
  ov._v11Msg = msgHtml; ov._v11Key = key;
  const cb = document.getElementById('inspClose');
  if (cb) cb.addEventListener('click', v11CloseInspect);
}

function v11OpenInspect(key, silent){
  if (!V11_INSPECT[key]) return false;
  _v11InspectOpen = true;
  v11InspectRender(key, null);
  if (!silent) renderHUD();
  return true;
}
function v11CloseInspect(){
  _v11InspectOpen = false;
  const ov = document.getElementById('inspectOverlay');
  if (ov) ov.classList.remove('show');
  renderHUD();
}

function v11InspectClick(key, spotId){
  const sc = V11_INSPECT[key];
  if (!sc) return null;
  const spot = sc.spots.find(function(s){ return s.id === spotId; });
  if (!spot) return null;
  const st = v11InspectEnsureState();
  const firstInScene = !st.paid[key];
  if (firstInScene){
    spendMinutes(15);
    st.paid[key] = true;
  }
  const alreadyFound = !!st.found[key + ':' + spot.id];
  st.found[key + ':' + spot.id] = true;
  const r = v11InspectResolve(spot);
  let msg = '';
  if (r.clue && CLUES[r.clue]){
    if (!state.clues.includes(r.clue)) addClue(r.clue, '勘验特写');
    msg = '<b style="color:#8fd0a5;">发现疑点 · ' + spot.name + '</b>　' + r.text + '　<b style="color:#f0cd7d;">→ 已录卷宗《' + CLUES[r.clue].title + '》</b>';
  } else if (r.insight){
    if (!state.insights.includes(r.insight)) addInsight(r.insight);
    msg = '<b style="color:#8fd3de;">看出门道 · ' + spot.name + '</b>　' + r.text + '　<b style="color:#8fd3de;">→ 百艺洞察：' + r.insight + '</b>';
  } else {
    msg = '<b style="color:#e8c26a;">' + spot.name + '</b>　' + (r.text || '看不出什么异样。') + (alreadyFound ? '' : '（不像是疑点）');
  }
  if (firstInScene) msg += '　<span class="muted">（细看耗时 1 刻）</span>';
  v11InspectRender(key, msg);
  try { renderAllUI(); } catch (e) {}
  return { key: key, spot: spotId, found: true, clue: r.clue || null, insight: r.insight || null, msg: msg };
}

/* ---------------- 事件与样式 ---------------- */
(function v11InspectEvents(){
  document.addEventListener('click', function(e){
    const ov = document.getElementById('inspectOverlay');
    if (!ov || !ov.classList.contains('show')) return;
    const g = e.target && e.target.closest ? e.target.closest('[data-insp]') : null;
    if (g && _v11InspectCur){
      e.stopPropagation();
      v11InspectClick(_v11InspectCur, g.getAttribute('data-insp'));
    }
  }, true);
  window.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && _v11InspectOpen){
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      v11CloseInspect();
    }
  }, true);
  const st = document.createElement('style');
  st.textContent = `
  #inspectOverlay{position:fixed;inset:0;z-index:70;display:none;align-items:center;justify-content:center;background:rgba(2,6,10,.74);}
  #inspectOverlay.show{display:flex;}
  .insp-wrap{width:min(880px,calc(100vw - 28px));max-height:94vh;overflow:auto;background:#14110c;border:1px solid #b39252;border-radius:6px;box-shadow:0 24px 70px rgba(0,0,0,.75);padding:10px 14px 12px;}
  .insp-head{display:flex;align-items:baseline;gap:10px;margin-bottom:6px;}
  .insp-head b{color:#f0cd7d;font-size:16px;letter-spacing:.08em;}
  .insp-head span{color:rgba(239,231,210,.62);font-size:11.5px;flex:1;}
  #inspClose{appearance:none;background:none;border:1px solid rgba(217,181,108,.4);color:#efe7d2;border-radius:3px;width:28px;height:28px;font-size:16px;line-height:1;cursor:pointer;}
  #inspClose:hover{color:var(--gold);border-color:var(--gold);}
  .insp-stage{border:1px solid rgba(217,181,108,.45);border-radius:4px;overflow:hidden;background:#e9dfc8;}
  .insp-svg{display:block;width:100%;height:auto;max-height:60vh;}
  .insp-spot{cursor:pointer;}
  .insp-spot circle{fill:rgba(255,215,130,.10);stroke:#9a6a1e;stroke-width:2.6;stroke-dasharray:6 5;}
  .insp-spot:hover circle{fill:rgba(255,215,130,.3);stroke:#c9851f;}
  .insp-spot.found circle{fill:rgba(80,150,105,.2);stroke:#2e7d4f;stroke-dasharray:none;}
  .insp-tick{font-size:30px;fill:#2e7d4f;font-weight:700;pointer-events:none;}
  .insp-foot{display:flex;justify-content:space-between;gap:12px;margin-top:7px;font-size:12.5px;line-height:1.7;}
  #inspMsg{flex:1;color:#f0e6d0;}
  #inspCount{color:#e8c26a;white-space:nowrap;font-weight:700;}
  `;
  document.head.appendChild(st);
})();

/* ---------------- 接入 openInteraction：可勘验目标自动弹出特写 + 对话窗里留按钮 ---------------- */
function v11InspectAttach(info){
  const key = info.kind + ':' + info.id;
  if (!V11_INSPECT[key]) return;
  if (info.kind === 'npc' && info.id === 'shop' && typeof isShopClosed === 'function' && isShopClosed()) return;
  const box = document.getElementById('modalBox');
  if (!box) return;
  const talkTarget = box.querySelector('[data-tact]');
  if (talkTarget && !document.getElementById('v11InspectBtn')){
    const btnHtml = '<div style="margin:2px 0 10px;"><button class="btn sm gold" id="v11InspectBtn" data-detail="打开 2D 勘验特写：在宣纸墨线图上自己点可疑处找疑点（首次细看耗 1 刻 / 15 分钟）">🔍 勘验特写 · 在图上找疑点</button></div>';
    const h4 = box.querySelector('h4');
    if (h4) h4.insertAdjacentHTML('beforebegin', btnHtml);
    const b = document.getElementById('v11InspectBtn');
    if (b) b.addEventListener('click', function(){ v11OpenInspect(key); });
  }
  const st = v11InspectEnsureState();
  if (!st.autoShown[key]){
    st.autoShown[key] = true;
    v11OpenInspect(key);
  }
}

const _v11OpenInteractionInspect = openInteraction;
openInteraction = function(info){
  const r = _v11OpenInteractionInspect.apply(this, arguments);
  try { if (info && info.kind && info.id) v11InspectAttach(info); } catch (e) { console.warn('v11 inspect', e); }
  return r;
};

const _v11IsTimeFrozenInspect = isTimeFrozen;
isTimeFrozen = function(){ return _v11IsTimeFrozenInspect() || _v11InspectOpen; };

const _v11PrevInitMainlineInspect = initMainlineV05;
initMainlineV05 = function(){
  _v11PrevInitMainlineInspect();
  v11InspectEnsureState();
  if (window.__game){
    window.__game.inspect = {
      open: v11OpenInspect,
      close: v11CloseInspect,
      click: v11InspectClick,
      state: v11InspectEnsureState,
      count: v11InspectCount,
      keys: function(){ return Object.keys(V11_INSPECT); },
      data: V11_INSPECT
    };
  }
};
