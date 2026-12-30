/* =========================================================
   v0.5 主线修仙升级与机缘破夺（模块 B：机缘榜破局夺缘 + 主动谋人设局）
   铁律：立论绝不当场判对错；UI 文案与 DOM 属性绝不泄露内情真假与幕后做局人。
   ========================================================= */

// 立论选项（玩家研判：谁得利、图什么、用什么手法；含“无人做局/真心交易”选项，不误伤好人亦是本事）
const OPP_DEDUCT_WHO = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'introducer', t: '上门递话的那位引荐人' },
  { v: 'merchant', t: '供货卖货的那一方商家' },
  { v: 'steward', t: '宗门里经手的执事/管事' },
  { v: 'local', t: '早就在山里蹲守的老手' },
  { v: 'nobody', t: '无人设局（像真出货或无主遗泽）' }
];
const OPP_DEDUCT_WANT = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'essence', t: '图我的气血寿元、拿人当药材' },
  { v: 'arraytest', t: '借活人破阵或试禁制火力' },
  { v: 'money', t: '图我的灵钱与随身财货' },
  { v: 'honest', t: '真心出货换钱，或宝货本就无主' }
];
const OPP_DEDUCT_HOW = [
  { v: '', t: '— 尚未断定 —' },
  { v: 'array', t: '借时辰方位引我入阵收网' },
  { v: 'drug', t: '用药饵丹散逆乱我经脉' },
  { v: 'ambush', t: '诱到荒僻处埋伏动手' },
  { v: 'swap', t: '明面给甜头，暗里掉包或骗定金' },
  { v: 'ward', t: '只靠禁制自守或一手交钱一手交货' }
];

// 8 大机缘模板，每模板至少 2 套不同内情与对应外观细节（同一句传闻，真相未必一样）
const OPP_TEMPLATES = [
  {
    tplId: 'zicao', title: '后巷急售的“百年紫芝”', tag: '坊市传闻', region: 'market', regionTxt: '坊市', costBuy: 10,
    introBase: '坊市最里侧的青砖后巷里，一个戴破毡帽的外乡汉子蹲在地上，面前粗麻布摊着半截紫得发亮的“百年紫芝”。路过的人都掩鼻说这药香浓得冲脑门，他却拍着胸脯说是祖传救命芝，只卖十枚灵钱。',
    variants: [
      {
        who: 'merchant', whoName: '外乡药客（替人放饵的托儿）', want: 'money', how: 'swap', bestStrategy: 'lian', difficulty: 38, pool: 96,
        look: '芝盖红紫得不自然，凑近闻甜香冲喉、后味却发酸；摊主死活不让你刮芝粉验看，只催你先掏钱，说“出了这条巷可就不认账了”。他指甲缝里有洗不净的红泥。',
        clues: [
          '你用剑柄拨开麻布一角：芝伞底下压着新鲜朱砂碎粒，红得和坊市画符用的粗砂一个色——真正的百年灵芝哪有拿朱砂养着的道理。',
          '隔壁茶摊伙计收碗时撇嘴嘀咕：“这人后半夜才来摆货，天不亮总有几个练气初期的穷弟子跟他钻进巷子深处，出来的时候一个个脸色蜡黄。”',
          '你绕到巷尾拐角，发现地上用白粉画着半个指向断魂涧方向的箭头记号，跟摊上麻布边缘沾的白粉一模一样。',
          '他摊前木牌写着“概不赊欠”，可袖口里露出的半截纸条上却写着“先收定钱，人引到土地庙后坡再收尾款”。'
        ],
        skillClue: { jian: '以鉴宝目力细瞧芝柄：表层紫晕浮在皮面，内瓤竟是两三年生的普通赤芝——被人用药水与朱砂反复熏染出了百年假象。', nong: '灵植眼力一辨便知：芝肉松软无年轮纹，根本不是百年灵芝，倒像是被猛药催胀起来的空壳。' },
        taHint: '“紫得跟唱戏的花脸似的。”老龟在龟壳里慢吞吞道，“真急着给婆娘治病的人，巴不得你当场掰一块去验药；不让你碰货的，那是怕你碰碎了他的饭碗。”',
        winText: '你将计就计扮作贪心又胆小的傻羊，先交了两枚灵钱作“定钱”，哄他带你去土地庙后坡“看整箱好货”。到了僻静处他果然掏出了蒙汗药粉与捆仙索，可早按你递的假消息等在坡上的巡山执事当场将他按了个结实！抄他担子时，夹层里滚出一袋他坑骗前几个外门弟子攒下的灵石与丹料——这一局，他本来是想吃你的。',
        directTrapText: '你咬咬牙把十枚灵钱递了过去。那汉子一把抓过钱袋塞怀里，把紫芝往你手里一塞扭头就跑！你刚把芝咬下一口，顿时满嘴苦涩辛辣、丹田灵气像被针扎了似的四散乱窜——这哪是什么百年紫芝，分明是朱砂水浸过的燥热劣芝！你运转功法压了半宿才没走火入魔，灵钱与气血却实打实赔了出去。',
        winLootMoney: 28, winLootItems: [['dan_yangqi', 2], ['mat_cinnabar', 2]]
      },
      {
        who: 'nobody', whoName: '诚实的乡下采芝人（非局）', want: 'honest', how: 'ward', bestStrategy: 'jie', difficulty: 32, pool: 58,
        look: '芝伞边缘有虫蛀的小孔，断面干爽、闻着是一股清苦木香；外乡汉子手背裂着血口子，主动掰下一小片芝脚递过来：“仙长不信尽管拿去百草堂柜上验，我不跑，我婆娘就在前面惠民药局躺着呢。”',
        clues: [
          '你走到巷口惠民药局门口，隔着窗真瞧见一个面黄肌瘦的中年妇人躺在竹榻上，抓药的伙计说这汉子今早刚赊了一副保胎药，还差药钱没结清。',
          '百草堂伙计捏了一撮他主动给的芝脚粉冲水：汤色清亮微黄，药气沉而不散——是真有些年份的山芝，只是年份约莫三四十年，当不得百年。',
          '他麻布包裹里还有半包干草根和一张按了泥手印的欠条，没有半点朱砂阵砂的痕迹。',
          '附近街坊说他这两日在巷口卖了两天芝了，买走的人说吃了只是寻常补气血，没人出事。'
        ],
        skillClue: { nong: '灵植眼力确认：芝龄三四十年，药性温和无毒，虽不到“百年”，却也是货真价实的滋补灵药。', dan: '丹道火性直觉：此芝温平不燥，正可配陈根文火慢煨，极合外门弟子温养经脉。' },
        taHint: '“壳子旧、心倒不亏。”老龟轻轻磕了磕壳，“人家连掰给你试药都舍得，你还要拿防贼的棍子去敲人家的锅么？”',
        winText: '你收起了设局的心思，没有把他当成妖邪。老老实实的买卖背后没有阴谋，你按公道价添了几枚灵钱买下了这株真芝——他不坑你，你也懒得演一出闹剧。',
        directTrapText: '你真金白银买下紫芝，回去切了三片配着陈根煎汤服下。温厚的药力顺着脾胃慢慢散开，四肢百骸像泡在温水里一样舒坦——这回，你是真撞上一回正经机缘了！',
        winLootMoney: 6, winLootItems: [['herb_chen', 3], ['dan_yangqi', 2]]
      }
    ]
  },
  {
    tplId: 'dongfu', title: '猎户酒后说出的“坐化洞府”', tag: '山下风声', region: 'ravine', regionTxt: '断魂涧', costBuy: 0,
    introBase: '断魂涧外茶棚里，一个挑柴的老猎户喝得满脸通红，拍着桌子跟人吹嘘：他在断魂涧北坡看见山壁塌了个黑洞，里头有白玉枕头和一口小箱子，“里面灵石的光刺得我眼疼！”他摆摆手说自己命薄不敢拿，问谁敢去发这笔财。',
    variants: [
      {
        who: 'local', whoName: '假扮猎户的散修劫匪（北坡截道局）', want: 'money', how: 'ambush', bestStrategy: 'jiang', difficulty: 42, pool: 115,
        look: '老猎户身上棉袄又厚又干净，指甲缝里只有一点洗不掉的黑泥却没有老茧；他说路熟，却要把一张画歪了的山道纸条塞给你，反复叮嘱“一个人去，别叫同门，免得分薄了运气”。',
        clues: [
          '你把茶棚凳腿挪开，瞥见他搁在桌底的“柴担”——柴是新的，捆柴的草绳上却沾着黑火药似的硝味与铁锈腥气。',
          '旁边歇脚的背夫看了一眼他指给你的北坡方向直摇头：“那是倒挂鹰嘴崖，一面是刀削的绝壁，一面塌方可通往藏身的石缝——哪有什么平地洞府。”',
          '茶棚老板娘收他酒钱时，他掏钱的袖袋里掉出一枚刻着外乡黑市暗记的骨牌，他慌慌张张一脚踩住了。',
          '纸条背面有极淡的朱砂划痕，凑近看画的是一个“等”字和三个时辰刻点——分明是写给同伙看的联络暗号。'
        ],
        skillClue: { fu: '符艺敏感：纸条背面那几道暗红划痕是传讯符灰兑水画的联络记号，画符人功力粗浅，专给山里埋伏的人递信。' },
        taHint: '“砍柴的手抖得像筛糠，倒酒的壶却端得比店小二还稳。”老龟哼了一声，“猎户的茧子长在掌心，骗子的茧子长在心里——去北坡之前，先看看那条路通到哪里。”',
        winText: '你装作信了那几句醉话，故意当着满茶棚的人大声说“今夜子时我独自去北坡发财！”转头却换上隐身避风的斗篷，提前半日摸上鹰嘴崖侧面的石梁。果然看见“老猎户”褪去棉袄、带着两名蒙面刀客在塌方洞口前挖坑下绊！你反手将一块大青石推下山崖砸塌他们的退路，居高临下堵住三人。那三人见势不妙扔下抢来的赃物连滚带爬逃命，石缝暗窝里藏着的战利品——全是这些年被他们劫杀的外门弟子留下的积蓄——尽数落入了你的囊中。',
        directTrapText: '你信了“独吞”二字，揣着全部家当摸黑上了北坡。刚钻进那道所谓的“洞府”裂口，脑后风响、后腰挨了重重一记闷棍！等你醒来躺在山神庙后墙根，怀里灵石袋被翻了个底朝天，丹田被人用阴手拍了一掌，修为都散了小半——哪有什么白玉枕，那分明是一张给你一个人铺好的床！',
        winLootMoney: 32, winLootItems: [['dan_zaoxue', 1], ['mat_cinnabar', 2], ['item_pouch', 1]]
      },
      {
        who: 'nobody', whoName: '真正的坐化修士遗府（有护禁真宝）', want: 'honest', how: 'ward', bestStrategy: 'jiang', difficulty: 40, pool: 84,
        look: '老猎户裤脚沾着新鲜黄泥，鞋帮刮破了大口子，手上确实有厚厚的老茧；他把捡来的一块碎玉片递给你看——玉片温润泛青，雕着半朵祥云，一摸便知不是凡物。',
        clues: [
          '你把那块碎玉片对着天光细看：断茬处的玉质细腻起胶，纹路是外门早已失传的“敛息云纹”——至少是百年前筑基以上修士贴身温养的旧物。',
          '猎户带你去看了他不敢再靠近的塌口外沿：里头果然有微弱的土黄色灵光一闪一闪，跟他描述的“石床玉枕”方位吻合。',
          '塌口左侧岩壁上留着一道陈年剑痕，深达三寸、剑意收敛——像是洞主生前留下的护门剑气余威，而非新近挖开的土石。',
          '你问同去外门资历老的采药人，他们说那一带三十年前确实有位独行散修坐化，后来山洪封了洞，宗门从未收编过。'
        ],
        skillClue: { jian: '鉴宝眼力确认：碎玉为百年温养古玉，玉质包浆浑然天成，绝非做旧的赝品。', zhen: '阵法直觉：塌口残余灵光成守势而非攻杀阵，应是护府小禁制年久失修、露出了一丝缝隙。' },
        taHint: '“石头是不会撒谎的。”老龟难得正经，“可千年洞府最会收拾贪心不足的人——空手进去是给它送口粮，懂它的规矩，它才让你带走东西。”',
        winText: '你耐着性子依循塌口的灵光节律，用符箓与石块试探出护府剑气的呼吸间隙，趁着禁制换气的刹那闪入外室。石床上前辈遗骸早已化尘，只余一枚温润玉简与一小匣封存的灵髓丹砂。你恭恭敬敬朝遗骸拜了三拜，只取外室遗泽、不妄动主棺，安然出洞——无主的天地遗财，被你凭本事和耐心完完整整地捧了回来。',
        directTrapText: '你按捺不住一头钻进塌口，伸手就去抓石床旁的玉匣！“嗡——”一道沉睡的护府剑气被惊动，化作无形剑芒直劈你手腕！你惨叫一声连滚带爬退出洞外，怀里只抢出了一小袋灵石砂，整条左臂酸麻了三天——宝是真的，只是这禁制也是真的，不查门道硬闯，到手的东西也保不全。',
        winLootMoney: 22, winLootItems: [['dan_juling', 2], ['mat_cinnabar', 1]]
      }
    ]
  },
  {
    tplId: 'danfang', title: '同门塞给你的“秘制爆灵丹方”', tag: '同门送暖', region: 'gate', regionTxt: '宗门山门', costBuy: 0,
    introBase: '练武场边的老松树下，一位平时见面只点头的内围外门师兄神秘兮兮拉住你，塞来一张揉皱的丹方：“兄弟，这是我托人从外门执事那儿抄出来的猛方，‘赤血爆灵散’，吃一副顶半年苦功！药材我本钱卖给你，成了给我留两颗尝尝就行。”',
    variants: [
      {
        who: 'introducer', whoName: '拿你试丹的师兄（试药饵局）', want: 'essence', how: 'drug', bestStrategy: 'lian', difficulty: 36, pool: 92,
        look: '丹方上朱砂写药名，纸角却画着一个极小的“试”字，被他大拇指蹭花了半边；方子里全是虎狼气血药，唯独缺了一味护住心脉的臣药。他说“药钱不急”，眼睛却只盯你的腰牌和你的气色。',
        clues: [
          '你把方子上的药味默给百草堂伙计听：伙计眼皮一跳，说这方子前几味是给人催肥壮骨用的猛料，外门杂役吃三天就会眼红手抖、经脉发烫。',
          '你借口问他“师兄你自己吃过么”，他眼神飘了一下说“我年纪大怕受不住，正适合你们年轻底子薄的”——说完又急着改口说药铺库存不多了。',
          '丹方纸是药铺包药的粗麻纸，左下角有被撕掉一角的毛茬——跟柜台账簿撕下来的纸页宽严一样。',
          '后山杂役房相熟的老杂役悄悄跟你说：上月有两个吃了“好师兄赠药”的人，被连夜抬去内门某个丹房外头的小院，再也没见出来。'
        ],
        skillClue: { dan: '丹道手感推演：此方君臣佐使全乱，三味燥血猛药叠加而无护心引，服下后一时气血暴涨、随后精血逆流失控——这是拿活人试药性！', nong: '灵植药理互参：主药与阴寒草性相冲，服者面如涂朱、阳气外浮，最易被高等功法直接采补！' },
        taHint: '“天底下最贵的药，是别人免费递到你嘴边的药。”老龟慢条斯理，“回去翻翻他的纸是哪家的纸，再问问上个月吃药的人去哪儿了。”',
        winText: '你假意千恩万谢接下丹方，转头托另一个嘴碎的同门“无意”把消息传给原本供货给那位师兄的上家：“那小子拿你的方子练成了独门秘药，准备绕过你自己献给传功长老！”上家一听炸了毛，当晚就堵着他要方子对质，两人在丹房后巷大打出手，连藏药的小库都被掀了出来！你趁乱从他们遗落的药匣里取回了最上乘的几瓶凝练丹液，深藏功与名。',
        directTrapText: '你舍不得这“半年苦功”，按方抓药煎了一碗灌下去。前半个时辰果然气血如龙、力气大到能单手举起石锁——可好景不长，血里的火气根本压不住，你浑身皮肤涨得通红，鼻血流了半碗，最后硬生生吐出一口黑血昏死过去！醒来时不仅没涨半分修为，反而伤了根本。',
        winLootMoney: 24, winLootItems: [['dan_juling', 2], ['herb_chen', 2]]
      },
      {
        who: 'nobody', whoName: '一心想换灵钱的痴心同门（非局）', want: 'honest', how: 'ward', bestStrategy: 'jie', difficulty: 30, pool: 54,
        look: '丹方虽然纸旧，字迹却工整清秀，边上密密麻麻写满了小字批注：“火大伤阴”“须午前收膏”；师兄说话时眼里有光，拉着你把关键火候讲了一遍又一遍，生怕你听不明白。',
        clues: [
          '你拿方子去请教丹房值守老执事，老执事捻须点评：“粗陋是粗陋了点，但减了两分燥血、多配了一味陈皮引，穷人家的孩子拿它熬膏当饭吃，确实比干打坐强。”',
          '这位师兄自己手腕内侧有一颗新鲜的烫疤，你问他，他嘿嘿笑说昨晚自己先熬了一小锅，喝了确实顶用，就是火急了点烫着了。',
          '他开的药料价你比对过百草堂零售价，一分没赚你的，连“留两颗”后来都改口说“你留着冲关吧，我上个月已经攒够灵钱买过了”。',
          '近几日他天天在膳房后厨借小泥炉试熬，好几个杂役都喝过他的试锅汤，都说暖胃长力气。'
        ],
        skillClue: { dan: '丹道推演：药量比市面固元汤精进了两成，只要文火收膏莫急火，确实是适合练气期打熬力气的实在方子。' },
        taHint: '“不是每张皱巴巴的纸都包着刀子。”老龟打了个哈欠，“有的纸皱，是因为主人熬夜把上面的字看了一遍又一遍。”',
        winText: '你没有疑神疑鬼，反而掏出灵钱认真跟他买了两份药材，按他教的火候在丹炉里真炼出了一炉好膏！师兄见你是真信他、不把他当骗子防，高兴得又把改良心得倾囊相授。实实在在的一份助修资粮入了你的丹田。',
        directTrapText: '你将信将疑按方熬了一盅浓膏服下。味道像极浓的芝麻糊加苦参，但入腹后暖洋洋的灵流顺着督脉一点点往上爬，竟真把你卡了许久的经脉滞涩冲开了几分——虽然比不上神仙大药，却是货真价实的苦功灵膏！',
        winLootMoney: 8, winLootItems: [['dan_yangqi', 3], ['herb_chen', 2]]
      }
    ]
  },
  {
    tplId: 'tongyin', title: '宗门悬赏：取后山废丹房“镇火铜印”', tag: '宗门告示', region: 'gate', regionTxt: '宗门山门', costBuy: 0,
    introBase: '传功殿外墙根贴了一张新告示，浆糊还没干透：谁能入后山废丹房取出“镇火铜印”，宗门赏下品灵石（灵钱）三十枚、聚灵丹药两瓶。告示右下角只盖了一方小小的私章，没有传功殿的公印。',
    variants: [
      {
        who: 'steward', whoName: '暗中私印悬赏的内门执事（借人开禁局）', want: 'arraytest', how: 'array', bestStrategy: 'jie', difficulty: 46, pool: 135,
        look: '守告示的杂役执事格外热情，拉着你传授“秘诀”：进去前千万别碰门口的铜铃，必须午时正刻独自推开第三扇铜门，“阳气最旺时铜门最松，一推就开”。',
        clues: [
          '你揭下告示对着光细看：纸是外门统一领的文书纸，但盖的私章印泥掺了金粉——只有管账管库的内门执事私章才会掺金粉，跟传功殿朱漆公印完全不同。',
          '后山废丹房老看门人提醒你：废丹房三十年前塌炉烧死过人，门楣里封着一面“引阳铜镜”，午时生人推门等于亲手替外面的人转动锁阳门闸。',
          '你在废丹房外墙根捡到半截烧黑的旧名册，上面列着近五年每个“揭榜取印”的弟子名字——后面清一色画着一个红叉。',
          '告示背面用指甲掐着一行极浅的小字：“癸字炉灰未冷，仍须三阳生魂镇之。”'
        ],
        skillClue: { jian: '鉴宝看印泥：印泥金粉成色是内门执事令牌私印专用配比，私印冒挂公榜属大忌——颁榜之人根本不敢让长老知道这事。', fu: '符道推演：按他教的时辰推门，符纹感应到你气血会先触发门内锁阳阵，将入门之人反锁在内充当阵眼！' },
        taHint: '“三十枚灵钱的赏格，为什么长老自己不伸手拿？”老龟怪笑一声，“童儿，他让你别碰铃铛、午时必须推门——你就偏敲敲铃铛，看门里的人急不急。”',
        winText: '你没按那“秘诀”行事。你偏挑清晨辰时阳生阴退、又用一张破煞符贴在门缝缓冲处，还让相熟的外门执事远远看着——子时三刻（错开午时死穴），那名内门执事果然沉不住气亲自赶来废丹房外催你快开门收网！暗中跟来的外门巡堂长老把这一幕看得清清楚楚：私挂悬赏、拿外门弟子喂古丹炉邪阵！执事被当场拿下，废丹房地下密库里用前人血肉温养出的火髓资粮与赏钱，一半充公、一半按破局首功尽数赏了你。',
        directTrapText: '午时正刻，你依言独自推开第三扇铜门！门轴“咔哒”一声反锁，头顶铜镜白光暴射，一股热辣辣的吸力顺着你天灵盖往下抽——你感觉自己的气血正顺着地砖下的沟槽往炉底流！危急关头你咬破舌尖拼死撞开侧窗逃出来，半条命去了三分之一，修为也被那鬼炉子吞掉一大截！',
        winLootMoney: 40, winLootItems: [['dan_juling', 2], ['fu_posha', 1], ['item_pouch', 1]]
      },
      {
        who: 'nobody', whoName: '公库库房的正经遗落铜印（有尘禁守关）', want: 'honest', how: 'ward', bestStrategy: 'jie', difficulty: 38, pool: 80,
        look: '告示虽贴得偏，但右下角除了小章，骑缝处还清清楚楚盖着半个朱红的“传功殿度支”半印——两半合起来是真公印；领路的传功殿杂役催促你到殿内画押领牌，说要凭腰牌登记进出。',
        clues: [
          '你进传功殿问了值日书记：确有此悬赏，原卷宗在架上放着，赏格灵钱已锁在公库里，领印者必须在门口注销名字、按规矩午时前退出来。',
          '废丹房老看门人说，那铜印就在外间香案上供着，只是炉房积了三十年阴湿霉火，阴火缠印，得用水性或清心法门护着拿，莫用蛮力拔。',
          '香案旁的石砖刻着旧丹房规矩：“辰巳之交，火伏水升”——早上九点到十一点之间炉内阴火最弱，最适合取印。',
          '上一批来取印的师兄没取成，只是因为忘了带护阴避火的丹符，在门口嫌麻烦走了。'
        ],
        skillClue: { fu: '符艺感知：铜印周围缠的是纯阴寒火，属“水弱火伏”之象，服清心护脉丹或备避阳丹药反向护住心阳即可从容取下。' },
        taHint: '“有公印、有账本、有规矩，这榜就假不了三分。”老龟顿了顿，“不过炉子底还压着口老火，拿什么手去端热锅，你自己想。”',
        winText: '你按传功殿规矩画了押，备好护阴丹符，在辰巳之交、阴火伏藏之时稳步走入废丹房，以湿布裹手、灵力护住心脉，稳稳将那方温热的“镇火铜印”从香案上捧了起来。阴火没有反噬，公库执事当场给你兑足了赏格，按破局寻宝功记了你的功劳！',
        directTrapText: '你啥也没准备，空手就冲进废丹房去拔铜印！铜印上附着的阴火“腾”地顺着指尖烧上来，冷热交攻之下你手臂剧痛脱力，铜印“当啷”掉在地上滚进香案底下。你折腾了半个多时辰烫伤了手掌才把它扒出来，赏格虽然领到了大半，魂力气血也耗损得厉害——好在大宗公库认账，没赖你的赏钱。',
        winLootMoney: 28, winLootItems: [['dan_yangqi', 2], ['mat_cinnabar', 2]]
      }
    ]
  },
  {
    tplId: 'guangben', title: '赌坊连输三把后放话“请仙长翻本”', tag: '坊市风声', region: 'market', regionTxt: '坊市', costBuy: 0,
    introBase: '坊市西角黑石赌坊今夜气氛古怪，平日最抠门的庄家把门敞开着，亲自站在门口作揖，请路过的外门弟子进去“喝茶压场子”，说只要仙长坐庄陪玩三局，赢了的灵石翻倍，输了算他的。',
    variants: [
      {
        who: 'merchant', whoName: '黑石赌坊庄家（请君入瓮局）', want: 'money', how: 'ambush', bestStrategy: 'jie', difficulty: 44, pool: 128,
        look: '庄家的笑堆在肉里、不进眼睛，门口迎客的“闲汉”看似散漫，站位却隐隐把巷口两头都堵住了；桌上骰子每次落入青花碗，响声都脆得像敲铁片子。',
        clues: [
          '你在门槛外瞥了一眼筛盅底部：青花碗底贴着一张极薄的吸灵蜡纸——修士坐上去输的不是骰子运道，是丹田里刚吸进去的灵力！',
          '隔壁卖馄饨的老头趁庄家不注意冲你摆手摇头，低声说前两拨进去的“仙长”出来时连押在铺里的灵钱都得重新借。',
          '后院柴堆旁有被打翻的朱砂粉袋，赌坊后巷是连着一间小暗室的——里面隐隐传出铁链碰墙的声音。',
          '庄家催你坐的位置正对着房梁上一面照妖铜镜的反光点——那是聚阴慑神的邪阵阵眼。'
        ],
        skillClue: { zhen: '阵势眼力：四张赌桌的摆放方位暗合四象困神局，人一旦坐上北面那席，气机就被房顶铜镜锁住了。' },
        taHint: '“开赌坊的说输了算他的，这话跟狐狸请鸡过年说压岁钱归鸡管一个味儿。”老龟咂咂嘴，“先看看碗底，再看门口那几条大汉为什么站得那么巧。”',
        winText: '你表面上装得被说动了，悄悄把一封写明“黑石赌坊私设吸灵阵、劫掠外门弟子”的密信连同你在碗底刮下的吸灵蜡纸屑，用传讯符送给今夜当值的执法堂弟子。亥时三刻，执法堂黑衣执事如神兵天降踹开赌坊大门，庄家还想喊“误会”，你早把四象困神局北角的那块镇石踢歪了寸许——反噬的阴寒煞气直冲庄家自己面门！赌坊暗库被查封，按宗门线人规矩，破阵首功的赏格与庄家库里见不得光的私灵髓，五成稳稳落进了你腰包。',
        directTrapText: '你信了“输了算他的”，大马金刀在北面主位坐下连玩三局。前两局你果然“小赢”几枚灵钱，心里刚美起来，第三把骰子还没落定，房梁铜镜黑光一闪、碗底蜡纸发烫——你丹田里的法力像开了闸似的往外涌！等你强行咬舌脱力挣脱时，不仅赢的全吐出去，连自己身上带的三十几枚灵钱也被“按规矩抵赌债”抄走，人被扔出了后巷。',
        winLootMoney: 38, winLootItems: [['dan_zaoxue', 1], ['mat_cinnabar', 3]]
      },
      {
        who: 'nobody', whoName: '资金链断裂急求周转的赌坊（普通局）', want: 'honest', how: 'ward', bestStrategy: 'lian', difficulty: 34, pool: 50,
        look: '庄家额头冒汗是急的，不是装的；柜台上摆着明晃晃的现银灵石用来“验资”，门口站的闲人只是怕有人来砸店讨旧债，见你过去还主动让开一条道。',
        clues: [
          '你凑近看骰子与碗：就是普通的兽骨骰子，你一弹便知没有夹层铅铁，吸灵蜡纸更是影儿都没有。',
          '旁边老茶客说赌坊东家昨夜放出去的印子钱收不回来，急缺一笔灵钱周转开柜，才贴钱请练气士镇场子招揽人气。',
          '赌坊契约写得明白：三局不论输赢，给出场费灵钱六枚，若赢了三局内拿到的赏头也归你，分文不扣。'
        ],
        skillClue: { jian: '鉴物细察：骰骨年久发黄、敲击声发闷自然，确实没有做过手脚。' },
        taHint: '“这回人家是生意黄了想请个好看的花瓶，不是请你去当猪肉。”老龟懒洋洋道，“赚该赚的辛苦钱，别老想着把人家店给抄了。”',
        winText: '你看清了这就是一场你情我愿的生意，坐下陪客人们掷了几局骰子，手气不错连赢两局，庄家按事先说好的规矩痛痛快快把谢礼和彩头都给了你。银子不多，但干干净净、毫无后患。',
        directTrapText: '你坐下舒舒服服陪玩了三局，凭着手气和一点灵力微操竟赢下两局！庄家虽有肉疼，当着满堂客人的面也不好赖账，当场把彩头与出场灵钱一并付清——这一趟，你是光明正大去挣外快的。',
        winLootMoney: 24, winLootItems: [['dan_yangqi', 1], ['mat_paper', 3]]
      }
    ]
  },
  {
    tplId: 'lingtian', title: '灵植园管事低价包出“早熟紫须参”', tag: '药园风声', region: 'gate', regionTxt: '宗门山门', costBuy: 12,
    introBase: '宗门东边灵植园的角落里，管事老钱神神秘秘指给你看一小片洼地：里面的参苗紫须摇曳，比寻常年份足足早熟了三年！“地脉刚暖，这事还没上报公库，小友出十二枚灵钱把这三分地包走，挖出来的参全归你！”',
    variants: [
      {
        who: 'steward', whoName: '灵植园管事老钱（催熟参地甩锅局）', want: 'essence', how: 'drug', bestStrategy: 'lian', difficulty: 40, pool: 108,
        look: '参须红紫相间，叶子背阴朝上卷，泥土里有一股子烧糊头发似的焦甜味；管事让你今晚子时就挖，说“过夜灵气就跑了”，坚决不肯写转让字据。',
        clues: [
          '你抓起一把参地泥土在指间捻开：土粒里混着暗红色的丹砂渣和动物骨灰——这是拿劣质兽骨丹砂沤出来“催命肥”！',
          '旁边另一块正常参地的老参农远远朝你摆手：“那片参上个月刚浇过两次‘肥水’，外表一夜抽条，根芯早就空了，吃一口烧穿肠子！”',
          '管事腰间别着的木牌背面刻着“癸三试肥地”——这是灵植园给外门承包试种的“绝收背锅地”，出了中毒伤亡算承包人私采误食！',
          '管事袖口里揣着一张药铺的收据，写的是“赤芍浓缩汤十斤，现银付讫”。'
        ],
        skillClue: { nong: '灵农秘眼：参体肥大而须根透明无蜡质，是典型的赤芍碱与骨灰肥催出来的“假壮参”，药性烈毒且吸人胃气！', dan: '药性辨析：若将这参入药炼丹，丹成必有黑烟裂盖；若用来喂灵兽或配毒饵，倒能灼人经脉。' },
        taHint: '“拔苗助长四个字，种地的都懂，修仙的偏装作不懂。”老龟打了个响鼻似的鼻音，“他连张纸据都不肯给你开，你猜他怕的是什么？”',
        winText: '你嘴上答应包地，暗中把参地土样和管事那张赤芍汤收据托人递给灵植园的正管事（管事老钱只是副手）！正管事一见有人敢往公田下私肥再甩卖给弟子，当即带人封了癸三洼地。老钱吓得魂飞魄散，趁乱塞进你怀里一个小布包求你替他“递句话脱罪”——布包里全是他这些年克扣灵植肥水攒下的私货丹砂与灵钱，老钱为了求你灭证，也没脸来要回去了！',
        directTrapText: '你交了十二枚灵钱，连夜挖了一大筐“紫须参”。回去兴冲冲蒸了一锅参汤喝下，不到半刻钟肚子像火烧一样绞痛，灵力四处乱窜！你吐了半夜黄水才保住命，第二天再去看那片参地——已经被园里的正管事带人全部铲平拉走了，老钱也早不认账，你连人影都找不到。',
        winLootMoney: 30, winLootItems: [['herb_chen', 3], ['mat_cinnabar', 3]]
      },
      {
        who: 'nobody', whoName: '傍灵泉眼自然早熟的参畦（真有宝）', want: 'honest', how: 'ward', bestStrategy: 'lian', difficulty: 34, pool: 62,
        look: '参苗虽然早紫，但叶片肥厚有光泽，参须根根洁白如玉垂着，土是湿润松软的黑油土；管事主动在田册上勾画指给你看：“这三分地挨着废弃灵眼，长老批了试收，你按规矩登记就行。”',
        clues: [
          '你拔起一根最边上的参苗看根须：芦头紧密、横纹一圈圈有七八道，参肉断面渗着清甜的乳白色浆汁——是地道好参！',
          '管事拿出田册让你核对：田边插着木牌编号“灵乙七号”，跟田册上的编号对得上，地契手续齐全。',
          '附近负责灌溉的杂役证实：前几天小山洪冲开了一条旧泉脉，这片参地白捡了一汪灵泉水，确实比别处先熟了一个季节。'
        ],
        skillClue: { nong: '灵农大喜：这是百年难得的小灵泉浸润参，参性温润大补，回去直接嚼服或配药熬汤都是上乘资粮！' },
        taHint: '“这回是老农盼雨、雨真来了的喜气。”老龟笑呵呵道，“田册、木牌、灵泉，都摆在你眼皮底下，花那十二个灵钱，值！”',
        winText: '你痛快交了灵钱、在田册上登记画押，名正言顺把那三分地的早熟紫须参收了个干净。挖出来的灵参有三十多根，大半温养服用化作精纯灵力，剩下的拿去卖了换灵钱——这回连老天都帮你！',
        directTrapText: '你交上灵钱立刻开挖，饱满肥嫩的紫须参装了满满一药篓！当场洗净嚼了两根，参汁清甜温润，一股浑厚的草木精气顺着任督二脉散开，连日查案熬夜亏损的精气神一扫而空！',
        winLootMoney: 14, winLootItems: [['herb_chen', 3], ['dan_juling', 2]]
      }
    ]
  },
  {
    tplId: 'shishu', title: '内门执事欲收你入私人洞府闭关', tag: '内门垂青', region: 'gate', regionTxt: '宗门山门', costBuy: 0,
    introBase: '内门执事堂的一位白脸执事在廊下拦住你，和蔼地拍着你肩膀：“外门灵气薄，苦了你了。老夫在锁阴谷有座清静别院，聚灵阵眼尚空一位，你若肯拜入老夫门下做记名弟子，包你三月内境界大进。”',
    variants: [
      {
        who: 'steward', whoName: '锁阴谷白脸执事（阴谷采补养料局）', want: 'arraytest', how: 'array', bestStrategy: 'jie', difficulty: 52, pool: 165,
        look: '他笑得慈眉善目，可袖子滑上去半寸露出的手腕白得毫无血色，指甲尖泛着青；他特意强调入洞后“须把随身身份玉牌和老旧佩物全交给他统一保管”，并且只准酉时后从后山小径进谷。',
        clues: [
          '你查了外门传功殿的收徒公示册：这位白脸执事名下近五年收过六名“记名弟子”，没有一个名字出现在往后的外门结业或筑基名录里——所有人都是“闭关未出”。',
          '锁阴谷山脚拾柴的哑婆婆用手势比划：每逢半夜，谷后山涧就会冒淡红色的雾气，谷里的井水舀上来放一夜会结成淡粉色的冰碴。',
          '白脸执事给旁人的见面礼荷包是绣着同心莲的锦袋，你接过一摸，内衬针脚处缝着一小段极细的朱砂引魂线——进了谷戴上，行踪就全在他掌心里。',
          '有老执事私下摇头叹气：“他修的是《阴姹养元功》，靠外人气血喂他的聚阴阵，最忌午后阳光与他人的目击。”'
        ],
        skillClue: { fu: '符道辨线：荷包内衬里那截细红丝是以朱砂浸过的引魂蚕线，一旦随身带着进阵，立时便与洞内的锁魂阵门呼应上！' },
        taHint: '“天上掉馅饼，偏偏砸中你一个练气初期？他门下徒弟比韭菜割得还齐整。”老龟冷哼，“想拜师长老是好事，先去翻翻他前几个徒弟的生死簿。”',
        winText: '你将计就计，收下了那个荷包（却暗中把引魂线抽出来换到了一只普通布袋上），表面上答应今夜酉时独入锁阴谷拜师大典。暗地里，你通过外门一位记名老执事把“锁阴谷前六任记名弟子失踪卷宗”与那截引魂线呈到了戒律堂。当夜，白脸执事开启聚阴阵准备收功时，你的“气机”在阵心亮起的瞬间，戒律堂三位执事破门而入——阵法反噬、阴阳倒冲，白脸执事当场被自己养在阵底的阴煞反扑重伤！他的私库洞府被查抄，你从里面分得了一大份他积攒多年的阴灵髓——只是你把其中最阴邪的半份留给了公库，免得脏了道基（部分随公库焚毁，五成精纯资粮安全入账）。',
        directTrapText: '入了内门是多大的诱惑！你双手交出青玉身份牌，跟着他进了锁阴谷别院。门一关上，四面石壁亮起暗红色阵纹，你那枚身份牌被嵌在门楣凹槽里变成了锁死阵门的钥匙！白脸执事狞笑着把手按在你后心上，你的寿元和精血像决堤般往外涌……最后你是拼着一身修为暴跌、寿元大损才捏碎祖传的逃命木符滚出谷外的。在锁灵大阵里，“贵人提携”四个字，比刀还利。',
        winLootMoney: 45, winLootItems: [['dan_ningpo', 1], ['dan_juling', 2]]
      },
      {
        who: 'nobody', whoName: '真心惜才、只想物色传人的老执事（非局）', want: 'honest', how: 'ward', bestStrategy: 'lian', difficulty: 44, pool: 72,
        look: '老执事袖口洗得发白但干干净净，掌心有常年练剑留下的厚茧；他坦诚说自己在宗门不善钻营，只想收个踏实弟子把一身符剑手艺传下去，还说“你若不放心，先随我去传功堂见见几位太上教习，让他们替你瞧瞧”。',
        clues: [
          '你去传功堂一打听：这位执事确实剑符双绝，只是脾气执拗不肯收权贵子弟，前头带过两个徒弟都已顺利筑基下山游历了（在名录第二页，不在外门结业页）。',
          '他给你的闭关手令正规齐全，盖着内门执事堂与传功殿两方大印，弟子随时可凭玉牌自由出入山门，绝无“没收随身物”这一条。',
          '锁阴谷虽名“阴”，其实是地脉阴泉润肺、养养神识的宝地，白天灵气清幽，跟害人的血煞阵完全是两码事。'
        ],
        skillClue: { jian: '印鉴真伪一眼辨：手令上两方朱印印文清晰、阳文深峻，皆是真的公门大印，没有半点私刻伪印迹象。' },
        taHint: '“娃娃，莫让一回蛇咬就以为天下的绳子都会咬人。”老龟语气缓了下来，“这人手上有剑茧、眼里没贪光，去验过公印，便可放心领他的情。”',
        winText: '你先在传功堂验明了手令和两位筑基师兄的名录，随后光明正大去见他，献上一点束脩拜师礼。老执事大喜，不仅在别院聚灵阵眼让你静坐半日温养，还点拨了你几处死穴运气的关窍——真贵人的一份提携，化作醇厚资粮稳稳入了你丹田。',
        directTrapText: '你抱着姑且一试的心态，按规矩带着身份玉牌跟他进了锁阴谷别院。聚灵阵眼名不虚传，丝丝清凉灵气顺着百会穴直贯丹田，半日静坐胜过平日数月枯坐！出关时老执事还赠了你一小瓶灵药，勉励你莫负韶华——这机缘，是真的！',
        winLootMoney: 10, winLootItems: [['dan_juling', 3], ['fu_chuanxun', 2]]
      }
    ]
  },
  {
    tplId: 'heishu', title: '黑市上惊现“断魂涧出土古符匣”', tag: '坊市风声', region: 'market', regionTxt: '坊市', costBuy: 0,
    introBase: '坊市拐角一家不挂幌子的古玩小铺里，老板神秘兮兮从柜台底下捧出一只黑漆斑驳的木匣：“小友有仙缘，这匣子是断魂涧刚挖出来的古物，里头有道前辈留下的雷火古符，镇店价只要八枚灵钱！”',
    variants: [
      {
        who: 'merchant', whoName: '古玩铺黑心老板（掉包与假符局）', want: 'money', how: 'swap', bestStrategy: 'jiang', difficulty: 37, pool: 88,
        look: '木匣外头的黑漆裂得很有“古意”，但你用手指轻轻一刮就掉黑粉，漆底下露出的竟是崭新的黄杨木；老板急着要你把八枚灵钱先搁柜台上，说这是“规矩”。',
        clues: [
          '你凑近闻木匣上的泥腥味：有一股桐油加浓茶水煮过的刺鼻味道——这是古玩行做旧最常用的“茶水煮木、桐油催裂”手法！',
          '柜台上摆着一叠你眼熟的包药纸，角落里还有裁剩下的符纸边角——跟他给你看“匣子原衬里”的黄纸一模一样，连折痕方向都一致。',
          '斜对面卖杂货的婆婆认得这匣子：“今儿早上他还在街口摊子上卖五文钱一个的妆奁盒子，怎么摆进铺子就成古修符匣了？”'
        ],
        skillClue: { jian: '鉴宝断代：木性轻浮、漆面死黑无包浆，内衬朱砂一擦即掉色——纯正的现代工艺品，成本不到两枚灵钱！', fu: '符法感知：匣内符纸上的符纹走到一半断了炁口，别说雷火，点个蜡烛都费劲！' },
        taHint: '“千年的老泥不会一搓就掉一手黄水。”老龟笑话你，“他卖的是泥巴还是符，你用指甲刮一刮就知道了。”',
        winText: '你装作爱不释手，先拿一枚灵钱作定金骗老板把“真货宝贝”写个字据保证“如假包换、十倍赔偿”，同时让门外等候的差役伙计把他早上在街口卖五文钱同款盒子的进货单拿来。人证物证俱在，黑心老板脸色由红转紫，生怕你报官把黑铺子封了，忙不迭从柜台下摸出整袋灵钱赔罪私了！你净赚一笔他的黑心本钱，连那假匣子也让他自己劈了当柴烧。',
        directTrapText: '你图便宜掏出八枚灵钱买了木匣。回房满怀期待掀开匣盖——里头只有一张画歪了的劣质黄纸，手一抖就散了朱砂粉！再跑回黑铺子找老板，人家直接把门一关，说“出门概不退换，你自己眼拙”。八枚灵钱打了水漂，气得你经脉一阵紊乱。',
        winLootMoney: 26, winLootItems: [['mat_cinnabar', 3], ['mat_paper', 3]]
      },
      {
        who: 'nobody', whoName: '不识货的古玩老板与真古符残页（捡漏）', want: 'honest', how: 'ward', bestStrategy: 'jie', difficulty: 36, pool: 64,
        look: '老板自己也是一知半解，只当这旧匣子是前朝木盒卖个摆件钱；木匣包浆厚得温润，开合处磨损自然圆润，搭扣是暗哑的老青铜，锁缝里卡着半张火燎过的古黄符纸。',
        clues: [
          '你用指腹摩挲铜搭扣：绿锈深入铜骨、层次分明，绝非酸液泡出来的浮锈；匣底阴刻的小篆年份是两百年前一位筑基真人的私藏款。',
          '匣缝里露出的半张古符纸材质极薄韧，上面的朱砂历经两百年仍红得深沉内敛，隐隐残留一丝霸道的雷霆余韵。',
          '隔壁老秀才说老板前两天刚从乡下农户家收了一担旧木器，花了一担子米钱，确实不识货。'
        ],
        skillClue: { jian: '鉴宝狂喜：正经两百年雷火符匣，光那半张古符残页上的雷火母砂刮下来研开，就够画三张上品镇煞符！', fu: '符道感应：古符残页虽只剩一角，笔锋转折间的雷意凝练纯正，参悟半刻胜过画百张俗符！' },
        taHint: '“这就叫瞎猫撞上死耗子，不对——叫你撞上不识货的真神！”老龟乐了，“铜锈长在骨头里，这是真老货，莫再犹豫，揣走便是！”',
        winText: '你强压住狂喜，面不改色付了八枚灵钱把那木匣买下来。回到住处关上房门，你把匣缝里的古雷火符页小心夹出，细悟半个时辰，又用符纸临摹转录，将雷火精华导入一张亲手画的破煞符中——古修的智慧成了你实打实的资粮与底牌！',
        directTrapText: '八枚灵钱你当场数清付给老板，抱起木匣就走。回屋后从夹层里真找到一张保存大半的古雷火符残页，虽然引动符力时反震得你虎口发麻（亏了一点气血），但残页里蕴含的雷霆灵髓被你炼化吸收，修为与身家齐齐涨了一截——这波捡漏，赚大了！',
        winLootMoney: 18, winLootItems: [['fu_posha', 1], ['mat_cinnabar', 2]]
      }
    ]
  }
];

// 立论选项下拉显示辅助
function oppDedLabel(list, v){
  for (let i = 0; i < list.length; i++) if (list[i].v === v) return list[i].t;
  return '—';
}

/* ---------------- 机缘生成、刷新与查探 ---------------- */
let _oppUidCounter = 1;
function spawnOpportunity(forceTplId, forceVariantIdx){
  ensureMainlineState();
  let tpl = null;
  if (forceTplId) tpl = OPP_TEMPLATES.find(function(t){ return t.tplId === forceTplId; });
  if (!tpl){
    // 优先抽榜上还没有的模板，保持花样丰富
    const activeTpls = state.opps.filter(function(o){ return o.status === 'open'; }).map(function(o){ return o.tplId; });
    const poolT = OPP_TEMPLATES.filter(function(t){ return activeTpls.indexOf(t.tplId) < 0; });
    const useList = poolT.length ? poolT : OPP_TEMPLATES;
    tpl = useList[Math.floor(Math.random() * useList.length)];
  }
  const vIdx = (forceVariantIdx !== undefined) ? forceVariantIdx : Math.floor(Math.random() * tpl.variants.length);
  const v = tpl.variants[vIdx];
  const uid = 'opp' + (Date.now() % 1000000) + '_' + (_oppUidCounter++);
  const opp = {
    uid: uid,
    tplId: tpl.tplId,
    vIdx: vIdx,
    title: tpl.title,
    tag: tpl.tag,
    region: tpl.region,
    regionTxt: tpl.regionTxt,
    intro: tpl.introBase + '（你留意到一处细节：' + v.look + '）',
    status: 'open',          // open / resolved / declined
    foundIdx: [],            // 已获得的线索下标（对应 v.clues）
    extraClues: [],          // 额外获得的文本线索（花钱打听/百艺洞察）
    skillsUsed: {},          // 已用过的百艺 key
    askedTa: 0,              // 已问过老龟次数（不给重复刷）
    judgement: { who: '', want: '', how: '' },
    resultSummary: ''        // 结算摘要（只在结算后显示）
  };
  state.opps.unshift(opp);
  return opp;
}

function getOppObj(oppUid){
  ensureMainlineState();
  return state.opps.find(function(o){ return o.uid === oppUid; }) || null;
}
function oppTplAndVariant(opp){
  const tpl = OPP_TEMPLATES.find(function(t){ return t.tplId === opp.tplId; }) || OPP_TEMPLATES[0];
  const v = tpl.variants[opp.vIdx] || tpl.variants[0];
  return { tpl: tpl, v: v };
}

// 初始化榜与定期补榜：保持「在榜未完成」的机缘在 3~4 条
function maintainOpportunityBoard(forceInit){
  ensureMainlineState();
  const active = state.opps.filter(function(o){ return o.status === 'open'; });
  if (forceInit || active.length === 0){
    // 开局保底三条风格各异的机缘（一上来就遇到诱惑）
    if (state.opps.length === 0){
      spawnOpportunity('zicao');
      spawnOpportunity('dongfu');
      spawnOpportunity('danfang');
    } else {
      while (state.opps.filter(function(o){ return o.status === 'open'; }).length < 3){
        spawnOpportunity();
      }
    }
  }
  // 每 30 日：被割瘦的谋局目标慢慢养回本钱、戒心回落，外门风声自然平息（与界面说明严格一致）
  ensureSchemeMeta();
  const lastMend = state.cult.lastMendMin || CULT_START_MIN;
  if (state.totalMinutes - lastMend >= 30 * 1440){
    const cycles = Math.floor((state.totalMinutes - lastMend) / (30 * 1440));
    state.cult.lastMendMin = lastMend + cycles * 30 * 1440;
    Object.keys(state.cult.schemeMeta).forEach(function(k){
      const m = state.cult.schemeMeta[k];
      m.poolScale = Math.min(1, Math.round((m.poolScale + 0.15 * cycles) * 100) / 100);
      m.wary = Math.max(0, m.wary - 1 * cycles);
    });
    state.cult.heat = Math.max(0, (state.cult.heat || 0) - 1 * cycles);
  }
  // 每 12 天榜上空位自动补充风声
  const lastGen = state.flags.oppLastGenMin || CULT_START_MIN;
  if (state.totalMinutes - lastGen >= 12 * 1440){
    state.flags.oppLastGenMin = state.totalMinutes;
    const openNow = state.opps.filter(function(o){ return o.status === 'open'; }).length;
    if (openNow < 4){
      spawnOpportunity();
      toast('山下又有新的机缘风声传来（按 6 查看「机缘破局」）。', true);
    }
  }
}

function oppAllCluesText(opp){
  const pair = oppTplAndVariant(opp);
  const arr = opp.foundIdx.map(function(i){ return pair.v.clues[i]; });
  opp.extraClues.forEach(function(t){ arr.push(t); });
  return arr;
}

// 自动按脚力移动到机缘对应区域（真实扣移动时间、受境界/负重/天气影响），再推进查探时间
function travelForOpportunity(opp){
  const dest = opp.region;
  if (state.currentNode === dest && !state.travel){
    if (state.mode !== 'scene') {
      setMode('scene');
      closeModal(true);
      return { moved: false, costMin: 0, txt: '你本就在' + opp.regionTxt + '地界，即刻从沙盘落入市井山径现场（无须赶路）。' };
    }
    return { moved: false, costMin: 0, txt: '你已身处' + opp.regionTxt + '现场。' };
  }
  const est = estimateRoute(state.currentNode, dest);
  const min = Math.max(30, Math.round(est.minutes));
  spendMinutes(min);
  state.journeyCount = (state.journeyCount || 0) + 1;
  state.currentNode = dest;
  setMode('scene');
  closeModal(true); // 关闭旧 modal 避免切场景后残留，后续函数会重开对应界面
  const spTxt = est.sp.eff;
  return { moved: true, costMin: min, txt: '你从' + opp.regionTxt + '外一路赶往' + opp.regionTxt + '现场，按你当前脚力（' + spTxt + ' 里/时辰）赶路耗去约 ' + formatDur(min) + '。' };
}

// 现场查探：每次获得 1 条尚未发现的线索
function investigateOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return { ok: false, msg: '这条机缘已经了结，无须再查。' };
  const pair = oppTplAndVariant(opp);
  if (opp.foundIdx.length >= pair.v.clues.length){
    return { ok: false, msg: '该处明面上的细节你都已翻遍查过了。若想再深一层，可试百艺细验或叩问老龟。' };
  }
  const tr = travelForOpportunity(opp);
  spendMinutes(40);
  // 找到第一个未收集的线索下标
  let nextIdx = -1;
  for (let i = 0; i < pair.v.clues.length; i++){
    if (opp.foundIdx.indexOf(i) < 0){ nextIdx = i; break; }
  }
  opp.foundIdx.push(nextIdx);
  state.stats.sp = clamp(state.stats.sp - 3, 0, 100);
  renderHUD();
  return { ok: true, msg: tr.txt + '你在现场细查了小半个时辰，新发现：<br><b style="color:#f0cd7d;">' + pair.v.clues[nextIdx] + '</b>' };
}

// 花钱听风声：不跑路，拿非核心补充消息（不耗神识，偶给线索索引或杂闻）
function gossipOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return { ok: false, msg: '这条机缘已了结。' };
  if (state.money < 2) return { ok: false, msg: '兜里连 2 枚灵钱都不够，茶摊老板懒得跟你搭话。' };
  state.money -= 2;
  spendMinutes(30);
  const pair = oppTplAndVariant(opp);
  // 30% 概率从现场线索里“听人转述”一条（但注明是听来的，鼓励还是去现场确认？为简洁直接给线索下标但前面加“茶摊转述：”，玩家依然看得懂）
  const remain = [];
  for (let i = 0; i < pair.v.clues.length; i++) if (opp.foundIdx.indexOf(i) < 0) remain.push(i);
  let line = '';
  if (remain.length && Math.random() < 0.65){
    const idx = remain[0];
    opp.foundIdx.push(idx);
    line = '茶摊酒肆里消息灵通的人收了灵钱，低声跟你说了一件坊间见闻：<br><b style="color:#f0cd7d;">' + pair.v.clues[idx] + '</b>';
  } else {
    const poolRumors = [
      '附近摆摊的人只说：“这几天来打听这条消息的外门弟子不止你一个，人手都紧俏得很。”',
      '倒茶的伙计擦着桌子随口道：“这年月，越是说得天花乱坠送上门的好事，越得多留个心眼儿；当然，走狗屎运捡着真漏的也不是没有。”',
      '有人小声嘀咕前阵子也有类似的风声，后来有人发了一笔小财，也有人灰头土脸地回来。'
    ];
    line = poolRumors[Math.floor(Math.random() * poolRumors.length)] + '<p class="muted">（道听途说只给参考，想拿实证还是得去现场亲眼看。）</p>';
  }
  renderHUD();
  return { ok: true, msg: line };
}

// 百艺细验：相关技艺已入门即可触发一次专业观察（不耗百艺也有通路，百艺让你多拿一条铁证）
function skillCheckOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return { ok: false, msg: '这条机缘已了结。' };
  const pair = oppTplAndVariant(opp);
  const candidates = Object.keys(pair.v.skillClue || {}).filter(function(k){ return !opp.skillsUsed[k]; });
  if (!candidates.length) return { ok: false, msg: '与此机缘相关的百艺细验你已经做过了，再验也翻不出新花样。' };
  // 优先找已入门（lv >= 0）的技艺
  const readyKey = candidates.find(function(k){ return state.baiyi[k] && state.baiyi[k].lv >= 0; });
  if (!readyKey){
    const names = { dan: '丹艺', jian: '鉴艺', nong: '灵农', fu: '符艺', zhen: '阵艺' };
    return { ok: false, msg: '要细验此物，需通晓「' + candidates.map(function(k){ return names[k] || k; }).join(' 或 ') + '」（技艺未入门也可先去现场多查探几次拿普通线索，不会卡死）。' };
  }
  if (state.stats.mp < 8) return { ok: false, msg: '法力不足 8 点，连验药的灵光都提不起。先去吐纳或服丹恢复。' };
  state.stats.mp = clamp(state.stats.mp - 8, 0, 100);
  spendMinutes(25);
  opp.skillsUsed[readyKey] = true;
  const txt = pair.v.skillClue[readyKey];
  if (opp.extraClues.indexOf(txt) < 0) opp.extraClues.push(txt);
  renderHUD();
  return { ok: true, msg: '<b style="color:#8fd0a5;">【百艺细验 · ' + BAIYI_DEF.find(function(b){return b.key===readyKey;}).name + '艺】</b>' + txt + '<br><span class="muted">（耗法力 8、耗时 25 分钟；百艺洞察已记录在此机缘卷宗中）</span>' };
}

// 叩问老龟：耗神识，增加隐藏天机痕迹（触发已有异象，不显示数值）
function askTurtleForOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return { ok: false, msg: '这条机缘已了结。' };
  if (opp.askedTa >= 1) return { ok: false, msg: '老龟把壳一缩：“一件事问一遍是问路，问两遍就是跟我抬杠了。去动手吧！”' };
  if (state.stats.sp < 12) return { ok: false, msg: '神识不足 12，老龟嫌弃地别过头：“脑子都转不动了，先去睡一觉或服清心丹。”' };
  state.stats.sp = clamp(state.stats.sp - 12, 0, 100);
  state.trace = (state.trace || 0) + 1;
  state.usedTa = true;
  opp.askedTa += 1;
  const pair = oppTplAndVariant(opp);
  spendMinutes(15);
  // 沿用 v0.4 天机异象规则（只观象不显数值）
  try {
    if (state.trace >= 10 && !state.omen10) triggerOmen10();
    else if (state.trace >= 5 && !state.omen5) triggerOmen5();
  } catch (e) {}
  // 龟甲可视状态同步
  try { const tc = document.querySelector('#taCanvas, canvas.turtle'); if (tc) drawTurtleShell(tc); } catch (e) {}
  renderHUD();
  const stage = turtleStageText ? turtleStageText() : '龟甲尚温';
  return { ok: true, msg: '<b style="color:#d9b56c;">老龟（指方向，不背答案）：</b>“' + pair.v.taHint + '”<br><p class="muted">你摩挲怀里的老龟甲，只觉' + stage + '（神识 −12，天机已起微澜）。</p>' };
}

/* ---------------- 机缘了结核心：直接赴约 vs 反设局 vs 回绝 ---------------- */
// 回绝：永远安全、零收益、寿元照样流
function declineOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return false;
  opp.status = 'declined';
  opp.resultSummary = '你权衡再三，没有接这一茬。安全是安全，只是人家盘子里的资粮也跟你没了干系。';
  spendMinutes(10);
  renderHUD();
  return true;
}

// 直接赴约/交易（不作反局准备）：
// 真货 → 真心交易或平安破禁取宝；假饵 → 撞上别人的收网局
function directEngageOpp(oppUid){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return { ok: false, msg: '这条机缘已经了结。' };
  const pair = oppTplAndVariant(opp);
  const v = pair.v, tpl = pair.tpl;
  const tr = travelForOpportunity(opp);
  spendMinutes(60); // 办事耗时 1 时辰
  const hpBefore = state.stats.hp, progBefore = state.cult.layerProgress;

  opp.status = 'resolved';
  let htmlBody = '', isRealSuccess = (v.who === 'nobody');

  if (isRealSuccess){
    // 真货直接取得：无主/交易真资粮，按池子一半安全化为局源资粮，另一半化作清修；硬破禁制小幅消耗气血
    const hardHp = (v.how === 'ward' && v.difficulty >= 38) ? 8 : 0;
    if (hardHp) state.stats.hp = clamp(state.stats.hp - hardHp, 10, 100);
    const half = Math.floor(v.pool * 0.5);
    state.cult.ju += half;
    state.cult.jing += half;
    state.cult.totalJuEarned += half;
    state.cult.totalJingEarned += half;
    state.money += (v.winLootMoney || 10);
    (v.winLootItems || []).forEach(function(p){ bagAdd(p[0], p[1]); });
    state.cult.realFoundCount += 1;
    state.buffs.qingxin = Math.max(0, (state.buffs.qingxin || 0)); // 保持
    htmlBody = '<p style="font-size:14px;line-height:1.95;">' + v.directTrapText + '</p>' +
      '<div class="dark-box" style="border-color:#8fd0a5;"><p style="color:#8fd0a5;"><b>【查明内情 · 并非给你下套的局】</b>你这次没有凭感觉瞎闯，该看的细节让你认出了这是一份真资粮。这份外界凝聚的实物资粮池共 ' + v.pool + '，你当场炼化了 <b>一半（50%）入账局源资粮 +' + half + '</b>，余下一半温厚精纯的药力化作 <b>清修资粮 +' + half + '</b> 沉入丹田。</p>' +
      '<p>· 灵钱 +' + (v.winLootMoney || 10) + '　· 实物收获：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + (hardHp ? '　· 硬破禁制耗损气血 −' + hardHp : '') + '</p></div>';
    cultLog('了结机缘「' + opp.title + '」：收获真资粮，局源 +' + half + '、清修 +' + half);
  } else {
    // 撞进假机缘！护具生效减免伤害
    const prot = protectLifespanLoss(75);
    const qingxinSave = (state.buffs.qingxin || 0) > 0;
    let dmgHp = 38, progLoss = 28, moneyLoss = Math.min(state.money, 14);
    if (qingxinSave){
      state.buffs.qingxin -= 1;
      dmgHp = 18; progLoss = 10; moneyLoss = Math.floor(moneyLoss * 0.5);
    }
    state.stats.hp = clamp(state.stats.hp - dmgHp, 8, 100);
    state.cult.layerProgress = Math.max(0, state.cult.layerProgress - progLoss);
    state.money = Math.max(0, state.money - moneyLoss);
    state.cult.fallCount += 1;
    // 陷阱把你吃掉的气血与灵钱壮大设局者的池子
    htmlBody = '<p style="font-size:14px;line-height:1.95;">' + v.directTrapText + '</p>' +
      '<div class="dark-box" style="border-color:#f08a78;"><p style="color:#f08a78;"><b>【事后复盘 · 你撞进了别人布好的局】</b>现在看明白了：这是「' + v.whoName + '」冲着「' + oppDedLabel(OPP_DEDUCT_WANT, v.want) + '」下的套。你啥也没防一头撞进去，等于主动给人家送资粮。</p>' +
      '<p>· 气血 −' + dmgHp + '（剩 ' + Math.round(state.stats.hp) + '）　· 修为进度倒退 −' + progLoss + '%<br>· 折损寿元 −' + prot.lostDays + ' 日　· 灵钱损失 −' + moneyLoss + ' 枚' + (qingxinSave ? '<br>· <b style="color:#8fd0a5;">幸得「清心护脉」药力提前护住心脉（清心护脉 −1），大幅减轻了伤势与道行倒退！</b>' : '') + '</p>' +
      (prot.note ? '<p style="color:#ffe6a3;">' + prot.note + '</p>' : '') + '</div>';
    cultLog('贸然赴「' + opp.title + '」之约踩进局中，折寿 ' + prot.lostDays + ' 日、修为倒退');
    if (moneyLoss > 0) state.flags.lastHurtByOpp = opp.title;
  }
  opp.resultSummary = isRealSuccess ? '已安然取得真资粮，局源资粮入账。' : '贸然赴约踩进局中，吃了大亏。';
  checkMainlineDeadlines();
  renderHUD();
  renderAllUI();
  return { ok: true, isRealSuccess: isRealSuccess, html: '<h2>' + opp.title + '｜直接赴约结果</h2><p class="muted">' + tr.txt + '</p>' + htmlBody + closeCultButtonsHtml() };
}

function closeCultButtonsHtml(){
  return '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;">' +
    '<button class="btn" id="backCultBtn">返回修行·机缘面板（6）</button>' +
    '<button class="btn gold" id="closeResBtn">关闭去修炼</button></div>';
}
function bindCloseCultButtons(){
  const b1 = document.getElementById('backCultBtn');
  const b2 = document.getElementById('closeResBtn');
  if (b1) b1.addEventListener('click', function(){ openCultModal('jiyuan'); });
  if (b2) b2.addEventListener('click', function(){ closeModal(); });
}

// 反设局评估与执行（不当场判立论对错，执行后出六档结果）
function calcOppSchemeScore(opp, strategyKey){
  const pair = oppTplAndVariant(opp);
  const v = pair.v;
  const j = opp.judgement || {};
  const items = [];
  // 1. 情报研判（0~50）
  let intel = 0;
  if (j.who && j.who === v.who) intel += 20;
  if (j.want && j.want === v.want) intel += 15;
  if (j.how && j.how === v.how) intel += 15;
  items.push({ k: '立论研判吻合度（你的判断 vs 局中暗线）', v: intel });
  // 2. 线索与证据（0~20）
  const clueScore = Math.min(20, opp.foundIdx.length * 4 + opp.extraClues.length * 2);
  items.push({ k: '实证线索充足度（已掌握 ' + (opp.foundIdx.length + opp.extraClues.length) + ' 条）', v: clueScore });
  // 3. 计策对路（0~15 或 -5）
  const stBonus = (strategyKey === v.bestStrategy) ? 15 : (v.who === 'nobody' ? -15 : 0);
  items.push({ k: '计策与目标脾性配合', v: stBonus });
  // 4. 时辰与地利（−8~+10）
  const mDay = ((state.totalMinutes % 1440) + 1440) % 1440;
  const hour = mDay / 60;
  let env = (state.currentNode === opp.region && state.mode === 'scene') ? 5 : 0;
  if (hour >= 11 && hour <= 13) env += (v.how === 'array' && strategyKey === 'jiang') ? 5 : -2;
  if (hour >= 22 || hour < 5) env += (v.how === 'array') ? -5 : 3;
  items.push({ k: '时辰阳气与现场地利', v: env });
  // 5. 百艺与携带（0~18）
  let gear = 0;
  if (strategyKey === 'jie' && bagCount('fu_chuanxun') > 0){ gear += 6; }
  if (bagCount('fu_posha') > 0 || state.equip.waist === 'fu_posha' || state.equip.chest === 'fu_posha'){ gear += 4; }
  if (state.buffs.qingxin > 0 || state.buffs.xinhu > 0) gear += 3;
  const relArt = (v.how === 'drug' || v.how === 'swap') ? 'dan' : (v.how === 'ward' ? 'zhen' : 'fu');
  if (state.baiyi[relArt] && state.baiyi[relArt].lv >= 1) gear += 4;
  items.push({ k: '百艺辅助与随身符箓护佑', v: gear });
  // 6. 自身状态（0~10）
  const stSc = Math.round((state.stats.hp + state.stats.mp + state.stats.sp) / 30);
  items.push({ k: '自身精气神状态', v: stSc });
  // 合计减难度
  const sum = items.reduce(function(a, b){ return a + b.v; }, 0);
  const diff = v.difficulty;
  return { items: items, sum: sum, difficulty: diff, margin: sum - diff, variant: v, pair: pair };
}

function scoreToGradeKey(margin){
  if (margin >= 30) return 'shangshang';
  if (margin >= 10) return 'shangji';
  if (margin >= 0) return 'zhongping';
  if (margin >= -9) return 'zhongxia';
  if (margin >= -29) return 'xiaping';
  return 'xiaxia';
}

function runOppScheme(oppUid, strategyKey){
  const opp = getOppObj(oppUid);
  if (!opp || opp.status !== 'open') return false;
  if (!opp.judgement || !opp.judgement.who || !opp.judgement.want || !opp.judgement.how){
    toast('请先立下你的研判：【谁得利】【图什么】【什么手法】，缺一不可。');
    return false;
  }
  const prepCostMin = strategyKey === 'jie' ? 90 : (strategyKey === 'jiang' ? 60 : 45);
  const tr = travelForOpportunity(opp); // 先赶路到位（内部若 closeModal 也安全）
  spendMinutes(prepCostMin);            // 布置与执行时间
  // 在赶路+布置完成后的最终时辰计算综合评估分差
  const info2 = calcOppSchemeScore(opp, strategyKey);
  const sc = info2;
  const gk = scoreToGradeKey(sc.margin);
  const v = sc.variant;

  opp.status = 'resolved';
  let gradeNames = { shangshang: '上上 · 反客为主', shangji: '上吉 · 截局夺粮', zhongping: '中平 · 险中取利', zhongxia: '中下 · 棋差一着', xiaping: '下平 · 打草惊蛇', xiaxia: '下下 · 棋逢狠手' };
  let gName = gradeNames[gk];
  let bodyHtml = '';
  let juGain = 0;

  // 若玩家误判好人做局（v.who === 'nobody'）：反设局把真机缘搅黄或恩将仇报
  const misjudgeGood = (v.who === 'nobody' && (gk === 'shangshang' || gk === 'shangji' || gk === 'zhongping'));

  if (v.who === 'nobody'){
    if (gk === 'shangshang' || gk === 'shangji'){
      // 面对无主真货，你的周密布置用来稳妥破禁取宝，大获成功
      juGain = Math.floor(v.pool * 0.5);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      state.cult.jing += Math.floor(juGain * 0.6); state.cult.totalJingEarned += Math.floor(juGain * 0.6);
      state.money += v.winLootMoney || 10;
      (v.winLootItems || []).forEach(function(p){ bagAdd(p[0], p[1]); });
      state.cult.realFoundCount += 1;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' + v.winText + '</p>' +
        '<div class="dark-box" style="border-color:#8fd0a5;"><p style="color:#8fd0a5;"><b>【收获结算】</b>这份宝货资粮池共 ' + v.pool + '，你妥善收取其中一半精华（<b>局源资粮 +' + juGain + '</b>），散逸的温厚灵气亦被敛入丹田（清修资粮增加）。</p>' +
        '<p>· 灵钱 +' + (v.winLootMoney || 10) + '　· 实物：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p></div>';
      opp.resultSummary = '周详筹备后稳妥收下真货，大获其利。';
    } else if (gk === 'zhongping'){
      // 把老实人误会成骗子，设局闹得鸡飞狗跳
      state.karma = (state.karma || 0) + 1;
      juGain = Math.floor(v.pool * 0.5 * 0.25);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你布下的局轰轰烈烈收了网，结果只翻出一地鸡毛和人家手足无措的眼神——这根本不是什么针对你的杀局，对方愣在原地，手里的好心肠被你搅了个稀碎！场面一度十分尴尬。你胡乱塞给对方几枚灵钱赔不是，灰头土脸地捡了点边角料走。这趟“设局”，除了让你明白“防人之心不可无、害人之心不可有”，还损了一点口碑（业力 +1）。</p>' +
        '<p>局源资粮仅收得些许边角（+' + juGain + '），下次立论前多查几条线索，别冤枉了好人。</p>';
      opp.resultSummary = '误判了非局之人，设局扑空闹了乌龙。';
    } else {
      state.karma = (state.karma || 0) + 1;
      const lossM = Math.min(state.money, 10);
      state.money -= lossM;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你把人家好好的一桩善缘硬当成了谋财害命的杀局，闹得四邻围观、指指点点。对方又羞又怒拂袖而去，闻讯而来的巡山执事把你狠狠训了一通！你倒贴了好些灵钱买齐礼物登门赔罪才把事情平息（灵钱 −' + lossM + '，业力 +1，局源资粮一无所获）。</p>';
      opp.resultSummary = '冤枉好人闹出风波，赔了灵钱还损名声。';
    }
  } else {
    // 对方确实是局：按六档结算反杀收益与风险
    if (gk === 'shangshang' || gk === 'shangji'){
      const poolEff = (gk === 'shangshang') ? v.pool : Math.floor(v.pool * 0.8);
      juGain = Math.floor(poolEff * 0.5); // 严格 50% 安全份额！
      state.cult.ju += juGain;
      state.cult.totalJuEarned += juGain;
      const extraJing = Math.floor(juGain * 0.2);
      state.cult.jing += extraJing; state.cult.totalJingEarned += extraJing;
      const progLoot = (gk === 'shangshang') ? 32 : 24;
      const oldProg = state.cult.layerProgress;
      if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + progLoot * linggenCultMult());
      const realProgAdd = Math.round((state.cult.layerProgress - oldProg) * 10) / 10;
      state.money += v.winLootMoney || 20;
      (v.winLootItems || []).forEach(function(p){ bagAdd(p[0], p[1]); });
      state.cult.brokenCount += 1;
      state.title = state.title || '断魂破局客';
      opp.poolRef = v.pool; // 供界面展示池子规模
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' + (gk === 'shangshang' ? v.winText : '你看破了这局的大半关窍，收网时机却慢了半拍。对方惊觉不对舍弃了一半诱饵夺路而逃，虽未让他把全部老底留下，但你截下的这一口袋资粮，已经足够你笑得合不拢嘴！') + '</p>' +
        '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.08);">' +
          '<p style="color:#f0cd7d;"><b>【资粮池 50% 安全入账】</b>本局局源资粮池为 <b>' + poolEff + '</b>' + (gk === 'shangji' ? '（他仓促间藏走两成私房）' : '') + '。为不引天机反噬、不给同伙留话柄，你只取其中最精纯的五成（50%）：<b>局源资粮 +' + juGain + '</b>！</p>' +
          '<p style="color:#ffe6a3;">当场吞炼局中温养出的灵髓修为：修为进度 <b>+' + realProgAdd + '%</b>（速修核心！不必枯坐数年）。</p><p>散逸灵雾化作清修资粮 +' + extraJing + '　· 缴获灵钱 +' + (v.winLootMoney || 20) + '<br>· 缴获实物：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p>' +
          '<p class="muted">局里其余的五成随收网崩塌散入尘土、或分润给了暗处替你望风的嘴巴。贪那一口剩下的一半，往往就是下一个猎人盯上你的理由。</p>' +
        '</div>' +
        '<div style="margin-top:10px;text-align:right;"><button class="btn danger" id="greedyTakeBtn">贪心追吞余下五成（再得局源 +' + Math.floor(poolEff * 0.5) + '，但业力 +2、因果缠身、天机异象 +2）</button></div>';
      opp.resultSummary = '识破并反破「' + v.whoName + '」的局，安全分得五成资粮 +' + juGain + '。';
      cultLog('反设局大破「' + opp.title + '」，50% 安全入账局源 +' + juGain);
    } else if (gk === 'zhongping'){
      const poolEff = v.pool;
      juGain = Math.floor(poolEff * 0.5 * 0.4);
      state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
      state.stats.hp = clamp(state.stats.hp - 14, 10, 100);
      state.cult.brokenCount += 1;
      const oldP = state.cult.layerProgress;
      if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + 12 * linggenCultMult());
      const progAddM = Math.round((state.cult.layerProgress - oldP) * 10) / 10;
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">你的局撞上了他的局，两虎相争一场恶斗！虽然没能把他一竿子打翻，但混战中你也硬生生从他背篓里扯下了一只装满资粮的钱袋。他骂骂咧咧地负伤遁走，你捂着发闷的胸口数着到手的灵石——这一架打得难看，却实实在在从他身上啃下了一块肉。</p>' +
        '<p>· 炼化钱袋灵髓修为进度 <b>+' + progAddM + '%</b>　· 局源资粮 +' + juGain + '</b><br>· 气血 −14（对方反扑所致）　· 缴获战利品：' + (v.winLootItems || []).map(function(p){ return ITEMS[p[0]].name + '×' + p[1]; }).join('、') + '</p>';
      (v.winLootItems || []).slice(0, 1).forEach(function(p){ bagAdd(p[0], p[1]); });
      opp.resultSummary = '混战中啃下对方一口，带伤夺得局源 +' + juGain + '。';
      cultLog('破局惨胜「' + opp.title + '」，局源 +' + juGain);
    } else {
      // 中下 / 下平 / 下下：反被设局者反咬（非绝地不致死，护符护心减伤，掉新线索！）
      const mult = (gk === 'zhongxia') ? 0.5 : (gk === 'xiaping' ? 1 : 1.5);
      const baseLossDays = Math.round(45 * mult);
      const prot = protectLifespanLoss(baseLossDays);
      const hpDmg = Math.round(20 * mult);
      const moneyLoss = Math.min(state.money, Math.round((gk === 'xiaxia' ? 22 : 10) * mult));
      state.stats.hp = clamp(state.stats.hp - hpDmg, 8, 100);
      state.stats.mp = clamp(state.stats.mp - 15, 0, 100);
      state.money = Math.max(0, state.money - moneyLoss);
      state.cult.layerProgress = Math.max(0, state.cult.layerProgress - Math.round(12 * mult));
      if (gk === 'xiaxia') state.karma = (state.karma || 0) + 1;

      // 失败补偿：补 1~2 条该局你还没拿到的线索（因祸得福）
      const newFound = [];
      for (let i = 0; i < v.clues.length && newFound.length < (gk === 'xiaxia' ? 2 : 1); i++){
        if (opp.foundIdx.indexOf(i) < 0){ opp.foundIdx.push(i); newFound.push(v.clues[i]); }
      }
      bodyHtml = '<p style="font-size:14px;line-height:1.95;">' +
        (gk === 'zhongxia' ? '你的收网动作惊动了暗处收线的人！对方虚晃一招提前撤了局，临走时顺着你的气息甩来一道阴风掌，让你跌坐在地气血翻腾——摊子没了，你也受了点伤。'
         : '螳螂捕蝉，黄雀在后——你自以为设好了局，却不知做局之人早把你这一点小聪明也算计进去了！对方将计就计，反手把你诱进了真正的死位！') + '</p>' +
        '<div class="dark-box" style="border-color:#f08a78;"><p style="color:#f08a78;"><b>【失手结算 · 内情复盘】</b>这一局真正的局源是「' + v.whoName + '」，他图的是「' + oppDedLabel(OPP_DEDUCT_WANT, v.want) + '」，用的是「' + oppDedLabel(OPP_DEDUCT_HOW, v.how) + '」。</p>' +
        '<p>· 气血 −' + hpDmg + '　· 灵钱 −' + moneyLoss + '　· 修为进度倒退 −' + Math.round(12 * mult) + '%<br>· 寿元折损 −' + prot.lostDays + ' 日</p>' +
        (prot.note ? '<p style="color:#ffe6a3;">' + prot.note + '</p>' : '') + '</div>';
      if (newFound.length){
        bodyHtml += '<div class="dark-box"><p style="color:#8fd3de;"><b>【绝地逢生 · 跌倒时捡到的铁证】</b></p>' + newFound.map(function(t){ return '<p>· ' + t + '</p>'; }).join('') + '</div>';
      }
      opp.resultSummary = '反设局失手遭对方反制，受伤折寿但拼死记住了内情。';
      cultLog('谋破「' + opp.title + '」失手，折寿 ' + prot.lostDays + ' 日，获得反制线索');
    }
  }

  // 分项得分表（结算时才摊开给你看这一把差在哪，不提前泄底）
  const scoreTable = '<h4>本局行动评估单</h4><div class="dark-box" style="font-size:12px;">' +
    sc.items.map(function(it){
      return '<div style="display:flex;justify-content:space-between;line-height:1.7;"><span>' + it.k + '</span><b style="color:' + (it.v >= 0 ? '#8fd0a5' : '#f08a78') + ';">' + (it.v > 0 ? '+' : '') + it.v + '</b></div>';
    }).join('') +
    '<div style="border-top:1px solid rgba(217,181,108,.3);margin-top:4px;padding-top:4px;display:flex;justify-content:space-between;"><span>合计 ' + sc.sum + ' − 局势难度 ' + sc.difficulty + '</span><b style="color:#f0cd7d;">分差 ' + sc.margin + ' → ' + gName + '</b></div>' +
    '</div>';

  const stratName = strategyKey === 'jiang' ? '将计就计' : (strategyKey === 'jie' ? '借刀压局' : '反间联手');
  const html = '<h2>' + opp.title + '｜反设局结算</h2>' +
    '<p class="muted">施展计策：' + stratName + '　结算时刻：' + formatTime(state.totalMinutes).full + '</p>' +
    '<h3 style="color:#f0cd7d;font-family:Songti SC,serif;margin:8px 0;">' + gName + '</h3>' + bodyHtml + scoreTable +
    '<p class="muted" style="margin-top:8px;">你立下的研判记录：谁得利「' + oppDedLabel(OPP_DEDUCT_WHO, opp.judgement.who) + '」／图谋「' + oppDedLabel(OPP_DEDUCT_WANT, opp.judgement.want) + '」／手法「' + oppDedLabel(OPP_DEDUCT_HOW, opp.judgement.how) + '」。</p>' +
    closeCultButtonsHtml();

  checkMainlineDeadlines();
  renderHUD();
  renderAllUI();
  openModal('result', html, function(){
    bindCloseCultButtons();
    const gb = document.getElementById('greedyTakeBtn');
    if (gb) gb.addEventListener('click', function(){
      gb.disabled = true;
      const extraGain = Math.floor((v.pool) * 0.5);
      state.cult.ju += extraGain; state.cult.totalJuEarned += extraGain;
      state.karma = (state.karma || 0) + 2;
      state.trace = (state.trace || 0) + 2;
      state.cult.greedyCount += 1;
      state.cult.heat = (state.cult.heat || 0) + 2;
      try {
        if (state.trace >= 10 && !state.omen10) triggerOmen10();
        else if (state.trace >= 5 && !state.omen5) triggerOmen5();
      } catch (e) {}
      cultLog('贪心追吞余下五成资粮 +' + extraGain + '，业力与因果随之暴涨');
      toast('你把剩下五成也硬吞了下去——资粮 +了' + extraGain + '，但冥冥中有什么东西盯了你一眼。');
      openCultModal('xiulian');
    });
  });
  return true;
}

/* ---------------- 主动谋人设局（你做局，谋别人） ---------------- */
const SCHEME_TARGETS = [
  {
    key: 'lai', name: '赖三儿', role: '坊市西头的闲赌散修', pool: 60, difficulty: 28, favArt: 'dan',
    desc: '三十来岁，见天蹲在坊市墙根赌骰子，兜里揣着赢来的十几枚灵石碎矿，做梦都想一颗丹药吃下去变成高手。',
    greed: '最爱看丹丸成色，一见“药性特猛的仙丹”或“低价急售的灵丹”眼睛就发直；对古图字画一窍不通。'
  },
  {
    key: 'diao', name: '刁贵', role: '外门杂役堂采买管事', pool: 110, difficulty: 42, favArt: 'nong',
    desc: '圆脸细眼，专管外门药材与杂役份例采买，惯会吃回扣。私库里油水丰厚，但人极精滑，怕上头查账。',
    greed: '识得药材好坏，见了罕见陈年老参或紧俏鲜草就想压价吃进私库倒卖；对道听途说的藏宝图兴趣寥寥。'
  },
  {
    key: 'tuo', name: '独眼驼客老莫', role: '游走黑市的收赃客', pool: 165, difficulty: 56, favArt: 'jian',
    desc: '背微驼、左眼蒙着块黑皮罩，常年替外乡修士收来路不明的古物。眼力毒辣、油水极肥，随身还带着一把淬毒短刃。',
    greed: '专收“前人坐化洞府”残图与古修遗物，越是残缺古旧的宝贝线索越能勾得他睡不着觉；警惕心也是三人中最高的。'
  }
];

function ensureSchemeMeta(){
  ensureMainlineState();
  if (!state.cult.schemeMeta) state.cult.schemeMeta = {};
  SCHEME_TARGETS.forEach(function(t){
    if (!state.cult.schemeMeta[t.key]) state.cult.schemeMeta[t.key] = { wary: 0, intel: 0, times: 0, lastStrat: '', poolScale: 1 };
  });
}

// 物品当饵的饵力与对目标的匹配度
function baitFitInfo(itemId, target){
  const baseFit = {
    dan_yangqi:   { lai: 1.5, diao: 0.7, tuo: 0.6 },
    dan_zaoxue:   { lai: 1.7, diao: 0.6, tuo: 0.7 },   // 猛血丹对赌徒诱惑拉满
    dan_juling:   { lai: 1.5, diao: 0.9, tuo: 0.8 },
    dan_qingxin:  { lai: 1.0, diao: 1.0, tuo: 0.8 },
    dan_ningpo:   { lai: 1.1, diao: 1.2, tuo: 1.3 },
    herb_chen:    { lai: 0.7, diao: 1.4, tuo: 0.5 },
    herb_sanyin:  { lai: 0.9, diao: 0.5, tuo: 1.2 },   // 三阴草送给懂药老头露馅，骗外乡黑市客当古灵草反而有戏
    item_mapfake: { lai: 0.6, diao: 0.6, tuo: 1.9 },   // 假残图专勾独眼驼客！
    mat_cinnabar: { lai: 0.5, diao: 0.9, tuo: 0.7 },
    mat_paper:    { lai: 0.3, diao: 0.4, tuo: 0.3 }
  };
  const f = (baseFit[itemId] && baseFit[itemId][target.key]) || 0.4;
  const it = ITEMS[itemId];
  // 基础饵值按物品价值档位
  const baseVal = (itemId === 'dan_ningpo' || itemId === 'dan_juling' || itemId === 'item_mapfake') ? 13 : (itemId.indexOf('dan_') === 0 ? 10 : 7);
  const val = Math.round(baseVal * f);
  let note = '';
  if (f >= 1.35) note = '正对胃口';
  else if (f >= 1.0) note = '尚算入眼';
  else if (f >= 0.6) note = '兴致平平';
  else note = '不对路子';
  return { val: val, fit: f, note: note, name: it ? it.name : itemId };
}

function runScheme(targetKey, baitItemId, strategyKey){
  ensureSchemeMeta();
  const t = SCHEME_TARGETS.find(function(x){ return x.key === targetKey; }) || SCHEME_TARGETS[0];
  const meta = state.cult.schemeMeta[t.key];
  if (bagCount(baitItemId) <= 0) return { ok: false, msg: '你行囊里没有这件诱饵（请先在百艺中炼制/画符，或去坊市购买后设局）。' };
  if (state.stats.mp < 10) return { ok: false, msg: '法力不足 10 点，设局动用小术镇不住场。先打坐或服丹恢复。' };

  // 1. 真实消耗诱饵、法力与时间（布局踩点 2 个时辰 = 240 分钟）
  bagRemove(baitItemId, 1);
  state.stats.mp = clamp(state.stats.mp - 10, 0, 100);
  spendMinutes(240);
  ensureSchemeMeta(); // 若跨日衰减等保持可用

  const bf = baitFitInfo(baitItemId, t);
  // 诱饵与目标契合分（0~22）
  const baitSc = Math.min(22, Math.round(bf.val * 1.2));
  // 百艺做假手艺分（0~20）
  const b = state.baiyi[t.favArt];
  const artSc = b && b.lv >= 0 ? Math.min(20, 6 + b.lv * 3 + Math.floor((b.pts || 0) / 25)) : 2;
  // 情报摸底分（0~12）
  const intelSc = Math.min(12, meta.intel * 4 + (state.clues.length > 0 ? 2 : 0) + 2);
  // 计策与场所匹配（-4~+10）
  let stratSc = 4;
  if (typeof v10StratScore === 'function') { stratSc = v10StratScore(t, strategyKey); }   // v1.0：按当期贪念
  else {
    if (t.key === 'diao' && strategyKey === 'jie') stratSc = 10; // 管事最怕借执法堂查账
    if (t.key === 'tuo' && strategyKey === 'jiang') stratSc = 9; // 收赃老客最喜欢私底下验货黑吃黑
    if (t.key === 'lai' && strategyKey === 'lian') stratSc = 9;  // 赌徒最爱跟人合伙做局坑别人
  }
  if (state.currentNode === 'market') stratSc += 2;
  // 精气神与护佑（0~10）
  const stateSc = Math.min(10, Math.round((state.stats.hp + state.stats.mp + state.stats.sp) / 30) + (state.buffs.xinhu > 0 || state.equip.waist === 'fu_hushen' ? 2 : 0));
  // 对方戒心与重复用招减值（-35~0）
  let waryPen = -(meta.wary * 5) - (meta.lastStrat === strategyKey && meta.times > 0 ? 8 : 0) - Math.round((1 - meta.poolScale) * 12) - Math.min(10, Math.round(state.cult.heat || 0) * 2);

  const sum = baitSc + artSc + intelSc + stratSc + stateSc + waryPen;
  const margin = sum - t.difficulty;
  const gk = scoreToGradeKey(margin);

  // 更新风声与目标状态
  state.cult.heat = (state.cult.heat || 0) + 1;
  meta.times += 1;
  meta.lastStrat = strategyKey;
  meta.wary = Math.min(5, meta.wary + (gk === 'shangshang' ? 1 : (gk === 'zhongping' ? 1 : (margin < 0 ? 2 : 0))));
  meta.poolScale = Math.max(0.3, meta.poolScale - 0.25); // 割过一茬的肥羊变瘦了

  const gradeNames = { shangshang: '大胜 · 瓮中捉鳖', shangji: '胜 · 满载而归', zhongping: '惨胜 · 皮肉换财', zhongxia: '脱身 · 见势不妙抽身走', xiaping: '败 · 偷鸡不成蚀把米', xiaxia: '惨败 · 反被人做了局' };
  let body = '', juGain = 0;

  if (gk === 'shangshang' || gk === 'shangji'){
    const poolEff = Math.round(t.pool * meta.poolScale * (gk === 'shangshang' ? 1 : 0.8));
    juGain = Math.floor(poolEff * 0.5); // 同样 50% 安全入袋！
    state.cult.ju += juGain;
    state.cult.totalJuEarned += juGain;
    state.cult.mineCount += 1;
    const mGain = gk === 'shangshang' ? 22 : 14;
    const sProg = (gk === 'shangshang') ? 45 : 34;   // v0.9 减层：与机缘同口径
    const oldSP = state.cult.layerProgress;
    if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + sProg * linggenCultMult());
    const realSProg = Math.round((state.cult.layerProgress - oldSP) * 10) / 10;
    state.money += mGain;
    const loot = t.key === 'lai' ? ['dan_yangqi', 2] : (t.key === 'diao' ? ['herb_chen', 4] : ['dan_ningpo', 1]);
    bagAdd(loot[0], loot[1]);
    body = '<p style="font-size:14px;line-height:1.95;">' +
      (t.key === 'lai' ? '你用这枚「' + bf.name + '」作引，三言两语把赖三儿勾得心痒难耐，假装要带他去找“只收内部私货的神秘买家”，把他绕进了坊市早收摊的黑巷子。你预先藏在暗处的迷香随风一吹，这倒霉蛋抱着你的假丹瓶数着假元宝打起了呼噜——他怀里揣着的私房灵石髓、一袋子丹药，全成了你的囊中物！'
       : t.key === 'diao' ? '刁贵果然贪恋「' + bf.name + '」背后的暴利！你假装是替某位内门大人物秘密采买的跑腿，哄得他先掏出私库银钱作“保证金”一起验货。你趁他低头点银票的一瞬用符纸贴换了他的储物袋，拿了真袋扬长而去。等他在原地对着一袋子鹅卵石跳脚骂娘时，你早就回到自己屋里关起门炼资粮了！'
       : '独眼驼客老莫盯上「' + bf.name + '」就挪不开眼了！你装作被仇家追杀急等灵钱跑路，把“洞府重宝位置”吹得神乎其神，引得老莫主动掏出全部定金跟着你去“分宝”。走到断魂涧一处狭窄岔道口，你触发早埋好的落石机关与破煞符尘，震得他灰头土脸、抱着脑袋趴在地上不敢动。你卷起他腰间鼓鼓囊囊的财囊飘然离去——黑吃黑，就看谁更黑！') + '</p>' +
      '<div class="dark-box" style="border-color:#f0cd7d;background:rgba(217,181,108,.08);">' +
        '<p style="color:#f0cd7d;"><b>【主动谋局得手 · 50% 安全份额】</b>截获的「' + t.name + '」随身资粮池折合 <b>' + poolEff + '</b>，你果断只炼化一半精纯资粮（<b>局源资粮 +' + juGain + '</b>），另一半或散入尘土或留作现场假象迷惑追兵——不把事做绝，才能长长久久地做买卖。</p>' +
        '<p style="color:#ffe6a3;">顺带把对方私下温养的灵元丹力一并吞炼：<b>修为进度 +' + realSProg + '%</b></p><p>· 附带灵钱 +' + mGain + '　· 额外摸得实物：' + ITEMS[loot[0]].name + '×' + loot[1] + '</p>' +
        '<p class="muted">「' + t.name + '」被你割了一茬瘦了许多（下次本钱池缩减，休养月余才养得回来），对你也多了几分戒心。</p>' +
      '</div>';
    cultLog('主动做局谋得「' + t.name + '」，局源 +' + juGain + ' 入账');
  } else if (gk === 'zhongping'){
    const poolEff = Math.round(t.pool * meta.poolScale * 0.5);
    juGain = Math.floor(poolEff * 0.5);
    state.cult.ju += juGain; state.cult.totalJuEarned += juGain;
    state.stats.hp = clamp(state.stats.hp - 14, 10, 100);
    meta.intel += 1;
    body = '<p style="font-size:14px;line-height:1.95;">局是布成了，可「' + t.name + '」临到掏钱时突然起了疑，非要当场查验真伪！你们俩在巷子里撕扯起来，你挨了他两记老拳，肩膀火辣辣地疼，但到底凭着手快把他钱袋里半串灵石碎矿扯了下来。他气冲冲地跑了，你揉着肩膀清点战果——没白挨这顿打。</p>' +
      '<p>· 截获局源资粮安全份额：<b>+' + juGain + '</b>　· 气血 −14<br>· 你摸清了他交手与藏钱的习惯（下次对此人的情报摸底 +1）。</p>';
    cultLog('主动谋人惨胜「' + t.name + '」，局源 +' + juGain);
  } else if (gk === 'zhongxia'){
    meta.intel += 1;
    body = '<p style="font-size:14px;line-height:1.95;">你把「' + bf.name + '」摆在「' + t.name + '」面前吹了半天，对方先是眼热，拿起东西端详片刻后却突然冷笑一声放下：“道友这手法，哄三岁娃娃还差不多。”他拍拍屁股走了，周围几个路过的外门弟子窃窃私语看笑话。你没丢命也没受伤，就是白白搭进去一件饵物和两个时辰——不过，你也看出他认货时最在意哪一处细节了（情报摸底 +1）。</p>' +
      '<p class="muted">损失：诱饵「' + bf.name + '」×1 已消耗，局源资粮 0。</p>';
  } else {
    // 下平 / 下下：被识破反讹或武力反抢（护符护心可减免折寿）
    const bigFail = (gk === 'xiaxia');
    const prot = protectLifespanLoss(bigFail ? 70 : 30);
    const hpLoss = bigFail ? 36 : 20;
    const mLoss = Math.min(state.money, bigFail ? 20 : 10);
    state.stats.hp = clamp(state.stats.hp - hpLoss, 8, 100);
    state.money = Math.max(0, state.money - mLoss);
    state.cult.layerProgress = Math.max(0, state.cult.layerProgress - (bigFail ? 18 : 6));
    meta.intel += 1;
    body = '<p style="font-size:14px;line-height:1.95;">「' + t.name + '」不愧是在外摸爬滚打惯了的人——他非但没信你的饵，反而一把攥住你的手腕反咬一口！' +
      (t.key === 'tuo' ? '那只藏在他驼峰旁的左手闪电般掏出一把淬了麻药的匕首抵住你后腰，吓得你魂飞魄散。'
       : (t.key === 'diao' ? '他当场大喊“有人私贩假货诈骗管事”，引来两个膀大腰圆的杂役把你扭送到墙角。'
          : '他扯着嗓子喊来一群赌坊相熟的闲汉，硬说你出老千坑他钱，逼你掏钱平事。')) + '</p>' +
      '<div class="dark-box" style="border-color:#f08a78;"><p style="color:#f08a78;"><b>【偷鸡不成反蚀米】</b></p>' +
      '<p>· 损失诱饵：' + bf.name + '×1<br>· 气血 −' + hpLoss + '　· 被迫赔钱了事：灵钱 −' + mLoss + '<br>· 修为进度倒退 −' + (bigFail ? 18 : 6) + '%　· 寿元折损 −' + prot.lostDays + ' 日</p>' +
      (prot.note ? '<p style="color:#ffe6a3;">' + prot.note + '</p>' : '') +
      '<p style="color:#8fd3de;">挨打长记性：经此一事，你也彻底摸清了他随身暗器和看场子的底细（下次对此人情报摸底 +1，下回做好万全准备再来）。</p></div>';
    cultLog('主动谋局栽在「' + t.name + '」手里，折寿 ' + prot.lostDays + ' 日');
  }

  const scoreRows = [
    { k: '诱饵合胃口度（' + bf.name + ' · ' + bf.note + '）', v: baitSc },
    { k: '百艺做局手艺（' + BAIYI_DEF.find(function(x){return x.key===t.favArt;}).name + '艺造诣）', v: artSc },
    { k: '情报摸底与功课（了解他越深越好骗）', v: intelSc },
    { k: '计策配合与场所地利', v: stratSc },
    { k: '自身精气神与护命装备', v: stateSc },
    { k: '对方戒心与同一招重复/风声过热', v: waryPen }
  ];
  const scHtml = '<h4>谋局结算明细单</h4><div class="dark-box" style="font-size:12px;">' +
    scoreRows.map(function(r){
      return '<div style="display:flex;justify-content:space-between;line-height:1.7;"><span>' + r.k + '</span><b style="color:' + (r.v >= 0 ? '#8fd0a5' : '#f08a78') + ';">' + (r.v > 0 ? '+' : '') + r.v + '</b></div>';
    }).join('') +
    '<div style="border-top:1px solid rgba(217,181,108,.3);margin-top:4px;padding-top:4px;display:flex;justify-content:space-between;"><span>合计 ' + sum + ' − 谋局难度 ' + t.difficulty + '</span><b style="color:#f0cd7d;">分差 ' + margin + ' → ' + gradeNames[gk] + '</b></div></div>';

  const html = '<h2>主动谋局 · ' + t.name + '</h2>' +
    '<p class="muted">施计时刻：' + formatTime(state.totalMinutes).full + '（布局、赴约共耗两个时辰，法力 −10）</p>' +
    '<h3 style="color:#f0cd7d;font-family:Songti SC,serif;margin:8px 0;">' + gradeNames[gk] + '</h3>' + body + scHtml +
    '<div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px;">' +
      '<button class="btn" id="schemeBackBtn">继续谋局（6 → 谋人）</button><button class="btn gold" id="schemeCloseBtn">闭关炼化资粮去</button></div>';

  checkMainlineDeadlines();
  renderHUD();
  renderAllUI();
  openModal('result', html, function(){
    document.getElementById('schemeBackBtn').addEventListener('click', function(){ openCultModal('mouren'); });
    document.getElementById('schemeCloseBtn').addEventListener('click', function(){ closeModal(); });
  });
  return { ok: true, gradeKey: gk, margin: margin, juGain: juGain };
}

/* ---------------- 《断魂涧》立论主案联动：破局直接给局源资粮 ---------------- */
const _origRunPlotMain = runPlot;
runPlot = function(strategyKey){
  const beforeMoney = state.money || 0;
  const r = _origRunPlotMain(strategyKey);
  try {
    ensureMainlineState();
    if (state.caseResolved && state.caseResult && state.caseResult.gradeName){
      const g = state.caseResult.gradeName;
      let juAdd = 0, jingAdd = 0, moneyAdd = 0, label = '';
      if (g.indexOf('上上') === 0){ juAdd = 60; jingAdd = 15; moneyAdd = 24; label = '上上大吉 · 把局做成别人的坟'; }
      else if (g.indexOf('上吉') === 0){ juAdd = 40; jingAdd = 10; moneyAdd = 16; label = '上吉破局 · 截下散局资粮'; }
      else if (g.indexOf('中平') === 0){ juAdd = 18; jingAdd = 5; moneyAdd = 8; label = '中平小胜 · 顺手撕下一块肉'; }
      if (juAdd > 0){
        state.cult.ju += juAdd; state.cult.totalJuEarned += juAdd;
        state.cult.jing += jingAdd; state.cult.totalJingEarned += jingAdd;
        const progAddP = g.indexOf('上上') === 0 ? 35 : (g.indexOf('上吉') === 0 ? 25 : 12);
        const oldRP = state.cult.layerProgress;
        if (state.cult.layerProgress < 100) state.cult.layerProgress = Math.min(100, state.cult.layerProgress + progAddP * linggenCultMult());
        const realRP = Math.round((state.cult.layerProgress - oldRP) * 10) / 10;
        state.money = (state.money || 0) + moneyAdd;
        state.cult.brokenCount += 1;
        cultLog('断魂涧第' + state.caseNum + '局破局得资粮：局源 +' + juAdd + '、清修 +' + jingAdd + '、灵钱 +' + moneyAdd);
        // 往刚打开的结果弹窗顶部下方插入资粮奖励横幅
        const box = document.getElementById('modalBox');
        if (box){
          const h2 = box.querySelector('h2');
          if (h2){
            h2.insertAdjacentHTML('afterend',
              '<div class="dark-box" style="margin-top:8px;border-color:#f0cd7d;background:rgba(217,181,108,.1);">' +
              '<p style="color:#f0cd7d;"><b>【主线资粮入账 · ' + label + '】</b></p>' +
              '<p>你把做局者攒下来吃人的资粮池掀了个底朝天，按<b>五成（50%）安全份额</b>收入囊中：' +
              '<b>局源资粮 +' + juAdd + '</b>（突破关卡必需的五成硬通货）<br>当场吞炼其局底灵髓：修为进度 <b>+' + realRP + '%</b>　· 清修资粮 +' + jingAdd + '、灵钱 +' + moneyAdd + '。' +
              '<br>当前局源资粮存量：<b style="color:#ffe6a3;">' + state.cult.ju + '</b>（按 <b>6</b> 查看修行与冲关）</p></div>');
          }
        }
        renderHUD();
      }
    }
  } catch (e) {}
  return r;
};
