# AGENTS.md

這個 repo 是一組 OpenCode 開發流程 skills。任何 feature／bugfix 任務，照下面的流程走，不要直接開始寫 code。

## 入口

1. **新任務**：先載入 `initial` skill，建立 `.dev-flow/<TASK-ID>/` 與 `config.md`。
2. **接續任務**：先讀 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`，再載入 `dev-flow`。
3. `dev-flow` 是總控，會依階段帶你載入對應 skill；只做單一階段時可直接載入該 skill，但不要跳過前置條件。

## 流程

| # | 階段 | Skill | Gate |
| --- | --- | --- | --- |
| 0 | Initial | `initial` | Task ID、repo、branch、工具、code review engine 已確認 |
| 1 | 需求確認 | `requirement-check` | Requirement Brief 完成；依準則自查通過 |
| 2 | 技術確認與審查 | `implement-preview` + `requirement-review` | 兩輪 subagent 交互確認完成：程式碼查證假設結案、契約對齊狀態清楚；requirement-review 依 guideline 判斷通過（PASS 或 PASS WITH RISKS）（可跳過需記錄） |
| 3 | 實作 | `feature-dev` | 依準則判斷通過；實作、AC 測試、repo 測試慣例、PR 五段（含 API 契約與部署順序）完成 |
| 4 | E2E | `e2e-verify` | 本機 Playwright 測試進 repo 且通過；結果與證據進 PR（CI 選用） |
| 5 | Code review | `code-review`（full） | 依準則判斷通過；承認要修的修完並經複查確認；findings 已 triage |
| 6 | 他人 review | `review-response` + `code-review`（comments） | 依準則判斷通過；每條 comment 經獨立查證、主 agent 決定、回覆、處理；有修正則複查確認 |
| 7 | 合併前 | `pre-merge-check`（+ `code-review` full，選用） | Merge readiness 完成；若有跑 pre-merge code review，無新 blocker；合併策略、部署、rollback 已寫 |
| 8 | 合併後 | `post-merge-docs` | 文件、部署驗證、ClickUp、follow-up 完成 |

**Code review 的觸發時機**：階段 5 的 full review 在 PR 建立且 E2E 全部跑完後執行，是必要的。階段 7 的 pre-merge code review 是選用，由使用者決定；沒跑要記錄理由，並以階段 5 的 review 為準。

**API 契約與部署順序**：由實作 agent 在發 PR 時寫進 PR 的「行為變動」與「合併策略」段；`implement-preview` 只做技術評估，不做 sign-off。

## 審查隔離（必守）

| 審查 | 可以讀 | 不要讀 |
| --- | --- | --- |
| `requirement-review` | `requirement.md` + addendum、`preview.md`、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、requirement-check／implement-preview 的推理與取捨、先前 review |
| `code-review` / full | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論 |
| `code-review` / comments | 人工 comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

- 每次都開**全新 subagent session**，不要傳 `sessionID`。
- Reviewer 唯讀，不修改 code、不 commit。
- Reviewer 只查證與建議；fix／won't fix 由有 context 的實作者決定。
- 原文存到 `.dev-flow/<TASK-ID>/review-*.md`，不要只留摘要。
- 修正後若設計或 code 有實質變更：一律走**複查**——新 reviewer session，只查證前一輪 findings 確實修好且沒帶入新問題；確認即結案進下一階段，不重跑一輪完整審查（requirement 的複審、code review 的複查分別見各 skill）。
- Code review 的複查最多 2 輪；只剩 minor／nit 且不改產品行為時，修完附還原驗證即結案。
- Reviewer 跑完前不 push、不改 PR description；非修正的改動不能用複查帶過，要另跑 full review。

## 產出物

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md
├── requirement-addendum.md（需要補需求時另寫，標示新增字句，不改 requirement.md）
├── preview.md
├── review-requirement.md
├── review-code.md
├── e2e.md
├── review-human.md
└── review-merge.md
```

`.dev-flow/` 是本地工作區，不要 commit；耐久紀錄同步到 PR description 與 ClickUp。

## 修改 skills

- 每個 skill 在 `.agents/skills/<id>/SKILL.md`，frontmatter 要有 `name`（lowercase kebab-case，與資料夾同名）與 `description`。
- 共用審查規則在 `.agents/skills/dev-flow/references/independent-review.md`。
- PR 模板在 `.agents/skills/dev-flow/references/pr-template.md`；PR 的版面與寫法慣例在 `.agents/skills/feature-dev/references/pr-conventions.md`，兩者衝突時以慣例為準。
- 改完後檢查：frontmatter 可解析、code fence 平衡、表格欄數一致、沒有簡體字。
- 詳細說明見 `README.md`。

## 不要

- 沒有 spec／AC 就開始寫 code。
- 把 preview／memory／作者推理傳給 code reviewer。
- 把 ClickUp 原文或需求討論傳給 requirement reviewer。
- 跳過技術確認直接寫 code，或技術確認不跑不查。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- Reviewer 還在跑就 push，或只剩 minor／nit 還一輪一輪開複查。
- 只對 AC 寫測試，沒照 repo 的測試慣例補齊。
- 在 PR 未建立或 E2E 未完成時就做獨立 code review。
- 把 `pre-merge-check` 當成可選而跳過 merge readiness。
- 使用者沒要求就自動跑第二次（pre-merge）code review。
- 為讓測試過而改產品行為或 skip 測試。
