# AGENTS.md

這個 repo 是一組 OpenCode 開發流程 skills。任何 feature／bugfix 任務，照下面的流程走，不要直接開始寫 code。

## 入口

1. **新任務**：先載入 `initial` skill，建立 `.dev-flow/<TASK-ID>/` 與 `config.md`。
2. **接續任務**：先讀 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`，再載入 `dev-flow` **與 `state.md` 記的當前階段 skill**。對話被壓縮（compact）或摘要過之後也算接續：先前讀過的 skill 內容已經不在 context 裡，繼續做之前重讀一次，不要憑印象。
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
| 6 | Self-review | `self-review`（full） | PR＋行為測試完成後執行；依準則判斷通過；承認要修的修完並經複查確認；findings 已 triage |
| 7 | 他人 review | `review-response` + `self-review`（comments） | 每條 comment 經獨立查證、實作 agent 逐條決定 |
| 8 | 回覆審查 | `review-response`（同 7） | PR 留言回覆＋push；有修正則複查確認 |
| 9 | 合併 | `merge` | PR 無阻斷問題且**使用者同意**後才觸發（合併是 sign-off，不能自己宣告）；衝突已解、全套測試綠、已合併；PR 描述與最終 diff 一致（無實質變動可免）；收尾依 init 確認（上線確認、文件、交付文件、卡片完成、follow-up），不適用記 N/A |

**跳過階段**：每個階段預設都要做；依代價判斷不值得做時可以跳過，但要在 `state.md` 記理由（Gate 記 `SKIPPED`，不是 `PASS`）。合併仍須使用者同意，不在可跳過的範圍。細則見 `dev-flow` 的「跳過規則」。

**Self-review 的觸發時機**：階段 6 的 full review 在 PR 建立且行為測試全部跑完後執行。正確性由它把關，所以跳過它的代價通常最高；`merge` 只做衝突、測試、合併與收尾，不重做 self-review。

**API 契約與部署順序**：由實作 agent 在發 PR 時寫進 PR 的「行為變動」與「合併策略」段；`implement-preview` 只做技術評估與需求審查，不做 sign-off。

**需求不可回頭改寫**：任何階段發現需求要補，一律寫進 `requirement.md` 的「需求補充」節，不另開檔、不改原文；需要改寫原文時停下詢問使用者。補充只收「不補就無法交付或驗收」的內容，超出原需求目的的一律是 out of scope（判斷準則在 `requirement-check`）。

## 審查隔離（必守）

| 審查 | 可以讀 | 不要讀 |
| --- | --- | --- |
| `implement-preview` 的需求審查 | `requirement.md`（含需求補充）、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、requirement-check 的推理與取捨 |
| `self-review` / full | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論 |
| `self-review` / comments | 他人 review comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

- 獨立 reviewer 每次都開**全新 subagent session**，不要傳 `sessionID`。`implement-preview` 的查證與需求審查也由隔離 subagent 執行，不由主 agent 在自己的 context 裡做。
- `self-review` 自帶審查 guideline，不套用其他 review skill 當引擎；獨立 context、逐條 triage、複查機制都在 skill 內。
- Reviewer 唯讀，不修改 code、不 commit。
- Reviewer 只查證與建議；fix／won't fix 由有 context 的實作者決定。
- 原文存到 `.dev-flow/<TASK-ID>/review-*.md`，不要只留摘要。
- 修正後若設計或 code 有實質變更：一律走**複查**——新 reviewer session，輸入含前一輪 findings 原文與 triage，只查證前一輪 findings 確實修好且沒帶入新問題；確認即結案進下一階段，不重跑一輪完整審查。
- Self-review 的複查最多 2 輪；只剩 minor／nit 且不改產品行為時，修完附還原驗證即結案。
- Reviewer 跑完前不 push、不改 PR description；非修正的改動不能用複查帶過，要另跑 full review。

## 產出物

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md（需求與驗收條件；後續補充寫在同檔的「需求補充」節，不改原文）
├── preview.md（技術評估＋假設查證＋需求審查 findings）
├── review-self.md
├── behavior.md
├── review-human.md
└── review-merge.md
```

`.dev-flow/` 是本地工作區，不要 commit；耐久紀錄同步到 PR description 與 ClickUp。

- **位置可以換**：各 skill 寫的 `.dev-flow/<TASK-ID>/` 是預設值。使用者或 repo 指定別的位置時（例如 `.claude/dev-flow/<TASK-ID>/`），`initial` 把它寫進 `config.md` 的「產出位置」，之後所有 skill 提到 `.dev-flow/<TASK-ID>/` 都以那個位置為準。
- **放在 worktree 裡會跟著 worktree 被清掉**：工作區在 git worktree 底下時，每過一個 gate 就把要留的內容同步到 PR description 與卡片；worktree 要移除前先確認 `state.md` 的未解事項都有去處。

## 修改 skills

- 每個 skill 在 `.agents/skills/<id>/SKILL.md`，frontmatter 要有 `name`（lowercase kebab-case，與資料夾同名）與 `description`。
- 獨立審查規則（隔離、嚴重度、複查收斂）定義在各 skill 內：`self-review`、`implement-preview`。
- PR 模板與版面慣例統一在 `.agents/skills/feature-dev/references/pr-conventions.md`，發 PR 時照它。
- 新增或修改 skill 前先載入 `skill-authoring`：改動該放哪、寫法慣例、跨檔一致性檢查都在那裡。它是維護用的 skill，不屬於流程階段，也不發布到全域。
- 改完後跑 `node .agents/skills/skill-authoring/scripts/check-skills.mjs`（frontmatter、code fence、表格欄數、簡體字、路徑引用、產出物清單），exit 0 才算過。
- 詳細說明見 `README.md`。

## 不要

- 沒有 spec／AC 就開始寫 code。
- 把 preview／memory／作者推理傳給 self-reviewer。
- 把 ClickUp 原文或需求討論傳給需求審查的 subagent。
- 跳過階段卻沒記理由，或把跳過記成 PASS；技術確認不跑不查；需求核心或高風險的假設只靠猜。
- 需求審查只在文件層面互讀，沒有對照程式碼驗證需求與現狀一致。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- Reviewer 還在跑就 push，或只剩 minor／nit 還一輪一輪開複查。
- 只對 AC 寫測試，沒為改動的元件／函式／模組補 unit test，也沒照 repo 的測試慣例補齊。
- 行為測試只 mock 不起真後端＋真 DB，就宣稱行為已驗證。
- 在 PR 未建立或行為測試未完成時就做獨立 self-review。
- 使用者沒同意就合併，或沒做衝突檢查與全套測試就合併。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者、寫進「需求補充」節。
- 把超出原需求目的的東西（順手改善、reviewer 的加分建議）當成需求補充一條條疊上去。
- 合併後該收的沒收：文件有變動不更新、卡片不關、follow-up 不追；或項目不適用卻假裝做了。
- 為讓測試過而改產品行為或 skip 測試。
