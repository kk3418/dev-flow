---
name: feature-dev
description: "依 requirement 與技術評估實作、撰寫測試（AC＋改動的元件／函式／模組；unit test 與行為測試同等重要）、建立／更新 PR（含 API 契約與部署順序）；PR 與行為測試完成後由 code-review 做獨立審查。實作與撰寫測試階段使用。"
---

# Feature Development

## 目標

把 requirement（+ preview 的技術選擇）變成可合併的程式碼與 PR。測試不是「有寫就好」：**每個 AC 都有對應的驗證，且這次改動的元件／函式／模組都有測試直接涵蓋**——unit test 保護共用函式，與行為測試同等重要。獨立 code review 不在這個階段跑；PR 建立且行為測試完成後，才載入 `code-review`。

## 前置

- `implement-preview` 的 gate 已通過（或已記錄跳過理由）。
- 有 `requirement.md`（R／AC，含 addendum）與 `preview.md`（技術選擇、假設結案清單、風險）。
- 知道 base branch、PR 大小、feature flag 策略。

## 分工與派發

**預設主 agent 自己做。** 實作與測試共享同一份對 spec 與改動的理解，這是優點；實作沒有獨立性需求，不需要為了流程開 subagent。

什麼時候派發 subagent——依工作量與平行性判斷，不設固定分工：

- 主 context 已經很大（長任務、大量探索）→ 把範圍明確的子任務交出去（例：某模組的 unit test 清單、獨立 AC 的實作）。
- 可以平行的工作（FE／BE、互相獨立的模組）→ 分開派發再整合。
- 想要冷一點的測試視角 → 把「寫測試」交給只看 spec＋diff＋repo 慣例的 subagent。
- 實作裡出現需要被挑戰的東西時（由主 agent 判斷）→ 開**對抗審查** subagent：例如 requirement 沒定義的行為改變、順帶修復某個既有 bug（為什麼這樣修是對的、會不會影響其他呼叫處）、超出 spec 邊界的取捨。照 code-review 的隔離規則，只給 spec＋diff＋repo code（**不給** `preview.md` 與作者推理），任務是「證明這個實作是錯的」——找邊界、攻擊面、與 spec 衝突的路徑。findings 照樣逐條 triage；這是階段內的加強檢查，不取代階段 6 的 code review。

派發規則：

- **Packet 自包含**：相關 AC、`preview.md` 的技術選擇與需求審查 findings、repo 測試慣例（`config.md` 的 `testing`）、要做的範圍與邊界。
- **主 agent 驗收，不盲信**：跑 lint／typecheck／unit／integration，看 diff 與測試是否真的驗證 AC，而不是只收「做完了」。
- **Gate 一律由主 agent（實作 agent）判斷**，不因派發而轉移。

## 步驟 1：實作

### 規則

- 照 spec 與 `preview.md` 的技術選擇做；不要順手加需求或大重構。
- 每個 commit 聚焦一件事，message 寫清楚「為什麼」而不只是「改了什麼」。
- 較大的 PR 要能逐 commit 說明；如果做不到，考慮拆 PR。
- 需要 feature flag 的行為，預設關閉，並寫清楚開啟條件。
- 錯誤處理、logging、metrics 依 repo 慣例補上。
- 不要 commit secret、debug code、commented-out code、無 ticket 的 TODO。
- 保持向後相容；破壞性變更在 PR 的「行為變動」與「合併策略」段寫清部署順序與回滾。

### 實作與評估不一致時

停下來判斷：

- 只是檔案／步驟與 `preview.md` 不同 → 把實際差異更新回 `preview.md`，繼續；不需要複查。
- 技術選擇需要改變 → 原查證作廢：回到 `implement-preview`，用隔離 subagent 針對**新的選擇**補一輪聚焦查證（不重跑整包），確認成立才繼續。
- 發現 spec 有問題 → 回到需求階段（停下詢問使用者，走 addendum），不要自己發明行為。

不要用「先這樣，之後再補」把設計問題藏起來；要嘛現在解，要嘛開票並記錄。

## 步驟 2：撰寫測試（AC＋改動的元件／函式／模組）

測試範圍不只是 AC。**AC 測試保護需求；unit test 保護共用函式與這次改動的每個單元——兩者同等重要，缺一個都算沒寫完。**

- 每個 AC 至少一個自動化測試（unit／integration）；行為測試在 `behavior-verify` 階段補。
- 列出這次新增／大改的檔案（元件、函式、模組），逐個確認有測試直接涵蓋；repo 有覆蓋率指令就跑一次看缺口。
- 共用函式／utility／模組的 unit test：邊界、negative case、錯誤轉換、權限，跟行為測試一樣重要，不是「有 AC 測試就不用寫」。
- 測試名稱帶 AC 編號，例如 `AC-3: rejects checkout when email is unverified`。
- 測行為，不要測實作細節；不要為了讓 mock 過而寫沒有意義的 assertion。
- 測試要 deterministic：不要 sleep、不要依賴執行順序、不要共用可變狀態。
- 用 repo 既有的 fixture／factory／helper，不要自己發明一套。
- 跑 repo 的 lint、typecheck、unit、integration；把指令與結果留下。
- **照 `config.md` 的 `testing.required` 逐項補齊**（例如新增的共用 UI 元件要有 story、新增的檔案要有直接的 unit test）。AC 測試過了不代表這些有做。`config.md` 沒有 `testing` 段 → 回 `initial` 補查，不要當成沒有慣例。

若某個 AC 不適合自動化，在 PR 寫清楚原因與手動驗證步驟。

## 步驟 3：自檢

在建立 PR 前，自己先看一次 diff：

- [ ] 每個 AC 都有對應的程式碼與測試
- [ ] `testing.required` 每一項都做了，或在 PR 寫明不適用的理由
- [ ] 沒有 unrelated change、debug log、死碼
- [ ] 錯誤處理與使用者提示符合 spec
- [ ] 權限／tenant 隔離正確
- [ ] migration 可回滾／向後相容
- [ ] feature flag 預設值正確
- [ ] config／env／文件已更新
- [ ] 沒有 secret、個資、敏感資料進 log
- [ ] PR 大小合理；太大就拆

## 步驟 4：建立／更新 PR

先讀 `references/pr-conventions.md`：PR 的版面與寫法統一照它。不論 repo 有沒有自己的段落，下面五項內容都要有（慣例的段落怎麼對應，見該檔最後的對照表）：

1. 需求規格（ClickUp + AC）
2. 改了什麼（大 PR 逐 commit）
3. 行為變動
4. 行為測試清單（此時可先寫計畫，`behavior-verify` 再補結果）
5. 合併策略（先寫已知的，`pre-merge-check` 再補完整）

另外附：

- 測試證據（指令、通過數、失敗說明）
- UI 變更的截圖／錄影
- 風險與回滾
- 需要 reviewer 特別看的地方

PR description 要讓沒參與討論的人看得懂；不要只貼 ticket 連結。

## 步驟 5：Gate

結論由實作 agent 依以下準則判斷，不是數 blocker／major 的數量：

1. 所有 AC 有實作與對應測試。
2. 這次新增／大改的元件／函式／模組有測試直接涵蓋；unit test 與 AC 測試都補齊，不是只覆蓋 AC。
3. 驗證綠：lint／typecheck／unit／integration。
4. `config.md` 的 `testing.required` 逐項完成；不適用的項目在 PR 寫了理由。
5. PR 五項內容完整（行為測試可先寫計畫），版面與寫法符合 `references/pr-conventions.md`，且與實際 diff 一致。
6. 未完成項目有 ticket 或負責人，不影響已實作的 AC。

| 結論 | 條件 |
| --- | --- |
| `PASS` | 依準則判斷可以進入行為測試 |
| `PASS WITH RISKS` | 依準則判斷可以進入行為測試，但有需要留意的風險；記錄風險與處理方式 |
| `BLOCKED` | 依準則判斷不能進（AC 缺實作或測試、改動的元件沒有測試、repo 測試慣例沒補齊、驗證紅、PR 缺少必要資訊） |

流程治理維持硬規則：**不得為了讓測試過而改產品行為或 skip 失敗測試**；驗證紅就是紅，不能用 waiver 變綠。

通過後進入 Handoff。

## 步驟 6：Handoff

PR 建立後，這個階段的主要工作就完成了。接著：

1. 載入 `behavior-verify`，把 DB＋後端（＋前端）完整起來逐條測 AC，可自動化的測試寫進 repo，在本機跑完，把清單與證據補進 PR。
2. 行為測試全部通過後，載入 `code-review`（full 模式）做獨立 code review。
3. Code review 的 triage 在 `code-review` skill 的步驟 3；修正後若行為有變，回到 `behavior-verify` 重跑受影響的測試。
4. Code review 開始後不再往 PR 加非修正的改動；該補的測試、story 在這個階段就補完。

**不要在 PR 未建立或行為測試未完成時跑 code review。**

## 反模式

- 先寫 code 再回頭補 spec／AC。
- 測試只測 mock，沒有測行為。
- 只對 AC 寫測試，這次改動的元件／函式／模組沒有測試直接涵蓋，也沒照 repo 的測試慣例補齊，等 code review 或使用者指出才補。
- 為了讓測試過而改產品行為，或 skip 失敗測試。
- PR 太大、commit 混在一起，reviewer 無法逐段看。
- PR description 出現只有 session 內才懂的代號，或同一批情境在不同段落重複列。
- PR 還沒建立或行為測試還沒跑完就送 code review。
- 把 code review 的 triage 塞回這個階段的 gate，讓 PR 遲遲不能進行為測試。
- 修正後沒有重跑測試，或沒有更新 PR。
- 把 spec 問題當成 code review 問題，在地端硬補。
