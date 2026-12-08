# AGENTS.md

這個 repo 是一組 OpenCode 開發流程 skills。任何 feature／bugfix 任務，照下面的流程走，不要直接開始寫 code。

## 入口

1. **新任務**：先載入 `initial` skill，建立 `.dev-flow/<TASK-ID>/` 與 `config.md`。
2. **接續任務**：先讀 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`，再載入 `dev-flow`。
3. `dev-flow` 是總控，會依階段帶你載入對應 skill；只做單一階段時可直接載入該 skill，但不要跳過前置條件。

## 流程

| # | 階段 | Skill | Gate |
| --- | --- | --- | --- |
| 0 | Initial | `initial` | Task ID、repo、branch、工具（含環境啟動指令）已確認 |
| 1 | 需求確認 | `requirement-check` | Requirement Brief 完成；依準則自查通過 |
| 2 | 技術確認與需求審查 | `implement-preview` | 由全新 session 的 subagent 執行，與主 agent／需求作者的 context 隔離；查證深度依 guideline 自行判斷（高風險區查深、沿用既有模式查淺）；假設逐條結案；需求以程式碼熱讀審查（明確、覆蓋、可驗收、與現狀一致），findings 由主 agent triage；契約對齊狀態清楚 |
| 3 | 實際開發 | `feature-dev` | spec＋repo 慣例＋lint；依準則判斷通過；PR 五段（含 API 契約與部署順序）完成 |
| 4 | 撰寫測試 | `feature-dev`（同 3） | AC＋改動的元件／函式／模組都有測試；unit test 保護共用函式與行為測試同等重要；repo 測試慣例補齊 |
| 5 | 行為測試 | `behavior-verify` | DB＋後端（＋前端）完整起來逐條測 AC；可自動化的測試進 repo 且本機通過；清單與證據進 PR |
| 6 | Code review | `code-review`（full） | PR＋行為測試完成後執行（必要）；依準則判斷通過；承認要修的修完並經複查確認；findings 已 triage |
| 7 | 他人 review | `review-response` + `code-review`（comments） | 每條 comment 經獨立查證、實作 agent 逐條決定 |
| 8 | 回覆審查 | `review-response`（同 7） | PR 留言回覆＋push；有修正則複查確認 |
| 9 | 合併前 | `pre-merge-check` | Merge readiness 完成：衝突、合併順序、部署、rollback、PR 完整性 |
| 10 | 合併後 | `post-merge-close` | 依 init 確認的項目收尾：上線確認（若有部署）、總覽文件（若有變動）、交付文件、卡片狀態完成、follow-up；不適用記 N/A |

**Code review 的觸發時機**：階段 6 的 full review 在 PR 建立且行為測試全部跑完後執行，是必要的。正確性由它把關；`pre-merge-check` 只做 merge readiness，不重做 code review。

**API 契約與部署順序**：由實作 agent 在發 PR 時寫進 PR 的「行為變動」與「合併策略」段；`implement-preview` 只做技術評估與需求審查，不做 sign-off。

**需求不可回頭改寫**：任何階段發現需求要補，一律走 `requirement-addendum.md`（標示新增字句）；需要改寫原文時停下詢問使用者。

## 審查隔離（必守）

| 審查 | 可以讀 | 不要讀 |
| --- | --- | --- |
| `implement-preview` 的需求審查 | `requirement.md` + addendum、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、requirement-check 的推理與取捨 |
| `code-review` / full | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論 |
| `code-review` / comments | 人工 comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

- 獨立 reviewer 每次都開**全新 subagent session**，不要傳 `sessionID`。`implement-preview` 的查證與需求審查也由隔離 subagent 執行，不由主 agent 在自己的 context 裡做。
- `code-review` 自帶審查 guideline，不套用其他 review skill 當引擎；獨立 context、逐條 triage、複查機制都在 skill 內。
- Reviewer 唯讀，不修改 code、不 commit。
- Reviewer 只查證與建議；fix／won't fix 由有 context 的實作者決定。
- 原文存到 `.dev-flow/<TASK-ID>/review-*.md`，不要只留摘要。
- 修正後若設計或 code 有實質變更：一律走**複查**——新 reviewer session，輸入含前一輪 findings 原文與 triage，只查證前一輪 findings 確實修好且沒帶入新問題；確認即結案進下一階段，不重跑一輪完整審查。
- Code review 的複查最多 2 輪；只剩 minor／nit 且不改產品行為時，修完附還原驗證即結案。
- Reviewer 跑完前不 push、不改 PR description；非修正的改動不能用複查帶過，要另跑 full review。

## 產出物

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md
├── requirement-addendum.md（需要補需求時另寫，標示新增字句，不改 requirement.md）
├── preview.md（技術評估＋假設查證＋需求審查 findings）
├── review-code.md
├── behavior.md
├── review-human.md
└── review-merge.md
```

`.dev-flow/` 是本地工作區，不要 commit；耐久紀錄同步到 PR description 與 ClickUp。

## 修改 skills

- 每個 skill 在 `.agents/skills/<id>/SKILL.md`，frontmatter 要有 `name`（lowercase kebab-case，與資料夾同名）與 `description`。
- 共用審查規則在 `.agents/skills/dev-flow/references/independent-review.md`。
- PR 模板與版面慣例統一在 `.agents/skills/feature-dev/references/pr-conventions.md`，發 PR 時照它。
- 改完後檢查：frontmatter 可解析、code fence 平衡、表格欄數一致、沒有簡體字。
- 詳細說明見 `README.md`。

## 不要

- 沒有 spec／AC 就開始寫 code。
- 把 preview／memory／作者推理傳給 code reviewer。
- 把 ClickUp 原文或需求討論傳給需求審查的 subagent。
- 跳過技術確認直接寫 code，或技術確認不跑不查；需求核心或高風險的假設只靠猜。
- 需求審查只在文件層面互讀，沒有對照程式碼驗證需求與現狀一致。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- Reviewer 還在跑就 push，或只剩 minor／nit 還一輪一輪開複查。
- 只對 AC 寫測試，沒為改動的元件／函式／模組補 unit test，也沒照 repo 的測試慣例補齊。
- 行為測試只 mock 不起真後端＋真 DB，就宣稱行為已驗證。
- 在 PR 未建立或行為測試未完成時就做獨立 code review。
- 把 `pre-merge-check` 當成可選而跳過 merge readiness。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者、另寫 addendum。
- 合併後該收的沒收：文件有變動不更新、卡片不關、follow-up 不追；或項目不適用卻假裝做了。
- 為讓測試過而改產品行為或 skip 測試。
