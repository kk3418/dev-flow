---
name: review-response
description: "他人 review 回覆：用獨立 context 的 code-review 查證每條意見，結果交由主 agent／實作 agent 逐點決定修正、保留、開票或升級，再回覆並更新 PR。他人 review 階段使用。"
---

# Review Response

## 原則

- **查證與決策分離**：獨立 reviewer 只查證每條意見是否成立；要不要修、怎麼修，由有 context 的主 agent／實作 agent 決定。
- **不盲從、不防禦**：reviewer 可能對，也可能誤解；用程式碼、規格、測試、重現結果說話。
- **每條 comment 都要有處理**：修正、說明、開票、或升級給人決定。不要默默 resolve。
- **修正後要重跑測試**，並更新 PR description（若行為有變）。

## 前置

- PR 已建立，本機行為測試已全部通過，結果已記錄在 PR。
- `code-review`（full）已完成 triage；他人 review 的意見才進入本階段。
- 若他人 review 先到，先收集意見，不要先回覆；等 code review 完成後再一起處理。

## 步驟 1：收集所有意見

用 GitHub CLI／API／UI 收集：

- inline review comments
- review summary（approve / request changes）
- general PR comments
- CI 失敗與 bot 意見
- 設計／規格相關的討論

```bash
gh pr view <PR> --comments
gh api repos/<owner>/<repo>/pulls/<PR>/comments
gh api repos/<owner>/<repo>/pulls/<PR>/reviews
```

建立清單：

| ID | 來源 | 檔案:行 | 意見摘要 | 類型 | 嚴重度（初步） |
| --- | --- | --- | --- | --- | --- |
| R1 | @alice | `src/a.ts:42` | ... | correctness | major |

類型：correctness、spec、security、performance、test、style、question、out-of-scope。

## 步驟 2：獨立查證（code-review / comments 模式）

**不要自己先判斷對錯，也不要把自己的判斷寫進 reviewer prompt。** 載入 `code-review` skill，用 comments 模式開一個全新 subagent。

### 給 reviewer

- 上面的 comment 清單（ID、作者、檔案:行、原文）
- PR diff、PR description、PR 附帶文件
- 需求卡的 spec／AC
- repo 程式碼（唯讀）
- 測試與 CI 證據

### 不要給

- `preview.md`、memory、作者先前的回覆、triage 結論
- 你希望 reviewer 同意或反對的暗示

### Reviewer 輸出

- 每條 comment 的判定：valid / partially-valid / invalid / needs-spec-decision / out-of-scope / duplicate
- 嚴重度、信心、證據（檔案:行／AC／測試）
- 建議動作（fix / rebut / clarify / follow-up），但**不是最終決定**
- 查證過程中發現的新問題（另立 section）

原文存到 `.dev-flow/<TASK-ID>/review-human.md`。

> Prompt 與輸出格式見 `../code-review/SKILL.md` 的「模式 2：Comment Verification」。

## 步驟 3：主 agent／實作 agent 逐點決定

讀 reviewer 的查證結果，**自己再查一次**，不要盲信：

| ID | Reviewer 判定 | 自己的查證 | 決定 | 理由 | 動作／Commit |
| --- | --- | --- | --- | --- | --- |
| R1 | valid / major | 對照 AC-2、重現 | Fix | ... | abc123 |
| R2 | invalid | 查 code，實際不會發生 | Won't fix | ... | — |
| R3 | needs-spec-decision | 規格沒寫 | Clarify | ... | 問 @owner |
| R4 | out-of-scope | 超出 PR | Follow-up | ... | TICKET-1 |

決策：

| 情況 | 決定 | 動作 |
| --- | --- | --- |
| 意見正確 | Fix | 修正 + 補／改測試 + commit |
| 部分正確 | Fix（部分） | 修正有效的部分，回覆說明其餘為何保留 |
| 意見不正確 | Won't fix | 回覆證據（程式碼／規格／測試），不要只說「不需要」 |
| 需要規格／產品決定 | Clarify | 問 owner，不要在 PR 裡自己選 |
| 超出範圍 | Follow-up | 開票，PR 註明，不在這個 PR 做 |
| 與 reviewer 僵持 | Escalate | 找 owner／tech lead 決定，不要忽略 |

規則：

- **硬規則—逐條確認**：每條 comment 經獨立查證後決定要修還是保留；**承認要修的必須修完**，不能留「之後再說」。
- **硬規則—複查**：有接受修正時，修完後發一輪複查 review（新 session 的 `code-review`，只查證修好與沒帶入新問題）；複查確認 → PASS。之後的收斂：複查回報新問題時，有 blocker／major 或修正會改產品行為 → 修完再複查；只剩 minor／nit 且不改產品行為 → 修完逐條附**還原驗證**（把修正還原確認對應測試變紅，再改回來）後結案，不再開 reviewer。複查最多 2 輪；複查期間不 push、不改 PR description。
- **硬規則—waiver**：不修的項目要有具名 waiver（誰、同意什麼、為什麼、到期）或 follow-up ticket。
- 不要一次大批修改後才回覆；容易漏掉或改壞。可以分批，但每批都要跑測試。
- 修正時順便檢查有沒有同類問題，不要只修被指出的一行。
- 如果意見揭露 spec／設計問題，回到前面的階段，不要只在 code 補。

## 步驟 4：回覆

在原 thread 回覆，簡潔、有證據：

- 已修正：`已修正 <SHA>：<改了什麼>。測試：<指令>。`
- 保留：`保留原作法，原因：<規格／程式碼／測試證據>。`
- 部分修正：`已修正 <部分>（<SHA>）；<其餘> 保留，原因：...`
- 開票：`超出此 PR 範圍，已開 <ticket>；此 PR 先不處理。`
- 需要決定：`這點需要 <owner> 決定，因為 <tradeoff>。`

不要：

- 只回「done」或「fixed」。
- 用防禦性語氣。
- 在沒有證據的情況下說「這樣應該沒問題」。
- 把多條意見混成一個回覆，導致無法追蹤。

## 步驟 5：修正後

- 重跑相關測試、lint、typecheck。
- 若行為有變，更新 PR description 的「行為變動」與行為測試清單。
- 若新增測試，更新測試證據。
- 回覆完、push 完，才 resolve thread。
- 需要重新 review 時，明確請 reviewer 看哪些變更（附 commit SHA），不要只說「please re-review」。

## Gate

結論由**主 agent／實作 agent** 依以下準則判斷，不是數 blocker／major 的數量：

1. 每條 comment 都有獨立查證、主 agent 決定、回覆、處理。
2. correctness／規格相關的意見已處理，沒有用「style」打發。
3. 測試綠（CI、本機重跑的證據）。
4. 沒修的項目有具名 waiver 或 follow-up ticket。

| 結論 | 條件 |
| --- | --- |
| `PASS` | 有接受修正時，複查 review 已確認修好且沒帶入新問題；沒有要修項目時，依準則判斷可進下一階段 |
| `PASS WITH RISKS` | 依準則判斷可以繼續，但有需要留意的風險；記錄風險與處理方式 |
| `BLOCKED` | 依準則判斷不能進（有未查證／未回覆的意見、承認要修卻沒修完、測試失敗、規格問題未解） |

流程治理維持硬規則：承認要修的必須修完、有修正就要複查、waiver 要具名、每條 thread 都要回覆後才 resolve。

通過後，PR 無阻斷問題且**使用者同意**時，載入 `merge` 執行合併與收尾；不要自己決定合併。

## 反模式

- 實作者自己查自己的 code，然後把 comment 標成 done。
- code review 還沒跑完就急著回覆他人 review。
- 把 reviewer 的判定當成最終決定，沒有自己查證。
- 把 plan／memory／PR 以外的作者推理塞進查證 prompt。
- 為了讓 reviewer 閉嘴而改，結果破壞規格。
- 只修被指出的一行，沒有檢查同類問題。
- 默默 resolve 沒有回覆。
- 用「這是 style」打發 correctness 問題。
- 修正後沒有重跑測試。
- 承認要修卻沒修完，或沒有複查 review 就宣告 PASS。
- 把超出範圍的意見硬塞進 PR，讓 PR 膨脹。
- 與 reviewer 在 thread 裡長篇爭論，沒有找 owner 決定。
