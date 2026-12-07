---
name: impl-plan
description: "依規格與驗收條件產出實作計劃與測試計劃；載入 plan-review 做獨立計劃審查（不讀需求，但讀 code／專案文件／memory），triage 修正後經複審確認即直接進實作；需要改需求時停下詢問使用者。規劃階段使用。"
---

# Implementation Plan

## 目標

把已確認的規格與 AC 變成兩份可執行文件：

1. **實作計劃**：要改什麼、怎麼改、順序、風險、怎麼 rollout。
2. **測試計劃**：每個 AC 用什麼測試驗證、在哪個環境跑、怎麼留下證據。

然後用一個**對需求冷讀、對程式碼熱讀**的獨立 agent 做計劃審查（`plan-review`），抓出計劃對 codebase 的錯誤假設與設計缺陷。

## 輸入

- `.dev-flow/<TASK-ID>/requirement.md`（R／AC 編號）
- `.dev-flow/<TASK-ID>/api.md`（若有）
- repo 的程式碼、測試、CI、部署設定
- 既有的類似功能與慣例

## 步驟 1：探索 codebase

不要憑空寫計劃。先讀：

- 相關模組的結構、命名、分層、錯誤處理、logging
- 類似的既有功能怎麼做
- 測試怎麼寫、fixture／factory／mock 慣例
- CI 跑哪些指令、哪些是 required check
- DB migration 工具與慣例
- feature flag／config／環境變數機制
- 部署流程與 rollback 方式

把「會碰到的檔案／模組」列出來，標記哪些還不確定。

## 步驟 2：寫實作計劃

計劃要讓一個**沒看過規格的人**也能理解並執行。至少包含：

- **Context**：用 3–5 句說明問題、目標、使用者，以及這個計劃的邊界。
- **Approach**：整體做法，為什麼選這個做法。
- **技術選擇**：程式語言、框架（全新 repo 必須指定）、API 設計、新增的依賴；使用三方服務時寫清楚使用方法（至少附上文件）。
- **Alternatives**：考慮過但沒選的做法，以及原因（避免 reviewer 重複建議）。
- **Changes**：按區域／檔案列出變更，對應 AC。
- **Data／API／Migration**：schema、migration、backfill、契約變更。
- **Rollout**：feature flag、部署順序、灰度、監控。
- **Risks**：風險、未知、spike、緩解方式。
- **PR slicing**：要切成幾個 PR、每個 PR 的範圍與順序。
- **Sequence**：實作步驟的先後依賴。

### 計劃模板

```markdown
# Implementation Plan — <TASK-ID>

## 1. Context
- 問題:
- 目標:
- 使用者:
- 邊界 / non-goals:

## 2. Approach
...

## 3. Alternatives considered
| 做法 | 為什麼不選 |
| --- | --- |

## 4. Changes
| 區域 / 檔案 | 變更 | 對應 AC |
| --- | --- | --- |

## 5. Data / API / Migration
...

## 6. Rollout & feature flag
...

## 7. Risks & mitigations
| 風險 | 影響 | 機率 | 緩解 | 負責人 |
| --- | --- | --- | --- | --- |

## 8. PR slicing
| PR | 範圍 | 依賴 | 對應 AC |
| --- | --- | --- | --- |

## 9. Sequence
1. ...
2. ...

## 10. Open questions
| # | 問題 | 卡住什麼 | 狀態 |
| --- | --- | --- | --- |
```

## 步驟 3：寫測試計劃

測試計劃不是「會寫測試」，而是每個 AC 都有明確的驗證方式。

建立 AC traceability matrix：

| AC | 實作變更 | 測試層級 | 測試案例 | 環境／指令 |
| --- | --- | --- | --- | --- |
| AC-1 | ... | unit | ... | `pnpm test ...` |
| AC-2 | ... | integration | ... | ... |
| AC-3 | ... | E2E | ... | `npx playwright test ...` |

測試層級選擇：

- **Unit**：純邏輯、邊界、錯誤轉換。
- **Integration**：API、DB、queue、外部服務 adapter。
- **E2E**：關鍵使用者旅程、跨頁面／跨服務、權限與持久化。
- **Manual**：不適合自動化的視覺／探索性檢查，要寫清楚步驟與預期結果。

測試計劃要包含：

- 測試資料怎麼來（fixture、factory、seed、API 建資料）
- 測試環境（local、CI、staging）
- 需要的帳號／權限／feature flag
- negative case 與邊界
- 哪些 AC 不自動化、為什麼、誰來手動驗
- 執行指令與預期結果

## 步驟 4：獨立計劃審查

這是這個階段的核心 gate。載入 `plan-review` skill，照它的步驟執行。

### 規則

- 用 `subagent` 開**全新 session**，不要傳 `sessionID`，不要帶目前對話。
- 給 reviewer：`plan.md`、repo 程式碼、專案文件、專案 memory。
- **不要給**：`requirement.md`、`api.md`、ClickUp 連結、spec／AC 原文、需求討論、作者推理、先前的 review 結論。
- Reviewer 對需求冷讀、對程式碼熱讀；它可以用 code 驗證計劃的假設，但不能要求看規格。
- Reviewer 若要求規格，**不要給**；把它當成「計劃不夠自包含」的 finding。
- Reviewer 唯讀，不要讓它改檔案。
- 使用新的 reviewer；不要沿用上一個任務或上一輪的 session。
- 原文存到 `review-plan.md`，triage 由有規格 context 的規劃者做。

> 完整 prompt、輸入清單與 triage 格式見 `../plan-review/SKILL.md`。嚴重度定義與共用審查規則見 `../dev-flow/references/independent-review.md`。

### 這個審查不是什麼

- 不是規格覆蓋率審查。Reviewer 看不到原始 AC，無法確認「有沒有漏需求」。
- 規格覆蓋由計劃裡的 AC matrix 與實作 agent 負責。
- 計劃審查用來抓：對 codebase 的錯誤假設、缺步、內部矛盾、不可測試、順序／回滾／風險漏洞、過度設計。

## 步驟 5：Triage

實作 agent（有規格 context）逐條看 finding，**不要盲改**：

| Finding | 嚴重度 | 查證 | 決定 | 理由 | 動作 |
| --- | --- | --- | --- | --- | --- |
| ... | blocker | 對照 AC-2 / code | Fix | ... | 更新 plan |

決策種類：

- **Fix**：計劃真的缺漏或設計有問題，更新計劃。
- **Won't fix**：reviewer 誤解或建議不適用，寫下證據與理由。
- **Clarify**：需要需求方／API 擁有者決定，開問題。
- **Follow-up**：不在這個任務範圍，開票並記錄。

### 什麼時候停下詢問、什麼時候留在本階段

| 發現 | 動作 |
| --- | --- |
| 計劃無法滿足某個 AC，或 AC 本身矛盾 | **停下詢問使用者**；確認後只另寫 `requirement-addendum.md` 補充並標示新增的字句，不改寫 `requirement.md` |
| API 契約／欄位／錯誤格式不可行 | `api-alignment` |
| 兩者都有 | 先需求（停下詢問），再 API |
| 計劃對 codebase 的假設錯誤、漏相依、migration 不可行 | 留在本階段更新計劃 |
| 只是計劃缺步、順序錯、測試漏寫 | 留在本階段更新計劃 |

**任何情況下都不得直接改寫 `requirement.md` 或原始需求**；需要改就停下詢問使用者，並以 addendum 記錄新增字句。

## 步驟 6：複審與 gate

計劃更新後，由審查 agent 複審：只查證前一輪 findings 是否確實修好（輸入允許包含前一輪 findings 原文與 triage，見 `plan-review` 的複審規則）。

- 複審 **PASS 或 PASS WITH RISKS → 直接進入實作（`feature-dev`）**，不再發一輪完整 plan-review。
- PASS WITH RISKS 也算通過；主 agent 或規劃 agent 可自行判斷是否再執行一輪新的 plan-review（要跑就是一輪全新的完整審查：開乾淨 context 的新 reviewer，不帶前一輪 findings／triage）。
- 複審判斷沒修好 → 回步驟 5 再修，再複審。

進入實作前確認：

- 每個 AC 都在測試計劃裡有對應。
- 風險都有緩解方式與負責人。
- PR slicing 可獨立 review／部署。
- 高風險計劃（migration、auth、payment、跨團隊）有具名的人 sign-off。

## 輸出

- `.dev-flow/<TASK-ID>/plan.md`
- `.dev-flow/<TASK-ID>/review-plan.md`（reviewer 原文 + triage 表）
- `state.md` 更新：gate 結論、未解事項、下一階段

## Gate

| 結論 | 條件 |
| --- | --- |
| `PASS` | plan-review 依 guideline 判斷可進實作；AC matrix 完整；風險與回滾可接受 |
| `PASS WITH RISKS` | plan-review 判斷可進實作但有風險；記錄風險與處理方式。也算通過；可自行判斷是否再跑一輪 plan-review |
| `BLOCKED` | plan-review 判斷不能進實作；或關鍵決策未定且需使用者／需求方確認 |

## 反模式

- 計劃只寫「改 A、改 B」，沒有順序、風險、測試。
- 把規格貼進計劃就當成 context，沒有自己的設計。
- 計劃審查時把規格或需求討論傳給 reviewer，失去需求冷讀效果。
- 只給計劃、不給 code，讓 reviewer 無法驗證對 codebase 的假設。
- Reviewer 說要改就全改，沒有對照 AC 查證。
- 需要改需求時直接改寫 `requirement.md`，沒有停下詢問使用者並以 addendum 記錄新增字句。
- 複審 PASS（含 PASS WITH RISKS）後又發一輪完整 plan-review，而不是直接進實作。
- 複審時只看「計劃有改」，沒有逐條確認前一輪 findings 確實修好。
- 測試計劃只有「寫 unit test」，沒有對應 AC 與案例。
- 計劃沒有 PR slicing，最後變成一個巨大 PR。
