---
name: plan-review
description: "獨立計劃審查：用全新 context 的 subagent，讀計劃、程式碼、專案文件與專案 memory，但不讀需求規格／ClickUp／需求討論；驗證計劃對 codebase 的可行性、一致性、可執行性與風險。規劃階段使用。"
---

# Plan Review

## 這個 skill 在做什麼

用一個**對本次需求冷讀、對程式碼熱讀**的獨立 reviewer，審查 `plan.md`。

- **需求冷讀**：不給 spec、AC 原文、ClickUp、需求討論、作者推理。計劃必須自己說清楚要做什麼。
- **程式碼熱讀**：可以讀 repo、專案文件、專案 memory，驗證計劃引用的檔案／模組／API 是否真實存在、做法是否符合現有架構。

這比「只看計劃」更能抓出：計劃對 codebase 的假設錯誤、忽略既有工具、漏掉相依、migration 不可行等問題。

## 這個審查不是什麼

- **不是需求覆蓋率審查**。Reviewer 看不到原始 AC，不能判斷「有沒有漏需求」。它只看計劃裡列出的 AC 與測試是否對應一致。
- **不是實作審查**。只看計劃，不看尚未存在的 code。
- **不是要 reviewer 背書**。它是唯讀的獨立檢查，不是作者說服 reviewer 的場合。

> 嚴重度定義、triage 格式與共用規則見 `../dev-flow/references/independent-review.md`。

## 團隊設定

- **Reviewer agent**：`general`（唯讀；若團隊有專用 review agent，替換此值）
- **專案 memory 來源**：（未設定；使用 repo 的 README／docs／AGENTS.md，排除本次需求）
- **輸出位置**：`.dev-flow/<TASK-ID>/review-plan.md`

## 輸入

### 可以給

- `.dev-flow/<TASK-ID>/plan.md`（唯一的需求相關文件）
- repo 程式碼（唯讀）
- 專案文件：README、`docs/`、ADR、API doc、runbook、架構圖、conventions
- 專案 memory：架構決策、known pitfalls、慣例、過去事故
- 必要的執行指令（測試、lint、build），讓 reviewer 可以驗證計劃中的指令是否存在

### 絕對不要給

- `.dev-flow/<TASK-ID>/requirement.md`、`api.md`
- ClickUp 連結、spec、AC 原文、需求討論
- 作者在 conversation 裡的推理、取捨、辯解
- 先前的 review 結論或 triage
- 本次任務的 review log

> **Memory 衛生**：若 memory 或專案文件混有本次需求的內容，先排除那些條目，或改用一份只含專案知識的摘要。Reviewer 若主動要求規格，**不要給**；把它記成「計劃不夠自包含」的 finding。

## 步驟 1：確認計劃版本

- 確認 `plan.md` 是最新版，包含實作計劃與測試計劃。
- 記下 plan 的 commit SHA 或檔案 hash，放進 review log。
- 若計劃還沒有 AC traceability matrix，先回 `impl-plan` 補，不要送審。

## 步驟 2：建立 review packet

Review packet 只包含允許的輸入：

```text
- Plan: .dev-flow/<TASK-ID>/plan.md（版本：<hash/SHA>）
- Repo: <path>（base branch: <branch>）
- 專案文件: <路徑清單>
- 專案 memory: <來源；已排除本次需求相關內容>
- 可執行指令: <test/lint/build>
```

不要把 conversation 摘要、需求文件、作者推理放進 packet。

## 步驟 3：開獨立 reviewer

用 `subagent`：

- **全新 session**，不要傳 `sessionID`。
- 不要讓 reviewer 繼承目前對話。
- 優先使用唯讀 agent；若用 general agent，prompt 明確禁止 Write／Edit／commit。
- 一次只開一個 reviewer；需要第二個關注點時，另開獨立 session。

### Reviewer prompt

```text
你是獨立計劃審查者。你對本次需求是冷讀的：你不會看到原始規格、AC 原文、
ClickUp、需求討論或作者的推理。你只會看到：

- 實作計劃（plan.md）
- repo 程式碼（唯讀）
- 專案文件（README、docs、ADR、API doc、runbook）
- 專案 memory（架構決策、慣例、known pitfalls）
- 可執行的測試／lint／build 指令

請不要要求提供規格；若計劃的 context 不足，視為計劃的缺陷。

你的任務：以「這份計劃是否真的能在這個 codebase 執行、驗證、回滾」為標準審查。
不要審查需求是否完整；以計劃中列出的 AC 為準。

請逐項檢查：

1. 對 codebase 的可行性
   - 計劃引用的檔案、模組、API、資料表、指令是否真實存在？
   - 計劃的假設是否與現有程式碼／架構衝突？
   - 是否忽略既有的 utility、pattern、abstraction、測試 helper？
   - 是否有未列出的相依（服務、queue、scheduler、config、權限）？
   - migration／backfill／rollback 在這個 repo 的 tooling 下是否可行？

2. 內部一致性
   - Context、Approach、Changes、Test Plan、Risks、Rollout、PR slicing 是否互相矛盾？
   - Changes 是否真的能達成 Approach？測試是否真的能驗證 Changes？

3. 可執行性
   - 是否缺少關鍵決策、檔案、順序、依賴、環境或指令？
   - 一個沒看過規格的人能否照著做？

4. 可驗證性
   - 計劃中每個 AC 是否有對應的測試或驗收方式？
   - 測試是否測行為而非實作？negative／邊界是否遺漏？

5. 設計品質
   - 有沒有更簡單的做法？是否過度設計？
   - 錯誤處理、邊界、併發、冪等、權限、資料一致性是否遺漏？

6. 風險與回滾
   - migration、相容性、部署順序、feature flag、rollback 是否可行？
   - 高風險步驟是否有檢查點與負責人？

7. PR slicing
   - 每個 PR 是否可獨立 review／部署／回滾？
   - 是否有 hidden dependency 讓 PR 不能獨立合併？

8. 自包含
   - 沒看過規格的人能否理解計劃？名詞是否定義？假設是否明寫？

輸出格式：

| # | 嚴重度 | 章節 | 問題 | 證據（檔案:行／文件） | 為什麼重要 | 建議 |
| --- | --- | --- | --- | --- | --- | --- |

嚴重度：blocker / major / minor / nit

只回報有證據的問題；不確定就標成「需要確認」，不要猜。
最後給結論：PASS / PASS WITH RISKS / BLOCKED
不要修改任何檔案、不要 commit。
```

## 步驟 4：保存與 triage

- 把 reviewer 原文**原封不動**存到 `.dev-flow/<TASK-ID>/review-plan.md`。
- 由**有規格 context 的規劃者**逐條 triage，不要讓 reviewer 自己決定要不要改。
- Triage 表格：

```markdown
| # | 嚴重度 | 問題 | 查證（對照 AC／code／文件） | 決定 | 理由 | 動作 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | major | 計劃假設 `FooService` 有 `bar()`，實際沒有 | 查 `src/foo.ts:42`，只有 `baz()` | Fix | 計劃對 codebase 的假設錯誤 | 更新 plan |
```

決策：

- **Fix**：計劃真的缺漏、假設錯誤或設計有問題，更新計劃。
- **Won't fix**：reviewer 誤解 codebase 或建議不適用，寫下證據與理由。
- **Clarify**：需要需求方／API 擁有者決定，開問題。
- **Follow-up**：不在這個任務範圍，開票並記錄。

規則：

- Reviewer 可能誤解 codebase；用檔案:行、測試、文件反駁，不要只說「我覺得不會」。
- Reviewer 的建議與規格衝突時，以規格為準，但要在 triage 寫明理由。
- 不要因為 reviewer 說了就全改；每一條都要對照 AC 與 code 查證。

## 步驟 5：回到前面的階段

| 發現 | 回到 |
| --- | --- |
| 計劃無法滿足 AC，或 AC 本身矛盾 | `requirement-check` |
| API 契約／欄位／錯誤格式不可行 | `api-alignment` |
| 計劃對 codebase 的假設錯誤、漏相依、migration 不可行 | 留在 `impl-plan` 更新計劃 |
| 只是缺步、順序、測試案例 | 留在 `impl-plan` 更新計劃 |

設計有實質變更 → 用**新的 reviewer** 重跑 `plan-review`，不要讓原 reviewer 確認自己的建議。

## 步驟 6：Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | 無 blocker／major；計劃與 codebase 的假設一致；每個 AC 有測試；風險與回滾可接受 |
| `PASS WITH RISKS` | 只剩 minor；每項有負責人與期限 |
| `BLOCKED` | 有設計缺陷、錯誤假設、不可行步驟、AC 無法對應 |

## 輸出

- `.dev-flow/<TASK-ID>/review-plan.md`（reviewer 原文 + triage）
- `state.md` 更新：gate 結論、未解事項、下一階段

## 反模式

- 把 `requirement.md`／ClickUp／需求討論傳給 reviewer。
- 只給計劃、不給 code，讓 reviewer 無法驗證可行性。
- 把作者推理或先前的 review 結論放進 prompt。
- Reviewer 說要改就全改，沒有對照 AC 與 code 查證。
- 修正後沿用同一個 reviewer。
- 把「reviewer 要求規格」當成要補規格，而不是計劃不夠自包含。
- 讓 reviewer 修改檔案。
