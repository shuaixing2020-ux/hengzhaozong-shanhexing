/* =========================================================
   9.5 v0.4 背包携带、身体穿戴、百艺真实产出与剧情联动
   （拼接在 p5b_logic2.js 之后、p6_ui.js 之前）
   ========================================================= */
const SLOT_DEFS = [
  { key: 'robe',  name: '身穿', hint: '外门青布道袍' },
  { key: 'head',  name: '头戴', hint: '可戴斗笠遮雨' },
  { key: 'neck',  name: '颈挂', hint: '身份牌 / 佩饰' },
  { key: 'waist', name: '腰间', hint: '葫芦 / 护身符 / 法器' },
  { key: 'chest', name: '怀中', hint: '贴身藏物（护身符在此也生效）' },
  { key: 'hand',  name: '右手', hint: '柴刀等工具' },
  { key: 'back',  name: '背负', hint: '青布包袱 / 药篓（决定负重上限）' }
];

const ITEMS = {
  robe_outer:  { name: '外门青布道袍', icon: 'ico_robe', cat: '衣袍', w: 0, slots: ['robe'], fixed: true,
    desc: '衡照宗外门弟子的粗布青袍，洗得发白却浆洗得干净。山门前教习常说：袍子可以旧，脊梁不能弯。' },
  token:       { name: '青玉身份牌', icon: 'ico_jade', cat: '佩物', w: 0.3, slots: ['neck', 'chest'], bound: true,
    desc: '外门弟子身份的凭证，刻着名册序号。途中若遇巡山修士盘查，亮出腰牌总能少几分麻烦（切勿遗失）。' },
  turtle:      { name: '缺角老龟甲', icon: 'ico_turtle', cat: '奇物', w: 1.8, slots: ['chest'], bound: true,
    desc: '溪边捡来的缺角老龟甲，嘴碎，爱指方向，从不说假话。贴身收在行囊或怀中时皆可「推演台」叩问（天机痕迹不可计量）。' },
  gourd:       { name: '朱漆药葫芦', icon: 'ico_gourd', cat: '器物', w: 1.2, slots: ['waist'],
    desc: '外门弟子人手一只的朱漆葫芦，盛水装散、辟邪讨彩。挂在腰间走动时轻轻晃荡。' },
  pack_cloth:  { name: '青布包袱', icon: 'ico_pack', cat: '行囊', w: 2.0, slots: ['back'], capBonus: 36,
    desc: '粗布缝的随身包袱，单肩一甩就能出门。背在身上提供额外 36 斤负重容量；若不背包袱，怀里和身上只能揣基础分量。' },
  herb_basket: { name: '竹编药篓', icon: 'ico_pack', iconStyle: 'filter:sepia(.58) hue-rotate(24deg) saturate(1.4);', cat: '行囊', w: 3.0, slots: ['back'], capBonus: 68,
    desc: '老药农手编的宽口竹药篓，底层衬着防潮干粽叶。背负上限 +68 斤，且灵植分装不串味，用它在身时炼丹成功率 +4%。' },
  hat_douli:   { name: '青箬斗笠', icon: 'ico_hat', cat: '穿戴', w: 1.0, slots: ['head'],
    desc: '箬竹叶与竹篾编的宽檐斗笠，戴上后遮风挡雨。雨天行走断魂涧时尤其应景。' },
  compass:     { name: '青铜寻气罗盘', icon: 'ico_compass', cat: '法器', w: 1.8, slots: ['waist'],
    desc: '天池磁石磨成的指针罗盘，对符阵残气与灵气异动极敏感。佩戴在腰间可在「寻气」指引下找到尚未搜证的现场物证方位。' },
  incense:     { name: '随身静神小香炉', icon: 'ico_incense', cat: '器物', w: 0.9, slots: ['waist', 'chest'],
    desc: '巴掌大的三足铜熏炉，内燃安魂檀屑。带在身上时打坐调息，每次额外恢复神识 +10。' },
  tool_knife:  { name: '旧柴刀', icon: 'ico_knife', cat: '工具', w: 3.0, slots: ['hand'],
    desc: '跟着你从外门柴房带出来的一把旧柴刀，刀柄包浆温润、刃口锋利。拿在右手可劈柴采药，采挖三阴草不伤根须、速度更快。' },
  dan_yangqi:  { name: '养气丹', icon: 'ico_dan', cat: '丹药', w: 0.1, slots: [],
    desc: '外门常备养气丸药。服用：气血 +12、法力 +28（耗时 5 分钟）。' },
  dan_qingxin: { name: '清心护脉丹', icon: 'ico_pill_jade', cat: '丹药', w: 0.1, slots: [],
    desc: '佐以微量水飞朱砂炼成的清心丹。服用：神识 +24，并获 2 次「清心护脉」——午时探阵受阳气侵袭时自动护住心脉。' },
  dan_biyang:  { name: '避阳护阴丹', icon: 'ico_pill_jade', iconStyle: 'filter:hue-rotate(95deg) saturate(1.35) brightness(1.04);', cat: '丹药', w: 0.1, slots: [],
    desc: '采午时前背阴药性凝成的丹丸。服用后获 2 次「避阳护体」：在午时阳气最盛时勘查阵位不受燥火反噬。' },
  dan_zaoxue:  { name: '燥血散丹', icon: 'ico_pill_gold', cat: '丹药', w: 0.1, slots: [],
    desc: '未刮赤芍皮的鲜草直接熬出的猛药。服用：气血暴涨 +26，但燥火冲神、神识 −12。非绝境万勿轻服！' },
  dan_jiao:    { name: '焦糊药渣', icon: 'ico_ash', cat: '废渣', w: 0.1, slots: [],
    desc: '炸炉或火候失控留下的焦黑药渣，有一股苦焦味。可点「复盘药渣」（耗神识 4、5 分钟）总结火候失误，使下一炉炼丹成功率 +8%。' },
  fu_chuanxun: { name: '朱砂传讯符', icon: 'ico_fu', cat: '符箓', w: 0.05, slots: [],
    desc: '亲手以朱砂画的传讯黄符，可化作火线递信。使用：向周师兄递一句试探话探口风（耗 10 分钟）；施行「借刀」时若随身带有此符，将优先用你的符传讯执法堂。' },
  fu_hushen:   { name: '朱砂护身符', icon: 'ico_fu_red', cat: '符箓', w: 0.05, slots: ['waist', 'chest'],
    desc: '贴身的保命符！必须「装备在腰间或怀中」才在生死关头自动护主：遇险败局时符箓自燃挡煞，抵消寿元折损并挽回气血（符本身燃毁）。佩戴期间平日探阵也能微微隔阳。' },
  fu_posha:    { name: '破煞镇阵符', icon: 'ico_fu_gold', cat: '符箓', w: 0.05, slots: [],
    desc: '以重笔朱砂画的破煞镇纹，专冲阴锁困阵。在断魂涧「朱砂阵位」现场使用可强行冲开一道阵口，直验阵脚走向（消耗 1 张）。' },
  fu_ash:      { name: '朱砂符灰', icon: 'ico_ash', iconStyle: 'filter:brightness(1.22) saturate(1.15);', cat: '废渣', w: 0.03, slots: [],
    desc: '画废烧残的符纸灰，里面尚含未散尽的朱砂粉。2 份符灰可「加水重研」回收 1 份朱砂末（耗时 10 分钟）。' },
  note_jian:   { name: '验药纸签', icon: 'ico_paper', cat: '手记', w: 0.05, slots: [],
    desc: '鉴艺实做写下的验药批注。研读可定心安神（神识 +8），并把一条鉴别药材与朱砂的心得记入百艺洞察（不直接泄露凶手）。' },
  herb_chen:   { name: '陈根三阴草', icon: 'ico_herb', cat: '灵植', w: 0.2, slots: [],
    desc: '百草堂柜上卖的去年陈货三阴草（晒干的正经陈根，非涧里催肥新草），药性温和醇厚，是炼养气丹的正经主材。直接咀嚼只能略补气力（气血 +3、法力 +6，不如炼丹）。' },
  herb_sanyin: { name: '鲜采三阴草', icon: 'ico_herb', cat: '灵植', w: 0.4, slots: [],
    desc: '刚从断魂涧石缝采下的三阴草，根须带赤芍汤催肥横纹，药力浮在皮上且燥烈。警告：直接生吞会气血逆行！懂灵农辨识者可刮毒净材入炉炼正经丹药，也可连根急炼成烈性散丹。' },
  mat_paper:   { name: '黄表符纸', icon: 'ico_paper', iconStyle: 'filter:sepia(.55) saturate(1.7) hue-rotate(-12deg);', cat: '材料', w: 0.025, slots: [],
    desc: '裁好的黄表纸，纤维紧密吃墨。画符必需材料。' },
  mat_cinnabar:{ name: '朱砂末', icon: 'ico_cinnabar', cat: '材料', w: 0.3, slots: [],
    desc: '水飞细朱砂末，鲜红纯正。画符调砂、炼丹佐使的必需材料（也是本案最关键的物证之一——细砂与阵砂质地大不相同）。' },
  mat_wood:    { name: '干柴捆', icon: 'wood', cat: '材料', w: 1.2, slots: [],
    desc: '劈好的干燥硬柴。开炉炼丹时若携带干柴，可勾选「添柴助火」使该炉成功率 +8%（每炉耗 1 捆）。' }
};

const RECIPES = [
  { id: 'r_yangqi', baiyi: 'dan', name: '养气丹', outId: 'dan_yangqi', outN: [1, 2], suggestLv: 0,
    time: 30, mp: 10, sp: 0, baseRate: 0.78, wood: true, inputs: [{ id: 'herb_chen', n: 1 }],
    desc: '以陈根三阴草为主材，文武火交替慢炼。熟手后一炉可得两粒。' },
  { id: 'r_qingxin', baiyi: 'dan', name: '清心护脉丹', outId: 'dan_qingxin', outN: [1, 1], suggestLv: 1,
    time: 35, mp: 12, sp: 0, baseRate: 0.72, wood: true, inputs: [{ id: 'herb_chen', n: 1 }, { id: 'mat_cinnabar', n: 1 }],
    desc: '陈根佐微量水飞朱砂镇心安神。服下护住心脉，专克午时阵位阳火反噬。' },
  { id: 'r_biyang', baiyi: 'dan', name: '避阳护阴丹', outId: 'dan_biyang', outN: [1, 1], suggestLv: 2,
    time: 40, mp: 14, sp: 0, baseRate: 0.64, wood: true, inputs: [{ id: 'herb_chen', n: 1 }, { id: 'mat_cinnabar', n: 2 }],
    desc: '药性偏阴，对冲午时烈阳。手法要求较高，丹艺未达「丹香渐稳」前成丹较难。' },
  { id: 'r_jingxian', baiyi: 'dan', name: '刮毒净材炼养气丹（鲜草）', outId: 'dan_yangqi', outN: [2, 2], suggestLv: 0, needNong: true,
    time: 40, mp: 12, sp: 4, baseRate: 0.8, wood: true, inputs: [{ id: 'herb_sanyin', n: 1 }],
    desc: '需灵农已入门（开局已入门）：刮去根须赤芍浸皮与红丹沉色，只取中段净髓入炉，化做局之饵为正经养气丹 ×2！' },
  { id: 'r_cuicao', baiyi: 'dan', name: '连根急火催炼燥血散丹（鲜草）', outId: 'dan_zaoxue', outN: [1, 2], suggestLv: 1,
    time: 25, mp: 10, sp: 0, baseRate: 0.82, wood: true, inputs: [{ id: 'herb_sanyin', n: 1 }],
    desc: '不处理鲜草，直接以猛火逼出全部药性。成丹烈如烧酒，涨气血却伤神识。' },
  { id: 'r_chuanxun', baiyi: 'fu', name: '朱砂传讯符', outId: 'fu_chuanxun', outN: [1, 1], suggestLv: 0,
    time: 15, mp: 8, sp: 0, baseRate: 0.8, wood: false, inputs: [{ id: 'mat_paper', n: 1 }, { id: 'mat_cinnabar', n: 1 }],
    desc: '最基础的传讯符。可用来向周师兄递话试探，也可在「借刀」计中代作传讯法器。' },
  { id: 'r_hushen', baiyi: 'fu', name: '朱砂护身符', outId: 'fu_hushen', outN: [1, 1], suggestLv: 0,
    time: 20, mp: 10, sp: 0, baseRate: 0.76, wood: false, inputs: [{ id: 'mat_paper', n: 1 }, { id: 'mat_cinnabar', n: 2 }],
    desc: '须以朱砂饱蘸勾出护命回纹。画成后装备在腰间或怀中，可在败局遇险时自燃护命。' },
  { id: 'r_posha', baiyi: 'fu', name: '破煞镇阵符', outId: 'fu_posha', outN: [1, 1], suggestLv: 1,
    time: 25, mp: 12, sp: 4, baseRate: 0.68, wood: false, inputs: [{ id: 'mat_paper', n: 2 }, { id: 'mat_cinnabar', n: 2 }],
    desc: '笔锋需沉而透纸，专破锁阳困阵。带去断魂涧「朱砂阵位」使用，可冲阵验理。' },
  { id: 'r_jian', baiyi: 'jian', name: '辨药录异（鉴艺实做）', outId: 'note_jian', outN: [1, 1], suggestLv: 0, isJian: true,
    time: 15, mp: 0, sp: 8, baseRate: 0.85, wood: false, inputs: [],
    desc: '就地搜罗药渣草根碎片，以鉴艺手法细辨矿物与草木之性，写成验药纸签（研读得神识与辨药洞察）。' }
];

/* ---------------- 背包 / 装备 基础存取与负重 ---------------- */
function bagCount(id){
  if (!state.bag) return 0;
  let n = 0;
  state.bag.forEach(function(it){ if (it.id === id) n += it.n; });
  return n;
}
function bagAdd(id, n){
  if (!ITEMS[id]) return;
  n = n || 1;
  if (n <= 0) return;
  if (!state.bag) state.bag = [];
  const ex = state.bag.find(function(it){ return it.id === id; });
  if (ex) ex.n += n; else state.bag.push({ id: id, n: n });
  uiMods.loadPct = realLoadPct();
}
function bagRemove(id, n){
  if (!ITEMS[id] || n <= 0 || bagCount(id) < n) return false;
  let rem = n;
  for (let i = state.bag.length - 1; i >= 0 && rem > 0; i--){
    if (state.bag[i].id !== id) continue;
    const take = Math.min(state.bag[i].n, rem);
    state.bag[i].n -= take; rem -= take;
    if (state.bag[i].n <= 0) state.bag.splice(i, 1);
  }
  uiMods.loadPct = realLoadPct();
  return true;
}
function equipCountSlot(id){
  let n = 0;
  if (!state.equip) return 0;
  Object.keys(state.equip).forEach(function(k){ if (state.equip[k] === id) n++; });
  return n;
}
function hasItemTotal(id){ return bagCount(id) + equipCountSlot(id) > 0; }

function maxCarryWeight(){
  let cap = 24 + (state.realmIdx || 0) * 14;
  const back = state.equip ? ITEMS[state.equip.back] : null;
  if (back && back.capBonus) cap += back.capBonus;
  return cap;
}
function calcCarry(){
  let bagW = 0, wearW = 0;
  (state.bag || []).forEach(function(it){
    const d = ITEMS[it.id]; if (d) bagW += d.w * it.n;
  });
  Object.keys(state.equip || {}).forEach(function(k){
    const id = state.equip[k], d = ITEMS[id];
    if (d && k !== 'robe') wearW += d.w;
  });
  const total = Math.round((bagW + wearW) * 10) / 10;
  const cap = maxCarryWeight();
  const pct = Math.round(total / cap * 100);
  return { bagW: Math.round(bagW * 10) / 10, wearW: Math.round(wearW * 10) / 10, total: total, cap: cap, pct: pct };
}
function realLoadPct(){ try { return calcCarry().pct; } catch (e) { return 0; } }

function equipItem(id){
  const d = ITEMS[id];
  if (!d || !d.slots || !d.slots.length) return '此物不适合穿戴在身上。';
  if (bagCount(id) <= 0 && state.equip[d.slots[0]] !== id) return '行囊里没有这件东西。';
  // 选择目标槽位：优先空槽，其次第一个可用槽
  let slot = null;
  for (let i = 0; i < d.slots.length; i++){ if (!state.equip[d.slots[i]]){ slot = d.slots[i]; break; } }
  if (!slot) slot = d.slots[0];
  const prev = state.equip[slot];
  if (prev === id) return d.name + ' 已经穿戴在这一部位了。';
  if (prev && !ITEMS[prev].fixed) bagAdd(prev, 1);
  if (bagCount(id) > 0) bagRemove(id, 1);
  state.equip[slot] = id;
  uiMods.loadPct = realLoadPct();
  syncEquipVisuals();
  return '已将「' + d.name + '」穿戴在【' + SLOT_DEFS.find(function(s){ return s.key === slot; }).name + '】。当前负重 ' + calcCarry().total + ' / ' + calcCarry().cap + ' 斤。';
}
function unequipItem(slot){
  const id = state.equip[slot];
  if (!id) return '这个部位空着。';
  const d = ITEMS[id];
  if (d && d.fixed) return '「' + d.name + '」是随身衣物，不便当众脱去。';
  bagAdd(id, 1);
  state.equip[slot] = null;
  uiMods.loadPct = realLoadPct();
  syncEquipVisuals();
  return '已从【' + (SLOT_DEFS.find(function(s){ return s.key === slot; }) || {}).name + '】卸下「' + d.name + '」，收入行囊。';
}
function dropItem(id){
  const d = ITEMS[id];
  if (!d) return '没有这件物品。';
  if (d.bound) return '「' + d.name + '」与你有身份/命数牵连，不能随意丢弃！';
  if (bagCount(id) <= 0) return '行囊里没有这件物品。';
  bagRemove(id, 1);
  return '将 1 件「' + d.name + '」丢弃在原地（包袱轻了几分）。';
}

/* 物品使用 / 研读 / 复盘 */
function useItem(id){
  const d = ITEMS[id];
  if (!d) return '未知物品。';
  if (d.slots && d.slots.length && !['dan_yangqi','dan_qingxin','dan_biyang','dan_zaoxue'].includes(id)) return equipItem(id);
  const s = state.stats;
  if (id === 'dan_yangqi'){
    bagRemove(id, 1);
    s.hp = clamp(s.hp + 12, 0, 100); s.mp = clamp(s.mp + 28, 0, 100);
    spendMinutes(5);
    return '你吞下或含化一粒养气丹，暖流顺着经脉散开（气血 +12、法力 +28，耗时 5 分钟）。';
  }
  if (id === 'dan_qingxin'){
    bagRemove(id, 1);
    s.sp = clamp(s.sp + 24, 0, 100);
    state.buffs.qingxin = (state.buffs.qingxin || 0) + 2;
    spendMinutes(5);
    return '清心护脉丹化作一缕清凉药力沉入心脉（神识 +24，获得 2 次「清心护脉」护佑：午时探阵遇阳气反噬时自动抵消）。';
  }
  if (id === 'dan_biyang'){
    bagRemove(id, 1);
    state.buffs.biyang = (state.buffs.biyang || 0) + 2;
    spendMinutes(5);
    return '避阳护阴丹下肚，体表泛起一层若有若无的凉意（获得 2 次「避阳护体」：午时勘查朱砂阵位时自动抵御烈阳燥火）。';
  }
  if (id === 'dan_zaoxue'){
    bagRemove(id, 1);
    s.hp = clamp(s.hp + 26, 0, 100); s.sp = clamp(s.sp - 12, 0, 100);
    spendMinutes(5);
    return '燥血散丹入腹如吞了一块炭！气血翻涌暴涨（气血 +26），可脑子却被冲得嗡嗡发响（神识 −12）。这猛药果然霸道。';
  }
  if (id === 'herb_chen'){
    bagRemove(id, 1);
    s.hp = clamp(s.hp + 3, 0, 100); s.mp = clamp(s.mp + 6, 0, 100);
    spendMinutes(5);
    return '你把陈根掰了一小段慢慢嚼咽，苦涩回甘（气血 +3、法力 +6）。若拿去丹炉配火炼成养气丹，药效能翻好几倍。';
  }
  if (id === 'herb_sanyin'){
    bagRemove(id, 1);
    s.hp = clamp(s.hp - 10, 5, 100); s.sp = clamp(s.sp - 6, 0, 100);
    spendMinutes(10);
    let extra = '';
    if (!state.flags.herbTasted){
      state.flags.herbTasted = true;
      const ins = '亲尝涧里鲜采三阴草，药汁燥烈令气血逆行、神识发昏——亲证此草确系猛药催肥之饵，绝非助人修行的补药！';
      if (state.insights.indexOf(ins) < 0) state.insights.push(ins);
      extra = '<br><b style="color:#e8c26a;">（你用亲身试药换来的代价，在卷宗「百艺洞察」里记下了一条铁证！）</b>';
    }
    return '草汁入喉先甜后腥，紧接着小腹腾起一股燥火直撞胸口，你赶紧盘膝运功才勉强压住——<b>气血 −10、神识 −6</b>！这根本不能当补药生吃！' + extra;
  }
  if (id === 'fu_chuanxun'){
    bagRemove(id, 1);
    spendMinutes(10);
    let txt = '';
    if (state.truthId === 'jia') txt = '你以朱砂符折成纸鹤，附上一句“师兄，我已到涧外，这草看着根色发红，能吃么？”片刻后符灰传回周师兄潦草的回讯：“别多问，采到午时带进来就是！”——他连根色发红都不惊讶，反倒只盯着“午时”。';
    else if (state.truthId === 'yi') txt = '纸鹤传讯飞去片刻即回，周师兄的回话透着一股茫然：“你到了就先问问卖柴的老丈，草摊牌子上写的什么名字？我怎么记着掌柜说是‘龙须草’？”——连草名都被别人教错过。';
    else txt = '你把问题压成一句话传过去：“老丈让咱们午时去西北断崖，可碑图上那里不是绝路吗？”这次对面沉默了好一会儿才回：“……你听他的还是听我的？午时来就是！”';
    return '符纸无火自燃，化作一点火星破空而去（消耗 1 张朱砂传讯符，耗时 10 分钟）。<br>' + txt;
  }
  if (id === 'note_jian'){
    bagRemove(id, 1);
    s.sp = clamp(s.sp + 8, 0, 100);
    const tips = [
      '药砂入汤取其重镇安神，须水飞至极细；阵砂却常掺雄黄粗粒以求阳气爆裂。两者放在指间一捻便知。',
      '朱砂混了松烟胶便能抗雨水冲刷——药铺包药为防潮常用此法，所以药包纸缝里的朱砂未必全是画符砂。',
      '草药受赤芍浓汤浇灌催长后，叶肉肥厚而根心发糠，这种“虚壮”的药吃了只会逆乱气血。',
      '青铜古器的铜锈是从里往外长、层次深浅不一；新铜做旧泡盐水，锈色则浮在表面一刮就掉。'
    ];
    const tip = tips[Math.floor(Math.random() * tips.length)];
    if (state.insights.indexOf('鉴艺批注：' + tip) < 0) state.insights.push('鉴艺批注：' + tip);
    spendMinutes(10);
    return '你展平纸签把上面的批注重读一遍，心中清明（神识 +8，耗时 10 分钟，一条鉴艺心得已收入「百艺洞察」）。';
  }
  if (id === 'dan_jiao'){
    bagRemove(id, 1);
    s.sp = clamp(s.sp - 4, 0, 100);
    state.flags.nextDanBonus = Math.round(((state.flags.nextDanBonus || 0) + 0.08) * 100) / 100;
    spendMinutes(5);
    return '你把焦糊药渣掰开细细嗅闻，复盘是火头太猛还是出丹太迟（神识 −4、耗时 5 分钟，<b>下一炉炼丹成功率 +8%</b>）。';
  }
  if (id === 'fu_ash'){
    if (bagCount('fu_ash') < 2) return '符灰太少（需 2 份符灰才能重研出一包朱砂末）。';
    bagRemove('fu_ash', 2); bagAdd('mat_cinnabar', 1);
    spendMinutes(10);
    return '你把两捧符灰倒进陶碗，加山泉反复淘洗沉淀、撇去纸灰浮沫——碗底留下一层暗红细砂，晒干即成 1 份可用朱砂末（回收再利用，耗时 10 分钟）。';
  }
  if (id === 'token') return '青玉身份牌上刻着你的外门名册序号。带在身上即可，无需特意摆弄。';
  if (id === 'turtle') return '你轻轻敲了敲龟壳，里面传来老龟懒洋洋的声音：“急什么，想算命就去点「推演台」，老龟我随时奉陪……就是别把我当乌龟汤炖了。”';
  return '「' + d.name + '」是一件材料/器物，可带去对应的铺子、丹炉或符摊使用，或穿戴到合适部位。';
}

/* ---------------- 角色随身穿戴外观同步（3D 模型实时穿戴显示） ---------------- */
const _eqNodes = {};
function buildEquipVisualNodes(){
  const rig = playerGroup.userData.rig;
  if (!rig || _eqNodes.ready) return;
  const inner = rig.inner;
  // 找到默认青布包袱 mesh（createPerson 中 opts.pack 创建在 inner 后背）
  inner.children.forEach(function(ch){
    if (ch.isMesh && ch.geometry && ch.geometry.type === 'BoxGeometry' && ch.position.z < -0.2 && Math.abs(ch.position.y - 1.32) < 0.3){
      ch.userData.defaultPack = true;
    }
  });

  // 右手旧柴刀（挂 rArm 下，随手臂摆动）
  const knife = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 8), MAT.woodDark, 0, -0.1, 0.05, knife).rotation.x = Math.PI / 2;
  const bladeGeo = new THREE.BoxGeometry(0.025, 0.13, 0.48);
  const blade = new THREE.Mesh(bladeGeo, new THREE.MeshStandardMaterial({ color: 0xb8c4cc, metalness: 0.8, roughness: 0.28 }));
  blade.position.set(0, -0.1, 0.44); blade.rotation.x = 0.08; blade.castShadow = true; knife.add(blade);
  knife.position.set(0, -0.58, 0.12);
  rig.rArm.add(knife); _eqNodes.knife = knife;

  // 背负竹药篓（篓身+竹箍+冒尖青草药）
  const basket = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.36, 0.27, 0.78, 12), MAT.woodMid, 0, 0, 0, basket);
  [0.3, 0.0, -0.3].forEach(function(yy){ mesh(new THREE.TorusGeometry(0.32 + yy * 0.1, 0.022, 6, 14), MAT.woodDark, 0, yy, 0, basket).rotation.x = Math.PI / 2; });
  for (let i = 0; i < 7; i++){
    const a = i * 0.9;
    const leaf = mesh(new THREE.ConeGeometry(0.09, 0.42, 5), MAT.herb, Math.cos(a) * 0.17, 0.5, Math.sin(a) * 0.17, basket);
    leaf.rotation.z = Math.cos(a) * 0.45; leaf.rotation.x = Math.sin(a) * 0.45;
  }
  basket.position.set(0, 1.3, -0.48); inner.add(basket); _eqNodes.basket = basket;

  // 腰间朱漆葫芦
  const gourd = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.1, 10, 8), MAT.red, 0, -0.08, 0, gourd);
  mesh(new THREE.SphereGeometry(0.07, 10, 8), MAT.red, 0, 0.04, 0, gourd);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), MAT.gold, 0, 0.12, 0, gourd);
  gourd.position.set(0.29, 1.05, 0.16); inner.add(gourd); _eqNodes.gourd = gourd;

  // 颈挂青玉牌（青玉牌 + 红绳）
  const token = new THREE.Group();
  mesh(new THREE.TorusGeometry(0.14, 0.012, 5, 16), MAT.redDark, 0, 1.66, 0.22, token);
  box(0.12, 0.17, 0.025, new THREE.MeshStandardMaterial({ color: 0x6db8a8, roughness: 0.25, metalness: 0.1 }), 0, 1.5, 0.28, token);
  inner.add(token); _eqNodes.token = token;

  // 护身符黄色符袋（腰间挂点 & 怀中衣襟露出）
  function mkFuBag(){
    const fg = new THREE.Group();
    box(0.13, 0.17, 0.05, new THREE.MeshStandardMaterial({ color: 0xd9b04a, roughness: 0.8 }), 0, 0, 0, fg);
    box(0.13, 0.035, 0.055, MAT.red, 0, 0.07, 0, fg);
    box(0.03, 0.09, 0.058, MAT.cinnabar, 0, -0.02, 0, fg);
    return fg;
  }
  const wf = mkFuBag(); wf.position.set(-0.28, 1.04, 0.17); inner.add(wf); _eqNodes.waistFu = wf;
  const cf = mkFuBag(); cf.scale.setScalar(0.85); cf.position.set(0.11, 1.44, 0.25); cf.rotation.z = -0.3; inner.add(cf); _eqNodes.chestFu = cf;

  // 腰间小铜香炉 & 寻气罗盘
  const inc = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.1, 10), MAT.bronze, 0, 0, 0, inc);
  mesh(new THREE.ConeGeometry(0.082, 0.06, 10), MAT.gold, 0, 0.08, 0, inc);
  inc.position.set(0.28, 1.06, 0.12); inner.add(inc); _eqNodes.incense = inc;

  const comp = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 16), MAT.bronze, 0, 0, 0, comp).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), MAT.paper, 0, 0, 0, comp).rotation.x = Math.PI / 2;
  comp.position.set(-0.29, 1.05, 0.1); inner.add(comp); _eqNodes.compass = comp;

  // 头戴青箬斗笠
  const hat = new THREE.Group();
  const cone = mesh(new THREE.ConeGeometry(0.56, 0.3, 18), new THREE.MeshStandardMaterial({ color: 0x9b8654, roughness: 0.88, flatShading: true }), 0, 0.13, 0, hat);
  cone.castShadow = true;
  mesh(new THREE.TorusGeometry(0.55, 0.018, 6, 20), MAT.woodDark, 0, -0.02, 0, hat).rotation.x = Math.PI / 2;
  hat.position.set(0, 1.92, 0); inner.add(hat); _eqNodes.hat = hat;

  _eqNodes.ready = true;
  syncEquipVisuals();
}

function syncEquipVisuals(){
  buildEquipVisualNodes();
  const rig = playerGroup.userData.rig, eq = state.equip || {};
  innerTraversePack(rig.inner, eq.back !== 'pack_cloth');
  _eqNodes.basket.visible = (eq.back === 'herb_basket');
  _eqNodes.knife.visible = (eq.hand === 'tool_knife');
  rig.holdItem = (eq.hand === 'tool_knife');
  _eqNodes.gourd.visible = (eq.waist === 'gourd');
  _eqNodes.token.visible = (eq.neck === 'token');
  _eqNodes.waistFu.visible = (eq.waist === 'fu_hushen');
  _eqNodes.chestFu.visible = (eq.chest === 'fu_hushen');
  _eqNodes.incense.visible = (eq.waist === 'incense' || eq.chest === 'incense');
  _eqNodes.compass.visible = (eq.waist === 'compass');
  _eqNodes.hat.visible = (eq.head === 'hat_douli');
}
function innerTraversePack(inner, hideDefault){
  inner.children.forEach(function(ch){ if (ch.userData && ch.userData.defaultPack) ch.visible = !hideDefault; });
}

/* ---------------- 百艺真实制作核心 ---------------- */
function recipeCanAfford(rec){
  for (let i = 0; i < rec.inputs.length; i++){
    if (bagCount(rec.inputs[i].id) < rec.inputs[i].n) return false;
  }
  return true;
}
function recipeRateInfo(rec, opt){
  opt = opt || {};
  const b = state.baiyi[rec.baiyi];
  const def = BAIYI_DEF.find(function(x){ return x.key === rec.baiyi; });
  if (!b || b.lv < 0) return { rate: 0, b: b, def: def, offPlace: false, wood: false, notes: ['此艺尚未入门'] };
  const el = state.linggen ? state.linggen.elements : [];
  const affin = (rec.baiyi === 'dan' && (el.includes('火') || el.includes('木'))) ||
                (rec.baiyi === 'fu' && (el.includes('水') || el.includes('风'))) ||
                (rec.baiyi === 'jian' && el.includes('金'));
  const offPlace = (rec.baiyi === 'dan' && (state.currentNode !== 'market' || state.mode !== 'scene')) ||
                   (rec.baiyi === 'fu' && rec.id !== 'r_jian' && state.currentNode !== 'market' && false); // 符箓可随身画，坊市符摊更顺手
  // 符摊也有加成：身处市场符摊时小幅加成（不惩罚外地随身画符）
  const fuHomeBonus = (rec.baiyi === 'fu' && state.currentNode === 'market' && state.mode === 'scene') ? 0.06 : 0;
  let rate = rec.baseRate + b.lv * 0.075 + (affin ? 0.12 : 0) - (offPlace ? 0.18 : 0) + fuHomeBonus;
  const lvGap = Math.max(0, rec.suggestLv - b.lv);
  rate -= lvGap * 0.16;
  let woodUsed = false;
  if (rec.wood && opt.addWood && bagCount('mat_wood') > 0){ rate += 0.08; woodUsed = true; }
  const hasBasket = (state.equip.back === 'herb_basket');
  if (hasBasket && rec.baiyi === 'dan') rate += 0.04;
  if (rec.baiyi === 'dan' && state.flags.nextDanBonus){ rate += state.flags.nextDanBonus; }
  // 低阶技艺未达门槛提示
  const notes = [];
  if (affin) notes.push('灵根五行亲和 +' + Math.round(12) + '%');
  if (offPlace) notes.push('未在坊市专用丹炉旁开炉 −18%');
  if (fuHomeBonus) notes.push('身处坊市符摊画桌顺手 +6%');
  if (lvGap > 0) notes.push('当前「' + LEVEL_NAMES[b.lv] + '」低于此方建议境界 −' + (lvGap * 16) + '%（仍可尝试！）');
  if (woodUsed) notes.push('添柴助火 +8%（耗干柴 1 捆）');
  if (hasBasket && rec.baiyi === 'dan') notes.push('背负竹药篓药材不串味 +4%');
  rate = clamp(rate, 0.12, 0.96);
  return { rate: rate, b: b, def: def, offPlace: offPlace, wood: woodUsed, notes: notes, lvGap: lvGap };
}

function craftRecipe(recId, opt){
  opt = opt || {};
  const rec = RECIPES.find(function(r){ return r.id === recId; });
  if (!rec) return '<p>没有这道方子。</p>';
  const info = recipeRateInfo(rec, opt);
  const b = info.b, def = info.def;
  if (!b || b.lv < 0) return '<p>你尚未习得「' + (def ? def.name : '') + '」这一门手艺，连基本的规矩都不懂，强行开炉只是糟蹋药材。</p>';
  if (rec.needNong && state.baiyi.nong.lv < 0) return '<p>刮毒净材这步手艺得靠灵农辨草的本事，你尚未入门灵农，认不出根须里的赤芍沉毒，不敢胡乱入药。</p>';

  // 检查材料与法力神识（不足则拒做，不消耗任何材料与时间）
  const lack = [];
  rec.inputs.forEach(function(inp){
    const have = bagCount(inp.id);
    if (have < inp.n) lack.push(ITEMS[inp.id].name + ' 需 ' + inp.n + '（现有 ' + have + '）');
  });
  if (lack.length) return '<p><b style="color:#f08a78;">材料不足，未能开炉：</b>' + lack.join('、') + '。</p><p class="muted">提示：去百草堂药材摊、街角符摊、药铺掌柜处购买材料；干柴可在断魂涧柴棚拾取。买回后材料自动进入行囊。</p>';
  if (rec.mp > 0 && state.stats.mp < rec.mp) return '<p><b style="color:#f08a78;">法力不足</b>（需 ' + rec.mp + ' 点法力催火运笔，现有 ' + Math.round(state.stats.mp) + '）。去山门吐纳蒲团打坐、服养气丹或稍候片刻恢复后再来。</p>';
  if (rec.sp > 0 && state.stats.sp < rec.sp) return '<p><b style="color:#f08a78;">神识不足</b>（需 ' + rec.sp + ' 点神识凝神控火/走笔，现有 ' + Math.round(state.stats.sp) + '）。先歇息或服清心丹养神识。</p>';

  // 扣减消耗（真实从行囊移除材料）
  rec.inputs.forEach(function(inp){ bagRemove(inp.id, inp.n); });
  if (info.wood) bagRemove('mat_wood', 1);
  if (rec.baiyi === 'dan') state.flags.nextDanBonus = 0;
  state.stats.mp = clamp(state.stats.mp - rec.mp, 0, 100);
  state.stats.sp = clamp(state.stats.sp - rec.sp, 0, 100);
  spendMinutes(rec.time);
  state.totalMinutes = Math.round(state.totalMinutes);

  // 实做熟练度（保留 b.tries 同方连做递减 + 宗师定证传承）
  const sameRec = (b.lastRec === rec.id);
  b.tries = sameRec ? (b.tries || 0) + 1 : 1;
  b.lastRec = rec.id;
  const roll = Math.random();
  const success = roll < info.rate;
  let msg = '';

  if (b.lv >= 4){
    b.certified = true;
    try { localStorage.setItem('hz_legacy_baiyi', rec.baiyi); } catch (e) {}
  }

  if (success){
    let n = rec.outN[1];
    if (rec.outN[0] !== rec.outN[1]){
      const prodChance = clamp(0.35 + b.lv * 0.18, 0.35, 0.95);
      n = (Math.random() < prodChance) ? rec.outN[1] : rec.outN[0];
    }
    // 宗师手艺必出满额，且偶有额外一炉精品
    if (b.lv >= 3) n = rec.outN[1];
    bagAdd(rec.outId, n);
    const outItem = ITEMS[rec.outId];

    // 宗师定证状态：熟练度锁定巅峰，但仍照常产出实物
    let gain = 0;
    if (b.lv < 4){
      gain = Math.round((10 + b.lv * 3) * (b.tries > 3 ? 0.45 : 1));
      b.pts += gain;
    }
    let lvUpTxt = '';
    if (b.pts >= 100 && b.lv < 4){
      b.lv += 1; b.pts = (b.lv >= 4 ? 100 : b.pts - 100); b.tries = 0;
      if (b.lv >= 4){
        b.pts = 100; b.certified = true;
        try { localStorage.setItem('hz_legacy_baiyi', rec.baiyi); } catch (e) {}
        lvUpTxt = '<p style="color:#8fd0a5;"><b>技艺登堂入室 → 宗师 · 定证！</b>称号「' + def.titles[4] + '」，此艺永驻巅峰，跨周目可继承（已留传承印）！</p>';
      } else {
        lvUpTxt = '<p style="color:#8fd0a5;"><b>技艺晋档 → ' + LEVEL_NAMES[b.lv] + '！</b>称号变为「' + def.titles[b.lv] + '」，之后炼制此方成功率更高。</p>';
      }
    }

    const placeTxt = info.offPlace ? '（此处并非坊市丹炉宝地，你以随身火候勉力成丹，已属不易）' : '（坊市地脉火气醇厚，炉口青焰平稳）';
    msg += '<p style="color:#8fd0a5;"><b>制作成功！</b>「' + def.name + '艺」实做有成（本次成功率约 ' + Math.round(info.rate * 100) + '%）：亲手做出了 <b>「' + outItem.name + '」× ' + n + '</b>，已收入你的<b>行囊背包</b>！</p>';
    msg += '<p style="font-size:12.5px;">产物用途：' + outItem.desc + '</p>';
    if (rec.baiyi === 'dan' && rec.id === 'r_jingxian'){
      msg += '<p style="color:#e8c26a;">你把那株根须暗红的鲜草刮净赤芍浸皮后入炉——别人拿它做害人的饵，你偏把它炼成了堂堂正正的养气丹。</p>';
    }
    if (gain > 0) msg += '<p>熟练度 +' + gain + '（当前 ' + (b.lv >= 4 ? '宗师圆满 100' : b.pts + ' / 100') + '，耗时 ' + rec.time + ' 分钟' + (rec.mp ? '、法力 −' + rec.mp : '') + (rec.sp ? '、神识 −' + rec.sp : '') + '）' + placeTxt + '</p>';
    else msg += '<p>宗师之手，熟极而流。耗时 ' + rec.time + ' 分钟，炉火收放毫厘不差。</p>';
    if (b.tries > 3) msg += '<p class="muted">同一方子连做多次，新鲜心得渐少（收益递减中）；换一道没做过的配方或去「观摩悟道」会有新感悟。</p>';
    msg += lvUpTxt;
    // 灵农附加：刮毒时加深对饵草的理解
    if (rec.id === 'r_jingxian'){
      state.baiyi.nong.pts += 6;
      const nong = state.baiyi.nong;
      if (nong.pts >= 100 && nong.lv < 4){ nong.pts -= 100; nong.lv += 1; }
      msg += '<p style="color:#8fd3de;">【灵农心得】亲手处理催肥草根，对药材火候有了更深体会（灵农熟练度 +6）。</p>';
    }
  } else {
    // 失败也产出真实“废品”与纠错经验，绝不白吞材料不给交代
    let failProd = '', failHint = '';
    if (rec.baiyi === 'dan'){
      bagAdd('dan_jiao', 1);
      failProd = '炉膛里一声闷响，一缕黑烟冲盖而出——丹没结成，倒得了 1 份「焦糊药渣」（已放入行囊，可在背包「复盘药渣」总结教训，使下一炉成功率 +8%）。';
      const hints = ['火候太急：前段武火该转文火时慢了一拍，药性被熬死在锅底（下次可勾「添柴助火」以外还要注意开炉地点）', '手法微差：开盖放丹时手抖了一分，丹气泄散', '辅材相冲：阵砂级别的朱砂粉末若手重，与草药浮火相克'];
      failHint = hints[Math.floor(Math.random() * hints.length)];
    } else if (rec.baiyi === 'fu'){
      bagAdd('fu_ash', 1);
      failProd = '符笔行至“回勾”处朱砂忽然洇成一团，符纸无风自焦——得 1 份「朱砂符灰」（已放入行囊，2 份符灰可在背包「加水重研」回收 1 份朱砂末）。';
      failHint = '运笔至折角时手腕僵了一瞬（可在随身静室或符摊多练几次，去符摊画有纸墨桌子加成 +6%）';
    } else {
      failProd = '这批碎药渣风化太甚，翻来覆去只辨出个大概，未能写成可用的验药纸签。';
      failHint = '样本受潮串味（鉴艺越纯熟，眼力越毒辣）';
    }
    const gainFail = Math.round(4 + b.lv * 1.5);
    if (b.lv < 4) b.pts += gainFail;
    let lvUpTxt = '';
    if (b.pts >= 100 && b.lv < 4){
      b.lv += 1; b.pts = (b.lv >= 4 ? 100 : b.pts - 100); b.tries = 0;
      lvUpTxt = '<p style="color:#8fd0a5;"><b>失败中豁然贯通 → 技艺晋档 ' + LEVEL_NAMES[b.lv] + '！</b></p>';
    }
    msg += '<p style="color:#f08a78;"><b>制作未成</b>（本次成功率 ' + Math.round(info.rate * 100) + '%，差了几分火候与运气）：</p>' +
      '<p>' + failProd + '</p><p>纠错批注：' + failHint + '。</p>' +
      '<p>失败同样是实做，「' + def.name + '」熟练度 +' + gainFail + '（当前 ' + b.pts + '/100，耗时 ' + rec.time + ' 分钟，已耗材料照实扣除）。</p>' + lvUpTxt;
  }
  syncEquipVisuals();
  renderHUD();
  if (typeof renderRightPanel === 'function') renderRightPanel();
  return msg;
}

/* 覆盖原 practiceBaiyi：保留原签名，内部接入真实配方系统（产出实物） */
practiceBaiyi = function(key){
  const map = { dan: 'r_yangqi', fu: 'r_chuanxun', jian: 'r_jian' };
  const recId = map[key] || 'r_yangqi';
  const rec = RECIPES.find(function(r){ return r.id === recId; });
  // 原「动手实做」按钮默认不带添柴，材料不足时给出明确提示而不凭空产出
  return craftRecipe(recId, { addWood: false });
};

/* ---------------- 指定槽位穿戴 ---------------- */
function equipItemTo(id, slot){
  const d = ITEMS[id];
  if (!d || !d.slots || d.slots.indexOf(slot) < 0) return '这个部位戴不上「' + (d ? d.name : '') + '」。';
  if (bagCount(id) <= 0) return '行囊里没有这件物品。';
  const prev = state.equip[slot];
  if (prev === id) return d.name + ' 已在这里了。';
  if (prev && !ITEMS[prev].fixed) bagAdd(prev, 1);
  bagRemove(id, 1);
  state.equip[slot] = id;
  uiMods.loadPct = realLoadPct();
  syncEquipVisuals();
  return '已把「' + d.name + '」佩戴在【' + (SLOT_DEFS.find(function(s){ return s.key === slot; }) || {}).name + '】。';
}

/* ---------------- 行囊与身体穿戴界面（B 键或按钮打开） ---------------- */
let bagFeedback = '点击物品下方的按钮即可「服用 / 使用」「穿戴到指定部位」或「丢弃」。穿戴在腰间/怀中的护命符才会在生死关头自动护主；背负行囊决定负重上限。';
function openBagModal(){
  const cw = calcCarry();
  const pctW = Math.min(100, cw.pct);
  const barCol = cw.pct > 100 ? '#e06452' : (cw.pct > 50 ? '#e8b64c' : '#7ec8a8');
  let html = '<h2>行囊与身体穿戴</h2>';
  html += '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
    '<div style="font-size:13.5px;">碎灵钱：<b style="color:#f0cd7d;">' + (state.money || 0) + ' 枚</b>　·　当前负重：<b style="color:' + barCol + ';">' + cw.total + ' / ' + cw.cap + ' 斤</b>（负重率 ' + cw.pct + '%）</div>' +
    '<div style="font-size:12px;color:rgba(239,231,210,.7);">背包内 ' + cw.bagW + ' 斤 + 身上穿戴 ' + cw.wearW + ' 斤 · 有效脚力 <b style="color:#f0cd7d;">' + calcSpeed({}).eff + ' 里/时辰</b></div></div>' +
    '<div class="bar" style="height:8px;margin-bottom:12px;"><i style="width:' + pctW + '%;background:' + barCol + ';"></i></div>';

  html += '<div style="display:grid;grid-template-columns:minmax(230px,0.9fr) minmax(300px,1.35fr);gap:14px;align-items:start;">';
  // 左：身体穿戴七槽
  html += '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:6px;letter-spacing:.1em;">身体携带（穿戴在身才生效）</div>';
  SLOT_DEFS.forEach(function(sd){
    const id = state.equip[sd.key], d = ITEMS[id];
    const tipTxt = d ? (d.name + '：' + d.desc) : (sd.name + '部位空置：' + sd.hint);
    html += '<div data-detail="' + escAttr(tipTxt) + '" style="display:flex;align-items:center;gap:8px;padding:7px 8px;margin-bottom:5px;background:rgba(255,255,255,.04);border:1px solid rgba(217,181,108,.22);border-radius:5px;">' +
      '<span style="width:32px;font-size:11.5px;color:rgba(239,231,210,.6);flex:none;">' + sd.name + '</span>';
    if (d){
      html += '<img src="' + iconUrl(d.icon) + '" style="width:30px;height:30px;border-radius:5px;object-fit:cover;border:1px solid rgba(217,181,108,.35);flex:none;' + (d.iconStyle || '') + '" alt=""/>';
      html += '<div style="flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + d.name + '</div>';
      if (!d.fixed) html += '<button class="btn sm step-btn" data-uneq="' + sd.key + '" style="flex:none;">卸下</button>';
      else html += '<span style="font-size:10.5px;color:rgba(239,231,210,.45);">常服</span>';
    } else {
      html += '<div style="flex:1;font-size:11.5px;color:rgba(239,231,210,.38);">— 空（' + sd.hint + '）—</div>';
    }
    html += '</div>';
  });
  html += '<div style="font-size:11px;color:rgba(239,231,210,.55);margin-top:4px;">提示：鼠标停在任意物品或槽位上可查看详细说明。</div></div>';

  // 右：背包物品
  html += '<div><div style="font-size:12.5px;color:var(--gold);margin-bottom:6px;letter-spacing:.1em;">行囊背包（' + (state.bag || []).length + ' 种物品）</div>';
  html += '<div style="max-height:44vh;overflow-y:auto;padding-right:4px;">';
  if (!state.bag || !state.bag.length) html += '<p class="muted">行囊空空如也。去药材摊买草药、符摊买黄纸朱砂，或去柴棚拾柴，再回来炼丹画符。</p>';
  (state.bag || []).forEach(function(it){
    const d = ITEMS[it.id]; if (!d) return;
    html += '<div data-detail="' + escAttr(d.name + '（单重 ' + d.w + ' 斤）\n' + d.desc) + '" style="padding:8px;margin-bottom:7px;background:rgba(255,255,255,.04);border:1px solid rgba(217,181,108,.22);border-radius:5px;">';
    html += '<div style="display:flex;align-items:center;gap:9px;">' +
      '<img src="' + iconUrl(d.icon) + '" style="width:42px;height:42px;border-radius:6px;object-fit:cover;border:1px solid rgba(217,181,108,.4);flex:none;' + (d.iconStyle || '') + '" alt=""/>' +
      '<div style="flex:1;min-width:0;"><div style="font-size:13.5px;font-weight:700;color:#f5e6c8;">' + d.name + ' <span style="color:#d9b56c;">× ' + it.n + '</span> <span class="tag" style="font-size:10px;padding:0 5px;margin-left:4px;">' + d.cat + '</span></div>' +
      '<div style="font-size:11px;color:rgba(239,231,210,.58);margin-top:2px;">单重 ' + d.w + ' 斤 · 共 ' + (Math.round(d.w * it.n * 10) / 10) + ' 斤</div></div></div>';
    // 操作按钮组
    html += '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">';
    if (['dan_yangqi', 'dan_qingxin', 'dan_biyang', 'dan_zaoxue', 'herb_chen', 'herb_sanyin', 'fu_chuanxun', 'note_jian', 'dan_jiao'].indexOf(it.id) >= 0){
      const lbl = it.id === 'dan_jiao' ? '复盘药渣' : (it.id === 'fu_chuanxun' ? '递符试探' : (it.id === 'note_jian' ? '研读纸签' : (it.id.indexOf('herb') === 0 ? '直接嚼服' : '服用')));
      html += '<button class="btn sm gold" data-use="' + it.id + '">' + lbl + '</button>';
    }
    if (it.id === 'fu_ash') html += '<button class="btn sm" data-use="fu_ash"' + (bagCount('fu_ash') < 2 ? ' disabled style="opacity:.45;"' : '') + '>重研朱砂（需2份灰）</button>';
    if (it.id === 'token') html += '<button class="btn sm" data-use="token">查看</button>';
    if (it.id === 'turtle') html += '<button class="btn sm" data-use="turtle">叩壳问话</button>';
    if (it.id === 'incense') html += '<button class="btn sm" data-use="incense" data-eqbtn="1">佩戴</button>';
    if (it.id === 'compass') html += '<button class="btn sm" data-compass="1">寻气指路</button>';
    d.slots.forEach(function(sl){
      if (d.fixed) return;
      const slName = (SLOT_DEFS.find(function(s){ return s.key === sl; }) || {}).name || sl;
      html += '<button class="btn sm" data-eqto="' + it.id + ':' + sl + '">' + (d.slots.length > 1 ? '穿戴·' + slName : '装备穿戴') + '</button>';
    });
    if (!d.bound) html += '<button class="btn sm" data-drop="' + it.id + '" style="color:#e8a898;">丢弃</button>';
    html += '</div></div>';
  });
  html += '</div></div></div>';

  html += '<div class="dark-box" id="bagMsg" style="margin-top:12px;"><p style="font-size:12.5px;">' + bagFeedback + '</p></div>';
  html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;flex-wrap:wrap;gap:8px;">' +
    '<span style="font-size:11.5px;color:rgba(239,231,210,.55);">按 B 或 Esc 关闭行囊 · 超重时脚力下降，挪不动腿</span>' +
    '<div style="display:flex;gap:8px;"><button class="btn sm" id="bagToBaiyi">去炼制百艺</button><button class="btn gold sm" id="bagCloseBtn">收好行囊</button></div></div>';

  openModal('bag', html, function(){
    function refresh(msg){
      if (msg) bagFeedback = msg;
      if (activeModal === 'bag') openBagModal(); else renderAllUI();
    }
    document.querySelectorAll('[data-use]').forEach(function(b){
      b.addEventListener('click', function(){
        const id = b.dataset.use;
        if (b.dataset.eqbtn){ refresh(equipItem(id)); return; }
        refresh(useItem(id));
      });
    });
    document.querySelectorAll('[data-eqto]').forEach(function(b){
      b.addEventListener('click', function(){
        const sp = b.dataset.eqto.split(':');
        refresh(equipItemTo(sp[0], sp[1]));
      });
    });
    document.querySelectorAll('[data-uneq]').forEach(function(b){ b.addEventListener('click', function(){ refresh(unequipItem(b.dataset.uneq)); }); });
    document.querySelectorAll('[data-drop]').forEach(function(b){ b.addEventListener('click', function(){ refresh(dropItem(b.dataset.drop)); }); });
    document.querySelectorAll('[data-compass]').forEach(function(b){ b.addEventListener('click', function(){ refresh(useCompass()); }); });
    document.getElementById('bagToBaiyi').addEventListener('click', function(){ closeModal(true); openBaiyiModal(); });
    document.getElementById('bagCloseBtn').addEventListener('click', function(){ closeModal(); });
  });
  document.getElementById('modalBox').classList.add('wide');
}

function escAttr(s){
  return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
}

function useCompass(){
  if (!hasItemTotal('compass')) return '身上没有寻气罗盘。';
  if (state.mode !== 'scene' || state.travel) return '罗盘指针在区域图上转个不停——请走进具体场景（山门 / 百草堂坊市 / 断魂涧）再看针尖指向。';
  // 找出当前场景里与核心线索有关的未搜证目标（方位提示，不直说答案）
  const k = state.currentNode;
  const tipsByScene = {
    gate: ['周师兄的袖口似乎沾着点什么（山门内找他问话或观察）', '山门前左侧石狮底座背阴处有旧刻痕', '门边值守老执事手边有一本出入名簿'],
    market: ['百草堂柜台上摊开的药包纸折缝里藏着东西', '百草堂柜面镇纸下压着流水账册', '药材摊最里头那束青气不正常的三阴草值得细看', '街角符摊的朱砂碗与黄表纸能助你画符'],
    ravine: ['石缝里的幽蓝三阴草根茎颜色不对劲', '朱砂阵位的沟槽画法不是聚灵而是困锁', '柴棚木桩上那把厚锈柴刀的刀柄不太对劲']
  };
  const arr = tipsByScene[k] || ['附近有未散的灵气波动'];
  const t = arr[Math.floor(state.totalMinutes / 15) % arr.length];
  return '腰间青铜罗盘磁针轻轻一颤，针尾指向<strong>' + (k === 'gate' ? '门楼与石狮一带' : k === 'market' ? '百草堂与街角摊位一带' : '涧底石缝与朱砂阵一带') + '</strong>：「' + t + '」（罗盘只感灵气场，不替你断吉凶。）';
}

/* ---------------- 百草堂 / 符摊 / 药材摊 货架 ---------------- */
const SHOP_STOCKS = {
  yaopu: { title: '百草堂 · 柜台货架', items: [
    { id: 'herb_chen', price: 3, n: 1 },
    { id: 'mat_cinnabar', price: 3, n: 1 },
    { id: 'mat_paper', price: 1, n: 1 },
    { id: 'dan_yangqi', price: 8, n: 1 },
    { id: 'dan_qingxin', price: 12, n: 1 },
    { id: 'pack_cloth', price: 8, n: 1 },
    { id: 'hat_douli', price: 5, n: 1 },
    { id: 'incense', price: 10, n: 1 },
    { id: 'compass', price: 14, n: 1 }
  ]},
  futan: { title: '街角符摊 · 纸朱砂料', items: [
    { id: 'mat_paper', price: 1, n: 2 },
    { id: 'mat_cinnabar', price: 3, n: 1 },
    { pack: [{ id: 'mat_paper', n: 4 }, { id: 'mat_cinnabar', n: 3 }], label: '画符料包（纸4+朱砂3）', price: 10 },
    { id: 'fu_hushen', price: 15, n: 1 }
  ]},
  yaotan: { title: '街角药材摊 · 山货草药', items: [
    { id: 'herb_chen', price: 3, n: 1 },
    { id: 'herb_basket', price: 16, n: 1 },
    { id: 'hat_douli', price: 5, n: 1 }
  ]}
};
let shopFeedback = '';
function openShopModal(kind, fromTalkTitle){
  const st = SHOP_STOCKS[kind] || SHOP_STOCKS.yaopu;
  let html = '<h2>' + st.title + '</h2>';
  html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:13px;">' +
    '<span>囊中碎灵钱：<b style="color:#f0cd7d;">' + (state.money || 0) + ' 枚</b>　·　行囊负重：<b>' + calcCarry().total + ' / ' + calcCarry().cap + ' 斤</b></span>' +
    '<span class="muted">灵钱不够时，可去丹炉炼养气丹自用省灵钱，或先去打听案情</span></div>';
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:9px;">';
  st.items.forEach(function(s, idx){
    const d = s.id ? ITEMS[s.id] : null;
    const ic = d ? iconUrl(d.icon) : iconUrl('paper');
    const label = s.label || (d.name + (s.n > 1 ? ' ×' + s.n : ''));
    const wAdd = d ? (d.w * s.n) : 1.3;
    const desc = d ? d.desc : '内含黄表符纸 ×4、朱砂末 ×3，买回自动拆进背包，够画好几道符。';
    html += '<div data-detail="' + escAttr(label + '\n' + desc) + '" style="display:flex;gap:9px;align-items:center;padding:9px;background:rgba(255,255,255,.04);border:1px solid rgba(217,181,108,.25);border-radius:6px;">' +
      '<img src="' + ic + '" style="width:44px;height:44px;border-radius:6px;object-fit:cover;border:1px solid rgba(217,181,108,.35);flex:none;" alt=""/>' +
      '<div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:700;color:#f5e6c8;">' + label + '</div>' +
      '<div style="font-size:11px;color:rgba(239,231,210,.6);">重 ' + Math.round(wAdd * 10) / 10 + ' 斤 · 价 <b style="color:#f0cd7d;">' + s.price + ' 灵钱</b></div>' +
      '<div style="margin-top:5px;"><button class="btn sm gold" data-buy="' + kind + ':' + idx + '">买下</button></div></div></div>';
  });
  html += '</div><div class="dark-box" style="margin-top:12px;"><p style="font-size:12.5px;">' + (shopFeedback || '看中什么点「买下」，会当场扣除碎灵钱并把货物放进你的行囊（每次采买耗时 3 分钟）。') + '</p></div>' +
    '<div style="text-align:right;margin-top:10px;"><button class="btn" id="shopBackBag">查看行囊</button> <button class="btn gold" id="shopCloseBtn">' + (fromTalkTitle ? '回话' : '离开柜台') + '</button></div>';
  openModal('shop', html, function(){
    document.querySelectorAll('[data-buy]').forEach(function(b){
      b.addEventListener('click', function(){
        const sp = b.dataset.buy.split(':'), kd = sp[0], idx = parseInt(sp[1], 10);
        const s = SHOP_STOCKS[kd].items[idx];
        if (kd === 'yaopu' && isShopClosed()) shopFeedback = '药铺打烊了（23:00–05:00 不营业），明早再来吧。';
        else if ((state.money || 0) < s.price) shopFeedback = '囊中羞涩！买「' + (s.label || ITEMS[s.id].name) + '」需 ' + s.price + ' 灵钱，你只有 ' + (state.money || 0) + ' 枚（还差 ' + (s.price - (state.money || 0)) + ' 枚）。';
        else {
          state.money -= s.price;
          if (s.pack) s.pack.forEach(function(p){ bagAdd(p.id, p.n); });
          else bagAdd(s.id, s.n);
          spendMinutes(3); state.totalMinutes = Math.round(state.totalMinutes);
          shopFeedback = '已购入「' + (s.label || ITEMS[s.id].name + (s.n > 1 ? '×' + s.n : '')) + '」，花费 ' + s.price + ' 灵钱，物品已放入行囊（耗时 3 分钟）。';
        }
        openShopModal(kd, fromTalkTitle);
        renderHUD();
      });
    });
    document.getElementById('shopCloseBtn').addEventListener('click', function(){
      if (fromTalkTitle && talkState){ renderTalkModal(); } else closeModal();
    });
    document.getElementById('shopBackBag').addEventListener('click', function(){ openBagModal(); });
  });
  document.getElementById('modalBox').classList.add('wide');
}

/* ---------------- 午时探阵护佑、采药、破阵、对话注入与包装 ---------------- */
function applyRavineYangEffect(){
  const ns = noonStrength(state.totalMinutes);
  if (ns < 0.35) return '';
  if (state.buffs.biyang > 0){
    state.buffs.biyang -= 1;
    return '<p style="color:#8fd0a5;">【避阳护阴丹生效】一股清凉阴气自丹田护住四肢百骸，午时阵位上的燥热火气近身即散（剩余避阳护体 ' + state.buffs.biyang + ' 次）。</p>';
  }
  if (state.buffs.qingxin > 0){
    state.buffs.qingxin -= 1;
    return '<p style="color:#8fd0a5;">【清心护脉生效】心脉处一缕清凉药力稳稳护住灵台，烈阳阳气灌入阵位时你只觉微风拂面（剩余清心护脉 ' + state.buffs.qingxin + ' 次）。</p>';
  }
  if (state.equip.waist === 'fu_hushen' || state.equip.chest === 'fu_hushen'){
    return '<p style="color:#f0cd7d;">【随身护身符护持】你' + (state.equip.waist === 'fu_hushen' ? '腰间' : '怀中') + '那道亲手画的朱砂护身符微微一凉，替你隔去了阵中扑来的燥阳之气（日常小厄护身符不燃毁，可长久佩戴）。</p>';
  }
  state.stats.sp = clamp(state.stats.sp - 4, 0, 100);
  return '<p style="color:#e8a898;">【午时阳气侵体】阳气顺着涌泉穴往骨头缝里钻，你神识一阵发昏（<b>神识 −4</b>）。若服下一粒「清心护脉丹 / 避阳护阴丹」，或将亲手画的「朱砂护身符」戴在身上，便能不受这份灼烧。</p>';
}

function addCustomAction(label, costLabel, runFn){
  talkState.actions.push({ label: label, costLabel: costLabel, min: 0, custom: true, run: runFn });
}

const _origOpenInteraction = openInteraction;
openInteraction = function(info){
  _origOpenInteraction(info);
  if (!talkState || activeModal !== 'talk') return;
  augmentTalkActions(info);
  renderTalkModal();
};

function augmentTalkActions(info){
  if (info.kind === 'npc'){
    if (info.id === 'shop' && talkState.title === '药铺掌柜'){
      talkState.actions.push({ label: '逛百草堂货架（购草药、丹药、纸砂与随身器物）', special: 'customShop', shop: 'yaopu', min: 0, costLabel: '按件计灵钱 · 各耗 3 分钟' });
    } else if (info.id === 'clerk'){
      addCustomAction('请伙计代抓一包朱砂末（3 灵钱）', '3 灵钱 · 5 分钟', function(){
        if (isShopClosed()) return '<p>小伙计揉着眼睛：“这都几更天了，柜上钥匙在东家那儿呢，天亮再来抓药吧！”</p>';
        if ((state.money || 0) < 3) return '<p>小伙计摊手：“客官，朱砂末一包 3 枚灵钱，您钱不够呀。”</p>';
        state.money -= 3; bagAdd('mat_cinnabar', 1); spendMinutes(5); state.totalMinutes = Math.round(state.totalMinutes);
        return '<p>小伙计麻利地戥了一包水飞细朱砂递给你：「包了三层桑皮纸，保证不漏红！」（朱砂末 +1 已入行囊，耗 3 灵钱、5 分钟）</p>';
      });
    } else if (info.id === 'wood'){
      addCustomAction('买柴 · 跟老樵夫买两捆干硬柴（4 灵钱）', '4 灵钱 · 10 分钟', function(){
        if ((state.money || 0) < 4) return '<p>老樵夫磕了磕烟袋：“后生，两捆柴 4 枚灵钱，少一枚也不成——老头子指着这个换酒喝呢。”</p>';
        state.money -= 4; bagAdd('mat_wood', 2); spendMinutes(10); state.totalMinutes = Math.round(state.totalMinutes);
        return '<p>老樵夫从柴堆底下抽出两捆最干爽的硬柴递给你：“烧丹炉要这种柏木根，火稳、没烟！”（干柴 +2 已入行囊）</p>';
      });
    }
    return;
  }

  if (info.id === 'meditate'){
    const a0 = talkState.actions[0];
    if (a0 && !a0._incWrapped){
      const origRun = a0.run;
      a0.run = function(){
        const h = origRun() || '';
        if (hasItemTotal('incense')){
          state.stats.sp = clamp(state.stats.sp + 8, 0, 100);
          state.stats.mp = clamp(state.stats.mp + 6, 0, 100);
          return h + '<p style="color:#8fd0a5;">【随身静神小香炉】你从囊中取出小香炉点上一撮沉香屑，幽香袅袅护住灵台——杂念尽去，<b>额外恢复神识 +8、法力 +6</b>（香篆燃尽，香炉可反复使用）。</p>';
        }
        return h;
      };
      a0._incWrapped = true;
    }
    return;
  }
  if (info.id === 'market_herb'){
    talkState.actions.push({ label: '在药材摊采买药材与背篓（打开货架）', special: 'customShop', shop: 'yaotan', min: 0, costLabel: '按件计灵钱' });
    addCustomAction('快买 2 份陈根三阴草（6 灵钱）', '6 灵钱 · 3 分钟', function(){
      if (isShopClosed()) return '<p>药材摊摊主回家歇晌去了，竹帘半卷，牌子上写着「天亮再卖」。</p>';
      if ((state.money || 0) < 6) return '<p>摊主看了看你的钱袋：“两份陈根 6 枚灵钱，您的灵钱不够。”</p>';
      state.money -= 6; bagAdd('herb_chen', 2); spendMinutes(3); state.totalMinutes = Math.round(state.totalMinutes);
      return '<p>你称了 2 份去年晒干的陈根三阴草，用黄纸包好塞进包袱——这是炼养气丹的正经主材（陈根三阴草 +2 已入行囊）。</p>';
    });
  } else if (info.id === 'market_fu'){
    talkState.actions.push({ label: '买符纸与朱砂料（打开符摊料架）', special: 'customShop', shop: 'futan', min: 0, costLabel: '按件计灵钱' });
    addCustomAction('直接在摊上画一道朱砂传讯符（用你行囊里的纸砂）', '画符 15 分钟 · 按成否计', function(){
      return craftRecipe('r_chuanxun', {});
    });
    addCustomAction('静心画一道朱砂护身符（耗纸1朱砂2）', '画符 20 分钟 · 按成否计', function(){
      return craftRecipe('r_hushen', {});
    });
  } else if (info.id === 'market_dan'){
    // 原第 0 个按钮保持进百艺不动，这里追加快捷炼丹（带炼丹字样也可兼容旧脚本）
    addCustomAction('开炉炼一炉「养气丹」（自动耗背包陈根草 1 份，有干柴则添柴）', '炼丹 30 分钟 · 真实产出', function(){
      return craftRecipe('r_yangqi', { addWood: bagCount('mat_wood') > 0 });
    });
    addCustomAction('炼丹 · 开炉配一剂「清心护脉丹」（耗陈根草1+朱砂1）', '炼丹 35 分钟 · 护脉抗阳', function(){
      return craftRecipe('r_qingxin', { addWood: bagCount('mat_wood') > 0 });
    });
  } else if (info.id === 'ravine_herb'){
    addCustomAction('以刀采挖 1 株鲜采三阴草入囊（勿徒手生吃）', '采药 20 分钟（无刀35分钟）', function(){
      const pk = state.flags.herbPicked || 0;
      if (pk >= 4) return '<p>这片石缝里的肥苗前后已被你采走 4 株，剩下的全是刚冒尖的细弱黄芽，根须寡淡不堪入药。若要更多陈根，还是回坊市药材摊买去年的陈货稳妥。</p>';
      const hasKnife = (bagCount('tool_knife') > 0 || state.equip.hand === 'tool_knife');
      state.flags.herbPicked = pk + 1;
      bagAdd('herb_sanyin', 1);
      if (hasKnife){
        spendMinutes(20); state.totalMinutes = Math.round(state.totalMinutes);
        return '<p>你抽出随身的旧柴刀，贴着石缝把一株泛着幽蓝光泽的三阴草连根掘出、抖净泥土放进包裹——根须上果然有一圈圈暗红浸纹。（鲜采三阴草 +1 已入行囊，第 ' + (pk + 1) + ' / 4 株，耗时 20 分钟）<br><span class="muted">提醒：此草被药汤催肥、根含燥毒，<b>直接生吃会气血逆行</b>；可带去坊市丹炉用「刮毒净材」或「急火催炼」方炼丹。</span></p>';
      } else {
        state.stats.hp = clamp(state.stats.hp - 3, 5, 100);
        spendMinutes(35); state.totalMinutes = Math.round(state.totalMinutes);
        return '<p>你摸遍全身没带刀具（背包里那把旧柴刀没带出来），只得徒手去拔——草根卡得死紧，折腾半天拔断两根侧根，手心还被石棱划破一道口子（气血 −3，耗时 35 分钟），好歹抢救出 1 株完整根茎放进了背包。</p>';
      }
    });
  } else if (info.id === 'ravine_knife'){
    addCustomAction('在柴棚拾一捆劈好的干柴放入行囊（添柴助炉用）', '拾柴 10 分钟 · 免费', function(){
      bagAdd('mat_wood', 1); spendMinutes(10); state.totalMinutes = Math.round(state.totalMinutes);
      return '<p>你在柴堆角落挑了一捆最干燥紧实的硬柴，用草绳一扎背进行囊（干柴 +1 已入背包，炼丹开炉时勾选添柴可提升 8% 成功率）。</p>';
    });
  } else if (info.id === 'ravine_array'){
    // 包装原观察按钮：保留线索获取，追加午时阳气/护符护丹联动
    const a0 = talkState.actions[0];
    if (a0 && !a0._yangWrapped){
      const origRun = a0.run;
      a0.run = function(){
        const baseHtml = origRun() || '';
        const yangHtml = applyRavineYangEffect();
        state.stats.hp = state.stats.hp; // 不变
        return baseHtml + yangHtml;
      };
      a0._yangWrapped = true;
    }
    addCustomAction('祭出随身破煞符 · 强冲朱砂阵眼（需行囊有破煞符）', '耗破煞符1 · 冲阵30分钟', function(){
      if (bagCount('fu_posha') < 1){
        return '<p>你摸遍行囊，没有画好的「破煞镇阵符」。去街角符摊备好黄表纸与朱砂末，在百艺谱「符」栏炼画破煞符（符艺越熟成功率越高），再来冲阵不迟。</p>';
      }
      bagRemove('fu_posha', 1);
      spendMinutes(30); state.totalMinutes = Math.round(state.totalMinutes);
      let core = '', ins = '';
      if (state.truthId === 'jia'){
        addClue('array_lockyang');
        core = '破煞符刚贴上东南那块新点过朱砂的青石，赤色符纹猛地亮起——轰的一声轻震，三环朱砂沟槽里窜起一股白烟！原本往内收拢的笔势在符力冲撞下全露了出来：八块青石外八字一压，这分明是一座借天时锁人阳气的<b>锁阳困阵</b>！';
        ins = '破煞符实证：涧底阵眼在东南第三块青石，阵法以午时外阳为薪、行锁阳困人之实（此证足以印证阵法用途，仍需立论指明设局之人）。';
      } else if (state.truthId === 'yi'){
        addClue('array_ink_b');
        core = '朱砂符箓压上阵角的刹那，阵纹剧烈一颤——你借着符火烧化的瞬间捻起一撮焦砂：浓烈的松烟胶味混着一丝安神药香扑鼻而来！这不是山野散修画的阵，而是惯用防潮包药纸手艺的人调出来的砂胶！';
        ins = '破煞符焦砂验明：阵砂里混有松烟防潮胶与药铺安神散余味，指向百草堂调砂的手法。';
      } else {
        ins = '破煞符冲阵时发现：三道外圈符纹全在借日光偏角泄力，画阵人真正指望的不是你的法力，而是日头升到正南那一瞬的外阳冲顶。';
      }
      if (state.insights.indexOf(ins) < 0) state.insights.push(ins);
      const yangAfter = (state.buffs.biyang > 0 || state.buffs.qingxin > 0 || state.equip.waist === 'fu_hushen' || state.equip.chest === 'fu_hushen')
        ? '<p style="color:#8fd0a5;">反震冲来时，你身上护身的丹力/符箓稳稳护住心脉，毫发未伤。</p>'
        : (function(){ state.stats.sp = clamp(state.stats.sp - 5, 0, 100); return '<p style="color:#e8a898;">阵法受激反震，一缕阴燥之气扑面而来，震得你胸口发闷（神识 −5）。</p>'; })();
      return '<p>' + core + '</p><p class="muted">破煞符化作一地黑灰（破煞符 −1，耗时 30 分钟，新增阵理心得已记入「百艺洞察」）。</p>' + yangAfter;
    });
  }
}

/* 护身符护命与传讯符借刀结算联动（由 runPlot 调用，无相关物品时返回空串保证原逻辑不变） */
function applyPlotItemSynergy(strategyKey, gradeKey){
  let extra = '';
  // 1. 借刀计：用自制传讯符发出（借用符路，不毁符）
  if (strategyKey === 'jie' && hasItemTotal('fu_chuanxun')){
    extra += '<div class="dark-box" style="margin-top:10px;border-color:rgba(143,208,165,.5);"><p style="color:#8fd0a5;">【随身百艺 · 朱砂传讯符】你没有用坊间粗劣的黄纸符，而是取出自己亲手调砂画成的「朱砂传讯符」折成鹤形。符光化作一道赤线眨眼间越过山梁直投执法堂，符尾收笔的独门回锋让当值执事一眼看出是懂行人的手笔——话递得又快又稳！（传讯符留在行囊，不消耗）</p></div>';
  }
  // 2. 佩戴在身（腰间/怀中）的朱砂护身符：大劫自燃护命，小厄微热挡余波
  let fuSlot = null;
  if (state.equip && state.equip.waist === 'fu_hushen') fuSlot = 'waist';
  else if (state.equip && state.equip.chest === 'fu_hushen') fuSlot = 'chest';
  if (fuSlot){
    const slotCn = fuSlot === 'waist' ? '腰间' : '怀中';
    if (gradeKey === 'xiaxia'){
      // 原本下下：hp=15, mp=5, sp=10, 折寿+45日 → 护身符燃毁改命
      state.lifespanLostDays = Math.max(0, state.lifespanLostDays - 33);
      state.stats.hp = 38; state.stats.mp = 18; state.stats.sp = 25;
      state.equip[fuSlot] = null;
      extra += '<div class="dark-box" style="margin-top:10px;border-color:#f0cd7d;background:rgba(217,181,108,.1);"><p style="color:#ffe6a3;"><b>【朱砂护身符 · 自燃救命！】</b>鬼门关前那一瞬，你' + slotCn + '亲手画的朱砂护身符「嚓」地燃起一道赤金真火——符纸上的回纹在烈焰里化作一枚流光古篆，硬生生替你挡下了致命一击！火光熄灭，原地只剩一捧温热的符灰。<br>因这道符替你挡了大劫：气血回护至 <b>38</b>、法力 <b>18</b>、神识 <b>25</b>，原本要折的 45 日寿元被符箓替你扛下 33 日（<b>仅折 12 日</b>）！</p></div>';
    } else if (gradeKey === 'xiaping'){
      // 原本下平：hp-25, 折寿+20日 → 护身符挡灾
      state.lifespanLostDays = Math.max(0, state.lifespanLostDays - 20);
      state.stats.hp = clamp(state.stats.hp + 15, 15, 100);
      state.equip[fuSlot] = null;
      extra += '<div class="dark-box" style="margin-top:10px;border-color:#f0cd7d;"><p style="color:#ffe6a3;"><b>【朱砂护身符 · 挡灾化劫】</b>你' + slotCn + '的朱砂护身符突然烫得灼人，一道无形屏障替你卸去了暗处补来的那一掌阴劲——符纸燃成灰烬护主（护身符 −1），折损的寿元尽数被符力补回（寿元不再折损，气血回升）。</p></div>';
    } else if (gradeKey === 'zhongping' || gradeKey === 'zhongxia'){
      extra += '<div class="dark-box" style="margin-top:10px;border-color:rgba(217,181,108,.4);"><p style="color:#e8c26a;">【随身护身符护体】交锋间你' + slotCn + '的朱砂护身符微微发烫，替你隔去了一缕钻入经脉的阴煞余气。护身符未损，仍在随身护佑着你。</p></div>';
    }
    syncEquipVisuals();
  }
  return extra;
}
