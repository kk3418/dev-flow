# PR Template

> 使用方式：複製到 PR description，刪除不適用的段落。五個必填段落不要刪。
>
> 這是通用模板。版面與寫法以 `../../feature-dev/references/pr-conventions.md` 為準；照慣例寫時不用套這份的段落，但五項內容都要有。

## 需求規格

- **ClickUp**: <link>
- **摘要**: <2–3 句說明問題與目標>
- **驗收條件**:
  - [ ] AC-1: <Given/When/Then 或明確 checklist>
  - [ ] AC-2: ...
- **Non-goals**: <這次明確不做什麼>

## 改了什麼

<整體說明：做法、關鍵決策、為什麼這樣做。>

### Commit 明細（大型 PR 必填）

| Commit | 說明 | 對應 AC |
| --- | --- | --- |
| `abc1234` | ... | AC-1 |
| `def5678` | ... | AC-2 |

> 小型 PR 可省略此表，但每個 commit 仍要有清楚的 message。

## 行為變動

- **使用者可見**: <UI／流程／文案的變化；沒有就寫「無」>
- **API**: <endpoint／欄位／錯誤碼／版本；沒有就寫「無」>
- **資料／遷移**: <schema、backfill、資料修復；沒有就寫「無」>
- **設定／權限**: <env、feature flag、role、scope；沒有就寫「無」>
- **效能**: <預期影響、實測；沒有就寫「無」>
- **向後相容**: <舊 client／舊資料／舊 API 的行為>
- **Rollback**: <怎麼退、資料能不能退>

## E2E 測試清單

| # | 測試 | 對應 AC | 檔案 | 結果 | 證據 |
| --- | --- | --- | --- | --- | --- |
| 1 | ... | AC-1 | `e2e/...` | PASS | <CI run / trace / screenshot> |

**未自動化 / 缺口**:

- AC-X: <為什麼不適合 E2E；手動驗證步驟；ticket>

## 合併策略

### 合併順序

1. ...
2. ...

### 可能衝突的 PR／分支

| PR／分支 | 衝突點 | 處理方式 | 負責人 |
| --- | --- | --- | --- |
| ... | ... | ... | ... |

### 部署順序

| 步驟 | 動作 | 檢查點 | 回滾 |
| --- | --- | --- | --- |
| 1 | migration（expand） | ... | ... |
| 2 | BE | ... | ... |
| 3 | FE | ... | ... |
| 4 | 開 flag | ... | ... |

### Feature flag

- 名稱:
- 預設:
- 開啟條件:
- 誰開:

### 合併後驗證

- [ ] Smoke test
- [ ] 錯誤率／延遲
- [ ] 業務指標
- [ ] Backfill 完成

## 測試證據

- **Unit**: `<command>` — <通過數／失敗說明>
- **Integration**: `<command>` — ...
- **E2E**: `<command>` — ...
- **Lint / typecheck**: `<command>` — ...

## 風險

| 風險 | 影響 | 機率 | 緩解 |
| --- | --- | --- | --- |
| ... | ... | ... | ... |

## UI 變更

<截圖／錄影；沒有就寫「無」>

## 需要 reviewer 特別看的地方

- ...
- ...

## Checklist

- [ ] ClickUp 連結與 AC 已補
- [ ] 每個 AC 都有實作與測試
- [ ] `code-review` 完成，findings 已 triage
- [ ] E2E 測試已進 repo 並通過
- [ ] 文件／changelog 已更新
- [ ] 監控／告警已加
- [ ] Feature flag 預設關閉
- [ ] Migration／rollback 已驗證
- [ ] pre-merge-check 的 merge readiness 已完成（衝突、合併順序、部署、rollback）
- [ ] pre-merge code review 若有跑，findings 已 triage；沒跑已記錄理由
- [ ] 沒有 secret／debug code／未開票的 TODO
