# PIPELINE_STATE — mianban-yizheng

- **当前阶段**：阶段 5 已完成（single 产物已编译）
- **最后更新**：2026-12-30
- **输入**：`source/book.txt`（627 章，3,072,927 字符）
- **输出 Skill**：`dist/mianban-yizheng/`

## 阶段进度

| 阶段 | 状态 | 说明 |
|---|---|---|
| 0 整书理解 | ✅ 完成 | 产出 `BOOK_OVERVIEW.md`；方法：全目录 627 章通读 + 机制段落全量抽取 + 关键章节精读（适配超长连载，非逐字全读） |
| 1 五路提取 | ✅ 完成 | 五类提取器按"全量关键词段落 + 重点章节"串行执行；候选池见 `candidates/` |
| 1.5 三重验证 | ✅ 完成 | 通过项见 `verified.md`；被淘汰项见 `rejected/` |
| 1.6 晋级门 | ✅ 完成 | 全部能力为 router（single 模式）；`destinations.json` 已登记 |
| 2 RIA++ 能力卡 | ✅ 完成 | 7 张卡：`panel-rules` / `proficiency-economy` / `goldfinger-rules` / `realm-lifespan` / `faction-economy` / `narrative-engine` / `game-design-translation` |
| 3 Zettelkasten 链接 | ✅ 完成 | `also_read` + `GLOSSARY.md` |
| 4 压力测试 | ✅ 基本完成 | 见 `needs-review.md`（自测问题清单；未接入自动 eval 管线） |
| 5 编译与交付 | ✅ 完成 | `scripts/cangjie.py compile --output single --purpose reference`，run `run-20261230-131636-6756bd` |

## 已知缺口

- 未逐字读完 627 章（LLM 上下文与成本限制）；关键数字用脚本做全量词频/段落抽取校验。
- 未跑 darwin 兼容自动评测；仅做人工一致性检查。
- 本地文本止于第 627 章，后续连载未纳入。