---
name: dev-flow
description: "開發流程總控：Initial 初始化、需求確認、技術確認與需求審查（implement-preview，查證深度依 guideline 判斷）、實作與撰寫測試（feature-dev）、行為測試（behavior-verify）、PR＋行為測試後的 self-review、他人 review 查證與回覆、合併與收尾（merge，由使用者同意觸發）。用於開始或接續 feature/bugfix 任務；會依階段載入對應 skill 並執行 gate。"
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
| 2 | 技術確認與需求審查 | `implement-preview` | 需求確認 gate 通過 | 由全新 session 的 subagent 執行，與主 agent／需求作者的 context 隔離；查證深度依 guideline 自行判斷（高風險區查深、沿用既有模式查淺）；假設逐條結案；需求以程式碼熱讀審查（明確、覆蓋、可驗收、與現狀一致）且 findings 由主 agent triage；契約狀態清楚（已對齊／待確認／N/A） |
| 3 | 實際開發 | `feature-dev` | 技術確認 gate 通過 | 依準則判斷通過；spec＋repo 慣例＋lint；PR 五段（含 API 契約與部署順序）完成 |
| 4 | 撰寫測試 | `feature-dev`（同階段 3） | 開發 gate 通過 | AC＋改動的元件／函式／模組都有測試；unit test 保護共用函式與行為測試同等重要；`config.md` 的 repo 測試慣例逐項補齊 |
| 5 | 行為測試 | `behavior-verify` | PR 可執行、環境可起 | DB＋後端（＋前端）完整起來逐條測 AC；可自動化的測試進 repo 且本機通過；清單與證據進 PR（CI 選用） |
| 6 | Self-review | `self-review`（full） | PR 已建立且行為測試全部跑完 | 依準則判斷通過；findings 已 triage；有修正則複查確認修好且無新問題 |
| 7 | 他人 review | `review-response` + `self-review`（comments） | Self-review triage 完成，有 review comments | 每條意見經獨立查證、實作 agent 逐條決定 |
| 8 | 回覆審查 | `review-response`（同階段 7） | 決定完成 | PR 每條留言已回覆並 push；有修正則複查確認；修正後重跑受影響測試 |
| 9 | 合併 | `merge` | PR 無阻斷問題且**使用者同意**（合併是 sign-off） | 衝突已解、全套測試綠、已合併；PR 描述與最終 diff 一致（無實質變動可免）；收尾依 init 確認（上線確認、文件、交付文件、卡片完成、follow-up），不適用記 N/A |

### 跳過規則

每個階段預設都要做；判斷不值得做時可以跳過，**但要記錄理由**。所有階段同一套規則：

- 判斷原則：**跳過這個階段，出錯時的代價多大、多晚才會被發現**。代價小又很快會被下一階段接住的（例：改文案或單一設定值、沿用既有模式、沒有新依賴、不碰契約或 schema → 階段 2 可跳過；沒有可觀察的行為變化 → 階段 5 可跳過）可以跳；改動碰到資料、權限、對外契約、共用元件，或沒人會在後面補看的，不要跳。
- 跳過時在 `state.md` 的 Waivers 記：哪個階段、理由、跳過後由誰／哪個階段接住風險。Gate 欄寫 `SKIPPED`，不要寫成 `PASS`。
- 只跳階段的一部分（例：做技術確認但不做需求審查、行為測試只測部分 AC）也一樣記。
- 跳過理由要讓 PR 的讀者看得到：影響驗證範圍的寫進 PR 的「已知缺口」或「未測」。
- 跳過的是「做不做這個階段」，不是階段裡的硬規則：做了 self-review 就要守隔離；**合併一律要使用者同意**，這是 sign-off，不屬於可跳過的範圍。

## Stage 0：Initial

載入 `initial` skill，照它的步驟完成 bootstrap：

- 確認 ClickUp task ID／URL、repo、base branch、目前 branch、協作者、部署單位、deadline。
- 解析環境工具（含 DB／後端／前端的啟動指令）、repo 測試慣例，寫進 `config.md`。
- 確認 implement-preview 查證 subagent 的專案 memory 來源，排除需求討論過程與作者推理。
- 建立 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`。

`initial` 的 gate 通過後，才進入需求階段。不要在這裡做需求分析；那是 `requirement-check` 的工作。

建立工作區：

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md（需求與驗收條件；後續補充寫在同檔的「需求補充」節，不改原文）
├── preview.md
├── review-self.md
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
- 目前階段: <0-9> <名稱>
- Gate: PASS / PASS WITH RISKS / BLOCKED / SKIPPED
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
| 2 技術確認與需求審查 | 隔離 subagent（查證與審查）＋主 agent（triage findings、gate） | `implement-preview` 的 Gate 段 |
| 3/4 實作與撰寫測試 | 實作 agent | `feature-dev` 的 Gate 段 |
| 6/7/8 review 鏈 | 實作 agent（reviewer 只查證與建議） | `self-review`／`review-response` 的 Gate 段 |
| 0/5/9 | （事實性，見下） | — |

| 結論 | 條件 | 動作 |
| --- | --- | --- |
| `PASS` | 依準則判斷可以進下一階段 | 進入下一階段 |
| `PASS WITH RISKS` | 依準則判斷可以進，但有要留意的風險；記錄風險與處理方式 | 記錄後進入下一階段 |
| `BLOCKED` | 依準則判斷不能進 | 停在原階段，回報並要求決策 |

**第二層—流程治理（硬規則，不隨判斷改變）**：

- **逐條確認**：review findings 逐條確認是否該修；承認要修的必須修完。
- **複查**：有接受修正時，修完後發一輪複查 review（新 session、輸入含前一輪 findings 原文與 triage，只查證修好與無新問題）→ 確認即 PASS。Self-review 的複查最多 2 輪；只剩 minor／nit 且不改產品行為時，修完附還原驗證即結案（收斂規則見 `self-review` 與 `review-response`）。
- **審查期間凍結**：reviewer 跑完前不 push、不改 PR description；非修正的改動不能用複查帶過，要另跑 full review。
- **Waiver 格式**：誰同意、同意什麼、為什麼、何時到期；沒有具名 waiver 的項目不算處理完。
- **Sign-off gate**：sign-off 類的確認不能由實作者自己宣告通過。
- **跳過規則**：所有階段都可依代價判斷跳過，但要在 `state.md` 的 Waivers 記理由，Gate 記 `SKIPPED`；合併仍須使用者同意。
- **不得改寫需求原文**：需求補充一律寫進 `requirement.md` 的「需求補充」節；超出原需求目的的是 out of scope，不進補充；需要改原文時停下詢問使用者。
- **事實性階段**（0、5、9）的條件是可驗證的事實（檔案存在、測試通過、部署確認），過就是過、不過就是不過，不走準則判斷；階段 9 另有使用者同意的 sign-off 前提。
- **不能靠改定義通過 gate**。如果準則太嚴或太鬆，先改流程並記錄，不要事後硬拗結論。

## 回溯規則

後面階段發現在前面階段就存在的問題，回到最早受影響的階段，不要在地端硬補。

| 發現 | 回到 | 重跑 |
| --- | --- | --- |
| 需求缺漏、AC 不可驗收、需求矛盾 | 1 需求確認（**先停下詢問使用者**；確認後寫進 `requirement.md` 的「需求補充」節，不改寫原文） | 2 → 3 → 4 → 5 → 6（依序重跑下游 gate） |
| 需求技術上矛盾／不可行（`implement-preview` 發現） | 1 需求確認（停下詢問＋需求補充） | 2 → 3 → 4 → 5 → 6 |
| 技術評估的假設結案無證據、技術選擇與需求相衝突 | 2 技術確認（複查模式：補查證、改技術選擇） | 2 → 3 → 4 → 5 → 6 |
| 實作時發現技術評估不可行 | 2 技術確認 | 2 → 3 → 4 → 5 → 6 |
| `self-review` 發現 spec 解讀錯誤 | 1 需求確認 | 1 → 2 → 3 → 4 → 5 → 6 |

回溯後：

1. 更新受影響的工件（requirement 以需求補充記錄；preview 更新評估）。
2. 在 `state.md` 記錄「為什麼回頭、改了什麼」。
3. 重跑所有下游 gate。
4. requirement 或 preview 有實質變更時，走**複查**：查證 agent 只驗證前一輪 findings 確實修好即 PASS（含 PASS WITH RISKS），直接進下一階段，不重跑一輪完整評估（見 `implement-preview` 的複查模式）。PASS WITH RISKS 可由主 agent 自行判斷是否再跑一輪。

## 獨立審查規則

獨立審查的核心在 `self-review`；需求審查併入 `implement-preview` 的程式碼熱讀。各審查的隔離規則、嚴重度、複查與收斂機制定義在**各自的 skill 內**，沒有另一份共用文件。

| 審查 | Skill | 時機 | 可以讀 | 不要讀 |
| --- | --- | --- | --- | --- |
| Self-review | `self-review`（full） | PR＋行為測試完成後、合併前 | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、先前 review 結論／triage |
| Comment 查證 | `self-review`（comments） | 他人 review 後 | 他人 review comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `preview.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

**Self-review 的觸發時機**：PR 已建立且行為測試全部跑完後，才載入 `self-review`（full）。不要在 PR 未建立或行為測試未完成時跑獨立 self-review。

需求審查的 context 規則（`implement-preview` 內執行）：查證與需求審查**一律由全新 session 的 subagent 執行**，與主 agent／需求作者的 context 隔離；審查依據是 `requirement.md`（含需求補充） 與 repo code，不是 ClickUp 原文或需求討論，不要把 ClickUp 原文或討論摘要傳給 subagent。findings 由主 agent triage（查證與決策分離）。

核心規則：

- 獨立 reviewer 用 `subagent` 開**全新 session**，不要傳 `sessionID`，不要把目前對話摘要或作者的推理帶進去。
- Reviewer 是唯讀的，不要讓它修改程式碼或 commit。
- 一次一個關注點；需要多個 reviewer 時，每個都要獨立 context。
- 審查輸出原文保存到 `review-self.md` / `review-human.md`，不要只留摘要。
- **查證與決策分離**：reviewer 只查證與建議；fix / won't fix / clarify / follow-up 由有 context 的實作者決定。
- 每一條 finding 都要 triage。**逐條確認是否該修；承認要修的必須修完；有接受修正就發複查 review 確認修好且無新問題**（硬規則）；不修的項目要具名 waiver。
- 若 harness 自動注入 memory／AGENTS.md，要求 reviewer 忽略與本次任務、需求討論、作者推理有關的內容；無法隔離時，改用可控制 context 的 runner。

> `implement-preview` 的需求審查驗證需求品質與現狀一致；self-review 驗證實作正確性。兩者 guideline 不同、時機不同，不要互相取代。

## PR 規範

PR 必須包含以下五項內容（版面與寫法統一見 `../feature-dev/references/pr-conventions.md`，段落怎麼對應見該檔的對照表）。檢查的是內容有沒有，不是有沒有五個同名段落：

1. **需求規格**：ClickUp 連結、摘要、AC 清單（以 `requirement.md`（含需求補充） 為準）。
2. **改了什麼**：整體說明；較大的 PR 逐 commit 列出 SHA 與說明。
3. **行為變動**：使用者可見、**API 契約**、資料／遷移、設定／權限、效能、向後相容。
4. **行為測試清單**：驗證過的情境與結果、未自動化的缺口（照 PR 慣例列在手測清單；AC 對應與證據路徑留在 `behavior.md`）。
5. **合併策略**：合併順序、可能衝突的 PR／分支、衝突解法、**部署順序**、feature flag、**回滾**。

原 API 對齊階段的產出（API 契約、部署順序、rollback）**由實作 agent 在發 PR 時寫進第 3、5 段**，不再是獨立階段的 sign-off。`implement-preview` 的技術選擇與風險記錄在 `preview.md`，實作時採納並在 PR 裡交代。

另外建議補：測試證據（unit/integration/lint/typecheck 指令與結果）、風險、監控、截圖。

PR description 是活的：每次行為或測試變動都要更新，不要讓它跟 code 脫節。

## 每個 gate 的回報格式

```text
【Dev Flow】<TASK-ID> — 階段 <n>/9 <名稱>
Gate: PASS / PASS WITH RISKS / BLOCKED
產出: <路徑或連結>
未解: <需處理項目清單；沒有就寫「無」>
Waivers: <具名 waiver；沒有就寫「無」>
下一步: <載入哪個 skill、要做什麼>
```

## Definition of Done

- 所有階段的 gate 通過，或跳過理由已記錄。
- PR 五段完整（含 API 契約、部署順序、rollback），行為測試清單與證據進 PR，可自動化的測試進 repo 並通過。
- **PR 建立且行為測試通過後，才跑 `self-review` full。**
- `implement-preview` 完成技術評估與需求審查：假設結案、需求 findings 已 triage（需求明確、覆蓋、可驗收、與現狀一致）、契約狀態清楚。
- `self-review`／`review-response` 依準則判斷通過，有修正則複查確認修好且無新問題。
- 他人 review 每條都經獨立查證、實作 agent 決定、回覆與處理。
- `merge` 完成：衝突已解、全套測試綠、使用者同意後合併、PR 描述與最終 diff 一致；收尾依 init 確認（上線確認、文件、交付文件、卡片完成、follow-up）或記 N/A。

## 反模式

- 沒有 spec／AC 就開始寫程式。
- 用「應該就是這樣」補規格，沒有標成假設並找人確認。
- 跳過階段卻沒記理由，或把跳過記成 `PASS`；技術確認不跑不查，用「應該可以」當結論。
- 需求核心或高風險的假設（schema、對外 API、安全）只靠猜，把地雷留給實作階段。
- 需求審查只在文件層面互讀，沒有對照程式碼驗證需求與現狀一致。
- 把部署順序／API 契約留到合併前才補，而不是發 PR 時就寫。
- Self-review 時把 `preview.md`／memory／PR 以外的作者推理傳給 reviewer。
- Self-review 只給作者整理過的摘要，不給原始 diff。
- 在 PR 未建立或行為測試未完成時就做獨立 self-review。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- reviewer 說什麼就改什麼，沒有查證。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- Reviewer 還在跑就 push，或把新功能／重構混進修正，用複查帶過。
- 只剩 minor／nit 還一輪一輪開複查。
- 只對 AC 寫測試，沒有為改動的元件／函式／模組補測試，也沒照 repo 的測試慣例補齊。
- 在 `merge` 重做逐行 self-review；正確性由階段 6 的 `self-review` 把關。
- 使用者沒同意就合併，或沒做衝突檢查與全套測試就合併。
- 為了讓測試過而改產品行為，或把失敗測試 skip 掉。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者、寫進「需求補充」節。
- PR 很大、沒有逐 commit 說明，卻要求別人 review。
- 合併前才發現 migration 順序或 feature flag 有問題。
- 合併後該收的沒收：文件有變動不更新、卡片不關、follow-up 不追；或項目不適用卻假裝做了。
