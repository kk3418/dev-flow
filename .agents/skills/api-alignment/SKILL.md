---
name: api-alignment
description: "跨端／API 變更時，對齊 API 契約（request/response/error/auth/versioning）與部署順序、相容性、回滾，取得前後端與消費者 sign-off。規劃前使用。"
---

# API Alignment

## 目標

在開始規劃前，把「誰呼叫誰、資料長什麼樣、誰先部署、壞了怎麼退」講清楚。這不是寫 API 文件而已，而是確認**雙方對同一份契約有共識**。

## 觸發與跳過

需要執行：

- 前後端分離，或有 mobile／第三方消費者
- 新增／修改 API、event、queue、webhook、shared schema
- 多個服務需要一起部署
- 有 DB migration 會影響讀寫
- 有 feature flag／版本切換

可以跳過：

- 純內部重構，對外契約不變
- 只有一個部署單位，且沒有其他消費者
- 沒有資料格式或行為變動

跳過時在 `state.md` 寫：`api-alignment: N/A — <理由> — <誰確認>`。

## 輸入

- `requirement.md` 的 R／AC 編號
- 現有 API 文件／OpenAPI／schema／proto
- 消費者清單（FE、mobile、其他服務、外部客戶）
- 現有錯誤碼、認證方式、版本策略
- 部署環境與順序限制

## 步驟

### 1. 列出消費者與擁有者

| 消費者 | 擁有者 | 使用哪些 endpoint／event | 能否強制升級 |
| --- | --- | --- | --- |
| Web FE | @team | ... | 可以 |
| Mobile app | @team | ... | 不行（舊版本會存在） |
| Partner API | @team | ... | 不行 |

「不能強制升級」的消費者會決定相容性要求。

### 2. 起草契約

每個 endpoint／event 至少寫清楚：

**基本**

- 名稱、method、path／topic、用途
- 擁有者、消費者
- 認證與授權（token、scope、角色、tenant 隔離）
- 版本策略（URL version、header、schema version）

**Request**

- path／query／header／body
- 欄位型別、必填／選填、預設值、nullable 與 absent 的差別
- 驗證規則（格式、長度、範圍、枚舉）
- 上限（批次大小、payload、rate limit）
- 冪等鍵／重試語意

**Response**

- 成功 status 與 body
- 錯誤 status、錯誤碼、錯誤 envelope、message 語言
- 空結果、部分成功、多筆資料
- 分頁（offset／cursor）、排序、filter
- 欄位穩定性：哪些保證存在、哪些可能新增
- 時間格式（ISO 8601、UTC）、金額（最小單位／decimal）、ID（string／number）、locale

**語意**

- 冪等、重試、timeout、快取、ETag、rate limit
- 事件順序、至少一次／正好一次、重複消費
- 一致性（strong／eventual）、延遲容忍
- webhook 簽章、重試、失敗處理

**範例**

- 每個 AC 至少一個 request／response 範例
- 至少一個錯誤範例
- 舊 client 會看到什麼

### 3. 與消費者對齊

1. 把契約草案放到共用位置（PR、ClickUp comment、API doc、OpenAPI PR）。
2. 找 FE、BE、mobile、QA、SRE 逐項確認，尤其是：
   - 欄位命名與語意
   - nullable／optional
   - 錯誤碼與使用者提示
   - 分頁與排序
   - 權限與 tenant
   - 部署順序
3. 把決策寫成決策表（ADR-lite）：選項、決定、理由、負責人。
4. 取得明確 sign-off。不要在沒有回覆的情況下假設同意。

### 4. 分析部署順序與相容性

建立相容性矩陣：

| 情境 | 舊 client + 新 server | 新 client + 舊 server | 混合版本 |
| --- | --- | --- | --- |
| 讀取 | 必須正常 | 必須正常或明確失敗 | 必須正常 |
| 寫入 | 必須正常 | 必須正常或明確失敗 | 必須正常 |
| 錯誤格式 | 舊 client 能解析 | 新 client 能解析 | 兩者都能解析 |

規則：

- 部署期間新舊版本會共存，**雙向相容**是預設要求。
- 不能雙向相容時，用版本化 API 或 feature flag，不要賭「部署很快」。
- Mobile／外部 client 不能強制升級，舊版 API 要保留到確認不再使用。

DB migration：

- 優先 expand/contract：先加 nullable 欄位／新表 → 雙寫或 backfill → 切讀 → 移除舊欄位。
- 避免長時間鎖表；大表 migration 要寫預估時間與回滾。
- backfill 要可重跑、可暫停、可觀測。
- 不要在同一個 deploy 裡同時做「破壞性 schema 變更」與「程式切換」。

部署順序要寫成可執行步驟：

```text
1. 部署 migration（expand，向後相容）
2. 部署 BE（同時支援新舊格式）
3. 開啟 feature flag（小流量）
4. 部署 FE
5. 監控指標，確認後擴大流量
6. 清理舊欄位／舊 code（下一個 release）
```

每一步都要有檢查點與回滾方式。

### 5. 回滾

- Code rollback：哪個版本、怎麼 rollback、誰執行。
- Data rollback：哪些資料不能自動回滾、需要什麼補償。
- Feature flag kill switch：誰能關、關了之後行為是什麼。
- 回滾後的 client 相容性。
- 監控指標與 abort 條件（錯誤率、延遲、業務指標）。

## 輸出模板

寫到 `.dev-flow/<TASK-ID>/api.md`，摘要同步到 PR／ClickUp。

```markdown
# API Alignment — <TASK-ID>

## 1. 範圍與消費者
| 消費者 | 擁有者 | 受影響的 API／event | 能否強制升級 |
| --- | --- | --- | --- |

## 2. 契約
### <Endpoint / Event>
- Method / path:
- Auth:
- Request:
- Response:
- Errors:
- Pagination / limits:
- Examples:

## 3. 決策
| # | 決策 | 選項 | 決定 | 理由 | 負責人 |
| --- | --- | --- | --- | --- | --- |

## 4. 相容性與部署順序
| 步驟 | 動作 | 相容性 | 檢查點 | 回滾 |
| --- | --- | --- | --- | --- |

## 5. Sign-off
- FE:
- BE:
- Mobile:
- QA:
- SRE / Ops:

## 6. Open issues
| # | 問題 | 卡住什麼 | 負責人 | 狀態 |
| --- | --- | --- | --- | --- |
```

## Gate

結論由對齊 agent 依以下準則判斷，不是數 blocker 的數量：

1. 契約涵蓋所有受影響的 AC，錯誤與空結果都有定義。
2. 相容性影響明確（矩陣、版本化、錯誤格式），沒有會炸舊 client 的未解問題。
3. 部署順序與回滾可執行。
4. 剩餘的決策都有負責人與期限，不會卡住下游。

| 結論 | 條件 |
| --- | --- |
| `PASS` | 依準則判斷可以進入規劃，且 sign-off 已取得 |
| `PASS WITH RISKS` | 依準則判斷可以進入規劃，但有需要留意的風險；每項有負責人與期限 |
| `BLOCKED` | 依準則判斷不能進入規劃（欄位語意不清、錯誤格式不相容、部署順序無解） |

流程治理維持硬規則：**消費者與擁有者的 sign-off 是 PASS 的必要條件，不能由實作者自己宣告**；sign-off 要寫進 PR／ClickUp，不能只存在對話裡；階段跳過需記錄理由與確認者。

## 常見陷阱

- `null` 與欄位不存在混用，client 無法分辨。
- 新增 enum 值讓舊 client 爆掉。
- 時間沒寫時區，或本地時間／UTC 混用。
- 金額用 float，或幣別沒定義。
- 分頁從 offset 改成 cursor，卻沒有版本化。
- 錯誤碼改變，client 的錯誤處理失效。
- 權限 scope 改變，舊 token 突然不能用。
- 只考慮新 client，忽略舊 mobile／外部客戶。
- DB migration 與程式部署綁在同一步，無法回滾。
- Feature flag 預設開啟，等於沒有 flag。
- 沒有監控指標，出事只能等使用者回報。
- 契約只寫 happy path，沒有錯誤與空結果。
- Sign-off 只存在對話裡，沒有寫進 PR／ClickUp。
