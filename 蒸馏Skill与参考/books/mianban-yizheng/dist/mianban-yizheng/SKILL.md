---
name: mianban-yizheng
description: |
  当用户询问网文《系统崩溃？我以面板一证永证！》（作者大大碩）的设定、角色、境界、面板规则，或要把这本书的"面板流/一证永证/寿元经济/宗门气运"思路用于游戏策划与系统设计时调用。
  覆盖：面板与熟练度规则（入门/小成/大成/圆满、一证永证、面板的限制）、境界与寿元阶梯（练气/筑基/紫府/金丹真君/元婴太上）、金手指的来源与隐藏规则、宗门贡献点/灵根/气运/愿力资源循环、网文爽点与冲突结构、以及可落地到游戏系统的迁移清单。
  不适用于：原书大段原文复现、同人续写与文笔评价、现实中的修仙/迷信实践、与本书无关的其他小说设定。
  Triggers: 面板一证永证/系统崩溃/陈景文/陈文/青冥宗/熟练度/入门小成大成圆满/练气筑基紫府金丹元婴/寿元/灵根/气运/愿力/一证永证/游戏策划参考
metadata:
  cangjie.generated-by: cangjie-tools v2.5.0
  cangjie.variant: single
  cangjie.bundle-id: bundle.mianban-yizheng
  cangjie.capability-count: 7
  cangjie.entrypoint-count: 1
---
# 《系统崩溃？我以面板一证永证！》 — 全书能力入口

## 触发与不触发

**适用**：与本书能力域相关的咨询与任务（见下方路由表的意图列）。
**不适用**：
- 大段复现原书正文（只做短引文定位与结构化拆解）
- 同人续写、角色扮演作者、文笔/文学史评价
- 现实中的修仙、迷信或医疗建议
- 与本书无关的其他修仙小说设定对比

## 核心原则（常驻速览，概览类问题读到这里即可回答）

1. 面板只给"显示、纠错、锁定"，不直接给资源或数值；想变强只能真练、真吃资源、真悟道。
2. 技能入门才上面板，熟练度分入门/小成/大成/圆满（每级100点）；圆满即"一证永证"，永久保持最佳状态、不退步。
3. 境界阶梯是练气（九层）→筑基（九品道基）→紫府（九炼洞天）→金丹（真君·九洗）→元婴（太上），每一大境战力与寿元都跳档，不是线性增长。
4. 寿元是硬通货：凡人约80、练气约200、筑基约1000、紫府约1500、金丹+3000；洞天可"寿一可十"，延寿丹有耐药性。
5. 金手指越强越要藏：面板唯一、不可夺、连太上与天意都难察觉，但暴露即死；主角的核心打法是"苟+算计+信息差"。
6. 后期资源核心从个人转为组织：贡献点、灵脉、秘境、传承，最终靠开宗立派汇聚气运，才能稳定产命数。

## 能力路由（先读本表，按意图加载 1 张能力卡）

| 用户意图 | 先读 | 补读/备注 |
|---|---|---|
| 面板怎么运作、有哪些功能；一证永证到底是什么意思；面板/残系统有什么限制，能不能加点 | references/capabilities/panel-rules.md | references/capabilities/proficiency-economy.md、references/capabilities/goldfinger-rules.md |
| 熟练度怎么涨、为什么卡住；技能层级怎么划分、圆满要多久；修炼节奏/瓶颈该怎么设计 | references/capabilities/proficiency-economy.md | references/capabilities/panel-rules.md、references/capabilities/realm-lifespan.md |
| 金手指从哪来、为什么是残的；面板会不会被抢/被发现/被天意针对；金手指有什么代价和隐藏限制 | references/capabilities/goldfinger-rules.md | references/capabilities/panel-rules.md、references/capabilities/narrative-engine.md |
| 境界怎么划分、突破条件是什么；每个境界能活多少岁；境界间战力差多大、修炼要多久 | references/capabilities/realm-lifespan.md | references/capabilities/faction-economy.md、references/capabilities/proficiency-economy.md |
| 宗门系统怎么设计，贡献点怎么循环；灵根/资质怎么分级、影响什么；气运、愿力、命数怎么运作 | references/capabilities/faction-economy.md | references/capabilities/realm-lifespan.md、references/capabilities/narrative-engine.md |
| 这本书的爽点/钩子在哪；冲突怎么升级、反转怎么设计；章节节奏与卷结构是什么 | references/capabilities/narrative-engine.md | references/capabilities/goldfinger-rules.md、references/capabilities/faction-economy.md |
| 怎么把这套设定做成游戏系统；哪些设计点值得借鉴到游戏策划；数值、反馈循环与反坑清单 | references/capabilities/game-design-translation.md | references/capabilities/panel-rules.md、references/capabilities/realm-lifespan.md、references/capabilities/faction-economy.md |

**非能力类查询**：
- 书名/作者/章节/整书概览 → references/overview.md
- 术语解释 → references/glossary.md
- 决策规则速查（不需要原文依据时） → references/cheatsheet.md
- 完整意图与关键词索引（本表未覆盖的意图先查这里） → references/capability-index.md

## 加载规则

- 每次任务先读本文件，再按路由表加载 **1** 张能力卡；任务明确跨域时最多加载 2 张。
- 概览/书名类问题不加载能力卡，用「核心原则」与 overview.md 回答。
- 路由表与 capability-index.md 都无法命中的意图，明确告知超出本书范围，不要硬套。

## 边界与判停

- 用户要求原文全文或整章搬运 → 拒绝长段复现，改为给出章节号与要点摘要。
- 用户问的是项目具体数值而非常见设定 → 先问清游戏类型/平台/目标时长，再给迁移建议，不硬套书里的数字。
- 问题超出本书设定（如其他小说体系、现实政策） → 明确超出范围，只回答本书内能对应的部分。
