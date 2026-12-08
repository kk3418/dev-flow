---
name: requirement-check
description: "檢查 ClickUp 需求是否有明確 spec 與可驗收條件、彼此不矛盾；產出 Requirement Brief、R/AC 編號與 Open Questions。需求確認階段使用。"
---

# Requirement Check

## 目標

在進技術確認與實作之前，確認需求是**明確、可驗收、彼此不矛盾**的。輸出是一份可以讓實作者與獨立 reviewer 使用的 Requirement Brief，而不是把 ClickUp 內容原封不動貼過來。

## 輸入

- ClickUp task URL／ID（必要）
- 相關設計稿、文件、API 文件、資料表、分析需求
- 相關的 parent／subtask／linked task
- 既有的類似功能或規則

### 讀取 ClickUp

若環境有 ClickUp MCP 或對應工具，先搜尋可用工具再使用。至少讀：

- task name、description、status、assignee、priority、tags、custom fields
- 所有 comments（含編輯時間；注意決策時間線）
- attachments、linked tasks、parent／subtask
- 若 description 引用外部文件，追進去看

若沒有存取權限，請使用者提供 export／截圖／貼上內容。**不要臆測沒讀到的內容，也不要聲稱讀過沒讀到的 comment。**

## 步驟

### 1. 建立需求脈絡

先回答：

- 這個任務解決什麼問題？為什麼現在做？
- 使用者／角色是誰？
- 成功長什麼樣子？失敗會怎樣？
- 明確不做什麼（non-goals）？
- 有哪些限制（時間、相容性、法規、預算、既有架構）？
- 依賴哪些團隊或系統？

### 2. 抽出功能需求（R）

把 spec 拆成編號需求：

```text
R-1 使用者可以用 email 註冊
R-2 未驗證 email 的使用者不能結帳
R-3 註冊失敗時顯示可理解的錯誤
```

每個 R 都要標來源（description、comment、設計稿、會議結論）。若來源互相矛盾，不要自己選一個，列成 Open Question。

### 3. 抽出驗收條件（AC）

每個 AC 必須**可觀察、可測試、沒有實作細節**。用 Given/When/Then 或明確的 checklist。

```text
AC-1（R-1）
Given 使用者在註冊頁
When 輸入未註冊的 email 與合法密碼並送出
Then 建立帳號、寄出驗證信、導向「請收信」頁

AC-2（R-2）
Given 使用者已登入但 email 未驗證
When 在結帳頁按下付款
Then 顯示「請先驗證 Email」、停留在結帳頁、不建立訂單
```

AC 涵蓋多深由你依任務性質判斷，不是每項都套好套滿；判斷原則是**漏掉這個面向的代價**。常見面向（依適用性取用，不適用的掃過即可）：

- 正常路徑（happy path）
- 錯誤／例外（validation、權限、外部服務失敗）
- 邊界（空值、最大值、最小值、重複、過期、併發）
- 狀態轉移（loading、empty、error、success）
- 權限與角色（誰可以／不可以）
- 資料一致性（重試、冪等、順序）
- 相容性（舊 client、舊資料、遷移）
- 非功能需求（效能、a11y、i18n、安全、隱私、審計）

簡單的小需求不必每項都長出 AC；高風險面向漏了才是 finding。

### 4. 一致性與完整性檢查

逐項檢查，發現問題就列成 finding：

**規格本身**

- [ ] 問題、目標、使用者、範圍、non-goals 清楚
- [ ] 名詞有定義，沒有「等等」、「正常」、「快速」、「友善」這種無法驗收的詞
- [ ] 流程與狀態轉移完整
- [ ] 資料規則（必填、格式、長度、唯一性、預設值）明確
- [ ] 權限矩陣明確（哪個角色能做什麼）
- [ ] 錯誤處理與使用者提示明確
- [ ] 限制（數量、速率、檔案大小、併發）明確
- [ ] 相容性與遷移策略明確
- [ ] rollout／feature flag／回滾有交代

**AC 品質**

- [ ] 每個 AC 都有可觀察的結果
- [ ] 每個 AC 都能在測試環境重現
- [ ] 沒有把實作方式寫成 AC（例如「用 Redis 存 session」）
- [ ] 有 negative case，不只 happy path
- [ ] 有邊界與錯誤狀態
- [ ] 沒有互相矛盾的 AC

**覆蓋率**

- [ ] 每個 R 至少有一個 AC
- [ ] 每個 AC 都對應到某個 R（沒有孤兒 AC）
- [ ] spec 提到的行為都有 AC
- [ ] AC 沒有偷偷新增 spec 沒有的行為

**矛盾**

- [ ] description 與 comments 的決策一致
- [ ] 設計稿與文字 spec 一致
- [ ] 新需求與既有規則／舊功能不衝突
- [ ] 不同角色看到的行為沒有矛盾
- [ ] 時間、金額、時區、稅、幣別的定義一致

若 comment 推翻了 description，以**最新且明確的決策**為準，但要在 brief 記錄「何時、誰、改了什麼」。若無法判斷哪個是最新決策，**停下詢問使用者**，不要猜。

### 5. 處理缺口

- 可以合理推斷的，標成 **Assumption**，寫清楚影響，並請 requester 確認。
- 不能推斷的，列成 **Open Question**，標明「問誰、為什麼重要、卡住哪個階段」。
- 不要自己發明需求，也不要把 Open Question 藏進技術評估或實作裡。

發問管道：優先在 ClickUp comment 問（留下紀錄），或請使用者去問。若使用者在對話中直接回答，把答案補回 brief 與 ClickUp。

### 6. 給出結論

結論由需求分析 agent 依以下準則判斷，不是數 blocker 的數量：

1. 來源明確：spec 與 AC 可追溯到最新且明確的決策。
2. AC 可驗收：可觀察、可測試、無實作細節，且覆蓋 spec 描述的所有情況。
3. 每個 R 至少一個 AC，沒有孤兒 AC，沒有偷偷新增的行為。
4. 矛盾與模糊不會阻擋下游（審查與技術確認）；Assumption 都有具名且 requester 接受。

| 結論 | 條件 |
| --- | --- |
| `PASS` | 依準則判斷可以進入需求審查與技術確認 |
| `PASS WITH RISKS` | 依準則判斷可以繼續，但有需要留意的模糊處；每個都有具名 assumption 且 requester 接受 |
| `BLOCKED` | 依準則判斷不能繼續（缺核心 spec／AC、核心 AC 不可驗收、有未解矛盾、關鍵依賴未確認） |

流程治理維持硬規則：無法判斷哪個是最新決策時停下詢問；需求補充一律走 `requirement-addendum.md`，不得改寫原文。

## 輸出模板

寫到 `.dev-flow/<TASK-ID>/requirement.md`，並把摘要同步到 ClickUp／PR。

```markdown
# Requirement Brief — <TASK-ID>

## 1. 來源
- ClickUp:
- 相關文件／設計:
- 決策時間線:

## 2. 問題與目標
- 問題:
- 目標:
- 成功指標:

## 3. 範圍
- In scope:
- Out of scope:
- 依賴:

## 4. 功能需求
| ID | 需求 | 來源 |
| --- | --- | --- |
| R-1 | ... | ... |

## 5. 驗收條件
| ID | Given / When / Then | 對應 R | 驗證方式 |
| --- | --- | --- | --- |
| AC-1 | ... | R-1 | 自動 / 手動 |

## 6. 邊界與例外
- ...

## 7. 假設
| # | 假設 | 影響 | 誰確認 | 狀態 |
| --- | --- | --- | --- | --- |

## 8. Open Questions
| # | 問題 | 影響 | 問誰 | 狀態 |
| --- | --- | --- | --- | --- |

## 9. 結論
- Gate: PASS / PASS WITH RISKS / BLOCKED
- 理由:
```

## AC 好壞例

| 壞 | 為什麼 | 好 |
| --- | --- | --- |
| 使用者可以正常結帳 | 「正常」不可驗收 | Given 購物車有 1 件商品、庫存足夠，When 按下結帳，Then 建立訂單並顯示訂單編號 |
| 效能要好 | 沒有指標 | 在測試環境、1000 筆資料下，列表 API p95 < 500ms |
| 支援各種錯誤 | 沒有列舉 | 外部付款 timeout 時，顯示「付款暫時無法完成」，保留購物車，不重複扣款 |
| 用 Redis 存 session | 實作細節 | 使用者重新整理頁面後仍保持登入，直到 session 過期 |

## Gate 與交接

- Gate 通過後，載入 `implement-preview` 做技術確認與需求審查（以程式碼熱讀審查 requirement 品質），PASS 後才進實作。
- 把 `requirement.md` 路徑、AC 編號、Open Questions 狀態交給下一個階段。
- 若之後發現需求缺陷，回到這個 skill。**不得直接改寫 `requirement.md` 原文**：先停下向使用者確認，確認後以 `requirement-addendum.md` 補充並標示新增的字句；下游階段以 `requirement.md` + addendum 為準，再重跑下游 gate。

## 反模式

- 把 ClickUp description 貼過來就當成 brief。
- 只讀 description，沒讀 comments 裡的最新決策。
- 把「PM 應該知道」當成假設，沒有標記。
- AC 寫成工程 task（「加一個 API」），不是可觀察行為。
- 為了讓 gate 通過，把不可驗收的 AC 降級成 minor。
