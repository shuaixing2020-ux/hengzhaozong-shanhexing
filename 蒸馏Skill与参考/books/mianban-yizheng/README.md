# 《系统崩溃？我以面板一证永证！》蒸馏工作区

用仓颉 Skill v2.5.0 流程，把 627 章网文蒸馏成一个可安装的 Agent Skill（single 版），面向**游戏策划参考**。

## 先看什么

- **`DIGEST.md`** — 读者版精华：面板规则、熟练度、境界寿元表、金手指代价、宗门气运、爽点结构、游戏化迁移 6 条建议。
- **`dist/mianban-yizheng/SKILL.md`** — 可安装 Skill 入口（含 7 张能力卡路由）。
- **`BOOK_OVERVIEW.md`** — 全书结构 / 批判 / 取舍说明。

## 目录

```
books/mianban-yizheng/
├── source/book.txt              # 原始书稿（627章）
├── source/chapters.json         # 解析后的章节索引
├── DIGEST.md                    # 读者版蒸馏精华
├── BOOK_OVERVIEW.md             # 阶段0 整书理解
├── verified.md                  # 阶段1.5 三重验证
├── coverage-audit.md            # 覆盖审计
├── needs-review.md              # 缺口与自测
├── GLOSSARY.md                  # 术语表
├── candidates/                  # 阶段1 候选摘要
├── rejected/                    # 淘汰项
├── .cangjie/capabilities/       # 唯一编译事实源（verified.yaml + cards）
└── dist/mianban-yizheng/ # 编译好的 Skill（可直接复制到 skills 目录）
```

## 安装/使用

把 `dist/mianban-yizheng/` 整个目录复制到你的 Agent skills 目录即可（例如 Claude Code 的 `~/.claude/skills/mianban-yizheng/`，跨 Agent 的 `~/.agents/skills/mianban-yizheng/`）。触发词见 SKILL.md。

## 重要说明

- 文本止于第 627 章（连载中）；数值是阶段性快照，做游戏请按自己的时长重算。
- 前 6 张能力卡来自原文短引文；第 7 张"游戏策划迁移"是综合推导，不是作者原话。
- 未逐字读完 307 万字：采用"全目录 + 机制段落全量抽取 + 40+ 关键章节精读"，缺口已写入 `needs-review.md`。
