---
name: dev-flow
description: "開發流程總控：Initial 初始化、需求確認、技術確認（implement-preview，查證深度依 guideline 判斷）、需求規劃檢查（requirement-review）、實作與撰寫測試（feature-dev）、行為測試（behavior-verify）、PR＋行為測試後的 code-review、人工 review 查證與回覆、合併前檢查、合併後收尾。用於開始或接續 feature/bugfix 任務；會依階段載入對應 skill 並執行 gate。"
---

# Dev Flow

## 這個 skill 在做什麼

把開發流程變成一條有 gate 的狀態機。每個階段都有：

- **進入條件**：前一個 gate 通過，或已記錄跳過理由。
- **產出**：可被下一個階段或獨立 reviewer 使用的工件。
- **通過條件**：結果判斷依各階段的判斷準則；流程治理（waiver、sign-off、複查）維持硬規則。

這個 skill 是總控。實際執行時，用 `skill` 工具載入對應的 stage skill，照它的步驟做，不要只憑這張表跳過細節。

## 流程總表

| # | 階段 | Skill ID | 進入條件 | 通過條件（gate） |
| --- | --- | --- | --- | --- |
| 0 | Initial | `initial` | 收到任務 | Task ID、repo、branch、工具已確認 |
| 1 | 需求確認 | `requirement-check` | Initial gate 通過 | Requirement Brief 完成；`requirement-check` 依準則自查通過 |
| 2 | 技術確認 | `implement-preview` | 需求確認 gate 通過 | 查證深度由 agent 依 guideline 自行判斷（高風險區查深、沿用既有模式查淺，沒有固定輪數）；假設逐條結案、契約狀態清楚（已對齊／待確認／N/A） |
| 3 | 需求規劃檢查 | `requirement-review` | 技術確認 gate 通過 | 依 guideline 判斷通過（PASS 或 PASS WITH RISKS）；修正後複審確認修好且無新問題 |
| 4 | 實際開發 | `feature-dev` | 需求規劃檢查 gate 通過 | 依準則判斷通過；spec＋repo 慣例＋lint；PR 五段（含 API 契約與部署順序）完成 |
| 5 | 撰寫測試 | `feature-dev`（同階段 4） | 開發 gate 通過 | AC＋改動的元件／函式／模組都有測試；unit test 保護共用函式與行為測試同等重要；`config.md` 的 repo 測試慣例逐項補齊 |
| 6 | 行為測試 | `behavior-verify` | PR 可執行、環境可起 | DB＋後端（＋前端）完整起來逐條測 AC；可自動化的測試進 repo 且本機通過；清單與證據進 PR（CI 選用） |
| 7 | Code review | `code-review`（full） | PR 已建立且行為測試全部跑完 | 依準則判斷通過；findings 已 triage；有修正則複查確認修好且無新問題 |
| 8 | 他人 review | `review-response` + `code-review`（comments） | Code review triage 完成，有 review comments | 每條意見經獨立查證、實作 agent 逐條決定 |
| 9 | 回覆審查 | `review-response`（同階段 8） | 決定完成 | PR 每條留言已回覆並 push；有修正則複查確認；修正後重跑受影響測試 |
| 10 | 合併前 | `pre-merge-check` | 準備合併 | Merge readiness 完成：衝突、合併順序、部署、rollback、PR 完整性 |
| 11 | 合併後 | `post-merge-close` | 已合併 | 依 init 確認的項目收尾：上線確認（若有部署）、總覽文件（若有變動）、交付文件、卡片狀態完成、follow-up；不適用記 N/A |

### 跳過規則

- 階段 2 不得跳過；查證深度依 `implement-preview` 的 guideline 由 agent 判斷，沒有固定流程或輪數。
- 階段 3 可跳過：變更完全是既知模式——既有元件的小修、無新依賴、無 schema／契約／部署影響。必須在 `state.md` 寫「跳過理由 + 誰確認」。
- 階段 10 不可跳過：每個 PR 合併前都要做 merge readiness 檢查（衝突、合併順序、部署、rollback、PR 完整性）。小且低風險的變更可以做輕量檢查，但不能完全跳過。
- 其他階段不得跳過。若真的不適用，記為 `N/A` 並寫理由，不要假裝 PASS。

## Stage 0：Initial

載入 `initial` skill，照它的步驟完成 bootstrap：

- 確認 ClickUp task ID／URL、repo、base branch、目前 branch、協作者、部署單位、deadline。
- 解析環境工具（含 DB／後端／前端的啟動指令）、repo 測試慣例，寫進 `config.md`。
- 確認 requirement-review 的專案 memory 來源，排除需求討論過程與作者推理。
- 建立 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`。

`initial` 的 gate 通過後，才進入需求階段。不要在這裡做需求分析；那是 `requirement-check` 的工作。

建立工作區：

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md
├── requirement-addendum.md（需要補需求時另寫，標示新增字句，不改 requirement.md）
├── preview.md
├── review-requirement.md
├── review-code.md
├── behavior.md
├── review-human.md
└── review-merge.md
```

`.dev-flow/` 是本地工作區，建議加進 `.gitignore`。團隊要留存的內容同步到 PR description 與 ClickUp。若 repo 已有 `docs/` 慣例，優先遵循 repo 慣例。

`state.md` 至少包含：

```markdown
# Dev Flow State — <TASK-ID>

- ClickUp: <URL>
- Repo / branch:
- Base branch:
- 協作者:
- 部署單位:
- 目前階段: <0-11> <名稱>
- Gate: PASS / PASS WITH RISKS / BLOCKED
- 產出:
- 未解事項:
- Waivers:
- 下一步:
```

## Gate 規則

每個階段結束時，給出三種結論之一。判斷分兩層：

**第一層—結果判斷（依準則，軟）**：結論由該階段負責的 agent 依「各階段的判斷準則」判斷，不是數 blocker／major 的數量。判斷權在各階段的分配：

| 階段 | 判斷者 | 判斷準則 |
| --- | --- | --- |
| 1 需求確認 | 需求分析 agent（自查） | `requirement-check` 的 Gate 段 |
| 2 技術確認 | 主 agent（依 guideline 判斷查證深度） | `implement-preview` 的 Gate 段 |
| 3 需求規劃檢查 | requirement-review agent（依 guideline 判斷） | `requirement-review` 的 Block 判斷準則 |
| 4/5 實作與撰寫測試 | 實作 agent | `feature-dev` 的 Gate 段 |
| 7/8/9 review 鏈 | 實作 agent（reviewer 只查證與建議） | `code-review`／`review-response` 的 Gate 段 |
| 0/6/10/11 | （事實性，見下） | — |

| 結論 | 條件 | 動作 |
| --- | --- | --- |
| `PASS` | 依準則判斷可以進下一階段 | 進入下一階段 |
| `PASS WITH RISKS` | 依準則判斷可以進，但有要留意的風險；記錄風險與處理方式 | 記錄後進入下一階段 |
| `BLOCKED` | 依準則判斷不能進 | 停在原階段，回報並要求決策 |

**第二層—流程治理（硬規則，不隨判斷改變）**：

- **逐條確認**：review findings 逐條確認是否該修；承認要修的必須修完。
- **複查**：有接受修正時，修完後發一輪複查 review（新 session、輸入含前一輪 findings 原文與 triage，只查證修好與無新問題）→ 確認即 PASS。Code review 的複查最多 2 輪；只剩 minor／nit 且不改產品行為時，修完附還原驗證即結案（見 `references/independent-review.md` 的「複查收斂」）。
- **審查期間凍結**：reviewer 跑完前不 push、不改 PR description；非修正的改動不能用複查帶過，要另跑 full review。
- **Waiver 格式**：誰同意、同意什麼、為什麼、何時到期；沒有具名 waiver 的項目不算處理完。
- **Sign-off gate**：sign-off 類的確認不能由實作者自己宣告通過。
- **跳過規則**：階段 2 不得跳過（深度依 guideline）；階段 3 可跳過需記錄；階段 10 不可跳過；其他階段不得跳過（不適用記 `N/A` + 理由）。
- **事實性階段**（0、6、10、11）的條件是可驗證的事實（檔案存在、測試通過、部署確認），過就是過、不過就是不過，不走準則判斷。
- **不能靠改定義通過 gate**。如果準則太嚴或太鬆，先改流程並記錄，不要事後硬拗結論。

## 回溯規則

後面階段發現在前面階段就存在的問題，回到最早受影響的階段，不要在地端硬補。

| 發現 | 回到 | 重跑 |
| --- | --- | --- |
| 需求缺漏、AC 不可驗收、需求矛盾 | 1 需求確認（**先停下詢問使用者**；確認後只另寫 `requirement-addendum.md` 補充並標示新增字句，不改寫 `requirement.md`） | 2 → 3 → 4 → 5 → 6 → 7（依序重跑下游 gate） |
| 需求技術上矛盾／不可行（`implement-preview` 或 `requirement-review` 發現） | 1 需求確認（停下詢問 + addendum） | 2 → 3 → 4 → 5 → 6 → 7 |
| 技術評估的假設結案無證據、技術選擇與需求相衝突 | 2 技術確認（複查模式：補查證、改技術選擇） | 2 → 3 → 4 → 5 → 6 → 7 |
| 實作時發現技術評估不可行 | 2 技術確認 | 2 → 3 → 4 → 5 → 6 → 7 |
| `code-review` 發現 spec 解讀錯誤 | 1 需求確認 | 1 → 2 → 3 → 4 → 5 → 6 → 7 |

回溯後：

1. 更新受影響的工件（requirement 以 addendum 記錄；preview 更新評估）。
2. 在 `state.md` 記錄「為什麼回頭、改了什麼」。
3. 重跑所有下游 gate。
4. requirement 或 preview 有實質變更時，走**複查**：由審查 agent 查證前一輪 findings 確實修好即 PASS（含 PASS WITH RISKS），直接進下一階段，不重跑一輪完整審查（見各 skill 的複審／複查規則）。PASS WITH RISKS 可由主 agent 自行判斷是否再跑一輪。

## 獨立審查規則

需求審查與 code review 是兩個獨立 skill，各有自己的審查 guideline 與 context 隔離規則。詳細協定見 `references/independent-review.md`。

| 審查 | Skill | 時機 | 可以讀 | 不要讀 |
| --- | --- | --- | --- | --- |
| 需求與評估審查 | `requirement-review` | 技術確認完成後、實作 gate 前 | `requirement.md` + addendum、`preview.md`、repo code、專案文件、專案 memory | ClickUp 原文、需求討論、`requirement-check`／`implement-preview` 的推理與取捨、先前 review |
| Code review | `code-review`（full） | PR＋行為測試完成後、合併前 | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論／triage |
| Comment 查證 | `code-review`（comments） | 人工 review 後 | 人工 comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

**Code review 的觸發時機**：PR 已建立且行為測試全部跑完後，才載入 `code-review`（full）。不要在 PR 未建立或行為測試未完成時跑獨立 code review。

核心規則：

- 用 `subagent` 開**全新 session**，不要傳 `sessionID`，不要把目前對話摘要或作者的推理帶進去。
- Reviewer 是唯讀的，不要讓它修改程式碼或 commit。
- 一次一個關注點；需要多個 reviewer 時，每個都要獨立 context。
- 審查輸出原文保存到 `review-requirement.md` / `review-code.md` / `review-human.md`，不要只留摘要。
- **查證與決策分離**：reviewer 只查證與建議；fix / won't fix / clarify / follow-up 由有 context 的實作者決定。
- 每一條 finding 都要 triage。**逐條確認是否該修；承認要修的必須修完；有接受修正就發複查 review 確認修好且無新問題**（硬規則）；不修的項目要具名 waiver。
- requirement 或 preview 有實質變更時，走**複查**：新 session、輸入含前一輪 findings 原文與 triage（複查模式例外），只查證修好且無新問題；確認即結案進下一階段。
- 若 harness 自動注入 memory／AGENTS.md，要求 reviewer 忽略與本次任務、需求討論、作者推理有關的內容；無法隔離時，改用可控制 context 的 runner。

> `requirement-review` 審的是需求品質與技術評估的結案品質；技術可行性的查證動作由 `implement-preview` 負責，審查只驗證其結案可信。

## PR 規範

PR 必須包含以下五項內容（版面與寫法見 `../feature-dev/references/pr-conventions.md`；通用模板見 `references/pr-template.md`）。檢查的是內容有沒有，不是有沒有五個同名段落：

1. **需求規格**：ClickUp 連結、摘要、AC 清單（以 `requirement.md` + addendum 為準）。
2. **改了什麼**：整體說明；較大的 PR 逐 commit 列出 SHA 與說明。
3. **行為變動**：使用者可見、**API 契約**、資料／遷移、設定／權限、效能、向後相容。
4. **行為測試清單**：測試名稱、對應 AC、檔案、結果、證據；以及未自動化的缺口。
5. **合併策略**：合併順序、可能衝突的 PR／分支、衝突解法、**部署順序**、feature flag、**回滾**。

原 API 對齊階段的產出（API 契約、部署順序、rollback）**由實作 agent 在發 PR 時寫進第 3、5 段**，不再是獨立階段的 sign-off。`implement-preview` 的技術選擇與風險記錄在 `preview.md`，實作時採納並在 PR 裡交代。

另外建議補：測試證據（unit/integration/lint/typecheck 指令與結果）、風險、監控、截圖。

PR description 是活的：每次行為或測試變動都要更新，不要讓它跟 code 脫節。

## 每個 gate 的回報格式

```text
【Dev Flow】<TASK-ID> — 階段 <n>/11 <名稱>
Gate: PASS / PASS WITH RISKS / BLOCKED
產出: <路徑或連結>
未解: <需處理項目清單；沒有就寫「無」>
Waivers: <具名 waiver；沒有就寫「無」>
下一步: <載入哪個 skill、要做什麼>
```

## Definition of Done

- 所有階段的 gate 通過，或跳過理由已記錄。
- PR 五段完整（含 API 契約、部署順序、rollback），行為測試清單與證據進 PR，可自動化的測試進 repo 並通過。
- **PR 建立且行為測試通過後，才跑 `code-review` full。**
- `implement-preview` 查證深度依 guideline 完成（假設結案、契約狀態清楚）；`requirement-review` 依 guideline 判斷通過（複審 PASS／PASS WITH RISKS 即進實作）；`code-review`／`review-response` 依準則判斷通過，有修正則複查確認修好且無新問題。
- 人工 review 每條都經獨立查證、實作 agent 決定、回覆與處理。
- `pre-merge-check` 完成：合併策略、衝突、部署與回滾已確認。
- 合併後依 init 確認的項目收尾：上線確認、文件、交付文件、卡片完成、follow-up；不適用記 N/A。

## 反模式

- 沒有 spec／AC 就開始寫程式。
- 用「應該就是這樣」補規格，沒有標成假設並找人確認。
- 需求審查時把 ClickUp 原文或需求討論傳給 reviewer，失去獨立判斷。
- 跳過技術確認直接寫 code；或技術確認不跑不查，用「應該可以」當結論。
- 需求核心或高風險的假設（schema、對外 API、安全）只靠猜，把地雷留給實作階段。
- 把部署順序／API 契約留到合併前才補，而不是發 PR 時就寫。
- Code review 時把 `preview.md`／memory／PR 以外的作者推理傳給 reviewer。
- Code review 只給作者整理過的摘要，不給原始 diff。
- 在 PR 未建立或行為測試未完成時就做獨立 code review。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- reviewer 說什麼就改什麼，沒有查證。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- Reviewer 還在跑就 push，或把新功能／重構混進修正，用複查帶過。
- 只剩 minor／nit 還一輪一輪開複查。
- 只對 AC 寫測試，沒有為改動的元件／函式／模組補測試，也沒照 repo 的測試慣例補齊。
- 在 `pre-merge-check` 重做逐行 code review，而不是用 `code-review`。
- 把 `pre-merge-check` 當成可選而跳過 merge readiness。
- 為了讓測試過而改產品行為，或把失敗測試 skip 掉。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者、另寫 addendum。
- PR 很大、沒有逐 commit 說明，卻要求別人 review。
- 合併前才發現 migration 順序或 feature flag 有問題。
- 合併後文件有變動卻不更新、不關任務、不追 follow-up。
