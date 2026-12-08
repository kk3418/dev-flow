---
name: post-merge-close
description: "合併後收尾：做什麼由 initial 在 config.md 確認好的工具與慣例決定——確認總覽文件更新（若有變動）、留下給其他開發者的交付文件、把追蹤本 PR 的卡片狀態設為完成、follow-up 建票；不適用的項目記 N/A，不假裝有。合併後階段使用。"
---

# Post-Merge Close（合併後收尾）

## 原則

**做什麼由 initial 階段確認好的東西決定，不是固定清單。** 先讀 `config.md`：

- 有沒有 ClickUp／卡片連結 → 決定要不要關卡片。
- repo 的文件慣例（`docs/`、wiki、README）→ 決定文件要更新到哪裡。
- 部署單位與驗證方式 → 決定要不要做上線確認。
- 團隊有沒有 follow-up 票的慣例 → 決定 follow-up 開在哪裡。

項目不適用就記 `N/A` 與理由，不要為了交差亂加，也不要假裝有。

## 步驟 1：依 PR「合併後驗證」確認上線（若適用）

若 init 確認了部署單位：按 PR「合併策略」段的合併後驗證清單確認部署狀態、smoke test、錯誤率／監控窗口；有異常依 rollback 計畫處理，不要硬撐。

## 步驟 2：總覽文件更新（若有變動）

只更新**真的受影響**的文件：README／架構文件／API doc／runbook／設定說明。文件在另一個 repo／系統，建 PR 或請 owner 更新，不要只在對話裡說「之後補」。沒有受影響的文件就記「無變動」。

## 步驟 3：交付文件（給其他開發者）

把後續開發需要交接的內容，放 repo 慣例的位置（`docs/`、wiki、ADR）：

- 行為變動與 API 契約的最終版（來源是 PR description，引用它，不要重寫一份會脫節的副本）
- 新的設定／feature flag／migration 的注意事項
- runbook／維運需要知道的

PR description 已經完整的部分就引用，不重複。

## 步驟 4：卡片狀態完成

若 init 確認了 ClickUp（或團隊的任務系統）：把追蹤本 PR 的卡片設為完成，留下摘要：PR 連結、驗收結果（AC 全數通過／哪些手動驗證）、上線版本。沒有卡片來源就記 `N/A`。

## 步驟 5：follow-up 建票（若團隊有用票）

Review 中 won't fix／follow-up 的項目、被隔離的 flaky test、未自動化的行為測試缺口、技術債——開成票，不要讓它們消失在 review 裡。每張票要有：背景、為什麼現在不做、影響、連結到原 PR。團隊沒有用票就整理進輸出。

## 輸出

```markdown
# Post-Merge — <TASK-ID>

## 上線確認（或 N/A）
- 版本 / commit / 環境:
- Smoke test / 監控:

## 文件（或 N/A）
| 文件 | 變更 | PR／連結 |
| --- | --- | --- |

## 交付文件
- 位置與內容摘要:

## 卡片（或 N/A）
- 卡片: <link> → 完成（附摘要 comment）

## Follow-up
| 票 | 內容 | 優先級 |
| --- | --- | --- |
```

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | init 確認適用的項目都完成（上線確認、文件、交付文件、卡片、follow-up），不適用的記了 `N/A` 與理由 |
| `PASS WITH RISKS` | 有已知問題但已監控／開票；rollback 可用 |
| `BLOCKED` | 上線異常未解；文件缺失且無人負責；適用的卡片無法關閉 |

## 反模式

- 項目不適用（沒有卡片、文件無變動）卻硬做或假裝做了。
- 該關的卡片沒關，或關了沒有摘要。
- 把「之後補文件」寫在 PR 卻沒有票。
- Follow-up 只留在 review comment，沒有 ticket。
- 交付文件重寫一份會與 PR description 脫節的副本。
- 上線異常硬撐不 rollback。
