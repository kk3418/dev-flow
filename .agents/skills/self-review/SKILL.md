---
name: self-review
description: "獨立 self-review：自帶審查 guideline，用全新 context 的 subagent 自審自己剛完成的 PR；只讀 PR／diff、PR 附帶文件、需求卡與程式碼，不讀技術評估（preview.md）、memory、PR 以外的作者推理與先前 review 結論。支援 self-review（full）與他人 comment 查證（comments）；修正後複查確認修好且無新問題即 PASS。供 PR＋行為測試後與 review-response 使用。"
---

# Self-Review（獨立自審）

> 命名：審自己（本 agent 產出）的 PR 叫 **self-review**；受他人委託、給他人的 PR 做的審查才叫 code review。本 skill 的 full 模式是前者。

## 這個 skill 在做什麼

把 self-review 變成一個**可重複、可隔離**的步驟：

1. 只給 reviewer 允許的素材（PR、diff、需求卡、程式碼、測試證據）。
2. 用全新 context 的 subagent 執行。
3. 固定輸出格式，原文保存。
4. 由有 context 的實作者／主 agent triage，不是 reviewer 自己決定。

這個 skill 自帶審查 guideline（檢查清單、嚴重度、輸出格式），**不套用其他 review skill 當引擎**；獨立 context、逐條 triage、複查機制是本 skill 的一部分，不因環境裡有其他 review skill 而改變。

## 使用時機

| 階段 | 模式 | 目的 |
| --- | --- | --- |
| PR＋行為測試完成後（dev-flow 階段 6） | full | PR 建立後對自己 PR 的獨立自審（預設要做） |
| `review-response` | comments | 查證他人 review 的每一條意見 |

**觸發時機**：full 模式只在 PR 已建立、行為測試全部跑完後執行；預設要做，跳過依 `dev-flow` 的跳過規則記理由。

## 嚴重度與決策定義

嚴重度是 finding 的共通詞彙，用來描述證據的分量；gate 結論不靠數嚴重度，依下面的 Gate 準則判斷。

| 嚴重度 | 定義 | 處理 |
| --- | --- | --- |
| `blocker` | 安全漏洞、資料遺失、規格核心行為錯誤、build／測試失敗、無法回滾 | 逐條確認；承認要修就必須修完，或具名 waiver |
| `major` | 可能造成 bug／regression、重要 AC 缺測試、明顯效能或維運風險 | 修正，或開票 + 具名 waiver |
| `minor` | 邊界案例、可維護性、次要測試缺口 | 可修、可開票、可記錄 |
| `nit` | 風格、命名、個人偏好 | 可忽略，但不要累積太多 |

Reviewer 另外標 finding 的**來源**：`本 PR`（這次改動造成或變嚴重）、`重新暴露`（既有問題，這次改動讓它走得到）、`既有`（這次改動只是沒修）。來源不改變嚴重度，但影響 triage：既有問題預設開票，不在這個 PR 修。

Triage 決策：**Fix**（修正＋補測試）／**Won't fix**（附證據與理由）／**Clarify**（需求方／API 擁有者決定）／**Follow-up**（開票，不在這個 PR 做）／**Escalate**（與 reviewer 僵持，找 owner／tech lead 決定）。

## 團隊設定

- **Reviewer agent**：`general`（唯讀；若團隊有專用 review agent，替換此值）
- **輸出位置**：`.dev-flow/<TASK-ID>/review-self.md`、`review-human.md`
- **修正策略**：`config.md` 的 `self_review.fix_policy`（`ask`：triage 後先問使用者再修；`auto`：直接修，結案時回報）

## 隔離規則（最重要）

### 可以讀

- PR：description、diff、commit、變更檔案、CI 結果
- PR 附帶或連結的文件：設計文件、API doc、runbook、截圖、測試證據
- 需求卡：ClickUp 的 spec／AC（只讀與這個 PR 有關的部分）
- repo 程式碼（唯讀）
- 測試與 CI 的指令、輸出、trace
- comments 模式：要查證的他人 review comments（ID、作者、檔案:行、原文）

### 絕對不要讀

- 實作的技術推理與取捨：`preview.md`、`.dev-flow/<TASK-ID>/` 裡的其他工作工件
- memory：session 摘要、長期記憶、先前的 review 結論、triage 紀錄、作者筆記
- 作者在 conversation 裡的推理、取捨、辯解
- full 模式：先前的 review findings、triage、實作者的自我評估
- comments 模式：實作者對該 comment 的先前回覆或 triage（避免 anchoring）

> 若 harness 自動注入 AGENTS.md／memory，要求 reviewer 忽略與本次任務、技術評估、作者推理有關的內容，並在輸出註明是否受到污染。無法隔離時，改用可控制 context 的 runner。

## 模式 1：Self-Review（full）

### 步驟 1：建立 review packet

```bash
gh pr view <PR> --json number,title,body,baseRefName,headRefName,files,commits
gh pr diff <PR>
gh pr checks <PR>
git log --oneline origin/<base>..HEAD
git diff --stat origin/<base>...HEAD
```

Packet：

```text
- PR: <number/url>
- Base/head: <base>...<head>
- 需求卡: <ClickUp URL 或 spec/AC 摘要>
- PR description: <原文>
- Diff: <gh pr diff 或 git diff 的輸出路徑>
- 測試證據: <unit/integration、行為測試清單與結果、CI link>
- 附帶文件: <PR 內連結的文件路徑>
```

不要把 plan、memory、PR 以外的作者推理放進去。

> 若 PR description 直接貼了 plan 或作者推理，先請作者改寫成 PR 摘要；不要把 plan 原封不動給 reviewer。

### 步驟 2：開獨立 reviewer

- 用 `subagent`，全新 session，不要傳 `sessionID`。
- 一次一個 reviewer；需要第二個關注點（例如 security）時另開獨立 session。
- Reviewer 唯讀：不能 Write／Edit／commit。
- 保存原文到 `.dev-flow/<TASK-ID>/review-self.md`。
- 開之前把 PR head SHA 記進 review log；**審查期間凍結**：reviewer 跑完前不 push、不改 PR description；使用者在審查中途要求加東西時，先說明這會讓本輪看的版本過期，請使用者選「取消本輪改完再審」或「等本輪結束另跑 full review」。

### Reviewer prompt

```text
你是獨立 self-review reviewer，審的是這個 agent 剛完成的 PR。你只會看到：

- PR description、diff、commit、變更檔案
- PR 附帶或連結的文件
- 需求卡（spec／AC）
- repo 程式碼（唯讀）
- 測試與 CI 證據

你不會看到 `preview.md`（技術評估）、memory、PR 以外的作者推理、先前的 review 結論或 triage。
請不要要求這些資料；若 PR 的資訊不足，視為 PR 的缺陷。

審查分兩部分：「看什麼」是面向，「怎麼找」是方法。兩者的深入程度都依 diff 自行判斷，原則是**這段改動出錯的代價**——碰到資料、權限、對外契約、共用程式的地方做深，文案與設定值掃過即可。它們是提示，不是逐項打勾的清單。

你的目標是**不漏**：漏掉一個真 bug 的代價，高於多報一條後來被判定不成立的。判斷要不要修是 triage 的事，不是你的。

【看什麼】與這個 PR 無關的面向掃過即可，有疑點的地方才展開。

1. 規格符合：每個 AC 是否被實作？有無行為與 spec 衝突、遺漏、超額？
2. 正確性：邊界、空值、錯誤處理、狀態轉移、併發、冪等、重試。
3. 安全：認證／授權、tenant 隔離、注入、XSS、CSRF、敏感資料、log。
4. 資料：migration、backfill、transaction、索引、資料一致性、回滾。
5. 相容性：舊 client、舊資料、API 欄位、event schema。
6. 效能：N+1、無界查詢、快取、payload、鎖。
7. 測試：是否測行為、negative case、flaky 風險、是否真的驗證 AC。
8. 可維護性：命名、重複、死碼、專案慣例、複雜度。
9. 營運：logging、metrics、alert、feature flag、config。
10. 文件：PR description 是否與 diff 一致；README／API doc／runbook 是否需更新。

【怎麼找】下面每個角度各自獨立做一遍。一個角度的結論不要壓掉另一個；同一行被不同理由點到，兩條都記。

a. 逐行讀 diff，再讀每段改動所在的整個函式／元件。對每一行問：什麼輸入、狀態、時序會讓它錯？同一個函式裡沒被改到的行也在範圍內。
b. 被刪掉或被取代的行：它原本保證了什麼（檢查、錯誤路徑、驗證、涵蓋某個情境的測試）？新的程式在哪裡重新保證？找不到就列為候選。
c. 跨檔追蹤：每個被改的函式／元件，找出呼叫它的地方，確認新的前置條件、回傳形狀、例外、時序沒有打破任何呼叫處；它呼叫的東西也看一遍。
d. 語言與框架的常見陷阱：依這個 diff 用的語言去找，例如 0 或空字串被當成沒有值、漏了 await、閉包抓到迴圈變數、時區與日期換算、浮點數比較、字串拼接造成的注入。
e. 包裝層：新增或修改「包住另一個物件」的東西（快取、proxy、adapter、decorator）時，每個方法是否真的轉給被包的那個實例，有沒有漏轉呼叫端實際用到的方法。
f. 專案慣例：repo 內寫明規則的文件（例如 `AGENTS.md`、`CLAUDE.md`、貢獻指南）。只有能引出規則原句和違反的那一行才報；不報個人風格偏好，不做「精神上應該」的推論。

各角度做完後，帶著已有的清單把 diff 重讀一遍，**只找清單上沒有的**：搬移或抽出程式時掉了的檢查、測試的建立與清理不對稱、被翻轉的預設值、縮小了的鎖或交易範圍。沒有新的就不要湊數。

【回報原則】
- 每條都要有具體的觸發情境（什麼輸入或操作順序 → 什麼錯誤結果）。說不出情境的不報；說得出情境但沒把握的照報並把信心標低，不要自己吞掉。
- 只合併真正重複的（同一缺陷、同一位置、同一理由）。同一個錯出現在多處，報一條並列出其他位置；不同的錯就算一個修法能一起解決，也分開報。
- 標明來源：`本 PR`（這次改動造成或變嚴重）／`重新暴露`（既有問題，但這次改動讓它走得到）／`既有`（這次改動只是沒修）。
- 嚴重度只用來排序，不因為嚴重度低就不報。有人走得到的情境，觸發機率低不是降級的理由。
- 正確性問題排在慣例問題前面。

輸出格式：

| # | 嚴重度 | 來源 | 檔案:行 | 問題 | 觸發情境 | 證據 | 建議修正 | 信心 | 對應 AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

嚴重度：blocker / major / minor / nit；來源：本 PR / 重新暴露 / 既有；信心：高 / 中 / 低

「問題」先寫使用這段程式的人會看到什麼，再寫發生在哪裡、什麼條件觸發。PR 描述的說法要對照程式碼驗證，不要直接當真。
不要修改任何檔案、不要 commit。
最後給結論：PASS / PASS WITH RISKS / BLOCKED
```

### 步驟 2b：事後隔離檢查

Prompt 裡的禁令擋不住 reviewer 自己去讀。被污染時它會把「已知的、刻意的」問題吞掉不報，從 findings 看不出少了什麼，所以 reviewer 跑完後、triage 前要查它**實際讀了什麼**：

- 取得 reviewer session 的工具呼叫紀錄（含它再開的子 session），找有沒有讀「絕對不要讀」的東西：`.dev-flow/<TASK-ID>/`、memory、plan、其他 session 的紀錄。
- 怎麼取得依 harness：Claude Code 照下面「Claude Code 的做法」；其他 harness 用它自己的 session 匯出或紀錄，查同樣的東西。
- 乾淨 → 在 review log 的「隔離檢查」寫「已查工具呼叫紀錄，無越界」。
- 有越界 → 告訴使用者讀了什麼、哪些判斷可能受影響（特別是它判斷「不列入」的），問要不要重跑；受污染的判斷不能當成獨立意見。
- 拿不到紀錄 → 「隔離檢查」寫「未驗證（原因）」，不要寫成通過。Harness 自動注入的索引（例如 memory 索引）關不掉，註明即可，不算越界。

comments 模式與複查的 reviewer 也照這步做。

#### Claude Code 的做法

開 reviewer **之前**先留時間基準（`<tmp>` 用 session 的暫存目錄，`<n>` 是第幾輪）：

```bash
touch <tmp>/self-review-<TASK-ID>-r<n>.launched
```

Reviewer 跑完後執行這個 skill 目錄下的 script。`<output_file>` 是 Agent 工具回傳的路徑，`--workspace` 給這次任務的工作區路徑（`config.md` 的產出位置）：

```bash
node <skill 目錄>/scripts/check-isolation.mjs --output-file <output_file> --since <tmp>/self-review-<TASK-ID>-r<n>.launched --workspace .dev-flow/<TASK-ID>/
```

它會掃時間基準之後產生的所有 subagent 紀錄（含 reviewer 再開的子 session），只比對**實際存取的路徑與指令**：

- 比對 `~/.claude` 底下的 `projects`、`plans`，以及 `--workspace` 指定的工作區目錄。
- 子 session 的 prompt、工具的說明文字不比對，所以「不要讀 `preview.md`」這類字句不會誤報。
- 用工作區路徑比對而不是檔名，repo 裡同名的檔（例如專案自己的 `state.md`）不會誤報。
- Agent 自己輸出過長而另存在 `tool-results/` 的檔不算。

結果看 exit code：

| exit | 意思 | 隔離檢查怎麼記 |
| --- | --- | --- |
| 0 | 無越界 | 已查工具呼叫紀錄，無越界 |
| 1 | 有疑似越界，逐筆列出 | 逐筆確認後照上面的「有越界」處理 |
| 2 | 找不到紀錄或參數有誤 | 未驗證（原因） |

還會誤報的只剩一種：同一段時間有別的 subagent 在跑，它的紀錄會被一起掃進來。看檔名對應的是不是這次的 reviewer。

## 模式 2：Comment Verification

用於 `review-response`。Reviewer 只查證他人意見，**不決定要不要修**；決定由主 agent／實作 agent 做。

### 步驟 1：建立 comment packet

- 每條 comment 的 ID、作者、檔案:行、原文、類型（inline／summary／general）。
- PR diff、需求卡、PR 文件、測試證據。
- **不要**放 `preview.md`（技術評估）、memory、作者先前的回覆、triage 結論。

### Reviewer prompt

```text
你是獨立 reviewer，任務是查證他人 review 的每一條意見，不是決定要不要修。

你會看到：
- 他人 review comments（ID、作者、檔案:行、原文）
- PR diff、PR description、PR 附帶文件
- 需求卡（spec／AC）
- repo 程式碼（唯讀）
- 測試與 CI 證據

你不會看到 `preview.md`（技術評估）、memory、PR 以外的作者推理、作者先前的回覆或 triage。
不要要求這些資料；若資訊不足，標成「需要更多資訊」。

對每一條 comment：

1. 用自己的話重述 comment 的主張。
2. 對照程式碼、spec／AC、測試、PR 文件查證。
3. 判斷：
   - valid：意見正確，確實是問題。
   - partially-valid：部分正確，指出哪部分有效、哪部分不成立。
   - invalid：意見不成立，指出證據。
   - needs-spec-decision：需要需求方／API 擁有者決定，不是 code 對錯。
   - out-of-scope：超出此 PR 範圍。
   - duplicate：與其他 comment 重複。
4. 給嚴重度（blocker／major／minor／nit）與信心（high／medium／low）。
5. 給建議動作（fix／rebut／clarify／follow-up），但不要替實作者做最終決定。

另外，查證過程中發現的新問題，放在「New findings」區段，不要混進 comment 表格。每條要有具體觸發情境，並標來源（本 PR／重新暴露／既有）。

輸出：

## Comment assessment
| ID | 主張 | 判定 | 嚴重度 | 信心 | 證據（檔案:行／AC／測試） | 建議動作 |
| --- | --- | --- | --- | --- | --- | --- |

## New findings
| # | 嚴重度 | 來源 | 檔案:行 | 問題 | 觸發情境 | 證據 | 建議 |
| --- | --- | --- | --- | --- | --- | --- | --- |

不要修改任何檔案、不要 commit。
```

## 步驟 3：Triage

由**有 context 的主 agent／實作 agent** 做，不是 reviewer：

```markdown
| ID | Reviewer 判定 | 自己的查證 | 決定 | 理由 | 動作／Commit |
| --- | --- | --- | --- | --- | --- |
| R1 | valid / major | 對照 AC-2、重現 | Fix | ... | abc123 |
| R2 | invalid | 查 code，實際不會發生 | Won't fix | ... | — |
```

決策：Fix／Won't fix／Clarify／Follow-up／Escalate。

- 不要盲信 reviewer：它的判定也可能錯。用 code、spec、測試反駁。
- Reviewer 被要求寧可多報，所以**濾掉誤報是這一步的工作**：逐條查它說的觸發情境在程式裡是否真的走得到（呼叫鏈、畫面是否擋得住、上游是否已驗證），前提被推翻就判不成立並寫出證據。
- 來源是「既有」的，預設 Follow-up，不擋這個 PR；「重新暴露」的當成這個 PR 的問題處理。
- **硬規則—逐條確認**：每一條 finding 都要逐條確認是否該修；**承認要修的（Fix）必須修完**，不能留「之後再說」。
- **硬規則—複查**：有接受修正時，修完後發一輪**複查 self-review**：開新的 reviewer session，輸入為前輪 findings 原文、triage 表、修正後的 diff；只查證「前輪 findings 是否修好、有沒有帶入新問題」。複查確認 → 直接 PASS。**複查收斂**：複查回報新問題時，有 blocker／major 或修正會改產品行為 → 修完再複查；只剩 minor／nit 且不改產品行為 → 修完逐條附**還原驗證**（把修正還原確認對應測試變紅，再改回來，指令與輸出記進 log）後結案，不再開 reviewer。複查最多 2 輪，超過就 `BLOCKED`，停下由使用者決定。
- **硬規則—複查範圍**：複查只看對前輪 findings 的修正。前輪 head 之後加的非修正改動（新功能、重構、無關的補測試／story）另跑 full review，範圍限於這些 commit。
- **硬規則—waiver**：不修的項目要有具名 waiver（誰、同意什麼、為什麼、到期）或 follow-up ticket。
- 若 finding 揭露 spec／設計問題，回到前面的階段。

## 步驟 4：保存與回報

- 原文存 `.dev-flow/<TASK-ID>/review-self.md` 或 `review-human.md`，Triage 表放在同一份 log，不要只留摘要。log 建議長這樣：

```markdown
# Review Log — <TASK-ID> — <full／comments>

- Reviewer session: <id／時間>
- 輸入: <PR head SHA／comment IDs>
- 隔離檢查: <已查工具呼叫紀錄，無越界／越界內容與處理／未驗證（原因）>
- 結論: PASS / PASS WITH RISKS / BLOCKED

## Findings（原文）

<reviewer 輸出，原封不動>

## Triage

| # | 嚴重度 | 問題 | 查證 | 決定 | 理由 | Commit／Ticket |
| --- | --- | --- | --- | --- | --- | --- |
```

- 把需要 reviewer 知道的結論回寫 PR（comments 模式回在原 thread）。

## Gate

結論由**主 agent／實作 agent** 依以下準則判斷，不是數 blocker／major 的數量：

1. 規格核心行為正確，沒有安全漏洞或資料遺失風險。
2. 每條 finding 已 triage，且查證與決定都有證據。
3. 沒修的項目有具名 waiver 或 follow-up ticket，且不影響正確性。
4. 測試證據足夠（行為測試已通過、驗證紀錄完整）。

| 結論 | 條件 |
| --- | --- |
| `PASS` | 有接受修正時，複查已確認前輪 findings 修好且沒帶入新問題，或依「複查收斂」以還原驗證結案；沒有要修項目時，依準則判斷可進下一階段 |
| `PASS WITH RISKS` | 依準則判斷可以繼續，但有需要留意的風險；記錄風險與處理方式 |
| `BLOCKED` | 依準則判斷不能進（核心行為錯誤、安全／資料風險、複查發現沒修好或帶入 blocker／major、複查滿 2 輪仍未收斂、diff 與 PR 描述不一致、reviewer 無法取得必要資訊） |

流程治理維持硬規則：承認要修的必須修完、有修正就要複查、複查最多 2 輪、審查期間不 push、waiver 要具名。

## 反模式

- 把 plan／memory／PR 以外的作者推理塞進 reviewer prompt。
- 只給作者整理的摘要，不給原始 diff。
- 讓 reviewer 修改程式碼。
- Reviewer 說什麼就改什麼，沒有自己查證。
- 把 reviewer 的判定當成最終決定，沒有區分「查證」與「決策」。
- 修正後沿用同一個 reviewer（複查也要開新 session）。
- 承認要修卻沒修完，或沒有複查就宣告 PASS。
- Reviewer 還在跑就 push，或把非修正的改動混進複查。
- 只剩 minor／nit 還一輪一輪開複查。
- 只留「LGTM」，沒有具體證據。
- Reviewer 把沒把握的候選自己吞掉不報；或 triage 因為「很少發生」就把走得到的問題降級。
- 只看 reviewer 自己說沒被污染，沒查它實際讀了什麼；或拿不到紀錄卻把隔離檢查寫成通過。
- 把 blocker 降級成 minor 只為了通過 gate。
