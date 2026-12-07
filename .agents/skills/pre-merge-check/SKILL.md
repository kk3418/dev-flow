---
name: pre-merge-check
description: "合併前必要：檢查衝突 PR／分支、合併順序、部署與回滾、PR 完整性；可選用新的 code-review 做最後一次獨立審查。與 code review 職責分開。"
---

# Pre-Merge Check

## 必要與選用

- **必要**：merge readiness 檢查（衝突、合併順序、部署、rollback、PR 完整性）。每個 PR 合併前都要做；小且低風險的變更可以做輕量版，但不能完全跳過。
- **選用**：新一輪 code review（pre-merge review）。由使用者決定要不要跑；沒跑不會讓 gate 失敗，但要記錄理由，並以階段 5 的 code review 為準。

建議跑 pre-merge code review 的情況：

- 跨團隊／跨服務變更
- DB migration、backfill、資料格式變更
- auth、payment、權限、個資相關
- 公開 API 或 mobile／外部 client
- diff 較大（約 400 行以上）或 commit 很多
- 距離階段 5 code review 已經有一段時間
- 使用者要求「合併前再看一次」

## 職責邊界

| 項目 | 由誰負責 |
| --- | --- |
| Code 正確性、安全、效能、測試品質、規格符合 | `code-review`（full 模式，選用） |
| 與其他 PR／分支的衝突、合併順序、rebase | 本 skill |
| DB migration 順序、feature flag、部署與 rollback | 本 skill |
| PR 五段完整性、CI、approvals、E2E 證據 | 本 skill |
| 合併後驗證 | 本 skill |

**不要在這裡重做一次逐行 code review。** 若決定跑 pre-merge review，載入 `code-review`，讓它用新的 reviewer 做；本 skill 讀它的輸出，負責 merge readiness。

## 步驟 1（選用）：合併前 code review

這一步由使用者決定是否執行；沒跑不會讓 gate 失敗，但要記錄理由。

階段 5 已經跑過一次 code review；若決定再跑，用**全新的 reviewer** 再看一次，特別是 E2E 後到現在的新改動、以及整合風險。

- 用**新的 reviewer**，不要沿用階段 5 或 `review-response` 的 session。
- 提供：完整 diff（base...head）、PR description、需求卡、PR 附帶文件、測試證據、CI。
- 不要提供：`preview.md`、memory、PR 以外的作者辯解、先前的 review findings／triage。
- 特別要求 reviewer 看：
  - 上次 review 後的新改動（用 commit 範圍說明，不要給舊結論）
  - 整合風險（與其他 PR／分支／服務的互動）
  - migration／backfill／rollback
  - feature flag／config／監控
- 把這些關注點加進 full 模式的 reviewer prompt，但不要附上舊的 findings／triage。
- 原文存到 `.dev-flow/<TASK-ID>/review-merge.md`，逐項 triage。

若有跑，triage 規則跟 `code-review` 一樣：

- Blocker：一定要修，或由具名的人 waiver；不能合併。
- Major：修，或開票 + 具名 waiver。
- Minor／nit：可修、可開票、可記錄。

若新 review 發現 spec／設計問題，回到前面的階段，不要趕著合併。

## 步驟 2：找衝突與相依 PR

### 搜尋

```bash
gh pr list --state open --json number,title,headRefName,updatedAt
gh pr view <PR> --json files
git log --oneline origin/<base>..HEAD
git diff --stat origin/<base>...HEAD
```

另外人工確認：

- 同一個模組／檔案是否有其他 open PR
- 是否有相同 migration 編號／順序
- 是否有共用 API schema、i18n 檔、lockfile、generated code
- 是否有 feature flag 名稱衝突
- 是否有依賴這個 PR 的 downstream PR
- 是否有正在進行的 hotfix 會先上

### 合併順序

寫清楚：

1. 哪個 PR 先合、哪個後合。
2. 每個 PR 合完後，下一個要不要 rebase。
3. DB migration 與程式部署的先後。
4. Feature flag 何時開、誰開。
5. 若先合的 PR 造成後合的 PR 衝突，誰負責解。

常見順序：

```text
1. Expand migration（向後相容）
2. BE（支援新舊格式）
3. FE／client
4. 開啟 feature flag（灰度）
5. 清理舊 code／舊欄位（下一個 release）
```

### 衝突解法

- 先理解兩邊的意圖，不要盲目 `--ours`／`--theirs`。
- 解完要跑測試，尤其是衝突檔案的相關測試。
- 若衝突涉及語意（不是單純文字），找兩邊作者確認。
- 解完後重新 request review（至少給 diff）。
- 記錄「為什麼這樣解」，避免之後又被改回去。

## 步驟 3：部署順序與回滾

把部署與回滾寫成可執行的步驟，不要只寫「有問題就 rollback」：

| 步驟 | 動作 | 檢查點 | 回滾 |
| --- | --- | --- | --- |
| 1 | migration（expand） | schema 正確、舊 code 仍可跑 | down migration／restore |
| 2 | BE 部署 | 錯誤率、延遲、log | 回上一版 image |
| 3 | FE／client 部署 | 主要流程、舊 client 相容 | 回上一版 |
| 4 | 開 feature flag（灰度） | 業務指標、錯誤率 | 關 flag |
| 5 | backfill／清理 | 資料一致、進度 | 停止 job／restore |

要確認：

- migration 是否向後相容（expand／contract）。
- backfill 是否可暫停、可重跑、可觀測。
- feature flag 預設是否關閉、誰有權開、緊急關閉方式。
- rollback 後資料是否仍一致；若不能 rollback data，要有補救方案。
- 監控／告警是否在部署前就位。

## 步驟 4：合併前檢查清單

- [ ] CI 全綠（required checks；若 repo 有 CI）
- [ ] 需要的 approvals 都有
- [ ] branch 是最新的 base，或已確認可以 merge
- [ ] 沒有 secret、debug code、commented-out code
- [ ] migration 已測試，回滾方式明確
- [ ] feature flag 預設關閉，開啟條件與負責人明確
- [ ] 監控／告警已加
- [ ] 文件／changelog 已更新
- [ ] E2E 清單與證據完整
- [ ] PR 五段完整（需求、改了什麼、行為變動、E2E、合併策略）
- [ ] 衝突 PR／分支與解法已寫
- [ ] 合併後的驗證步驟已寫
- [ ] Rollback 計畫已寫
- [ ] 若有跑 pre-merge code review，findings 已 triage：承認要修的已修完並經複查確認，不修的有具名 waiver；若沒跑，已記錄理由，且階段 5 code review 已完成

## 輸出模板

補進 PR description 的「合併策略」段：

```markdown
## 合併策略

### 合併順序
1. ...
2. ...

### 可能衝突的 PR／分支
| PR／分支 | 衝突點 | 處理方式 | 負責人 |
| --- | --- | --- | --- |

### 部署順序
| 步驟 | 動作 | 檢查點 | 回滾 |
| --- | --- | --- | --- |

### Feature flag
- 名稱:
- 預設:
- 開啟條件:
- 誰開:

### 合併後驗證
- [ ] smoke test
- [ ] 錯誤率／延遲
- [ ] 業務指標
- [ ] backfill 完成

### Rollback
- code:
- data:
- flag:
```

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | Merge readiness 完成（衝突、合併順序、部署、rollback、PR 完整性）；若有跑 pre-merge code review，無新 blocker；CI 綠（若 repo 有 CI）；approvals 足夠；rollback 可執行 |
| `PASS WITH RISKS` | 只剩 minor／已開票；有具名 waiver 與 rollback |
| `BLOCKED` | Merge readiness 未完成；若有跑 pre-merge code review 且有新 blocker；衝突未解；migration／rollback 不可行；PR 資訊不完整 |

通過後合併，載入 `post-merge-docs`。

## 反模式

- 在這裡重做逐行 code review，沒有用 `code-review`。
- 把 pre-merge code review 當成 merge readiness 的必要條件；使用者沒要求也自動跑。
- 沒跑 pre-merge code review，也沒有在 `state.md`／PR 記錄理由。
- 把整個 `pre-merge-check` 跳過，只憑階段 5 的 review 就合併。
- 沿用同一個 reviewer，讓它確認自己的建議。
- 只 review 增量，沒有看整體 diff 與整合風險。
- 合併前才發現 migration 編號衝突。
- 用 `--ours`／`--theirs` 解衝突，沒有理解語意。
- CI 沒綠就合併，或把失敗的 check 當成「已知問題」。
- Feature flag 預設開啟，等於沒有 flag。
- 沒有 rollback 計畫，出事只能往前修。
- PR description 與實際 diff 不一致。
