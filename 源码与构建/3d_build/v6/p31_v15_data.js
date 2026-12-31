/* =========================================================
   v1.5 推理算数 · 筑基自拼计策 · 名册暗线 · 人情记账 · 资粮重算 · 模块 A：数据层
   1) 计策相克表：不是最佳计策 → 最高上吉；正相克 → 中下（打草惊蛇）
   2) 自拼计策（筑基及以上的两桩新主案）：诱饵 / 放给谁 / 时机 三格自选，零件随局谱解锁
   3) 名册暗线：主案二 / 主案三 各埋一条指向「催肥司 · 肥瘦簿」的线索（不计格，不能上槽）
   4) 大关绑案：练气圆满→筑基 须了结主案一；筑基圆满→紫府 须了结主案二；紫府圆满→金丹 须了结主案三
   ========================================================= */

/* ---------------- 1. 计策相克（练气主案的现成三计） ---------------- */
const V15_STRAT_COUNTER = { jiang: 'jie', jie: 'jiang', lian: 'jie' };

/* ---------------- 2. 自拼计策零件 ---------------- */
const V15_PLAN_SLOTS = [
  { k: 'bait', name: '诱饵', hint: '拿什么当饵' },
  { k: 'tgt',  name: '放给谁', hint: '饵送到谁手里' },
  { k: 'tim',  name: '时机', hint: '什么时候收' }
];
const V15_PLAN_PARTS = {
  bait: [
    { k: 'b_clue',    name: '放一条半真半假的线索', d: '把一条真假掺半的话递出去，看谁先伸手来取。', unlock: null },
    { k: 'b_array',   name: '摆一角假阵纹',       d: '照那人的路数摆一角假阵，请君入瓮。', unlock: { how: 'array', tier: 1 } },
    { k: 'b_herb',    name: '亮一份冒牌灵药',     d: '一株以次充好的「灵药」，专钓识货又贪心的人。', unlock: { how: 'drug', tier: 1 } },
    { k: 'b_seal',    name: '丢一只撬开的印匣',   d: '一只看似得手的空印匣，让掉包的人以为有人抢了先。', unlock: { how: 'swap', tier: 1 } },
    { k: 'b_warrant', name: '递一道假执法符',     d: '借执法堂的名义下一道假传令，看谁心虚先动。', unlock: { any: true, tier: 2 } }
  ],
  tgt: [
    { k: 't_rumor',  name: '撒进坊市风声里',   d: '让话在坊市里自己长脚，看谁先来打听。', unlock: null },
    { k: 't_self',   name: '亲自登门去谈条件', d: '不绕弯子，当面把饵摆上桌。', unlock: null },
    { k: 't_mate',   name: '透给设局人的同伙', d: '把饵送到他最信的那个人手里。', unlock: { any: true, tier: 1 } },
    { k: 't_victim', name: '递给被当枪使的人', d: '让那把枪先知道自己是枪。', unlock: { any: true, tier: 1 } },
    { k: 't_gate',   name: '透给执法堂当值',   d: '让规矩替你跑一趟。', unlock: { any: true, tier: 2 } }
  ],
  tim: [
    { k: 'm_handover', name: '换值之交',     d: '更鼓交接、人最杂的那一刻。', unlock: null },
    { k: 'm_night',    name: '二更人静',     d: '夜深人静，正适合收网。', unlock: null },
    { k: 'm_noon',     name: '午时阳气最盛', d: '火候、药性、阵眼都在这一刻露底。', unlock: { how: 'array', tier: 1 } },
    { k: 'm_before',   name: '收网前一刻',   d: '等他自以为得手、最松劲的那一瞬。', unlock: { any: true, tier: 1 } },
    { k: 'm_after',    name: '得手之后',     d: '等他动完手再落子——人赃俱在。', unlock: { any: true, tier: 1 } }
  ]
};

/* 每桩案子每套真相的正解三格（诱饵 / 放给谁 / 时机） */
const V15_PLAN_OF = {
  huichao: {
    huo:     { bait: 'b_array', tgt: 't_self',   tim: 'm_night' },
    banlong: { bait: 'b_herb',  tgt: 't_victim', tim: 'm_before' },
    xiaoman: { bait: 'b_seal',  tgt: 't_mate',   tim: 'm_after' }
  },
  zhaoxin: {
    liu:  { bait: 'b_clue',  tgt: 't_self',   tim: 'm_night' },
    wuer: { bait: 'b_seal',  tgt: 't_mate',   tim: 'm_after' },
    amei: { bait: 'b_herb',  tgt: 't_victim', tim: 'm_handover' }
  }
};

/* ---------------- 3. 名册暗线（指向「催肥司 · 肥瘦簿」；slot:'lore' 不计格、不能上槽） ---------------- */
const V15_LORE_CLUES = {
  huichao: {
    id: 'hc_lore_mingce', slot: 'lore', src: 'feidan_stove', title: '炉台暗格里的半页残册',
    text: '撬开的炉台暗格底下还压着半页残册，纸角烧焦，上头一行一行记着：「某年某月，某某，成色上，待收。」落款是半枚朱印——「催肥司 · 肥瘦簿 卷七」。'
  },
  zhaoxin: {
    id: 'zx_lore_mingce', slot: 'lore', src: 'library_stele', title: '壁夹层内壁的小字',
    text: '照心壁夹层内壁刻着一行极小的字：「照心者，照其可养之期也。」字脚嵌着一枚暗印：「催肥司 · 肥瘦簿」。'
  }
};

/* 把暗线线索 + 自拼计策挂到两桩新主案上 */
(function(){
  ['huichao', 'zhaoxin'].forEach(function(cid){
    const c = V13_CASES[cid]; if (!c) return;
    c.planMode = true;
    const lore = V15_LORE_CLUES[cid];
    c.culprits.forEach(function(cu){
      if (lore && !cu.clues.some(function(x){ return x.id === lore.id; })) cu.clues.push(Object.assign({}, lore));
      if (V15_PLAN_OF[cid] && V15_PLAN_OF[cid][cu.id]) cu.plan = Object.assign({}, V15_PLAN_OF[cid][cu.id]);
    });
  });
})();

/* ---------------- 4. 大关绑案 ---------------- */
const V15_GATE_CASE = [
  { realmIdx: 0, layer: 10, cid: 'duanhun', txt: '练气圆满 → 筑基' },
  { realmIdx: 1, layer: 4,  cid: 'huichao', txt: '筑基圆满 → 紫府' },
  { realmIdx: 2, layer: 2,  cid: 'zhaoxin', txt: '紫府圆满 → 金丹' }
];
