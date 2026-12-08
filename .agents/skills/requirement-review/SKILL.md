---
name: requirement-review
description: "獨立需求與技術評估審查：用全新 context 的 subagent，在技術確認（implement-preview）完成後，一起審 requirement.md（含 addendum）與 preview.md；讀 repo 程式碼、專案文件與專案 memory，不讀 ClickUp 原文、需求討論、各階段 agent 的推理與先前 review。block 依 guideline 由 reviewer 自行判斷；修正後複審 PASS 即直接進實作。需求規劃檢查階段使用。"
---

# Requirement Review

## 這個 skill 在做什麼

在**技術確認（`implement-preview`）完成之後、進實作之前**，用一個**對需求討論與技術取捨冷讀、對程式碼熱讀**的獨立 reviewer，一起審查 `requirement.md`（含 addendum）與 `preview.md`。

- **討論與取捨冷讀**：不給 ClickUp 原文、需求討論過程、`requirement-check`／`implement-preview` agent 的推理與取捨。reviewer 只看兩份產出，獨立判斷品質，不被過程與立場說服。
- **程式碼熱讀**：可以讀 repo、專案文件、專案 memory，驗證需求描述與現狀一致、preview 的假設結案有證據。

審兩個面向：

- **需求品質**：明確、自包含、可驗收、覆蓋完整、與現狀一致。
- **評估一致**：preview 的技術選擇與假設結案是否站得住、與需求相容、沒有偷改範圍。

> 嚴重度定義、triage 格式與共用規則見 `../dev-flow/references/independent-review.md`。

## Block 判斷準則

要不要 block 由 reviewer **依以下 guideline 自行判斷**，不是數 blocker／major 的數量，也沒有「全部修正才能過」的硬性規則：

1. **需求明確**：沒看過 ClickUp／需求討論的人能理解要做什麼——問題、目標、使用者、範圍（in／out scope）、non-goals、名詞定義、假設都寫清楚。
2. **覆蓋完整**：spec 與 AC 要覆蓋 requirement 的所有情況——每個 R 至少一個 AC、沒有孤兒 AC、有 negative case 與邊界、沒有偷偷新增的行為、AC 沒有互相矛盾。
3. **評估一致**：preview 的技術選擇沒有偷改需求範圍；假設清單逐條結案且證據是真實的查證結果（不是「應該可以」）；技術選擇與 AC 相容；契約狀態清楚（已對齊／待確認／N/A），核心行為不被契約問題卡死；風險有緩解與負責人。
4. **不回頭改需求**：reviewer 不直接修改 `requirement.md`／`requirement-addendum.md`／`preview.md`／ClickUp 原始需求；問題記 findings，由有 context 的 agent triage。判斷需要**改寫需求原文**才能解決時，**停下詢問使用者**，只能另寫 `requirement-addendum.md` 並標示新增的字句。
5. **修復確認**：複審時要確認前一輪提的修改有確實修好，不是只看「文件有改」。
6. **複審通過即結案**：修改後由審查 agent 確認 PASS 即直接進入實作階段（`feature-dev`），不再發一輪 `requirement-review`。PASS WITH RISKS 也算通過，但主 agent 可自行判斷是否再執行一輪新的 requirement-review。

## 團隊設定

- **Reviewer agent**：`general`（唯讀；若團隊有專用 review agent，替換此值）
- **專案 memory 來源**：以 `config.md` 的 `requirement_review.memory_sources` 為準（未設定時使用 repo 的 README／docs／AGENTS.md）
- **輸出位置**：`.dev-flow/<TASK-ID>/review-requirement.md`

## 輸入

### 可以給

- `.dev-flow/<TASK-ID>/requirement.md` 與 `requirement-addendum.md`（若有）
- `.dev-flow/<TASK-ID>/preview.md`（技術評估、假設結案清單、契約對齊狀態、風險）
- repo 程式碼（唯讀）
- 專案文件：README、`docs/`、ADR、API doc、runbook、架構圖、conventions
- 專案 memory：架構決策、known pitfalls、慣例、過去事故（排除需求討論過程與作者推理）

### 絕對不要給

- ClickUp 原文／連結、需求討論紀錄、comment 串
- `requirement-check`／`implement-preview` agent 在 conversation 裡的推理、取捨、辯解
- 先前的 review 結論或 triage（複審模式除外，見步驟 5）
- 本次任務的 review log

> **Memory 衛生**：若 memory 或專案文件混有本次需求的討論過程／作者推理，先排除那些條目，或改用一份只含專案知識的摘要。requirement.md 與 preview.md 是審查標的，可以給。

## 步驟 1：確認文件版本

- 確認 `requirement.md`（+ addendum）與 `preview.md` 都是最新版，且技術確認已完成（查證深度依 `implement-preview` 的 guideline，由 agent 自行判斷）。
- 記下檔案 hash，放進 review log。

## 步驟 2：建立 review packet

```text
- Requirement: .dev-flow/<TASK-ID>/requirement.md（版本：<hash>）+ addendum（若有）
- Preview: .dev-flow/<TASK-ID>/preview.md（版本：<hash>）
- Repo: <path>（base branch: <branch>）
- 專案文件: <路徑清單>
- 專案 memory: <來源；已排除需求討論與作者推理>
```

不要把 ClickUp 原文、需求討論、作者推理放進 packet。

## 步驟 3：開獨立 reviewer

用 `subagent`：

- **全新 session**，不要傳 `sessionID`。
- 優先使用唯讀 agent；若用 general agent，prompt 明確禁止 Write／Edit／commit。
- 一次只開一個 reviewer；需要第二個關注點時，另開獨立 session。

### Reviewer prompt

```text
你是獨立需求與技術評估審查者。你對本次需求的討論過程與技術取捨是冷讀的：
你不會看到 ClickUp 原文、需求討論紀錄、或各階段 agent 的推理。
你只會看到：

- Requirement Brief（requirement.md）與 addendum（若有）
- 技術評估（preview.md：技術選擇、假設結案清單、契約對齊狀態、風險）
- repo 程式碼（唯讀）
- 專案文件（README、docs、ADR、API doc、runbook）
- 專案 memory（架構決策、慣例、known pitfalls；已排除本次需求的討論與推理）

請不要要求提供 ClickUp 或需求討論；若需求文件 context 不足，視為需求文件的缺陷。

你的任務分兩段。用 code 驗證需求描述與現狀一致、preview 的查證結果可信。

A. 需求品質

1. 需求明確（自包含）
   - 沒看過 ClickUp 的人能否理解問題、目標、使用者？
   - 範圍（in/out scope）、non-goals、邊界是否寫清楚？
   - 名詞是否定義？假設是否標示？

2. AC 品質
   - 每個 AC 是否可觀察、可測試、沒有實作細節？
   - Given/When/Then（或明確 checklist）是否完整？
   - 有 negative case、邊界、錯誤狀態嗎？

3. 覆蓋完整
   - 每個 R 是否至少一個 AC？有沒有孤兒 AC？
   - spec 描述的行為是否都有 AC？有沒有 AC 偷偷新增 spec 沒有的行為？

4. 一致性
   - AC 之間有沒有矛盾？
   - 需求描述與現有功能／資料／流程是否一致（用 code 驗證）？

B. 評估一致

5. preview 的假設結案
   - 假設清單是否逐條有結局（成立／不成立／有風險）？證據是查證結果還是「應該可以」？
   - 用 code 抽查幾條關鍵假設：結案結論是否可信？
   - 有沒有明顯漏掉的相依、環境限制？

6. 技術選擇與需求相容
   - 技術選擇有沒有偷改需求範圍或 non-goals？
   - 技術選擇是否讓某個 AC 不可驗收或被繞過？
   - 契約狀態是否清楚（已對齊／待確認／N/A）？核心行為有沒有被契約問題卡死？
   - 風險是否都有緩解與負責人？

若你判斷問題需要改寫需求原文才能解決，標記為「需停下詢問使用者（改原文走 addendum）」，
不要建議直接修改 requirement.md。

輸出格式：

| # | 嚴重度 | 段落（A／B） | 章節 | 問題 | 證據（檔案:行／文件） | 為什麼重要 | 建議 |
| --- | --- | --- | --- | --- | --- | --- | --- |

嚴重度：blocker / major / minor / nit

只回報有證據的問題；不確定就標成「需要確認」，不要猜。
最後給結論：PASS / PASS WITH RISKS / BLOCKED。
結論由你依「Block 判斷準則」（見 requirement-review skill）自行判斷，不是數 blocker／major 的數量；
BLOCKED 時寫清楚是哪條準則、為什麼不能進實作。
不要修改任何檔案、不要 commit。
```

## 步驟 4：保存與 triage

- 把 reviewer 原文**原封不動**存到 `.dev-flow/<TASK-ID>/review-requirement.md`。
- 由**有 context 的主 agent**（做過 requirement-check 與 implement-preview）逐條 triage，不要讓 reviewer 自己決定要不要改。
- Triage 表格：

```markdown
| # | 嚴重度 | 段落 | 問題 | 查證（對照 ClickUp／code／文件） | 決定 | 理由 | 動作 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | major | A | AC-3 缺 timeout 情境 | 對照 spec 與同類功能 | Fix | 覆蓋缺漏 | 更新 requirement / addendum |
| 2 | major | B | 假設 A-2 沒有查證證據 | 查 preview 紀錄 | Fix | 結案無證據 | 回 implement-preview 補查證 |
```

決策：Fix／Won't fix／Clarify／Follow-up（同 `independent-review.md` 的定義）。

規則：

- Reviewer 可能誤解 codebase 或 ClickUp 意圖；用證據反駁，不要只說「我覺得不會」。
- **硬規則**：不得直接改寫 `requirement.md` 原文；需要補充一律走 `requirement-addendum.md` 並標示新增字句；需要改原文時停下詢問使用者（準則 4）。
- B 段（評估一致）的 fix 動作多落在 `implement-preview`（補查證、改技術選擇、契約補對齊），不是改需求文件。
- 不要因為 reviewer 說了就全改；每一條都要查證。

## 步驟 5：修正、複審與回到前面的階段

### 修正後的複審（不另發完整 requirement-review）

Triage 完成、工件更新後，把以下交給審查 agent 做複審：

```text
- 前一輪 review 的 findings 原文（review-requirement.md）
- Triage 表（每一條的決定與理由）
- 修改後的 requirement.md（+ addendum）與 preview.md（版本：hash）
- repo 程式碼、專案文件、專案 memory
```

規則：

- 複審的任務是**查證前一輪提的修改有確實修好**（準則 5），不是重新全面審查。
- 複審開**新的 reviewer session**，輸入允許包含前一輪 findings 原文與 triage——這是複審模式的唯一例外。
- 複審結論 **PASS 或 PASS WITH RISKS → 直接進入實作（`feature-dev`）**，不要再發一輪完整 requirement-review（準則 6）。
- PASS WITH RISKS 也算通過；主 agent 可自行判斷是否再執行一輪新的 requirement-review。要再跑就是一輪**全新的完整審查**：開乾淨 context 的新 reviewer，不帶前一輪 findings／triage／作者推理（回到步驟 2–3 的隔離規則）。
- 複審判斷前輪 findings 沒修好 → 回對應階段（`requirement-check`／`implement-preview`）再修，再複審。

### 什麼時候停下詢問（不能自己回頭改需求）

| 發現 | 動作 |
| --- | --- |
| 需要改寫 requirement 原文／原始需求才能解決 | **停下詢問使用者**；確認後另寫 `requirement-addendum.md` 補充並標示新增的字句；受影響的 preview 假設用複查模式重新查證 |
| 需求範圍或目標本身有分歧 | 停下詢問使用者，不要自行解讀 |
| 只是 AC 缺漏、措辭、假設標示 | 留在 `requirement-check` 更新（仍不改原文，走 addendum） |
| preview 的假設結案無證據、技術選擇與需求相衝突 | 留在 `implement-preview` 修（補查證、改技術選擇），用複查模式確認 |

**任何情況下都不得直接改寫 `requirement.md` 或原始需求**（準則 4）。

## 步驟 6：Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | reviewer 依 Block 判斷準則逐條檢查後，判斷需求與技術評估可以進實作 |
| `PASS WITH RISKS` | reviewer 判斷可以進實作，但有需要留意的風險；記錄風險與處理方式。也算通過；主 agent 可自行判斷是否再跑一輪 requirement-review |
| `BLOCKED` | reviewer 自行判斷不能進實作（核心 spec／AC 缺失、不可驗收、假設結案不可信、技術選擇與需求相衝突、根因需使用者決策），並寫明是哪條準則 |

Block 與否看準則判斷，不看「blocker／major 的數量」。

## 輸出

- `.dev-flow/<TASK-ID>/review-requirement.md`（reviewer 原文 + triage）
- `state.md` 更新：gate 結論、未解事項、下一階段

## 反模式

- 把 ClickUp 原文／連結、需求討論、各階段 agent 的推理傳給 reviewer。
- 不給 `preview.md`，讓 reviewer 無法審評估一致；或只給 preview 結論、抽掉假設清單與證據。
- 只給文件、不給 code，讓 reviewer 無法驗證需求與現狀的一致性與查證結果的可信度。
- 把先前的 review 結論放進 prompt（複審模式的 findings 原文除外）。
- Reviewer 說要改就全改，沒有查證。
- 把「reviewer 要求看 ClickUp」當成要轉發原文，而不是需求文件不夠自包含。
- 讓 reviewer 修改檔案。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者、另寫 addendum。
- 複審 PASS（含 PASS WITH RISKS）後又發一輪完整 requirement-review，而不是直接進實作。
- 複審時只看「文件有改」，沒有逐條確認前一輪 findings 確實修好。
- 用 blocker／major 的數量機械式決定 block，而不是依準則判斷。
