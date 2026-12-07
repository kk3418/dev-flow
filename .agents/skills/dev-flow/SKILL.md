---
name: dev-flow
description: "開發流程總控：Initial 初始化、需求確認、API 對齊、規劃與 plan-review、實作、Playwright E2E、PR＋E2E 後的 code-review、人工 review 查證與決策、合併前檢查、合併後文件。用於開始或接續 feature/bugfix 任務；會依階段載入對應 skill 並執行 gate。"
---

# Dev Flow

## 這個 skill 在做什麼

把開發流程變成一條有 gate 的狀態機。每個階段都有：

- **進入條件**：前一個 gate 通過，或已記錄跳過理由。
- **產出**：可被下一個階段或獨立 reviewer 使用的工件。
- **通過條件**：依各階段的判斷準則判斷；流程治理（waiver、sign-off、複查）維持硬規則。

這個 skill 是總控。實際執行時，用 `skill` 工具載入對應的 stage skill，照它的步驟做，不要只憑這張表跳過細節。

## 流程總表

| # | 階段 | Skill ID | 進入條件 | 通過條件（gate） |
| --- | --- | --- | --- | --- |
| 0 | Initial | `initial` | 收到任務 | Task ID、repo、branch、工具、code review engine 已確認 |
| 1 | 需求確認 | `requirement-check` | Initial gate 通過 | 依準則判斷通過；spec 與 AC 有編號；矛盾已解或有具名決策 |
| 2 | 前後端對齊 | `api-alignment` | 有跨端／API／事件契約變更 | 依準則判斷通過；契約、部署順序、相容性、回滾已確認並 sign-off（sign-off 為硬性必要條件） |
| 3 | 規劃 | `impl-plan` + `plan-review` | 需求 gate 通過 | 實作＋測試計劃完成；`plan-review` 依 guideline 判斷通過（PASS 或 PASS WITH RISKS） |
| 4 | 實際開發 | `feature-dev` | 計劃 gate 通過 | 依準則判斷通過；實作、AC 測試、PR 五段完成 |
| 5 | 測試 | `e2e-verify` | PR 可執行、本機環境可用 | agent 在本機自動跑 E2E；測試進 repo 且通過；清單與證據進 PR（CI 選用） |
| 6 | Code review | `code-review`（full） | PR 已建立且 E2E 全部跑完 | 依準則判斷通過；有修正則複查確認修好且無新問題；findings 已 triage |
| 7 | 他人 review | `review-response` + `code-review`（comments） | Code review triage 完成，有 review comments | 依準則判斷通過；每條經獨立查證、主 agent 決定、回覆、處理；有修正則複查確認 |
| 8 | 合併前 | `pre-merge-check` + `code-review`（full，選用） | 準備合併 | Merge readiness 完成；若有跑 pre-merge code review，無新 blocker；合併策略、部署、rollback 已寫 |
| 9 | 合併後 | `post-merge-docs` | 已合併 | 文件更新、部署驗證、任務關閉、follow-up 建票 |

### 跳過規則

- 階段 2 可跳過：沒有 API／事件／共用契約變更，且沒有其他團隊依賴。必須在 `state.md` 寫「跳過理由 + 誰確認」。
- 階段 8 不可跳過：每個 PR 合併前都要做 merge readiness 檢查（衝突、合併順序、部署、rollback、PR 完整性）。小且低風險的變更可以做輕量檢查，但不能完全跳過。
- 階段 8 的「新一輪 code review」是選用，由使用者決定要不要跑；若跳過，在 `state.md` 記錄理由，並以階段 6 的 code review 為準。
- 其他階段不得跳過。若真的不適用，記為 `N/A` 並寫理由，不要假裝 PASS。

## Stage 0：Initial

載入 `initial` skill，照它的步驟完成 bootstrap：

- 確認 ClickUp task ID／URL、repo、base branch、目前 branch、協作者、部署單位、deadline。
- 解析環境工具與預設 code review engine，寫進 `config.md`。
- 確認 plan-review 的專案 memory 來源，排除本次需求內容。
- 建立 `.dev-flow/<TASK-ID>/state.md` 與 `config.md`。

`initial` 的 gate 通過後，才進入需求階段。不要在這裡做需求分析；那是 `requirement-check` 的工作。

建立工作區：

```text
.dev-flow/<TASK-ID>/
├── state.md
├── config.md
├── requirement.md
├── requirement-addendum.md（僅在需要補需求時建立；標示新增字句，不改 requirement.md）
├── api.md
├── plan.md
├── review-plan.md
├── review-code.md
├── e2e.md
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
- Code review engine: <skill-id | builtin>
- 目前階段: <0-9> <名稱>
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
| 1 需求確認 | 需求分析 agent | `requirement-check` 的 Gate 段 |
| 2 API 對齊 | 對齊 agent | `api-alignment` 的 Gate 段 |
| 3 規劃 | plan-review agent | `plan-review` 的 Block 判斷準則 |
| 4 實作 | 實作 agent | `feature-dev` 的 Gate 段 |
| 5 E2E | （事實性，見下） | — |
| 6/7 review 鏈 | 實作 agent（reviewer 只查證與建議） | `code-review`／`review-response` 的 Gate 段 |
| 8 合併前 | （事實性，見下） | — |
| 9 合併後 | （事實性，見下） | — |

| 結論 | 條件 | 動作 |
| --- | --- | --- |
| `PASS` | 依準則判斷可以進下一階段 | 進入下一階段 |
| `PASS WITH RISKS` | 依準則判斷可以進，但有要留意的風險；記錄風險與處理方式 | 記錄後進入下一階段 |
| `BLOCKED` | 依準則判斷不能進 | 停在原階段，回報並要求決策 |

**第二層—流程治理（硬規則，不隨判斷改變）**：

- **逐條確認**：review findings 逐條確認是否該修；承認要修的必須修完。
- **複查**：有接受修正時，修完後發一輪複查 review（新 session、查證修好與無新問題）→ 確認即 PASS。
- **Waiver 格式**：誰同意、同意什麼、為什麼、何時到期；沒有具名 waiver 的項目不算處理完。
- **Sign-off gate**（需求、API、合併）不能由實作者自己宣告通過。
- **跳過規則**：階段 2 可跳過需記錄；階段 8 不可跳過；其他階段不得跳過（不適用記 `N/A` + 理由）。
- **事實性階段**（0、5、8、9）的條件是可驗證的事實（檔案存在、測試通過、部署確認），過就是過、不過就是不過，不走準則判斷。
- **不能靠改定義通過 gate**。如果準則太嚴或太鬆，先改流程並記錄，不要事後硬拗結論。

## 回溯規則

後面階段發現在前面階段就存在的問題，回到最早受影響的階段，不要在地端硬補。

| 發現 | 回到 | 重跑 |
| --- | --- | --- |
| 需求缺漏、AC 不可驗收、需求矛盾 | 1 需求確認（**先停下詢問使用者**；確認後只另寫 `requirement-addendum.md` 補充並標示新增字句，不改寫 `requirement.md`） | 1 → 2（若契約受影響）→ 3 → 4 → 5 → 6 |
| API 契約不相容、欄位語意不清、部署順序錯誤 | 2 API 對齊 | 2 → 3 → 4 → 5 → 6 |
| 計劃的設計無法滿足 AC、遷移／回滾有缺陷 | 1 或 2（依根因） | 受影響階段 → 3 → 4 → 5 → 6 |
| 實作時發現計劃不可行 | 3 規劃 | 3（設計有變則先回 1/2）→ 4 → 5 → 6 |
| `plan-review` 發現計劃對 codebase 的假設錯誤 | 3 規劃 | 3（設計有變則先回 1/2）→ 4 → 5 → 6 |
| `code-review` 發現 spec 解讀錯誤 | 1 需求確認 | 1 → 2 → 3 → 4 → 5 → 6 |

回溯後：

1. 更新受影響的工件（api / plan；需求變更以 `requirement-addendum.md` 記錄）。
2. 在 `state.md` 記錄「為什麼回頭、改了什麼」。
3. 重跑所有下游 gate。
4. 計劃有實質變更時，由審查 agent **複審**：確認前一輪 findings 確實修好即 PASS（含 PASS WITH RISKS），**直接進入實作，不再發一輪完整 plan-review**（見 `plan-review` 的複審規則）。PASS WITH RISKS 可由主 agent／規劃 agent 自行判斷是否再跑一輪。

## 獨立審查規則

計劃審查與 code review 是兩個獨立 skill，各有不同的 context 隔離規則。詳細協定見 `references/independent-review.md`。

| 審查 | Skill | 時機 | 可以讀 | 不要讀 |
| --- | --- | --- | --- | --- |
| 計劃審查 | `plan-review` | 規劃 gate 前 | `plan.md`、repo code、專案文件、專案 memory | `requirement.md`／`api.md`、ClickUp、spec／AC 原文、需求討論、作者推理、先前 review |
| Code review | `code-review`（full） | PR＋E2E 完成後、合併前 | PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `plan.md`、memory、PR 以外的作者推理、先前 review 結論／triage |
| Comment 查證 | `code-review`（comments） | 人工 review 後 | 人工 comments、PR／diff、PR 附帶文件、需求卡、repo code、測試／CI 證據 | `plan.md`、memory、PR 以外的作者推理、實作方先前的回覆／triage |

**Code review 的觸發時機**：PR 已建立且 E2E 全部跑完後，才載入 `code-review`（full）。不要在 PR 未建立或 E2E 未完成時跑獨立 code review。

核心規則：

- 用 `subagent` 開**全新 session**，不要傳 `sessionID`，不要把目前對話摘要或作者的推理帶進去。
- Reviewer 是唯讀的，不要讓它修改程式碼或 commit。
- 一次一個關注點；需要多個 reviewer 時，每個都要獨立 context。
- 審查輸出原文保存到 `review-plan.md` / `review-code.md` / `review-human.md` / `review-merge.md`，不要只留摘要。
- **查證與決策分離**：reviewer 只查證與建議；fix / won't fix / clarify / follow-up 由有 context 的實作者決定。
- 每一條 finding 都要 triage。**逐條確認是否該修；承認要修的必須修完；有接受修正就發複查 review 確認修好且無新問題**（硬規則）；不修的項目要具名 waiver。
- 修正後若設計或 code 有實質變更：一律走**複查**——新 reviewer session，輸入含前一輪 findings 原文與 triage，只查證修好且沒帶入新問題；確認即結案進下一階段，不重跑一輪完整審查（plan 的複審、code review 的複查分別見各 skill）。
- 若 harness 自動注入 memory／AGENTS.md，要求 reviewer 忽略與本次任務、計劃、作者推理有關的內容；無法隔離時，改用可控制 context 的 runner。

> `plan-review` 不是需求覆蓋率審查。Reviewer 看不到原始 AC；若 reviewer 要求規格，記成「計劃不夠自包含」的 finding，不要把規格傳過去。

## PR 規範

PR 必須包含以下五段（完整模板見 `references/pr-template.md`）：

1. **需求規格**：ClickUp 連結、摘要、AC 清單。
2. **改了什麼**：整體說明；較大的 PR 逐 commit 列出 SHA 與說明。
3. **行為變動**：使用者可見、API、資料／遷移、設定／權限、效能、向後相容。
4. **E2E 測試清單**：測試名稱、對應 AC、檔案、結果、證據；以及未自動化的缺口。
5. **合併策略**：合併順序、可能衝突的 PR／分支、衝突解法、部署順序、feature flag、回滾。

另外建議補：測試證據（unit/integration/lint/typecheck 指令與結果）、風險、監控、截圖。

PR description 是活的：每次行為或測試變動都要更新，不要讓它跟 code 脫節。

## 每個 gate 的回報格式

```text
【Dev Flow】<TASK-ID> — 階段 <n>/9 <名稱>
Gate: PASS / PASS WITH RISKS / BLOCKED
產出: <路徑或連結>
未解: <blocker/major 清單；沒有就寫「無」>
Waivers: <具名 waiver；沒有就寫「無」>
下一步: <載入哪個 skill、要做什麼>
```

## Definition of Done

- 所有階段的 gate 通過，或跳過理由已記錄。
- PR 五段完整，E2E 測試已進 repo 並通過。
- **PR 建立且 E2E 通過後，才跑 `code-review` full。**
- `plan-review` 依 guideline 判斷通過（複審 PASS／PASS WITH RISKS 即進實作）；`code-review`／`review-response` 依準則判斷通過，有修正則複查確認修好且無新問題。
- 人工 review 每條都經獨立查證、主 agent／實作 agent 決定、回覆與處理。
- `pre-merge-check` 完成：合併策略、衝突、部署與回滾已確認；pre-merge code review 若有跑，findings 已 triage；沒跑則已記錄理由。
- 合併後文件更新、ClickUp 任務關閉、follow-up 已建票。

## 反模式

- 沒有 spec／AC 就開始寫程式。
- 用「應該就是這樣」補規格，沒有標成假設並找人確認。
- 計劃審查時把規格或需求討論傳給 reviewer，失去需求冷讀效果。
- Code review 時把 plan／memory／PR 以外的作者推理傳給 reviewer。
- Code review 只給作者整理過的摘要，不給原始 diff。
- 在 PR 未建立或 E2E 未完成時就做獨立 code review。
- 讓 reviewer 決定要不要修，實作者沒有自己 triage。
- reviewer 說什麼就改什麼，沒有查證。
- 在 `pre-merge-check` 重做逐行 code review，而不是用 `code-review`。
- 把 `pre-merge-check` 當成可選而跳過 merge readiness。
- 使用者沒要求就自動跑第二次（pre-merge）code review。
- 為了讓測試過而改產品行為，或把失敗測試 skip 掉。
- PR 很大、沒有逐 commit 說明，卻要求別人 review。
- 合併前才發現 migration 順序或 feature flag 有問題。
- 合併後不更新文件、不關任務、不追 follow-up。
