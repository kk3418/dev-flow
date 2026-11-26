---
name: post-merge-docs
description: "合併後更新文件、驗證部署、關閉 ClickUp 任務並建立 follow-up。合併後階段使用。"
---

# Post-Merge Docs

## 目標

合併不是結束。這個階段要確認變更真的上線、文件跟得上、任務有收尾，並把沒做完的事變成可追蹤的票。

## 步驟 1：驗證部署

- 確認部署成功：版本／commit SHA、環境、時間。
- 跑 smoke test：關鍵路徑、登入、建立資料、讀取。
- 看監控：錯誤率、延遲、資源、業務指標，至少觀察一個合理的窗口。
- 確認 feature flag 狀態：預設關閉、灰度比例、誰負責開。
- 確認 migration／backfill 完成，沒有卡住或資料異常。
- 若有異常：依 rollback 計畫處理，不要硬撐。

## 步驟 2：更新文件

只更新**真的受影響**的文件，不要為了交差亂加：

- **README／使用說明**：新功能、安裝、設定、範例。
- **API 文件／OpenAPI／schema**：endpoint、欄位、錯誤碼、範例。
- **架構文件／ADR**：重大設計決策、取捨、替代方案。
- **Runbook／on-call**：新服務、新 alert、故障處理步驟。
- **設定／環境變數／feature flag**：名稱、預設值、作用、誰能改。
- **Dashboard／alert**：新指標、閾值、通知對象。
- **Changelog／release notes**：使用者可見的變動。
- **Onboarding／內部 wiki**：新成員需要知道的流程。
- **ClickUp**：任務狀態、摘要、驗收結果。

若文件在另一個 repo／系統，建立 PR 或請 owner 更新，不要只在對話裡說「之後補」。

## 步驟 3：關閉任務

在 ClickUp 留下可追溯的摘要：

```text
已上線 <version / commit>（<環境>，<時間>）。

- PR: <link>
- 驗收: <AC 全數通過 / 哪些手動驗證>
- E2E: <清單或 CI run link>
- 文件: <links>
- 監控: <dashboard / alert>
- Rollback: <方式>
- Follow-up: <tickets>
```

把任務狀態改成完成（或團隊規定的狀態），通知相關 stakeholders。

## 步驟 4：建立 follow-up

把這些變成票，不要讓它們消失在 review 裡：

- Review 中決定 won't fix／follow-up 的項目
- 被隔離的 flaky test
- 沒有自動化的 E2E 缺口
- 技術債、重構、效能改善
- 文件／監控的後續工作
- 這次學到的流程改善

每張票要有：背景、為什麼現在不做、影響、建議做法、連結到原 PR／任務。

## 輸出

```markdown
# Post-Merge — <TASK-ID>

## 部署
- 版本 / commit:
- 環境:
- 時間:
- Smoke test:
- 監控:
- Feature flag:

## 文件
| 文件 | 變更 | PR／連結 |
| --- | --- | --- |

## ClickUp
- 狀態:
- 摘要 comment:

## Follow-up
| 票 | 內容 | 優先級 |
| --- | --- | --- |

## 備註
- 有什麼意外／學習？
```

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | 部署驗證通過；相關文件更新；任務關閉；follow-up 已建票 |
| `PASS WITH RISKS` | 有已知問題但已監控／開票；rollback 可用 |
| `BLOCKED` | 部署異常未解；文件缺失且無人負責；任務無法關閉 |

## 反模式

- 合併後就消失，沒有確認部署。
- 只更新 code comment，沒有更新 README／API doc。
- 把「之後補文件」寫在 PR 卻沒有票。
- 任務沒關，或關了但沒有摘要。
- Follow-up 只留在 review comment，沒有 ticket。
- 監控沒看就宣布完成。
